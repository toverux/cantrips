// /ca-review's findings ledger: holds every finding's lifecycle for one run and renders every surface
// the user reads. The agent declares its judgements as JSON on stdin, in the contract SKILL.md states.
// Runs as-is under node >= 22.18: strippable TypeScript, no dependencies.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import process from 'node:process';

const DELIMITER = '── agent ──';
const CAPS = { inline: 4, low: 4, medium: 8, high: 15 };
const LIMITS = { summary: 80, failure_scenario: 100 };
// The ledger rides every gate call, and a finder omits on the gist of a reason, so an entry keeps this much of it.
const LEDGER_REASON = 200;
const PRUNE_AFTER_MS = 7 * 24 * 60 * 60 * 1000;
const LEVELS = ['inline', 'low', 'medium', 'high'];
const QUALITY = ['reuse', 'simplification', 'efficiency', 'design', 'conventions'];
const CATEGORIES = ['correctness', 'spec', ...QUALITY];
const VERDICTS = ['confirmed', 'plausible', 'refuted'];
const OUTCOMES = ['fixed', 'no_change_needed', 'skipped', 'parked', 'routed'];
// What a parked item asks: whether its fix is worth it, which an arbiter can rule, or what only the user can settle.
const KINDS = ['worth', 'user'];
const CHECKS = ['baseline', 'red', 'none'];
const ACTIONS = ['shrink', 'back out'];
// The kinds of step a hand-off resumes, one Stop hook each in SKILL.md's frontmatter, which labels it.
const HANDOFFS = ['fix', 'round', 'close'];
// The gate's own word that a round's fixes may have landed before its findings were shown, and the agent's cue.
const MOVED = '⚠️ The working tree changed before this report: its fixes may already be applied.';
const MOVED_AGENT = 'moved: the working tree changed since the tree this round reviewed; say above the block what moved it';
const LEGEND: [string, string][] = [
  ['🐛', 'correctness'],
  ['📜', 'spec'],
  ['🧹', 'quality'],
  ['🤔', 'unconfirmed'],
  ['⚖️', 'arbiter'],
  ['⏭️', 'skipped'],
];

type Level = 'inline' | 'low' | 'medium' | 'high';
type Handoff = 'fix' | 'round' | 'close';
// What the run is doing as of its last save, which the loop panel mirrors rather than reading the order itself.
type Phase = 'reviewing' | 'fixing' | 'waiting' | 'green' | 'stopped' | 'done'; // done: ended without edits

interface Option {
  choice: string;
  reasoning: string;
  recommended: boolean;
}

interface Finding {
  id: number;
  location: string;
  also: string[];
  summary: string;
  failure_scenario: string;
  category: string;
  verdict: 'confirmed' | 'plausible' | null;
  evidence?: string;
  ruling?: 'fix' | 'decline';
  opinion?: string;
  options?: Option[];
  outcome?: string;
  reason?: string;
  tried?: string;
  tried_yours?: boolean;
  unproven?: boolean; // a fix that landed with no failing case, `tried` saying what blocked it
  route?: string;
  revision?: string; // a routed finding whose route annotated the spec: what the annotation recorded
  kind?: 'worth' | 'user'; // a parked finding: whether its fix is worth it, or what only the user can settle
  against?: number; // an arbiter's own finding: the finding whose applied fix it answers
  action?: string; // an arbiter's own finding: shrink or back out
  retried?: boolean; // came back once after its outcome and was queued again
  came_back?: boolean; // came back after its retry: parked for the user next
  answered_epoch?: number; // the epoch of its last answer, for asked_twice
  answered_by?: 'arbiter' | 'user'; // whose question that answer settled
  with?: number[]; // a reverted batch parked as one item under this finding
}

interface Ruling {
  ruling: 'fix' | 'decline';
  opinion: string;
}

interface Refuted {
  location: string;
  summary: string;
  reason: string;
}

interface Checks {
  checks: string;
  failing: number; // the checks failing since before the run
  accepted: number; // the checks the run broke and the user accepted
}

interface Round extends Checks {
  n: number;
  delta_over: number[] | null;
  level: Level;
  found: number;
  new: number;
  declined: number;
  judged: boolean; // an arbiter's reply came with the round
  recertify: boolean; // the arbiter asked for one more certifying pass, and the run granted it
  unjudged: number[];
  trajectory?: string;
  settled_inline: number;
  spec: boolean;
}

interface Stop {
  condition: string;
  tripped: string;
}

interface State {
  level: Level;
  target: string;
  phase: Phase; // written at every save
  due: boolean; // a certifying pass is due: at the start, where a stopped run is relaunched, once where the arbiter asks
  findings: Finding[];
  refuted: Refuted[];
  // Working-tree snapshots, as tree IDs
  base?: string; // the tree the last reported gate call reviewed
  handed?: string; // the tree handed to the gate call in flight
  autonomous: boolean; // --auto: the arbiter rules the parked questions of worth, and the novelty stop never trips
  queue: number[];
  rounds: Round[];
  epoch: number; // bumped when a stopped run continues, so its stop counts start fresh
  novel_rounds: number[];
  record: number[]; // the batch edits awaiting their delta round, kept until a gate call reviews them
  stop: Stop | null;
  recertified: boolean; // the arbiter's one extra certifying pass is spent
  stopped: boolean; // close ended the run on its stop
  no_edits: boolean; // the user asked for no edits: the first report ends the run, until they ask for the fixes
}

class InputError extends Error {}

// ── input validation ───────────────────────────────────────────────────────────────────────────

type Json = Record<string, unknown>;

function object(value: unknown, where: string): Json {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new InputError(`${where}: expected an object`);
  }
  return value as Json;
}

function text(o: Json, key: string, where: string, required = true): string | undefined {
  const value = o[key];
  if (value === undefined || value === null || value === '') {
    if (required) throw new InputError(`${where}.${key}: missing`);
    return undefined;
  }
  if (typeof value !== 'string') throw new InputError(`${where}.${key}: expected a string`);
  return value.replace(/\s+/g, ' ').trim();
}

function choice(o: Json, key: string, allowed: string[], where: string, required = true): string | undefined {
  // The skill writes verdicts upper-case (CONFIRMED), so enumerated values match in any case.
  const value = text(o, key, where, required)?.toLowerCase();
  if (value !== undefined && !allowed.includes(value)) {
    throw new InputError(`${where}.${key}: "${value}" is not one of ${allowed.join(', ')}`);
  }
  return value;
}

// A flag is true or left out.
function optionalTrue(o: Json, key: string, where: string): true | undefined {
  const value = o[key];
  if (value === undefined || value === null) return undefined;
  if (value !== true) throw new InputError(`${where}.${key}: expected true, or leave it out`);
  return true;
}

function list(o: Json, key: string, where: string): unknown[] {
  const value = o[key];
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new InputError(`${where}.${key}: expected an array`);
  return value;
}

function count(o: Json, key: string, where: string, required = true): number {
  const value = o[key];
  if (value === undefined || value === null) {
    if (required) throw new InputError(`${where}.${key}: missing`);
    return 0;
  }
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) throw new InputError(`${where}.${key}: expected a whole number`);
  return value;
}

function checksOf(input: Json): Checks {
  const checks = choice(input, 'checks', CHECKS, 'input') as string;
  if (checks === 'none') return { checks, failing: 0, accepted: 0 };
  return { checks, failing: count(input, 'failing', 'input'), accepted: count(input, 'accepted', 'input', false) };
}

function options(o: Json, where: string): Option[] | undefined {
  if (o.options === undefined) return undefined;
  const parsed = list(o, 'options', where).map((raw, i) => {
    const option = object(raw, `${where}.options[${i}]`);
    return {
      choice: text(option, 'choice', `${where}.options[${i}]`) as string,
      reasoning: text(option, 'reasoning', `${where}.options[${i}]`) as string,
      recommended: option.recommended === true,
    };
  });
  if (parsed.length < 2) throw new InputError(`${where}.options: give at least two`);
  if (parsed.filter((option) => option.recommended).length !== 1) {
    throw new InputError(`${where}.options: mark exactly one recommended`);
  }
  return parsed;
}

function findingId(state: State, raw: unknown, where: string): Finding {
  const match = typeof raw === 'string' ? /^F?(\d+)$/.exec(raw) : null;
  const id = typeof raw === 'number' ? raw : match ? Number(match[1]) : NaN;
  const finding = byId(state, id);
  if (!finding) throw new InputError(`${where}: unknown finding ${JSON.stringify(raw)}`);
  return finding;
}

function byId(state: State, id: number): Finding {
  return state.findings.find((f) => f.id === id) as Finding;
}

function location(o: Json, where: string): string {
  const section = text(o, 'section', where, false);
  if (section) return `spec: ${section}`;
  const file = text(o, 'file', where, false);
  if (!file) throw new InputError(`${where}: give a file (with its line) or a spec section`);
  const line = o.line;
  if (line === undefined || line === null) return file;
  if (!Number.isInteger(line)) throw new InputError(`${where}.line: expected an integer`);
  return `${file}:${line}`;
}

// The arbiter's rulings as its replies gave them, keyed by the index each finding was sent under.
function arbiterRulings(arbiter: Json): Map<number, Ruling> {
  const rulings = new Map<number, Ruling>();
  list(arbiter, 'rulings', 'input.arbiter').forEach((raw, i) => {
    const where = `input.arbiter.rulings[${i}]`;
    const o = object(raw, where);
    const { index } = o;
    if (typeof index !== 'number' || !Number.isInteger(index)) throw new InputError(`${where}.index: expected an integer`);
    if (rulings.has(index)) throw new InputError(`${where}.index: ${index} is ruled twice`);
    rulings.set(index, {
      ruling: choice(o, 'ruling', ['fix', 'decline'], where) as Ruling['ruling'],
      opinion: text(o, 'opinion', where) as string,
    });
  });
  return rulings;
}

// A candidate takes the ruling its index was given; one the arbiter left unruled counts as a fix, unjudged.
function rulingOf(c: Json, rulings: Map<number, Ruling>, where: string): Partial<Ruling> {
  const { index } = c;
  if (index === undefined) return {};
  if (typeof index !== 'number' || !Number.isInteger(index)) throw new InputError(`${where}.index: expected an integer`);
  return rulings.get(index) ?? {};
}

// ── state ──────────────────────────────────────────────────────────────────────────────────────

// The state home first, since a reboot clears the temp directory and the run with it. The temp directory stays as
// the fallback: a sandbox keeps the home read-only (Codex CLI's default one does), and a run there still needs its
// state. Its name is per user, since the temp directory may be shared and the state directory is private.
function stateDirs(): [string, string] {
  const home = process.env.XDG_STATE_HOME || path.join(os.homedir(), '.local', 'state');
  return [
    path.join(home, 'cantrips', 'ca-review'),
    path.join(os.tmpdir(), `cantrips-${process.getuid?.() ?? ''}`, 'ca-review'),
  ];
}

// Its name is predictable, so nothing is read, written or pruned under it unless the cantrips directory above it
// is a real directory of the user's own.
function claim(dir: string): string {
  const root = path.dirname(dir);
  fs.mkdirSync(root, { recursive: true, mode: 0o700 });
  const stat = fs.lstatSync(root);
  if (!stat.isDirectory() || (process.getuid && stat.uid !== process.getuid())) {
    throw new Error(`${root} is not a directory of your own: remove it, then rerun`);
  }
  fs.chmodSync(root, 0o700);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  return dir;
}

// A directory the system refuses falls back, whatever code it gives (a sandbox may answer ENOENT); one that is not the
// user's own still faults.
function claimStateDir(): string {
  const [home, temp] = stateDirs();
  try {
    return claim(home);
  } catch (error) {
    if (!(error as NodeJS.ErrnoException).code) throw error;
    return claim(temp);
  }
}

function envSession(): string | undefined {
  // Codex exports its conversation as CODEX_THREAD_ID and its root session as CODEX_SESSION_ID.
  return process.env.CLAUDE_CODE_SESSION_ID || process.env.CODEX_THREAD_ID || process.env.CODEX_SESSION_ID;
}

function git(args: string[], env = process.env): string {
  return execFileSync('git', args, { encoding: 'utf8', env, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

// A run stays in the directory that holds its state file, since one session's calls may differ in sandboxing.
function statePath(session = envSession(), dir?: string): string {
  let toplevel: string;
  try {
    toplevel = git(['rev-parse', '--show-toplevel']);
  } catch {
    toplevel = process.cwd();
  }
  const worktree = createHash('sha256').update(toplevel).digest('hex').slice(0, 12);
  const name = session ? `${session.replace(/[^\w-]/g, '_')}-${worktree}` : worktree;
  const held = dir ?? stateDirs().find((candidate) => fs.existsSync(path.join(candidate, `${name}.json`)));
  return path.join(held ? claim(held) : claimStateDir(), `${name}.json`);
}

function load(file: string): State {
  if (!fs.existsSync(file)) throw new InputError('no run in this session and worktree: call start first');
  const state = JSON.parse(fs.readFileSync(file, 'utf8')) as State;
  if (isOldShape(state)) throw new InputError("this session's run is from an older version of the gate: call start");
  return state;
}

// A state written before the gate had one mode names its mode, and is never continued.
function isOldShape(state: object): boolean {
  return 'mode' in state;
}

// A hand-off's step waits beside the state file, named by its kind so the Stop hook finds it by a glob.
function handoffPath(file: string, kind: string): string {
  return file.replace(/\.json$/, `.${kind}.pending`);
}

function save(file: string, state: State): void {
  state.phase = phaseOf(state);
  const temp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temp, `${JSON.stringify(state, null, 1)}\n`, { mode: 0o600 });
  fs.renameSync(temp, file);
}

// The working tree as a tree object, whose ID is its fingerprint: tracked changes and untracked files, ignored ones
// left out. It is written through a throwaway copy of the index into the repository's own object store with no ref
// on it, so the index, the refs and the stash stay as they were, and git's own housekeeping prunes it. A store that
// refuses the write (a sandbox may mount .git read-only) leaves the objects in the run's own, beside its state, the
// repository's store its alternate.
function snapshot(file: string): string {
  const index = `${file}.${process.pid}.index`;
  try {
    const real = path.resolve(git(['rev-parse', '--git-path', 'index']));
    if (fs.existsSync(real)) {
      // git rereads a file no older than its index rather than trust its stat data, so the copy keeps the index's age.
      const { atime, mtime } = fs.statSync(real);
      fs.copyFileSync(real, index);
      fs.utimesSync(index, atime, mtime);
    }
    const env = { ...process.env, GIT_INDEX_FILE: index };
    const write = (into: NodeJS.ProcessEnv): string => {
      git(['add', '--all'], into);
      return git(['write-tree'], into);
    };
    try {
      return write(env);
    } catch {
      const side = sideStore(file);
      const store = path.resolve(git(['rev-parse', '--git-path', 'objects']));
      fs.mkdirSync(side, { recursive: true, mode: 0o700 });
      // Any failure but a refused write fails here again, and is the fault reported.
      return write({ ...env, GIT_OBJECT_DIRECTORY: side, GIT_ALTERNATE_OBJECT_DIRECTORIES: alternates(store) });
    }
  } finally {
    fs.rmSync(index, { force: true });
  }
}

function sideStore(file: string): string {
  return file.replace(/\.json$/, '.objects');
}

function alternates(store: string): string {
  return [store, process.env.GIT_ALTERNATE_OBJECT_DIRECTORIES].filter(Boolean).join(path.delimiter);
}

// The diff between two snapshots, as a command to run, which reads the run's own store too where it has one.
function diffCommand(file: string, from: string | undefined, to: string): string {
  const diff = `git diff ${from} ${to}`;
  if (!fs.existsSync(sideStore(file))) return diff;
  const stores = alternates(sideStore(file));
  const quoted = /[^\w@%+=:,./-]/.test(stores) ? `'${stores.replaceAll("'", "'\\''")}'` : stores;
  return `GIT_ALTERNATE_OBJECT_DIRECTORIES=${quoted} ${diff}`;
}

function prune(): void {
  const dir = claimStateDir();
  for (const name of fs.readdirSync(dir)) {
    const entry = path.join(dir, name);
    // A run's object store is as old as its state, the file every call writes.
    const state = entry.replace(/\.objects$/, '.json');
    const { mtimeMs } = fs.statSync(fs.existsSync(state) ? state : entry);
    if (Date.now() - mtimeMs > PRUNE_AFTER_MS) fs.rmSync(entry, { recursive: true, force: true });
  }
}

// ── rendering ──────────────────────────────────────────────────────────────────────────────────

function classOf(f: Finding): string {
  return QUALITY.includes(f.category) ? 'quality' : f.category;
}

function classEmoji(f: Finding): string {
  return (LEGEND.find(([, name]) => name === classOf(f)) as [string, string])[0];
}

// "2 correctness, 1 quality": the findings counted per class, empty classes left out.
function classCounts(findings: Finding[]): string {
  return ['correctness', 'spec', 'quality']
    .map((name) => [findings.filter((f) => classOf(f) === name).length, name] as const)
    .filter(([n]) => n)
    .map(([n, name]) => `${n} ${name}`)
    .join(', ');
}

// A finding's every location, a merged entry's other sites included.
function sites(f: Finding, separator = ', '): string {
  return [f.location, ...f.also].map((l) => `\`${l}\``).join(separator);
}

function heading(f: Finding): string {
  // A finding no verifier judged is as uncertain as a plausible one, so it carries the same mark.
  const mark = f.verdict === 'confirmed' ? '' : '🤔';
  const lens = QUALITY.includes(f.category) ? ` ${f.category}` : '';
  return `${classEmoji(f)}${mark}${lens} ${sites(f)}: ${f.summary}`;
}

function letter(i: number): string {
  return String.fromCharCode(65 + i);
}

function row(f: Finding, lines: string[], opts?: Option[], struck = false, label = '❓ Options'): string {
  let out = `- **F${f.id}** ${struck ? `~~${heading(f)}~~` : heading(f)}`;
  for (const line of lines) out += `\\\n  ${line}`;
  if (opts) {
    out += `\n  - ${label}:`;
    opts.forEach((o, i) => {
      const tag = o.recommended ? `${letter(i)}, recommended` : letter(i);
      const stop = /[.!?]$/.test(o.reasoning) ? '' : '.';
      const reasoning = o.reasoning.charAt(0).toUpperCase() + o.reasoning.slice(1) + stop;
      out += `\n    - ${tag}: ${o.choice.replace(/\.$/, '')}. ${reasoning}`;
    });
  }
  return out;
}

function declineLine(f: Finding): string {
  return `⚖️ declined: ${f.opinion}`;
}

// An arbiter's own finding states its change where any other states its failure scenario.
function scenarioLine(f: Finding): string {
  return f.action ? `${f.action}: ${f.failure_scenario}` : `→ ${f.failure_scenario}`;
}

function reportRow(f: Finding, routes = false): string {
  const lines = f.ruling === 'decline' ? [scenarioLine(f), declineLine(f)] : [scenarioLine(f)];
  return row(f, lines, routes && f.category === 'spec' ? f.options : undefined);
}

// Under --auto a parked question of worth is the arbiter's to rule, and its row says so; a stop hands it back
// to the user, under the options every other parked item carries.
function forArbiter(state: State, f: Finding): boolean {
  return state.autonomous && !state.stopped && f.kind === 'worth';
}

// Under --auto, the parked questions of worth the arbiter has yet to rule.
function unruledWorth(state: State): Finding[] {
  return openParked(state).filter((f) => forArbiter(state, f));
}

function outcomeRow(state: State, f: Finding): string {
  switch (f.outcome) {
    case 'fixed':
    case 'no_change_needed':
      return row(f, f.unproven ? [`🧪 unproven: ${f.tried}`] : [], undefined, true);
    case 'skipped':
      // The arbiter's reasons carry their own ⚖️.
      return row(f, [f.reason?.startsWith('⚖️') ? f.reason : `⏭️ ${f.reason}`]);
    case 'routed':
      return row(f, [`📜 route ${f.route}, ${f.reason}`]);
    case 'parked': {
      const lines = [scenarioLine(f)];
      if (f.evidence) lines.push(`🔍 ${f.evidence}`);
      const notes = [f.tried_yours ? 'your edit' : '', f.with?.length ? `reverted with ${ids(f.with)}` : ''];
      const note = notes.filter(Boolean).join('; ');
      if (f.tried) lines.push(`🧪 tried${note ? ` (${note})` : ''}: ${f.tried}`);
      return row(f, lines, f.options, false, forArbiter(state, f) ? "⚖️ Arbiter's call" : undefined);
    }
    default:
      return row(f, [scenarioLine(f)]);
  }
}

function legend(text: string): string {
  const used = LEGEND.filter(([emoji]) => text.includes(emoji));
  return used.map(([emoji, name]) => `${emoji} ${name}`).join(' · ');
}

function withLegend(body: string): string {
  const key = legend(body);
  return key ? `${key}\n\n${body}` : body;
}

function ids(list: (Finding | number)[], prefix = 'F'): string {
  const sorted = list.map((f) => (typeof f === 'number' ? f : f.id)).sort((a, b) => a - b);
  const runs: string[] = [];
  for (let i = 0; i < sorted.length; i++) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
    if (j - i >= 2) {
      runs.push(`${prefix}${sorted[i]}–${prefix}${sorted[j]}`);
      i = j;
    } else {
      runs.push(`${prefix}${sorted[i]}`);
    }
  }
  return runs.join(', ');
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

// ── subcommands ────────────────────────────────────────────────────────────────────────────────

interface Step {
  handoff?: Handoff;
  // A tripped stop, which leads the agent section so a reader stopping early still meets it.
  lead: string[];
  lines: string[];
}

interface Result {
  user: string;
  agent: string[];
  // A block followed by more work ends its turn, where an agent relays a block reliably: the agent lines
  // wait for the Stop hook, which resumes the agent with them.
  handoff?: Handoff;
  // What the agent needs while it writes the message holding the block, so it never waits for the hook.
  beside?: string[];
}

function start(file: string, input: Json): Result {
  const level = choice(input, 'level', LEVELS, 'input') as Level;
  const target = text(input, 'target', 'input') as string;
  const autonomous = optionalTrue(input, 'autonomous', 'input');
  const fresh = optionalTrue(input, 'fresh', 'input');
  const noEdits = optionalTrue(input, 'no_edits', 'input') === true;
  prune();
  let previous: State | undefined;
  try {
    // A run at work may already be editing, so asking for no edits never continues one.
    previous = !fresh && !noEdits ? load(file) : undefined;
  } catch {
    // A missing or corrupt state, or one of the old shape, starts a fresh run.
  }
  if (previous && reviewedOnly(previous)) previous = undefined;
  if (previous?.stopped) {
    // A start over a stopped run continues it, IDs, ledgers and flag kept, stop counts fresh.
    resume(previous);
    Object.assign(previous, { level, target, due: true, handed: snapshot(file), autonomous: autonomous ?? previous.autonomous ?? false });
    save(file, previous);
    const open = openParked(previous);
    const agent = [
      `state: ${file}`,
      `continuing the stopped run from R${previous.rounds.length + 1}, its stop counts fresh${previous.autonomous ? ', --auto standing' : ''}`,
    ];
    if (open.length) agent.push(`still parked: ${ids(open)}`);
    return { user: '', agent: [...agent, 'next: run Scope, then a certifying pass', ...ledgerLines(previous)] };
  }
  if (previous && phaseOf(previous) !== 'green') {
    // A start over a run still at work or waiting on the user picks it up where it stands, since starting
    // over would discard its findings, IDs and ledgers; a stop tripped in it still waits for its round to end.
    return { user: '', agent: [`state: ${file}`, ...pickedUp(file, previous, autonomous)] };
  }
  fs.rmSync(sideStore(file), { recursive: true, force: true });
  const run: State = {
    level,
    target,
    phase: 'reviewing',
    findings: [],
    refuted: [],
    handed: snapshot(file),
    autonomous: autonomous === true,
    queue: [],
    rounds: [],
    epoch: 0,
    novel_rounds: [],
    record: [],
    stop: null,
    due: true,
    recertified: false,
    stopped: false,
    no_edits: noEdits,
  };
  save(file, run);
  return { user: '', agent: [`state: ${file}`, 'next: run Scope and the gate, then call report'] };
}

// The unfinished run's next step, recomputed from its state, since a step handed over before the --auto switch may no
// longer hold: the replies its parked findings wait on, else the one next() leads to.
function pickedUp(file: string, state: State, autonomous: true | undefined): string[] {
  // The switch comes first, so the phase reads the run as it now goes on.
  if (autonomous) goHandsOff(state);
  const phase = phaseOf(state);
  const lines = [
    `continuing this session's unfinished run (${phase}, ${plural(state.rounds.length, 'round')} reported, at ${state.level} over ${state.target}) rather than starting over; where the user asked for a new review, call start again with fresh: true`,
  ];
  // A stop tripped in a waiting run is owed its close, which next() hands back.
  if (phase === 'waiting' && !state.stop) {
    const open = openParked(state).filter((f) => !forArbiter(state, f));
    lines.push(`still parked: ${ids(open)}`, `next: hand answers the user's replies to ${ids(open)}, asking for them where the user gave none`);
  } else {
    const step = next(file, state, roundEnded(state), () => state.handed ?? snapshot(file));
    lines.unshift(...step.lead);
    lines.push(...step.lines);
  }
  save(file, state);
  return lines;
}

function resume(state: State): void {
  state.epoch++;
  state.novel_rounds = [];
  state.stop = null;
  state.stopped = false;
}

// The --auto switch hands the arbiter the parked questions of worth for the rest of the run, and lifts the one stop the
// flag never trips; a churn stop stands.
function goHandsOff(state: State): void {
  state.autonomous = true;
  if (state.stop?.condition === 'fourth_novel_round') state.stop = null;
}

// A review without edits past its report: it stays ended, whatever is recorded on it, until resume goes on with it.
function reviewedOnly(state: State): boolean {
  return state.no_edits && state.rounds.length > 0;
}

const STAYS_ENDED = 'recorded: the review stays ended; call resume once the user asks for the fixes';

// A reverted batch's other findings wait under the finding it parked as, so only that one is open.
function openParked(state: State): Finding[] {
  const members = new Set(state.findings.flatMap((f) => f.with ?? []));
  return state.findings.filter((f) => f.outcome === 'parked' && !members.has(f.id));
}

function report(file: string, input: Json): Result {
  const state = load(file);
  if (state.stopped) throw new InputError('the run stopped: answers or a new start continues it');
  if (reviewedOnly(state)) throw new InputError('the review ended without edits: call resume once the user asks for the fixes');
  const agent: string[] = [];
  let level = state.level;
  if (input.level !== undefined) {
    level = choice(input, 'level', LEVELS, 'input') as Level;
    if (input.delta_over === undefined && LEVELS.indexOf(level) < LEVELS.indexOf(state.level)) {
      throw new InputError(`input.level: a certifying pass runs at the invoked level, ${state.level}`);
    }
    if (LEVELS.indexOf(level) > LEVELS.indexOf(state.level)) {
      agent.push(`warning: a gate call runs at most at the invoked level, so this one counts as ${state.level}`);
      level = state.level;
    }
  }
  const unverified = level === 'inline';
  const arbiter = input.arbiter === undefined ? undefined : object(input.arbiter, 'input.arbiter');
  const judged = arbiter !== undefined;
  const rulings = arbiterRulings(arbiter ?? {});
  if (typeof input.spec !== 'boolean') throw new InputError('input.spec: expected true or false');

  const checks = checksOf(input);
  const deltaOver =
    input.delta_over !== undefined
      ? list(input, 'delta_over', 'input').map((raw, i) => findingId(state, raw, `input.delta_over[${i}]`).id)
      : null;
  // The diff a delta round is handed spans every fix since the last gate call, so the round covers them all.
  const unnamed = deltaOver ? pendingRecord(state).filter((f) => !deltaOver.includes(f.id)) : [];
  if (unnamed.length) throw new InputError(`input.delta_over: the round's diff holds ${ids(unnamed)} too: name every fix it covers`);

  const fresh: Finding[] = [];
  const refound: Finding[] = [];
  const reruled: Finding[] = [];
  let settledInline = 0;
  list(input, 'candidates', 'input').forEach((raw, i) => {
    const where = `input.candidates[${i}]`;
    const c = object(raw, where);
    const settled = c.settled_inline === true;
    if (settled) settledInline++;
    let verdict = choice(c, 'verdict', VERDICTS, where, false);
    if (!verdict && !unverified && !settled) {
      throw new InputError(`${where}.verdict: missing — a verified pass drops a candidate no verifier judged`);
    }
    const loc = location(c, where);
    const summary = text(c, 'summary', where) as string;
    if (verdict === 'refuted') {
      const reason = text(c, 'evidence', where) as string;
      state.refuted.push({ location: loc, summary, reason });
      return;
    }
    const { ruling, opinion } = rulingOf(c, rulings, where);
    // The arbiter's earlier decline of this finding, which the new ruling replaces under the finding's own ID.
    let declinedBefore: Finding | undefined;
    if (c.same_as !== undefined) {
      const earlier = findingId(state, c.same_as, `${where}.same_as`);
      if (arbiterSkipped(earlier)) {
        declinedBefore = earlier;
      } else if (ruling !== 'decline') {
        if (!refound.includes(earlier)) refound.push(earlier);
        return;
      }
      // Any other re-find the arbiter declines is not the finding back: it neither retries nor stops the run, and
      // is recorded as a declined finding of its own, so finders omit it from then on.
    }
    if (unverified) verdict = undefined;
    const category = choice(c, 'category', CATEGORIES, where) as string;
    const found: Finding = {
      id: 0,
      location: loc,
      also: list(c, 'also', where).map((a, j) => {
        if (typeof a !== 'string' || !a) throw new InputError(`${where}.also[${j}]: expected a location string`);
        return a;
      }),
      summary,
      failure_scenario: text(c, 'failure_scenario', where) as string,
      category,
      verdict: (verdict ?? (unverified ? null : 'confirmed')) as Finding['verdict'],
      evidence: text(c, 'evidence', where, false),
      ruling,
      opinion,
      options: options(c, where),
    };
    // The rest of it stands: a re-raise may name one site only, and an inline round gives no verdict.
    const finding = declinedBefore
      ? Object.assign(declinedBefore, {
          ruling,
          opinion,
          verdict: found.verdict ?? declinedBefore.verdict,
          options: found.options,
          outcome: undefined,
          reason: undefined,
        })
      : found;
    if (ruling === 'decline') {
      finding.outcome = 'skipped';
      finding.reason = declineLine(finding);
    } else if (state.autonomous && category === 'spec' && !finding.options) {
      throw new InputError(`${where}.options: under --auto a spec finding carries its routes as options, since the run takes the recommended one`);
    } else if (state.no_edits && category === 'spec' && !finding.options) {
      throw new InputError(`${where}.options: a review without edits shows a spec finding's two routes`);
    }
    const into = declinedBefore ? reruled : fresh;
    if (!into.includes(finding)) into.push(finding);
  });
  const own = arbiter ? arbiterFindings(state, arbiter, agent) : [];

  const kept = [...fresh, ...own];
  kept.forEach((f, i) => {
    f.id = state.findings.length + i + 1;
  });
  state.findings.push(...kept);
  agent.push(...warnings(kept));

  const ruled = [...fresh, ...reruled];
  const declined = ruled.filter((f) => f.ruling === 'decline');
  const unjudged = ruled.filter((f) => !f.ruling);
  const tree = snapshot(file);
  const moved = tree !== (state.handed ?? state.base);
  const flag = (result: Result): Result =>
    moved ? { ...result, user: `${MOVED}\n\n${result.user}`, beside: [MOVED_AGENT] } : result;
  // The gate call in flight is reported, so its tree is where the next delta round's diff starts; a round over
  // nothing reviewed no tree, and leaves that start where it was.
  if (state.handed && deltaOver?.length !== 0) state.base = state.handed;
  state.handed = undefined;
  const round: Round = {
    n: state.rounds.length + 1,
    delta_over: deltaOver,
    level,
    found: ruled.length + refound.length + own.length,
    new: kept.length,
    declined: declined.length,
    judged,
    recertify: false,
    unjudged: unjudged.map((f) => f.id),
    ...checks,
    trajectory: arbiter ? text(arbiter, 'trajectory', 'input.arbiter', false) : undefined,
    settled_inline: settledInline,
    spec: input.spec as boolean,
  };
  if (arbiter?.recertify !== undefined && typeof arbiter.recertify !== 'boolean') {
    throw new InputError('input.arbiter.recertify: expected true or false');
  }
  return flag(loopRound(file, state, tree, round, fresh, own, refound, reruled, agent, arbiter?.recertify === true));
}

// A spec finding's route is the user's to pick, so it parks; under --auto the run takes the recommended one, and
// the advice names it wherever the finding carries its routes.
function routeAdvice(state: State, spec: Finding[]): string[] {
  const taken = spec.filter((f) => state.autonomous && f.options);
  const parked = spec.filter((f) => !taken.includes(f));
  const out: string[] = [];
  if (taken.length) {
    const routes = taken.map((f) => {
      const i = (f.options as Option[]).findIndex((o) => o.recommended);
      return `F${f.id} (${letter(i)}: ${(f.options as Option[])[i].choice.replace(/\.$/, '')})`;
    });
    out.push(`next: take the recommended route of ${routes.join(', ')}, as SKILL.md's Hands off says`);
  }
  if (parked.length) out.push(`next: park ${ids(parked)} with the two routes as options, since the user picks the route`);
  return out;
}

function arbiterFindings(state: State, arbiter: Json, agent: string[]): Finding[] {
  const answered = new Set(state.findings.filter((f) => f.against).map((f) => f.against));
  return list(arbiter, 'findings', 'input.arbiter').flatMap((raw, i) => {
    const where = `input.arbiter.findings[${i}]`;
    const o = object(raw, where);
    const fix = findingId(state, o.against, `${where}.against`);
    if (!changed(fix)) throw new InputError(`${where}.against: F${fix.id} has no applied fix to answer`);
    const action = choice(o, 'action', ACTIONS, where) as string;
    // A route is the user's pick, so the arbiter weighs what its edit costs and leaves the route standing.
    if (fix.outcome === 'routed' && action === 'back out') {
      throw new InputError(`${where}.action: F${fix.id} took the route the user picked, so it can be shrunk, never backed out`);
    }
    const summary = text(o, 'summary', where) as string;
    const change = text(o, 'change', where) as string;
    // The arbiter gets one finding per applied fix over the whole run.
    if (answered.has(fix.id)) {
      agent.push(`not queued: the arbiter already answered F${fix.id}'s fix`);
      return [];
    }
    answered.add(fix.id);
    const own: Finding = {
      id: 0,
      location: fix.location,
      also: [],
      summary,
      failure_scenario: change,
      category: fix.category,
      verdict: 'confirmed',
      against: fix.id,
      action,
    };
    return [own];
  });
}

function loopRound(
  file: string,
  state: State,
  tree: string,
  round: Round,
  fresh: Finding[],
  own: Finding[],
  refound: Finding[],
  reruled: Finding[],
  agent: string[],
  asked: boolean,
): Result {
  const certifying = round.delta_over === null;
  const stood: Finding[] = [];
  const retry: Finding[] = [];
  for (const f of refound) {
    // Queued, parked, skipped and routed findings are not new; a returning outcome is retried once.
    if (f.outcome !== 'fixed' && f.outcome !== 'no_change_needed') continue;
    if (certifying && f.outcome === 'fixed') {
      stood.push(f);
    } else {
      if (f.retried) f.came_back = true;
      else f.retried = true;
      retry.push(f);
    }
    f.outcome = undefined;
  }
  if (stood.length) state.stop = { condition: 'fix_not_taking', tripped: ids(stood) };
  const queued = [...fresh.filter((f) => f.ruling !== 'decline'), ...own];
  const revived = reruled.filter((f) => f.ruling !== 'decline');
  state.queue.push(...[...queued, ...revived, ...retry].map((f) => f.id));
  state.queue.unshift(...stood.map((f) => f.id));

  // fourth_novel_round counts gate calls past the run's first that left, after declines, a finding none before had;
  // under --auto the user asked for green however many rounds it takes, so the count never stops the run.
  if (round.n > 1 && queued.length) {
    state.novel_rounds.push(round.n);
    if (state.novel_rounds.length >= 4 && !state.stop && !state.autonomous) {
      state.stop = { condition: 'fourth_novel_round', tripped: ids(state.novel_rounds, 'R') };
    }
  }
  if (certifying) state.due = false;
  // The arbiter may ask for one more certifying pass where delta rounds cannot vouch for the whole; the run grants one.
  if (asked && state.recertified) agent.push("not granted: the arbiter's one extra certifying pass is spent");
  if (asked && !state.recertified) state.due = state.recertified = round.recertify = true;
  state.record = [];
  state.rounds.push(round);
  // One that kept nothing has nothing to hold back, so it ends as any other run.
  if (!state.queue.length) state.no_edits = false;
  if (reviewedOnly(state)) {
    save(file, state);
    const ended = 'ended: the review stops here without edits; end your message on the block, with no flow pointer';
    return { user: reviewedBlock(state, round, [...queued, ...revived]), agent: [...agent, ended] };
  }
  const step = next(file, state, !certifying, () => tree);
  save(file, state);

  const back = retry.filter((f) => !f.came_back);
  if (back.length) agent.push(`retry: ${ids(back)} came back after ${back.length === 1 ? 'its' : 'their'} outcome, queued for one retry`);
  // The block rows only what the run acts on; its declines are a header count.
  return { user: roundBlock(round, [...queued, ...revived]), agent: [...step.lead, ...agent, ...step.lines], handoff: step.handoff };
}

// How the checks stand, in the words a round's header, the verdict line and a stop's closing share.
function checksText({ checks, failing, accepted }: Checks): string {
  if (checks === 'none') return 'no checks';
  if (checks === 'red') return 'checks red';
  if (failing) return `${plural(failing, 'check')} failing as before the run${accepted ? `, ${accepted} more accepted` : ''}`;
  return accepted ? `${plural(accepted, 'check')} failing, accepted` : 'checks pass';
}

// The block a review without edits ends on: its round, its count, and the declines a closing would list.
function reviewedBlock(state: State, round: Round, rows: Finding[]): string {
  const line = `\`REVIEWED: ${plural(rows.length, 'finding')}, nothing edited\` · say "fix them" to go on`;
  const declines = state.findings.filter(listedDecline).map((f) => outcomeRow(state, f));
  return withLegend([roundBlock(round, rows, true), line, declines.join('\n')].filter(Boolean).join('\n\n'));
}

// A spec finding's routes are asked when it parks; a review without edits shows them now, for the user's reply.
function roundBlock(round: Round, rows: Finding[], routes = false): string {
  const scope = round.delta_over ? `🔬 delta over ${ids(round.delta_over) || 'nothing'}` : '🔎 certifying';
  const parts = [`**R${round.n}** ${scope}`, round.level, `${round.found} found`, `${round.new} new`];
  if (round.judged) parts.push(`⚖️ ${round.declined} declined`);
  if (round.recertify) parts.push('⚖️ asks a certifying pass');
  parts.push(checksText(round));
  if (round.unjudged.length) parts.push(`⚖️ unjudged: ${ids(round.unjudged)}`);
  let head = parts.join(' · ');
  if (round.trajectory) head += `\n\n⚖️ *“${round.trajectory}”*`;
  return [head, rows.map((f) => reportRow(f, routes)).join('\n')].filter(Boolean).join('\n\n');
}

// The loop's order, which SKILL.md leaves to these lines: certify the whole target once, apply the next batch, run a
// delta round over what it fixed, and close once nothing is left of either; a stop ends the run once its round ends.
// A gate call handed over reviews the tree `tree` yields, the caller's snapshot, taken only where a gate call comes
// next, and a delta round the diff that leads to it from the tree the last gate call reviewed, so consecutive diffs
// join end to end and every edit falls inside one.
function next(file: string, state: State, roundEnd: boolean, tree: () => string): Step {
  const record = pendingRecord(state);
  // The novelty stop bounds a run that keeps finding work: one whose round ends with nothing left has converged,
  // and the stop lapses, which the caller saves.
  const novelty = state.stop?.condition === 'fourth_novel_round';
  if (novelty && roundEnd && !blocked(state)) state.stop = null;
  const stop = state.stop && `${state.stop.condition} — ${state.stop.tripped}`;
  if (stop && (roundEnd || state.stop?.condition === 'fix_not_taking')) {
    const bare = state.queue.filter((id) => !byId(state, id).options);
    const standing = bare.length ? ` with \`standing\` options for ${ids(bare)}` : '';
    return { handoff: 'close', lead: [`next: call close${standing}; the run stops on ${stop}`], lines: [] };
  }
  const out: string[] = [];
  // A red the last gate call reported is settled first, lest the next batch take the blame for it.
  const red = !record.length && state.rounds.at(-1)?.checks === 'red';
  if (red) out.push('next: settle the red checks as SKILL.md says');
  const worth = unruledWorth(state);
  let handoff: Handoff | undefined;
  if (record.length) {
    handoff = 'round';
    state.handed = tree();
    // Each ID's locations ride with it, so a session whose context lost the round blocks can still tag a re-find.
    const where = record.map((f) => `F${f.id} ${sites(f, ' + ')}`).join(', ');
    const over = `call report with delta_over ${JSON.stringify(record.map((f) => `F${f.id}`))} (${where})`;
    out.push(
      'next: run the checks, settling a red batch as SKILL.md says and then calling outcomes over any edit repaired or backed out, which hands the round a fresh diff',
      // A batch whose edits no snapshot sees, an ignored file's say, would be handed a diff that prints nothing.
      state.base === state.handed
        ? `then: the batch changed nothing the tree shows; ${over} and no candidates`
        : `then: a delta round over \`${diffCommand(file, state.base, state.handed)}\` at ${state.level === 'inline' ? 'inline' : `the level it earns, inline to at most ${state.level}`}; ${over} and that level and, where it kept a finding, the arbiter's reply`,
    );
  } else if (state.queue.length) {
    handoff = 'fix';
    out.push(...batchAdvice(state));
  } else if (!stop && !blocked(state)) {
    // close needs no `standing` here, so nothing is handed over: the agent calls it in the same turn. A question of worth
    // the arbiter has yet to rule rides a gate call's message; with none due, it goes in a message of its own.
    out.push(
      worth.length
        ? `next: put ${ids(worth)} to the arbiter for its choices in a message of their own, as ARBITER.md says, then record them through answers`
        : 'next: call close',
    );
  } else if (red && !state.due) {
    // An edit made in settling the red joins the record through outcomes; a red settled without one needs only a
    // round to record that it is gone, its report compared with the tree as it stands here.
    state.handed = tree();
    out.push(
      'then: call outcomes over any edit repaired or backed out in settling it; where none was, rerun the checks and call report with delta_over [] and no candidates',
    );
  } else {
    handoff = 'round';
    state.handed = tree();
    // A pass after a round may re-find a fixed finding, which only a same_as tag lets the run catch.
    const tag = state.rounds.length ? ", tagging a re-find `same_as` from `ledger` with `same_as: true` where you no longer hold the run's findings" : '';
    out.push(`next: a certifying pass over the whole target at ${state.level}, then call report${tag}`);
  }
  // The ledger rides with every suggested gate call, a red one's included.
  const gateCall = handoff === 'round';
  if (red) handoff = 'fix';
  if (handoff === 'round' && worth.length) {
    const [it, its] = worth.length === 1 ? ['it', 'its'] : ['them', 'their'];
    out.push(`arbiter: ${ids(worth)} await${worth.length === 1 ? 's' : ''} ${its} choice; send ${it} with the gate call's message, where it sends one, and record ${it} through answers`);
  }
  // The ledger can run to tens of kilobytes, so it closes the section, below every line the agent acts on.
  if (gateCall) out.push(...ledgerLines(state));
  const lead = stop ? [`stop: ${stop}; call close once this round ends${novelty ? ' if work is still standing then' : ''}`] : [];
  return { handoff, lead, lines: out };
}

// A stop a certifying pass tripped waits for that pass's batch, as the line its report printed says.
function roundEnded(state: State): boolean {
  const batch = state.stop?.condition === 'fourth_novel_round' && !state.rounds.at(-1)?.delta_over && state.queue.length;
  return !pendingRecord(state).length && !batch;
}

// What still keeps the run from GREEN or WAITING, which both rest on nothing being left to fix or re-review.
function blocked(state: State): string | undefined {
  const unreviewed = pendingRecord(state);
  if (state.queue.length) return `${ids(state.queue)} still queued`;
  if (unreviewed.length) return `${ids(unreviewed)} fixed but not yet re-reviewed`;
  if (state.due) return 'a certifying pass is due';
  if (state.rounds.at(-1)?.checks === 'red') return 'the checks are red';
}

// The run's phase after a call, in next()'s order: it re-reviews its fixes, applies its queue, settles a red,
// certifies, has the arbiter rule its questions of worth under --auto, then waits on what it parked.
function phaseOf(state: State): Phase {
  const waiting = openParked(state).some((f) => !forArbiter(state, f));
  if (state.stopped) return 'stopped';
  if (reviewedOnly(state)) return 'done';
  if (pendingRecord(state).length) return 'reviewing';
  if (state.queue.length || state.rounds.at(-1)?.checks === 'red') return 'fixing';
  if (state.due || unruledWorth(state).length) return 'reviewing';
  return waiting ? 'waiting' : 'green';
}

// A routed finding's route may have changed the code, so it counts with the fixes wherever an edit does.
function changed(f: Finding): boolean {
  return f.outcome === 'fixed' || f.outcome === 'routed';
}

// A backed-out or reverted edit loses its outcome, so settling a red batch leaves the rest of its record.
function pendingRecord(state: State): Finding[] {
  return state.record.map((id) => byId(state, id)).filter(changed);
}

function batchAdvice(state: State): string[] {
  const batch = state.queue.slice(0, CAPS[state.level]).map((id) => byId(state, id));
  const routes = batch.filter(
    (f) => f.category === 'spec' && f.answered_epoch === undefined && !f.against && !f.came_back,
  );
  const back = batch.filter((f) => f.came_back);
  const apply = batch.filter((f) => !routes.includes(f) && !back.includes(f));
  const out: string[] = [];
  if (apply.length) out.push(`next: apply ${ids(apply)}`);
  out.push(...routeAdvice(state, routes));
  if (back.length) out.push(`next: park ${ids(back)}, since it came back after its retry`);
  out.push(`then: call outcomes over ${ids(batch)}`);
  return out;
}

// A finding the arbiter declined and nothing has overruled since.
function arbiterSkipped(f: Finding): boolean {
  return f.outcome === 'skipped' && f.ruling === 'decline';
}

// The declines a closing rows beside the count: a confirmed defect left standing is the user's to know of.
function listedDecline(f: Finding): boolean {
  return arbiterSkipped(f) && f.verdict === 'confirmed' && !QUALITY.includes(f.category);
}

function landedUnproven(f: Finding): boolean {
  return f.outcome === 'fixed' && f.unproven === true;
}

// The disposition ledger's standing entries: what the run settled without a change to the tree.
function standing(f: Finding): boolean {
  return f.outcome === 'skipped' || f.outcome === 'routed';
}

// The finder-brief block: what a finder omits, so a skipped or refuted candidate is not raised again.
function ledgerLines(state: State): string[] {
  const gist = (reason: string | undefined) => {
    const chars = [...(reason ?? '')];
    return chars.length > LEDGER_REASON ? `${chars.slice(0, LEDGER_REASON).join('').trimEnd()}…` : chars.join('');
  };
  const entries = [
    ...state.findings.filter(standing).map((f) => {
      const reason = f.outcome === 'routed' ? `routed: route ${f.route}, ${gist(f.reason)}` : `skipped: ${gist(f.reason)}`;
      return `- F${f.id} ${sites(f)}: ${f.summary} — ${reason}`;
    }),
    ...state.refuted.map((r) => `- \`${r.location}\`: ${r.summary} — refuted: ${gist(r.reason)}`),
  ];
  if (!entries.length) return [];
  return [
    'ledger, for every finder brief:',
    'Omit a candidate matching an entry below — same defect at the same location for the same reason; a different mechanism at a listed location, or a declined or refuted entry whose reason the tree no longer bears out, is new.',
    ...entries,
  ];
}

function outcomes(file: string, input: Json): Result {
  const state = load(file);
  const batch: Finding[] = [];
  list(input, 'outcomes', 'input').forEach((raw, i) => {
    const where = `input.outcomes[${i}]`;
    const o = object(raw, where);
    const f = findingId(state, o.id, `${where}.id`);
    const outcome = choice(o, 'outcome', OUTCOMES, where) as string;
    const declinedSkip = outcome === 'skipped' && f.ruling === 'decline';
    const reason = text(o, 'reason', where, (outcome === 'skipped' && !declinedSkip) || outcome === 'routed');
    if (f.with && outcome !== 'parked') {
      // A reverted batch's item settled another way hands the rest of its batch, still parked, back to the queue.
      for (const m of f.with.map((id) => byId(state, id)).filter((m) => m.outcome === 'parked')) {
        m.outcome = undefined;
        state.queue.push(m.id);
      }
      f.with = undefined;
    }
    f.outcome = outcome;
    f.reason = declinedSkip && !reason ? declineLine(f) : reason;
    f.route = outcome === 'routed' ? text(o, 'route', where) : undefined;
    f.revision = outcome === 'routed' ? text(o, 'revision', where, false) : undefined;
    f.kind = undefined;
    // An overruled decline is the user's finding from here on, whatever becomes of it.
    if (outcome !== 'skipped' && f.ruling === 'decline') f.ruling = undefined;
    f.unproven = optionalTrue(o, 'unproven', where);
    if (f.unproven) {
      if (outcome !== 'fixed') throw new InputError(`${where}.unproven: marks a fixed outcome only`);
      f.tried = text(o, 'tried', where, false) ?? f.tried;
      if (!f.tried) throw new InputError(`${where}.tried: say what blocked the case of an unproven fix`);
    }
    if (outcome === 'parked') {
      f.evidence = text(o, 'evidence', where, false) ?? f.evidence;
      f.tried = text(o, 'tried', where, false);
      f.tried_yours = o.tried_yours === true;
      f.options = options(o, where) ?? f.options;
      if (!f.options) throw new InputError(`${where}.options: a parked finding needs its options`);
      f.kind = choice(o, 'kind', KINDS, where, false) as Finding['kind'];
      if (!f.kind) {
        throw new InputError(`${where}.kind: a parked finding is worth, a question of whether its fix is worth it, or user, what only the user can settle`);
      }
      f.came_back = undefined;
      if (o.with !== undefined) {
        f.with = list(o, 'with', where).map((raw, j) => {
          const id = findingId(state, raw, `${where}.with[${j}]`).id;
          if (id === f.id) throw new InputError(`${where}.with[${j}]: F${id} is the finding the batch parks under`);
          return id;
        });
        if (!f.tried) throw new InputError(`${where}.tried: say what the reverted batch tried`);
        for (const id of f.with) Object.assign(byId(state, id), { outcome: 'parked', kind: f.kind });
      }
      // asked_twice: a finding about to be asked again after its answer, a reverted batch counting as its item. A
      // question of worth the arbiter meets for the first time is not one, whoever settled the finding's route before.
      const again = [f.id, ...(f.with ?? [])].filter((id) => {
        const { answered_epoch, answered_by } = byId(state, id);
        return answered_epoch === state.epoch && !(answered_by === 'user' && forArbiter(state, f));
      });
      // A pending novelty stop may lapse, so it gives way to this one.
      const free = !state.stop || state.stop.condition === 'fourth_novel_round';
      if (again.length && free) state.stop = { condition: 'asked_twice', tripped: ids(again) };
    }
    if (outcome === 'fixed' && f.action === 'back out') {
      // A back-out turns the finding whose fix it removed to skipped, with the arbiter's reason.
      const answered = byId(state, f.against as number);
      Object.assign(answered, { outcome: 'skipped', reason: `⚖️ backed out by F${f.id}: ${f.summary}` });
      if (!batch.includes(answered)) batch.push(answered);
    }
    if (!batch.includes(f)) batch.push(f);
  });
  if (!batch.length) throw new InputError('input.outcomes: give at least one outcome');
  const record = batch.filter(changed);
  const gone = new Set(batch.flatMap((f) => [f.id, ...(f.with ?? [])]));
  state.queue = state.queue.filter((id) => !gone.has(id));
  state.record = [...new Set([...state.record, ...record.map((f) => f.id)])];
  const step = !state.stopped && !reviewedOnly(state) ? next(file, state, roundEnded(state), () => snapshot(file)) : undefined;
  save(file, state);

  const user = batch.sort((a, b) => a.id - b.id).map((f) => outcomeRow(state, f)).join('\n');
  const agent: string[] = [];
  const parked = batch.filter((f) => f.outcome === 'parked');
  const worth = parked.filter((f) => forArbiter(state, f));
  const theirs = parked.filter((f) => !worth.includes(f));
  if (worth.length) agent.push(`parked for the arbiter: ${ids(worth)}`);
  if (theirs.length) agent.push(`parked: ${ids(theirs)}; keep working, and fold the user's answers in through answers at a round boundary`);
  if (reviewedOnly(state)) return { user, agent: [...agent, STAYS_ENDED] };
  // A fix after a STOP is re-reviewed only where the user continues the run, never by waking the agent into a round.
  if (!step) return { user, agent: [...agent, 'next: the run stopped; answers or a new start continues it'] };
  return { user, agent: [...step.lead, ...agent, ...step.lines], handoff: step.handoff };
}

function held(file: string): Result {
  const state = load(file);
  const found = state.findings.filter(arbiterSkipped);
  if (!found.length) return { user: 'Nothing was declined.', agent: [] };
  const rows = found.map((f) => reportRow(f));
  return { user: withLegend(rows.join('\n')), agent: [] };
}

function answers(file: string, input: Json): Result {
  const state = load(file);
  const autonomous = optionalTrue(input, 'autonomous', 'input');
  const replies = list(input, 'answers', 'input');
  if (!replies.length && !autonomous) throw new InputError('input.answers: give at least one answer');
  // Answering after a STOP continues the run with fresh stop counts; after WAITING it resumes with its counts.
  if (state.stopped) resume(state);
  if (autonomous) goHandsOff(state);
  replies.forEach((raw, i) => {
    const where = `input.answers[${i}]`;
    const o = object(raw, where);
    const f = findingId(state, o.id, `${where}.id`);
    if (arbiterSkipped(f)) {
      throw new InputError(`${where}.id: F${f.id} was declined by the arbiter: to overrule it, apply the fix and call outcomes`);
    }
    // A review without edits parks nothing, so a reply to it answers a finding still queued.
    const isQueued = reviewedOnly(state) && state.queue.includes(f.id);
    if (!openParked(state).includes(f) && !isQueued) {
      throw new InputError(`${where}.id: F${f.id} is not waiting on an answer`);
    }
    const action = choice(o, 'action', ['queue', 'skip'], where) as string;
    const reason = text(o, 'reason', where, action === 'skip');
    const answered_by = forArbiter(state, f) ? 'arbiter' : 'user';
    for (const m of [f, ...(f.with ?? []).map((id) => byId(state, id))]) {
      Object.assign(m, { answered_epoch: state.epoch, answered_by });
      if (action === 'queue') {
        Object.assign(m, { outcome: undefined, reason: undefined });
        if (!isQueued) state.queue.push(m.id);
      } else {
        Object.assign(m, { outcome: 'skipped', reason });
        state.queue = state.queue.filter((id) => id !== m.id);
      }
    }
    f.with = undefined;
  });
  if (reviewedOnly(state)) {
    save(file, state);
    return { user: '', agent: [STAYS_ENDED] };
  }
  // A gate call already in flight keeps the tree it was handed, so an edit made since still shows at its report.
  const step = next(file, state, roundEnded(state), () => state.handed ?? snapshot(file));
  save(file, state);
  return { user: '', agent: [...step.lead, ...step.lines] };
}

function close(file: string, input: Json): Result {
  const state = load(file);
  // A red parked or accepted since the last report is in none, so the call may say how the checks now stand.
  const stated = ['checks', 'failing', 'accepted'].some((key) => input[key] !== undefined);
  const checks = stated ? checksOf(input) : (state.rounds.at(-1) as Checks);
  let line: string;
  let pointer: string;
  if (state.stop) {
    // The findings still queued stand with the parked ones, each with its options.
    const given = new Map<number, Option[] | undefined>();
    list(input, 'standing', 'input').forEach((raw, i) => {
      const where = `input.standing[${i}]`;
      const o = object(raw, where);
      given.set(findingId(state, o.id, `${where}.id`).id, options(o, where));
    });
    const missing = state.queue.filter((id) => !given.get(id) && !byId(state, id).options);
    if (missing.length) throw new InputError(`input.standing: give options for ${ids(missing)}, still queued`);
    for (const id of state.queue) {
      const f = byId(state, id);
      Object.assign(f, { outcome: 'parked', kind: 'user', options: given.get(id) ?? f.options, came_back: undefined });
    }
    state.queue = [];
    line = `STOP: ${state.stop.condition} — ${state.stop.tripped}`;
    pointer = `pointer: /ca-review${state.autonomous ? ' --auto' : ''} (user-invoked) once the standing findings are settled, since nothing has reviewed the fixes since; answers or a new start continues this run with fresh stop counts`;
    state.stopped = true;
  } else {
    const worth = unruledWorth(state);
    const why = blocked(state) ?? (worth.length ? `${ids(worth)} await${worth.length === 1 ? 's' : ''} the arbiter's choice` : undefined);
    if (why) throw new InputError(`no ending reached: ${why}`);
    state.no_edits = false;
    const open = openParked(state);
    if (checks.checks === 'red' && !open.length) throw new InputError('input.checks: red, with nothing parked: settle it or park it for the user');
    const said = checks.checks === 'none' ? 'the project has no checks' : checksText(checks);
    line = `${open.length ? 'WAITING' : 'GREEN'}: nothing left to fix or re-review, ${said}`;
    if (open.length) line += `; ${open.length} parked — ${ids(open)}`;
    pointer = open.length
      ? `pointer: none until the user answers ${ids(open)}; answers resumes this run`
      : 'pointer: /ca-commit (user-invoked), since every fix was re-reviewed';
  }
  save(file, state);
  return { user: closingReport(state, line, checks), agent: [pointer] };
}

// The routed findings whose route annotated the spec, each with what the annotation recorded.
function revisions(state: State): Finding[] {
  return state.findings.filter((f) => f.outcome === 'routed' && f.revision).sort((a, b) => a.id - b.id);
}

function closingReport(state: State, line: string, checks: Checks): string {
  const rounds = state.rounds;
  // GREEN and WAITING state the checks on their own line; a stop's verdict says nothing of them.
  const qualifier = state.stopped ? [checksText(checks)] : [];
  const unverified = rounds.filter((r) => r.level === 'inline').map((r) => r.n);
  if (unverified.length) {
    qualifier.push(unverified.length === rounds.length ? 'every pass ran unverified' : `${ids(unverified, 'R')} ran unverified`);
  }
  const declined = state.findings.filter(arbiterSkipped);
  const listed = declined.filter(listedDecline).length;
  if (listed) {
    qualifier.push(`⚖️ ${declined.length} declined, ${listed} listed${listed < declined.length ? ' (ask for the rest)' : ''}`);
  } else if (declined.length) {
    qualifier.push(`⚖️ ${declined.length} declined (ask for ${declined.length === 1 ? 'it' : 'them'})`);
  }
  const unjudged = rounds.filter((r) => r.unjudged.length).map((r) => r.n);
  if (unjudged.length) qualifier.push(`⚖️ ${ids(unjudged, 'R')} ran unjudged`);

  // The arbiter's own findings never count, as in the fixes below.
  for (const name of ['correctness', 'spec']) {
    const left = state.findings.filter((f) => f.outcome === 'skipped' && !arbiterSkipped(f) && classOf(f) === name && !f.against);
    if (left.length) qualifier.push(`${plural(left.length, `${name} finding`)} left unfixed: ${ids(left)}`);
  }
  const unproven = state.findings.filter((f) => landedUnproven(f) && !f.against);
  if (unproven.length) qualifier.push(`${unproven.length} ${unproven.length === 1 ? 'fix' : 'fixes'} unproven: ${ids(unproven)}`);

  const certifying = rounds.filter((r) => !r.delta_over).length;
  const fixed = state.findings.filter((f) => f.outcome === 'fixed' && !f.against);
  const classes = classCounts(fixed);
  const settled = rounds.reduce((sum, r) => sum + r.settled_inline, 0);
  const ledger = [
    `🧾 ${certifying} certifying ${certifying === 1 ? 'pass' : 'passes'}, ${plural(rounds.length - certifying, 'delta round')}`,
    classes ? `fixed ${classes}` : 'nothing fixed',
    settled ? `${settled} settled inline` : '',
    rounds.some((r) => r.spec) ? '' : 'no spec available',
  ].filter(Boolean);
  const qualified = qualifier.join(' · ');
  const head = [`\`${line}\``, qualified.charAt(0).toUpperCase() + qualified.slice(1), ledger.join(' · ')].filter(Boolean).join('\\\n');

  const settledRows = state.findings
    .filter((f) => landedUnproven(f) || (standing(f) && (!arbiterSkipped(f) || listedDecline(f))))
    .map((f) => outcomeRow(state, f))
    .join('\n');
  const open = openParked(state).sort((a, b) => a.id - b.id);
  const example = open.map((f) => `F${f.id}: ${letter((f.options ?? []).findIndex((o) => o.recommended))}`);
  const waiting = open.length
    ? `⏸️ **Waiting on you** (answer as ${example.join(', ')})\n\n${open.map((f) => outcomeRow(state, f)).join('\n')}`
    : '';
  const revised = revisions(state);
  const compound = revised.length
    ? `📝 **/ca-compound material** — the spec revisions this run annotated\n\n${revised.map((f) => `- **F${f.id}** \`${f.location}\`: ${f.revision}`).join('\n')}`
    : '';
  const key = legend([qualified, settledRows, waiting].join('\n'));
  return [head, key, settledRows, waiting, compound].filter(Boolean).join('\n\n');
}

function ledger(file: string, input: Json): Result {
  const state = load(file);
  if (optionalTrue(input, 'same_as', 'input')) {
    // What the finder-brief block leaves out, which a context summary loses and a re-find is tagged against.
    const held = state.findings.filter((f) => !standing(f));
    if (!held.length) return { user: '', agent: ['ledger: the run holds no other findings yet'] };
    const status = (f: Finding) => f.outcome ?? (state.queue.includes(f.id) ? 'queued' : 'open');
    return {
      user: '',
      agent: [
        "the run's other findings, for your same_as tags and never for a finder brief:",
        ...held.map((f) => `- F${f.id} ${sites(f)}: ${f.summary} — ${status(f)}`),
      ],
    };
  }
  const lines = ledgerLines(state);
  return { user: '', agent: lines.length ? lines : ['ledger: empty, nothing skipped or refuted yet'] };
}

function warnings(findings: Finding[]): string[] {
  const out: string[] = [];
  // The limits are the finders'; an arbiter's own finding carries its change where a scenario would sit.
  for (const f of findings.filter((f) => !f.against)) {
    for (const [key, limit] of Object.entries(LIMITS)) {
      const length = [...(f[key as keyof typeof LIMITS] as string)].length;
      if (length > limit) out.push(`warning: F${f.id} ${key} runs ${length} characters, over the ${limit} limit`);
    }
  }
  return out;
}

// ── main ───────────────────────────────────────────────────────────────────────────────────────

function readInput(optional = false): Json {
  let raw = '';
  try {
    raw = fs.readFileSync(0, 'utf8');
  } catch (error) {
    // A call that takes no input may get a stdin nothing writes to, which reads as EAGAIN.
    if ((error as { code?: string }).code !== 'EAGAIN') throw error;
  }
  if (!raw.trim()) {
    if (optional) return {};
    throw new InputError('stdin: no JSON read; where a pipe delivered it, redirect it from a file outside the repository');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new InputError(`stdin: malformed JSON (${(error as Error).message})`);
  }
  return object(parsed, 'input');
}

const PASTE = 'paste: everything above the delimiter into your message, unaltered';

function emit(user: string, agent: string[], paste = PASTE): void {
  const top = user ? `${user}\n\n` : '';
  // The cue sits where the agent reads on, since the next lines pull it past the block it owes the user.
  const lines = user ? [paste, ...agent] : agent;
  process.stdout.write(`${top}${DELIMITER}\n${lines.join('\n')}${lines.length ? '\n' : ''}`);
}

// An agent holds a block back until its turn ends, so a block followed by more work is the turn's last act,
// its agent lines left for the Stop hook to resume the agent with; a later call supersedes one never collected.
// Only Claude Code runs the skill's Stop hooks, so elsewhere the block and its step stay in one output, and a
// step that edits waits for the block to be sent.
function handOver(file: string, result: Result): void {
  for (const kind of HANDOFFS) fs.rmSync(handoffPath(file, kind), { force: true });
  const beside = result.beside ?? [];
  if (result.handoff && process.env.CLAUDE_CODE_SESSION_ID) {
    fs.writeFileSync(handoffPath(file, result.handoff), `${result.agent.join('\n')}\n`, { mode: 0o600 });
    return emit(result.user, beside, `${PASTE}, then end your turn: the gate resumes you with the next step`);
  }
  const paste =
    result.handoff === 'fix'
      ? 'paste: everything above the delimiter into a message of its own, unaltered, and send it before the first edit'
      : PASTE;
  emit(result.user, [...beside, ...result.agent], paste);
}

// The agent's own call, where the user resumed the run in place of the Stop hook, or asked for the fixes of a review
// without edits, which goes on from there as any other run.
function resumed(file: string): Result {
  const state = load(file);
  if (reviewedOnly(state)) {
    state.no_edits = false;
    const step = next(file, state, roundEnded(state), () => snapshot(file));
    save(file, state);
    return { user: '', agent: [...step.lead, ...step.lines] };
  }
  return { user: '', agent: collect(file) ?? ['nothing handed over: no step is pending'] };
}

// The step a call handed over and no Stop hook delivered, removed as it is read.
function collect(file: string): string[] | undefined {
  for (const kind of HANDOFFS) {
    const pending = handoffPath(file, kind);
    if (!fs.existsSync(pending)) continue;
    const lines = fs.readFileSync(pending, 'utf8').trimEnd().split('\n');
    fs.rmSync(pending);
    return lines;
  }
}

// A hand-off is collected at the turn end that follows its call within seconds; one older than this was
// left by a turn that never ended normally, and waking the agent into it later would resume a stale run, so
// it waits for the agent's own resume or the next call.
const HANDOFF_TTL_MS = 10 * 60 * 1000;

// The Stop hook's call, at every turn end of a session that ran the skill: exit 2 wakes the agent with
// stderr as its next step, and nothing else may exit 2, so a hand-off wakes the agent at most once.
// The hook's own input names the session, since a hook's environment may not.
function resumeHook(kind: string): void {
  try {
    if (!HANDOFFS.includes(kind)) throw new Error(`unknown hand-off "${kind}": give ${HANDOFFS.join(', ')}`);
    const input = JSON.parse(fs.readFileSync(0, 'utf8')) as Json;
    // Most turn ends hand nothing over, so they stop here, before git runs; no state directory, no run. The run
    // may sit in either directory, since the hook may not share the call's sandbox.
    const dir = stateDirs().find((candidate) => {
      try {
        return fs.readdirSync(candidate).some((name) => name.endsWith(`.${kind}.pending`));
      } catch {
        return false;
      }
    });
    if (!dir) return;
    if (typeof input.cwd === 'string') process.chdir(input.cwd);
    const sessions = [...new Set([envSession(), input.session_id].filter((s) => typeof s === 'string' && s))];
    for (const session of sessions.length ? (sessions as string[]) : [undefined]) {
      const file = statePath(session, dir);
      const pending = handoffPath(file, kind);
      if (!fs.existsSync(pending)) continue;
      if (isOldShape(JSON.parse(fs.readFileSync(file, 'utf8')))) return;
      if (Date.now() - fs.statSync(pending).mtimeMs >= HANDOFF_TTL_MS) return;
      const step = fs.readFileSync(pending, 'utf8');
      fs.rmSync(pending);
      process.stderr.write(step);
      process.exitCode = 2;
      return;
    }
  } catch (error) {
    process.stderr.write(`/ca-review could not resume the run: ${(error as Error).message}\n`);
    process.exitCode = 1;
  }
}

function main(): void {
  const command = process.argv[2];
  if (command === 'resume' && process.argv[3] !== undefined) return resumeHook(process.argv[3]);
  let file = '(unresolved)';
  try {
    file = statePath();
    let result: Result;
    if (command === 'start') result = start(file, readInput());
    else if (command === 'report') result = report(file, readInput());
    else if (command === 'outcomes') result = outcomes(file, readInput());
    else if (command === 'answers') result = answers(file, readInput());
    else if (command === 'close') result = close(file, readInput(true));
    else if (command === 'held') result = held(file);
    else if (command === 'ledger') result = ledger(file, readInput(true));
    else if (command === 'resume') result = resumed(file);
    else {
      throw new InputError(
        `unknown subcommand "${command}": give start, report, outcomes, answers, close, held, ledger or resume`,
      );
    }
    if (['held', 'ledger', 'resume'].includes(command)) emit(result.user, result.agent);
    else handOver(file, result);
  } catch (error) {
    if (error instanceof InputError) {
      emit('', [`input error: ${error.message}`]);
      process.exitCode = 2;
    } else {
      emit('', [`fault: ${(error as Error).stack ?? error}`, `state: ${file}`]);
      process.exitCode = 1;
    }
  }
}

main();
