// CLI tests for findings.ts, through the command line the agent calls. Run: mise run test.
// Each test spawns the current runtime on the script with TMPDIR and XDG_STATE_HOME pointed at a fresh directory,
// inside a throwaway git repository of its own, so no test writes into this checkout's object store.

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const SCRIPT = fileURLToPath(new URL('./findings.ts', import.meta.url));
const DELIMITER = '── agent ──';
const HANDOFF =
  'paste: everything above the delimiter into your message, unaltered, then end your turn: the gate resumes you with the next step';

const MOVED = '⚠️ The working tree changed before this report: its fixes may already be applied.';
const MOVED_AGENT = 'moved: the working tree changed since the tree this round reviewed; say above the block what moved it';

interface Output {
  status: number | null;
  user: string;
  // What the agent reads: the lines below the delimiter, then the step a hand-off delivers at the turn end.
  agent: string;
  shown: string;
  handoff?: string;
}

function sandbox(env: Record<string, string | undefined> = { CLAUDE_CODE_SESSION_ID: 'test-session' }) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'findings-test-'));
  // The user's git configuration stays out, so a signing key or an excludes file of theirs changes no test, and so
  // does the caller's git environment, so a run from a git hook stays inside its own repository.
  const base: Record<string, string> = { GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null', XDG_CONFIG_HOME: tmp, XDG_STATE_HOME: path.join(tmp, 'state') };
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined && !/^(GIT_.*|XDG_CONFIG_HOME|XDG_STATE_HOME|CLAUDE_CODE_SESSION_ID|CODEX_THREAD_ID|CODEX_SESSION_ID)$/.test(key)) {
      base[key] = value;
    }
  }
  const repo = path.join(tmp, 'repo');
  fs.mkdirSync(repo);
  const git = (...args: string[]) => {
    const run = spawnSync('git', args, { cwd: repo, env: base, encoding: 'utf8' });
    assert.equal(run.status, 0, `git ${args.join(' ')}: ${run.stderr}`);
    return run.stdout.trim();
  };
  const write = (name: string, content: string) => {
    fs.mkdirSync(path.dirname(path.join(repo, name)), { recursive: true });
    fs.writeFileSync(path.join(repo, name), content);
  };
  git('init', '--quiet', '--initial-branch=main');
  write('src/a.ts', 'export const a = 1;\n');
  git('add', '-A');
  git('-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '--quiet', '-m', 'initial');
  const hash = createHash('sha256').update(fs.realpathSync(repo)).digest('hex').slice(0, 12);
  const dir = path.join(tmp, 'state', 'cantrips', 'ca-review');
  const temp = path.join(tmp, `cantrips-${process.getuid?.() ?? ''}`, 'ca-review');
  const file = path.join(dir, `test-session-${hash}.json`);
  const state = () => JSON.parse(fs.readFileSync(file, 'utf8'));
  const pending = () => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => n.endsWith('.pending')) : []);
  // A hand-off's step is read as the Stop hook would deliver it; the file stays for the script to collect or drop.
  const call = (command: string, input?: unknown): Output => {
    const run = spawnSync(process.execPath, [SCRIPT, command], {
      input: input === undefined ? '' : typeof input === 'string' ? input : JSON.stringify(input),
      env: { ...base, ...env, TMPDIR: tmp } as Record<string, string>,
      cwd: repo,
      encoding: 'utf8',
    });
    const [user, shown = ''] = run.stdout.split(`${DELIMITER}\n`);
    const out: Output = { status: run.status, user: user.trimEnd(), agent: shown.trimEnd(), shown: shown.trimEnd() };
    const [marker] = pending();
    if (marker && run.status === 0 && !['held', 'ledger', 'resume'].includes(command)) {
      out.handoff = marker.split('.').at(-2);
      out.agent = [out.agent, fs.readFileSync(path.join(dir, marker), 'utf8').trimEnd()].join('\n');
    }
    return out;
  };
  // The Stop hook's call, as the harness makes it: the hook input on stdin, its session in the environment, and
  // a working directory that is not the project's.
  const hook = (kind: string, input: unknown = { session_id: env.CLAUDE_CODE_SESSION_ID, cwd: repo }) => {
    const session = (input as { session_id?: unknown } | null)?.session_id;
    const run = spawnSync(process.execPath, [SCRIPT, 'resume', kind], {
      input: typeof input === 'string' ? input : JSON.stringify(input),
      env: { ...base, ...(typeof session === 'string' && { CLAUDE_CODE_SESSION_ID: session }), TMPDIR: tmp },
      cwd: tmp,
      encoding: 'utf8',
    });
    return { status: run.status, stdout: run.stdout, stderr: run.stderr };
  };
  return { dir, temp, repo, hash, file, state, git, write, call, hook, pending, cleanup: () => fs.rmSync(tmp, { recursive: true, force: true }) };
}

function withSandbox(name: string, body: (s: ReturnType<typeof sandbox>) => void, env?: Record<string, string>) {
  test(name, () => {
    const s = sandbox(env);
    try {
      body(s);
    } finally {
      s.cleanup();
    }
  });
}

function bug(n: number, extra: Record<string, unknown> = {}) {
  return {
    file: `src/f${n}.ts`,
    line: n,
    summary: `bug ${n}`,
    failure_scenario: `input ${n} → wrong output`,
    category: 'correctness',
    verdict: 'confirmed',
    evidence: `\`f${n}.ts:${n}\` reads it`,
    ...extra,
  };
}

const LRU = {
  file: 'src/cache/lru.ts',
  line: 42,
  summary: '`evict()` drops the entry it just inserted',
  failure_scenario: 'capacity=2, set a, b, c → `get(c)` is undefined',
  category: 'correctness',
  verdict: 'confirmed',
  evidence: '`lru.ts:44` deletes `this.newest`',
};
const RETRIES = {
  file: 'src/jobs/sync.ts',
  line: 63,
  summary: '`retries || 3` treats 0 as unset',
  failure_scenario: '`retries: 0` configured → the job still retries 3 times',
  category: 'correctness',
  verdict: 'plausible',
  evidence: 'would confirm if `retries` can be configured 0',
};
const REUSE = {
  file: 'src/api/client.ts',
  line: 88,
  also: ['src/api/admin.ts:12'],
  summary: 'reimplements `retry()` from `utils/retry.ts`',
  failure_scenario: 'two backoff policies to keep in sync; this one lacks jitter',
  category: 'reuse',
  settled_inline: true,
};
const SPEC = {
  section: 'Rate limiting §2',
  summary: 'the limit is keyed per user, but the spec says per API key',
  failure_scenario: 'a user with 2 keys gets half the quota the spec promises',
  category: 'spec',
  verdict: 'confirmed',
  evidence: '`limits.ts:22` keys the bucket on `user.id`',
};
const ROUTES = [
  { choice: 'key the limit per API key', reasoning: 'The spec is the contract.', recommended: true },
  { choice: 'annotate the spec', reasoning: 'per user may have been deliberate' },
];

// ── start and state ────────────────────────────────────────────────────────────────────────────

withSandbox('start keys the state file on the session and worktree, in a private directory', (s) => {
  const out = s.call('start', { level: 'medium', target: 'uncommitted changes' });
  assert.equal(out.status, 0);
  assert.equal(out.user, '');
  assert.doesNotMatch(out.agent, /^paste:/m);
  const file = path.join(s.dir, `test-session-${s.hash}.json`);
  assert.match(out.agent, new RegExp(`^state: ${file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'm'));
  assert.ok(fs.existsSync(file));
  assert.equal(fs.statSync(s.dir).mode & 0o777, 0o700);
  assert.equal(fs.statSync(file).mode & 0o777, 0o600);
  assert.ok(!fs.existsSync(s.temp));
});

withSandbox('a state home that refuses writes leaves the run in the temp directory', (s) => {
  if (process.getuid?.() === 0) return; // root writes through the read-only mode
  fs.mkdirSync(path.dirname(path.dirname(s.dir)), { mode: 0o500 });
  const start = s.call('start', { level: 'medium', target: 't' });
  assert.equal(start.status, 0);
  const file = path.join(s.temp, `test-session-${s.hash}.json`);
  assert.ok(start.agent.includes(`state: ${file}`));
  fs.chmodSync(path.dirname(path.dirname(s.dir)), 0o700); // a later call the sandbox does not hold
  assert.equal(s.call('report', { spec: true, checks: 'baseline', failing: 0, candidates: [LRU] }).status, 0);
  assert.ok(fs.existsSync(file));
  assert.ok(!fs.existsSync(s.dir));
});

withSandbox('a per-user directory that is not a real directory of the user faults before touching anything', (s) => {
  const elsewhere = path.join(path.dirname(path.dirname(s.dir)), 'elsewhere');
  fs.mkdirSync(path.join(elsewhere, 'ca-review'), { recursive: true });
  const old = path.join(elsewhere, 'ca-review', 'old.txt');
  fs.writeFileSync(old, '');
  fs.utimesSync(old, new Date(0), new Date(0));
  fs.symlinkSync(elsewhere, path.dirname(s.dir));
  const mode = fs.statSync(elsewhere).mode;
  const out = s.call('start', { level: 'medium', target: 't' });
  assert.equal(out.status, 1);
  assert.match(out.agent, /is not a directory of your own/);
  assert.ok(fs.existsSync(old));
  assert.equal(fs.statSync(elsewhere).mode, mode);
});

withSandbox(
  'without a session variable the worktree hash alone names the state file',
  (s) => {
    s.call('start', { level: 'low', target: 't' });
    assert.deepEqual(fs.readdirSync(s.dir), [`${s.hash}.json`]);
  },
  {},
);

withSandbox(
  'under Codex the thread id keys the state file',
  (s) => {
    s.call('start', { level: 'low', target: 't' });
    assert.deepEqual(fs.readdirSync(s.dir), [`thread-1-${s.hash}.json`]);
  },
  { CODEX_THREAD_ID: 'thread-1', CODEX_SESSION_ID: 'root-1' },
);

withSandbox('a fresh start replaces the previous run, its IDs and declines included', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1), bug(2, { ruling: 'decline', opinion: 'rare' })]) });
  s.call('start', { level: 'medium', target: 't', fresh: true });
  const out = s.call('report', { ...VERIFIED, candidates: [bug(7)] });
  assert.match(out.user, /^- \*\*F1\*\* 🐛 `src\/f7\.ts:7`/m);
  assert.equal(s.call('held').user, 'Nothing was declined.');
});

withSandbox('start prunes state files older than a week and keeps the rest', (s) => {
  fs.mkdirSync(s.dir, { recursive: true });
  const old = path.join(s.dir, 'old.json');
  const recent = path.join(s.dir, 'recent.json');
  fs.writeFileSync(old, '{}');
  fs.writeFileSync(recent, '{}');
  const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
  fs.utimesSync(old, eightDaysAgo, eightDaysAgo);
  s.call('start', { level: 'low', target: 't' });
  assert.ok(!fs.existsSync(old));
  assert.ok(fs.existsSync(recent));
});

withSandbox('a state file of the old shape is started over, refused by every other call, and met in silence by the Stop hooks', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1)]) });
  fs.writeFileSync(s.file, JSON.stringify({ ...s.state(), mode: 'loop' }));
  assert.deepEqual(s.pending(), [`test-session-${s.hash}.fix.pending`]);
  assert.deepEqual(s.hook('fix'), { status: 0, stdout: '', stderr: '' });
  const calls: [string, unknown?][] = [
    ['report', { ...VERIFIED, candidates: [] }],
    ['outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }] }],
    ['answers', { autonomous: true }],
    ['close'],
    ['held'],
    ['ledger'],
    ['resume'],
  ];
  for (const [command, input] of calls) {
    const out = s.call(command, input);
    assert.equal(out.status, 2, command);
    assert.match(out.agent, /^input error: this session's run is from an older version of the gate: call start$/m, command);
  }
  const fresh = s.call('start', { level: 'medium', target: 't' });
  assert.equal(fresh.status, 0);
  assert.match(fresh.agent, /^next: run Scope and the gate, then call report$/m);
  assert.deepEqual([s.state().findings, 'mode' in s.state(), s.pending()], [[], false, []]);
});

// ── report ─────────────────────────────────────────────────────────────────────────────────────

withSandbox('verdicts and other enumerated values match in any case, as the skill writes them', (s) => {
  s.call('start', { level: 'Medium', target: 't' });
  const out = s.call('report', {
    ...VERIFIED,
    candidates: [{ ...RETRIES, verdict: 'PLAUSIBLE', category: 'Correctness' }, { ...LRU, verdict: 'REFUTED' }],
  });
  assert.equal(out.status, 0);
  assert.match(out.user, /^- \*\*F1\*\* 🐛🤔 `src\/jobs\/sync\.ts:63`/m);
  assert.doesNotMatch(out.user, /\*\*F2\*\*/);
});

withSandbox('an inline pass marks every finding unconfirmed', (s) => {
  s.call('start', { level: 'inline', target: 't' });
  const out = s.call('report', { ...VERIFIED, ...judged([{ ...RETRIES, verdict: 'confirmed', ruling: 'fix', opinion: 'ok' }]) });
  assert.match(out.user, /^- \*\*F1\*\* 🐛🤔 `src\/jobs/m);
});

withSandbox('a low pass is verified: a candidate needs a verdict', (s) => {
  s.call('start', { level: 'low', target: 't' });
  const unjudged = s.call('report', { ...VERIFIED, candidates: [{ ...LRU, verdict: undefined }] });
  assert.equal(unjudged.status, 2);
  assert.match(unjudged.agent, /input\.candidates\[0\]\.verdict: missing/);
});

for (const level of ['inline', 'low', 'medium']) {
  withSandbox(`at ${level}, findings the arbiter left unruled are named unjudged`, (s) => {
    s.call('start', { level, target: 't' });
    const out = s.call('report', { ...VERIFIED, ...judged([{ ...LRU, ruling: 'fix', opinion: 'ok' }, RETRIES]) });
    assert.match(out.user, / · ⚖️ unjudged: F2$/m);
  });
}

withSandbox('a ruling reaches the candidate carrying its index, its opinion as given', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  const out = s.call('report', {
    ...VERIFIED,
    arbiter: {
      rulings: [
        { index: 2, ruling: 'decline', opinion: '`utils/retry.ts` takes no abort signal' },
        { index: 1, ruling: 'fix', opinion: 'one line' },
      ],
    },
    candidates: [
      { ...LRU, index: 1 },
      { ...REUSE, index: 2 },
    ],
  });
  assert.equal(out.status, 0);
  assert.match(out.user, / · ⚖️ 1 declined · /);
  assert.doesNotMatch(out.user, /unjudged/);
  assert.match(out.agent, /^next: apply F1$/m);
  assert.equal(
    s.call('held').user,
    [
      '🧹 quality · ⚖️ arbiter',
      '',
      '- **F2** 🧹 reuse `src/api/client.ts:88`, `src/api/admin.ts:12`: reimplements `retry()` from `utils/retry.ts`\\',
      '  → two backoff policies to keep in sync; this one lacks jitter\\',
      '  ⚖️ declined: `utils/retry.ts` takes no abort signal',
    ].join('\n'),
  );
});

withSandbox('a candidate whose index has no ruling, or that has no index, prints as unjudged and is queued as a fix', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  const out = s.call('report', {
    ...VERIFIED,
    arbiter: { rulings: [{ index: 1, ruling: 'fix', opinion: 'ok' }] },
    candidates: [{ ...bug(1), index: 1 }, { ...bug(2), index: 2 }, bug(3)],
  });
  assert.match(out.user, /^\*\*R1\*\* .* · ⚖️ unjudged: F2, F3$/m);
  assert.match(out.agent, /^next: apply F1–F3$/m);
});

withSandbox('an index ruled twice is rejected by name', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  const out = s.call('report', {
    ...VERIFIED,
    arbiter: {
      rulings: [
        { index: 1, ruling: 'fix', opinion: 'ok' },
        { index: 2, ruling: 'fix', opinion: 'ok' },
        { index: 2, ruling: 'decline', opinion: 'rare' },
      ],
    },
    candidates: [{ ...bug(1), index: 1 }, { ...bug(2), index: 2 }],
  });
  assert.equal(out.status, 2);
  assert.match(out.agent, /^input error: input\.arbiter\.rulings\[2\]\.index: 2 is ruled twice$/m);
});

withSandbox('a merged entry carries the one index it was ruled under, and a list of them is rejected', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  const out = s.call('report', {
    ...VERIFIED,
    arbiter: { rulings: [{ index: 1, ruling: 'fix', opinion: 'ok' }] },
    candidates: [{ ...REUSE, index: [1, 2] }],
  });
  assert.equal(out.status, 2);
  assert.match(out.agent, /^input error: input\.candidates\[0\]\.index: expected an integer$/m);
});

withSandbox('a low delta round inside a medium run is judged, so a missing arbiter shows', (s) => {
  loopWithFix(s);
  const out = s.call('report', { ...VERIFIED, level: 'low', delta_over: ['F1'], candidates: [bug(2)] });
  assert.match(out.user, / · ⚖️ unjudged: F2$/m);
});

withSandbox('a spec finding is parked for its route rather than asked in the report', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  const out = s.call('report', { ...VERIFIED, ...judged([{ ...SPEC, ruling: 'fix', opinion: 'ok', options: ROUTES }]) });
  assert.doesNotMatch(out.user, /Options/);
  assert.match(out.agent, /^next: park F1 with the two routes as options/m);
  const parked = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user' }] });
  assert.equal(parked.status, 0);
  assert.match(
    parked.user,
    /🔍 `limits\.ts:22` keys the bucket on `user\.id`\n {2}- ❓ Options:\n {4}- A, recommended: key the limit per API key\. The spec is the contract\.\n {4}- B: annotate the spec\. Per user may have been deliberate\.$/,
  );
});

withSandbox('over-limit fields print whole and are flagged below the delimiter', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  const long = 'x'.repeat(90);
  const out = s.call('report', { ...VERIFIED, candidates: [bug(1, { summary: long })] });
  assert.equal(out.status, 0);
  assert.ok(out.user.includes(long));
  assert.match(out.agent, /^warning: F1 summary runs 90 characters, over the 80 limit$/m);
});

// ── outcomes ───────────────────────────────────────────────────────────────────────────────────

withSandbox('outcomes reprints the batch: gone rows struck, open rows with their outcome line', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', {
    ...VERIFIED,
    ...judged([
      { ...LRU, ruling: 'fix', opinion: 'ok' },
      { ...RETRIES, ruling: 'fix', opinion: 'ok' },
      { ...SPEC, ruling: 'fix', opinion: 'ok' },
      { ...REUSE, ruling: 'decline', opinion: 'no abort signal there' },
      fix(5),
      fix(6),
    ]),
  });
  const out = s.call('outcomes', {
    outcomes: [
      { id: 'F1', outcome: 'fixed' },
      { id: 'F2', outcome: 'skipped', reason: 'no case goes red: the config never yields 0' },
      { id: 'F3', outcome: 'routed', route: 'B', reason: 'spec annotated: per user is deliberate' },
      { id: 'F4', outcome: 'skipped' },
      { id: 5, outcome: 'no_change_needed' },
      { id: 'F6', outcome: 'parked', kind: 'user', options: OPTIONS },
    ],
  });
  assert.equal(out.status, 0);
  assert.equal(
    out.user,
    [
      '- **F1** ~~🐛 `src/cache/lru.ts:42`: `evict()` drops the entry it just inserted~~',
      '- **F2** 🐛🤔 `src/jobs/sync.ts:63`: `retries || 3` treats 0 as unset\\',
      '  ⏭️ no case goes red: the config never yields 0',
      '- **F3** 📜 `spec: Rate limiting §2`: the limit is keyed per user, but the spec says per API key\\',
      '  📜 route B, spec annotated: per user is deliberate',
      '- **F4** 🧹 reuse `src/api/client.ts:88`, `src/api/admin.ts:12`: reimplements `retry()` from `utils/retry.ts`\\',
      '  ⚖️ declined: no abort signal there',
      '- **F5** ~~🐛 `src/f5.ts:5`: bug 5~~',
      '- **F6** 🐛 `src/f6.ts:6`: bug 6\\',
      '  → input 6 → wrong output\\',
      '  🔍 `f6.ts:6` reads it',
      '  - ❓ Options:',
      '    - A, recommended: fix it. The case is real.',
      '    - B: skip. The path is rare.',
    ].join('\n'),
  );
});

// ── the loop ───────────────────────────────────────────────────────────────────────────────────

const VERIFIED = { spec: true, checks: 'baseline', failing: 0 };
const OPTIONS = [
  { choice: 'fix it', reasoning: 'The case is real.', recommended: true },
  { choice: 'skip', reasoning: 'The path is rare.' },
];

function fix(n: number, extra: Record<string, unknown> = {}) {
  return bug(n, { ruling: 'fix', opinion: 'ok', ...extra });
}

// A report's candidates and arbiter object as the agent builds them: a ruling noted here on its candidate travels
// in arbiter.rulings, under the index the candidate was sent to the arbiter with.
function judged(candidates: Record<string, unknown>[], arbiter: Record<string, unknown> = {}) {
  const rulings: unknown[] = [];
  const indexed = candidates.map(({ ruling, opinion, ...candidate }, i) => {
    if (ruling) rulings.push({ index: i + 1, ruling, opinion });
    return { ...candidate, index: i + 1 };
  });
  return { arbiter: { ...arbiter, rulings }, candidates: indexed };
}

// The diff a `next:` line hands a delta round, as the two trees it names and what running it prints.
function handedDiff(s: ReturnType<typeof sandbox>, out: Output) {
  const [, from, to] = /^then: a delta round over `git diff ([0-9a-f]{40}) ([0-9a-f]{40})` /m.exec(out.agent) ?? [];
  assert.ok(from && to, `no diff handed in: ${out.agent}`);
  return { from, to, text: s.git('diff', from, to) };
}

// A run, at medium unless named, whose first certifying pass queued F1..Fn and applied F1 as fixed.
function loopWithFix(s: ReturnType<typeof sandbox>, n = 1, level = 'medium') {
  s.call('start', { level, target: 't' });
  s.call('report', { ...VERIFIED, ...judged(Array.from({ length: n }, (_, i) => fix(i + 1))) });
  s.write('src/a.ts', 'export const a = 2;\n');
  return s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }] });
}

withSandbox('a report prints the round block: header, trajectory, and rows for the findings it queued', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  const out = s.call('report', {
    ...VERIFIED,
    ...judged([
      { ...LRU, ruling: 'fix', opinion: 'one line' },
      { ...RETRIES, ruling: 'fix', opinion: 'use ??' },
      { ...REUSE, ruling: 'decline', opinion: 'no abort signal there' },
      { ...bug(9), verdict: 'refuted', evidence: 'guarded at `f9.ts:3`' },
    ], { trajectory: 'early: nothing settled yet' }),
  });
  assert.equal(out.status, 0);
  assert.equal(
    out.user,
    [
      '**R1** 🔎 certifying · medium · 3 found · 3 new · ⚖️ 1 declined · checks pass',
      '',
      '⚖️ *“early: nothing settled yet”*',
      '',
      '- **F1** 🐛 `src/cache/lru.ts:42`: `evict()` drops the entry it just inserted\\',
      '  → capacity=2, set a, b, c → `get(c)` is undefined',
      '- **F2** 🐛🤔 `src/jobs/sync.ts:63`: `retries || 3` treats 0 as unset\\',
      '  → `retries: 0` configured → the job still retries 3 times',
    ].join('\n'),
  );
  assert.match(out.agent, /^next: apply F1, F2$/m);
  assert.match(out.agent, /^then: call outcomes over F1, F2$/m);
});

withSandbox('the loop queues everything found, sizes each batch by the cap, and continues IDs across rounds', (s) => {
  s.call('start', { level: 'inline', target: 't' });
  const first = s.call('report', { spec: true, checks: 'none', candidates: [1, 2, 3, 4, 5, 6].map((n) => bug(n)) });
  assert.equal((first.user.match(/^- \*\*F/gm) ?? []).length, 6);
  assert.match(first.user, /^\*\*R1\*\* 🔎 certifying · inline · 6 found · 6 new · no checks · ⚖️ unjudged: F1–F6$/m);
  assert.match(first.agent, /^next: apply F1–F4$/m);
  s.write('src/a.ts', 'export const a = 2;\n');
  const outcome = s.call('outcomes', { outcomes: [1, 2, 3, 4].map((id) => ({ id, outcome: 'fixed' })) });
  assert.match(outcome.agent, /^then: a delta round over `git diff [0-9a-f]{40} [0-9a-f]{40}` at inline; call report with delta_over \["F1","F2","F3","F4"\] \(F1 `src\/f1\.ts:1`, F2 `src\/f2\.ts:2`, F3 `src\/f3\.ts:3`, F4 `src\/f4\.ts:4`\) and that level and, where it kept a finding, the arbiter's reply$/m);
  const delta = s.call('report', { spec: true, checks: 'none', level: 'inline', delta_over: ['F1', 'F2', 'F3', 'F4'], candidates: [bug(7)] });
  assert.match(delta.user, /^\*\*R2\*\* 🔬 delta over F1–F4 · inline · 1 found · 1 new · no checks · ⚖️ unjudged: F7$/m);
  assert.match(delta.user, /^- \*\*F7\*\* /m);
  assert.match(delta.agent, /^next: apply F5–F7$/m);
});

withSandbox('a routed finding joins the delta round, since its route may have changed the code', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1), { ...SPEC, ruling: 'fix', opinion: 'ok', options: ROUTES }]) });
  const out = s.call('outcomes', {
    outcomes: [
      { id: 'F1', outcome: 'fixed' },
      { id: 'F2', outcome: 'routed', route: 'A', reason: 'code aligned' },
    ],
  });
  assert.match(out.agent, /delta_over \["F1","F2"\] /);
});

withSandbox('settling a red batch in a later call keeps the delta round over the rest of it', (s) => {
  s.call('start', { level: 'inline', target: 't' });
  s.call('report', { spec: true, checks: 'none', candidates: [1, 2, 3, 4, 5].map((n) => bug(n)) });
  s.call('outcomes', { outcomes: [1, 2, 3, 4].map((id) => ({ id, outcome: 'fixed' })) });
  const parked = s.call('outcomes', { outcomes: [{ id: 'F2', outcome: 'parked', kind: 'user', tried: 'backed out', options: OPTIONS }] });
  assert.match(parked.agent, /delta_over \["F1","F3","F4"\] /);
  assert.doesNotMatch(parked.agent, /^next: apply/m);
  const answered = s.call('answers', { answers: [{ id: 'F2', action: 'queue' }] });
  assert.match(answered.agent, /delta_over \["F1","F3","F4"\] /);
  s.call('report', { spec: true, checks: 'none', delta_over: ['F1', 'F3', 'F4'], candidates: [] });
  const next = s.call('outcomes', { outcomes: [{ id: 'F5', outcome: 'no_change_needed' }] });
  assert.doesNotMatch(next.agent, /delta round/);
});

withSandbox('a delta round at a level above the invoked one counts at the invoked level', (s) => {
  loopWithFix(s);
  const out = s.call('report', { ...VERIFIED, level: 'high', delta_over: ['F1'], arbiter: {}, candidates: [] });
  assert.match(out.user, /^\*\*R2\*\* 🔬 delta over F1 · medium · /m);
  assert.match(out.agent, /^warning: a gate call runs at most at the invoked level/m);
  const lower = s.call('report', { ...VERIFIED, level: 'low', arbiter: {}, candidates: [] });
  assert.equal(lower.status, 2);
  assert.match(lower.agent, /^input error: input\.level: a certifying pass runs at the invoked level, medium$/m);
});

withSandbox('a run invoked above inline takes an inline delta round and still rejects an inline certifying pass', (s) => {
  for (const level of ['low', 'medium']) {
    s.write('src/a.ts', 'export const a = 1;\n');
    const handoff = loopWithFix(s, 1, level);
    assert.match(handoff.agent, new RegExp(`^then: a delta round over \`git diff [0-9a-f]{40} [0-9a-f]{40}\` at the level it earns, inline to at most ${level};`, 'm'));
    const certifying = s.call('report', { ...VERIFIED, level: 'inline', arbiter: {}, candidates: [] });
    assert.equal(certifying.status, 2);
    assert.match(certifying.agent, new RegExp(`^input error: input\\.level: a certifying pass runs at the invoked level, ${level}$`, 'm'));
    const delta = s.call('report', { ...VERIFIED, level: 'inline', delta_over: ['F1'], arbiter: {}, candidates: [] });
    assert.equal(delta.status, 0);
    assert.match(delta.user, /^\*\*R2\*\* 🔬 delta over F1 · inline ·/m);
    assert.match(s.call('close').user, /^R2 ran unverified\\$/m);
  }
});

withSandbox('a finding that comes back is queued for one retry, then parked', (s) => {
  loopWithFix(s);
  const refind = { ...bug(1), same_as: 'F1' };
  const first = s.call('report', { ...VERIFIED, delta_over: ['F1'], arbiter: {}, candidates: [refind] });
  assert.match(first.user, /· 1 found · 0 new ·/);
  assert.doesNotMatch(first.user, /^- /m);
  assert.match(first.agent, /^retry: F1 came back after its outcome, queued for one retry$/m);
  assert.match(first.agent, /^next: apply F1$/m);
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }] });
  const second = s.call('report', { ...VERIFIED, delta_over: ['F1'], arbiter: {}, candidates: [refind] });
  assert.match(second.agent, /^next: park F1, since it came back after its retry$/m);
});

withSandbox('a re-find of a parked or queued finding is not new', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', {
    ...VERIFIED,
    ...judged([fix(1), fix(2), bug(3, { ruling: 'decline', opinion: 'rare' }), fix(4)]),
  });
  s.call('outcomes', {
    outcomes: [
      { id: 'F1', outcome: 'fixed' },
      { id: 'F2', outcome: 'parked', kind: 'user', options: OPTIONS },
    ],
  });
  const out = s.call('report', {
    ...VERIFIED,
    delta_over: ['F1'],
    arbiter: {},
    candidates: [
      { ...bug(2), same_as: 'F2' },
      { ...bug(4), same_as: 'F4' },
    ],
  });
  assert.match(out.user, /· 2 found · 0 new ·/);
  assert.match(out.agent, /^next: apply F4$/m);
  assert.match(out.agent, /^then: call outcomes over F4$/m);
});

withSandbox('a declined finding the arbiter now rules fix returns to the queue under its own ID, and closes as fixed', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1), bug(2, { ruling: 'decline', opinion: 'the reference teaches it' })]) });
  s.write('src/a.ts', 'export const a = 2;\n');
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }] });
  const back = s.call('report', {
    ...VERIFIED,
    delta_over: ['F1'],
    ...judged([fix(2, { same_as: 'F2', opinion: 'the reference lost it' })]),
  });
  assert.match(back.user, /· 1 found · 0 new · ⚖️ 0 declined ·/);
  assert.match(back.user, /^- \*\*F2\*\* 🐛 `src\/f2\.ts:2`: bug 2\\$/m);
  assert.match(back.agent, /^next: apply F2$/m);
  assert.equal(s.call('held').user, 'Nothing was declined.');
  s.write('src/a.ts', 'export const a = 3;\n');
  s.call('outcomes', { outcomes: [{ id: 'F2', outcome: 'fixed' }] });
  s.call('report', { ...VERIFIED, delta_over: ['F2'], arbiter: {}, candidates: [] });
  const green = s.call('close').user;
  assert.match(green, /^`GREEN: /);
  assert.match(green, /fixed 2 correctness/);
  assert.doesNotMatch(green, /declined/);
});

withSandbox('a declined finding declined again keeps its ID and takes the new reason', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1), bug(2, { ruling: 'decline', opinion: 'rare' })]) });
  s.write('src/a.ts', 'export const a = 2;\n');
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }] });
  const again = s.call('report', { ...VERIFIED, delta_over: ['F1'], ...judged([bug(2, { same_as: 'F2', ruling: 'decline', opinion: 'still rare' })]) });
  assert.match(again.user, /· 1 found · 0 new · ⚖️ 1 declined ·/);
  assert.match(again.agent, /^next: call close$/m);
  const held = s.call('held').user;
  assert.match(held, /^ {2}⚖️ declined: still rare$/m);
  assert.equal((held.match(/^- \*\*F/gm) ?? []).length, 1);
});

withSandbox('a confirmed bug declined again in an inline round keeps its closing row and its other sites', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1), bug(2, { also: ['src/g.ts:9'], ruling: 'decline', opinion: 'rare' })]) });
  s.write('src/a.ts', 'export const a = 2;\n');
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }] });
  const again = bug(2, { same_as: 'F2', verdict: undefined, ruling: 'decline', opinion: 'still rare' });
  s.call('report', { ...VERIFIED, delta_over: ['F1'], level: 'inline', ...judged([again]) });
  assert.match(s.call('close').user, /· ⚖️ 1 declined, 1 listed\\\n[^]*^- \*\*F2\*\* 🐛 `src\/f2\.ts:2`.*`src\/g\.ts:9`.*\\\n {2}⚖️ declined: still rare$/m);
});

withSandbox('a finding the user declined stays settled when it is found again', (s) => {
  loopWithFix(s, 2);
  s.call('outcomes', { outcomes: [{ id: 'F2', outcome: 'parked', kind: 'user', options: OPTIONS }] });
  s.call('answers', { answers: [{ id: 'F2', action: 'skip', reason: 'you: never configured' }] });
  const out = s.call('report', { ...VERIFIED, delta_over: ['F1'], ...judged([fix(2, { same_as: 'F2' })]) });
  assert.match(out.agent, /^next: call close$/m);
  assert.match(s.call('ledger').agent, /^- F2 .* — skipped: you: never configured$/m);
});

withSandbox('the closing lists each confirmed bug or spec mismatch the arbiter declined, and counts the rest', (s) => {
  const closing = (candidates: Record<string, unknown>[]) => {
    s.call('start', { level: 'medium', target: 't', fresh: true });
    s.call('report', { ...VERIFIED, ...judged(candidates) });
    return s.call('close').user;
  };
  const no = (opinion: string) => ({ ruling: 'decline', opinion });
  assert.equal(
    closing([{ ...LRU, ...no('nothing evicts here') }, { ...RETRIES, ...no('rare') }, { ...REUSE, ...no('no abort signal') }]),
    [
      '`GREEN: nothing left to fix or re-review, checks pass`\\',
      '⚖️ 3 declined, 1 listed (ask for the rest)\\',
      '🧾 1 certifying pass, 0 delta rounds · nothing fixed · 1 settled inline',
      '',
      '🐛 correctness · ⚖️ arbiter',
      '',
      '- **F1** 🐛 `src/cache/lru.ts:42`: `evict()` drops the entry it just inserted\\',
      '  ⚖️ declined: nothing evicts here',
    ].join('\n'),
  );
  assert.match(closing([{ ...SPEC, ...no('per user is what ships') }]), /^⚖️ 1 declined, 1 listed\\$/m);
  assert.match(closing([{ ...REUSE, ...no('no abort signal') }]), /^⚖️ 1 declined \(ask for it\)\\$/m);
});

withSandbox('fix_not_taking stops on a certifying pass that brings back a fixed finding', (s) => {
  loopWithFix(s, 2);
  s.call('outcomes', { outcomes: [{ id: 'F2', outcome: 'fixed' }] });
  s.call('report', { ...VERIFIED, delta_over: ['F1', 'F2'], arbiter: {}, candidates: [] });
  const out = s.call('report', {
    ...VERIFIED,
    ...judged([{ ...bug(1), same_as: 'F1' }, fix(8)]),
  });
  assert.match(out.agent, /^next: call close with `standing` options for F1, F3; the run stops on fix_not_taking — F1$/m);
  const missing = s.call('close', {});
  assert.equal(missing.status, 2);
  assert.match(missing.agent, /^input error: input\.standing: give options for F1, F3, still queued$/m);
  const closed = s.call('close', {
    standing: [
      { id: 'F1', options: OPTIONS },
      { id: 'F3', options: OPTIONS },
    ],
  });
  assert.equal(closed.status, 0);
  assert.match(closed.user, /^`STOP: fix_not_taking — F1`\\$/m);
  assert.match(closed.user, /^⏸️ \*\*Waiting on you\*\* \(answer as F1: A, F3: A\)$/m);
  assert.match(closed.agent, /^pointer: \/ca-review \(user-invoked\) once the standing findings are settled/m);
});

withSandbox('asked_twice stops when an answered finding is parked again, never on silence', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1), fix(2)]) });
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user', options: OPTIONS }] });
  const unanswered = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user', options: OPTIONS }] });
  assert.doesNotMatch(unanswered.agent, /asked_twice/);
  s.call('answers', { answers: [{ id: 'F1', action: 'queue' }] });
  const again = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user', tried: 'the fix broke `f1.test.ts`' }] });
  assert.match(again.agent, /^next: call close with `standing` options for F2; the run stops on asked_twice — F1$/m);
});

withSandbox('a stop asks options only for the queued findings that hold none', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1), fix(2), fix(3)]) });
  for (const id of ['F2', 'F1']) {
    s.call('outcomes', { outcomes: [{ id, outcome: 'parked', kind: 'user', options: OPTIONS }] });
    s.call('answers', { answers: [{ id, action: 'queue' }] });
  }
  const again = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user', options: OPTIONS }] });
  assert.match(again.agent, /^next: call close with `standing` options for F3; the run stops on asked_twice — F1$/m);
  assert.match(s.call('close', { standing: [{ id: 'F3', options: OPTIONS }] }).user, /STOP/);
});

withSandbox('an answered finding in a reverted batch trips asked_twice through the item it parks under', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1), fix(2)]) });
  s.call('outcomes', { outcomes: [{ id: 'F2', outcome: 'parked', kind: 'user', options: OPTIONS }] });
  s.call('answers', { answers: [{ id: 'F2', action: 'queue' }] });
  const out = s.call('outcomes', {
    outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user', with: ['F2'], tried: 'reverted the batch; `suite` stays red', options: OPTIONS }],
  });
  assert.match(out.agent, /stops on asked_twice — F2$/m);
});

// A certifying pass, and a delta round over one finding it first records as fixed.
function rounds(s: ReturnType<typeof sandbox>) {
  const certifying = (candidates: Record<string, unknown>[]) => s.call('report', { ...VERIFIED, ...judged(candidates) });
  const delta = (id: number, candidates: Record<string, unknown>[]) => {
    s.call('outcomes', { outcomes: [{ id, outcome: 'fixed' }] });
    return s.call('report', { ...VERIFIED, delta_over: [id], ...judged(candidates) });
  };
  return { certifying, delta };
}

withSandbox('fourth_novel_round counts rounds past the first whose novelty survived the declines, and lapses where its round leaves nothing', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  const { certifying, delta } = rounds(s);
  certifying([fix(1)]); // R1, the run's first gate call, never counts
  delta(1, [fix(2)]); // R2 novel
  delta(2, [bug(3, { ruling: 'decline', opinion: 'rare' })]); // R3: declined only
  certifying([fix(4)]); // R4 novel
  delta(4, [fix(5)]); // R5 novel
  delta(5, []); // R6
  const fourth = certifying([fix(6)]); // R7 novel: the stop waits for the round's end
  assert.match(fourth.agent, /^next: apply F6$/m);
  assert.match(fourth.agent, /^stop: fourth_novel_round — R2, R4, R5, R7; call close once this round ends if work is still standing then$/m);
  // The stop leads the step and the ledger closes it, so a reader cutting a long section short still meets the stop.
  const handed = s.call('outcomes', { outcomes: [{ id: 'F6', outcome: 'fixed' }] }).agent.split('\n').filter((l) => !l.startsWith('paste:'));
  assert.match(handed[0], /^stop: fourth_novel_round/);
  assert.match(handed.at(-1) ?? '', /^- F3 `src\/f3\.ts:3`: bug 3 — skipped: /);
  // The round ends with nothing left: the run has converged, and the stop lapses.
  assert.match(s.call('report', { ...VERIFIED, delta_over: ['F6'], ...judged([]) }).agent, /^next: call close$/m);
  assert.match(s.call('close').user, /^`GREEN: /);
  s.call('outcomes', { outcomes: [{ id: 'F3', outcome: 'fixed' }] });
  const fifth = delta(3, [fix(7)]); // R9 novel, with work standing
  assert.match(fifth.agent, /^next: call close with `standing` options for F7; the run stops on fourth_novel_round — R2, R4, R5, R7, R9$/m);
});

withSandbox('a lapsed novelty stop stays lapsed for a later answer, and never hides a question asked twice', (s) => {
  const stopping = () => {
    s.call('start', { level: 'medium', target: 't' });
    const { certifying, delta } = rounds(s);
    certifying([fix(1), fix(2)]);
    s.call('outcomes', { outcomes: [{ id: 'F2', outcome: 'parked', kind: 'user', options: OPTIONS }] });
    delta(1, [fix(3)]);
    delta(3, [fix(4)]);
    delta(4, [fix(5)]);
    delta(5, []);
    certifying([fix(6)]); // the fourth novel round: the stop waits for its batch
    return delta;
  };
  assert.match(stopping()(6, []).agent, /^next: call close$/m);
  assert.match(s.call('answers', { answers: [{ id: 'F2', action: 'queue' }] }).agent, /^next: apply F2$/m);
  stopping();
  s.call('answers', { answers: [{ id: 'F2', action: 'queue' }] });
  const again = s.call('outcomes', { outcomes: [{ id: 'F2', outcome: 'parked', kind: 'user', tried: 'the fix broke `f2.test.ts`' }] });
  assert.match(again.agent, /; the run stops on asked_twice — F2$/m);
});

withSandbox('an answer during a stopping certifying pass leaves its batch to land first', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  const { certifying, delta } = rounds(s);
  certifying([fix(1), fix(2)]);
  s.call('outcomes', { outcomes: [{ id: 'F2', outcome: 'parked', kind: 'user', options: OPTIONS }] });
  delta(1, [fix(3)]);
  delta(3, [fix(4)]);
  delta(4, [fix(5)]);
  delta(5, []);
  assert.match(certifying([fix(6)]).agent, /^stop: fourth_novel_round — .*; call close once this round ends/m);
  const out = s.call('answers', { answers: [{ id: 'F2', action: 'skip', reason: 'no' }] });
  assert.match(out.agent, /^next: apply F6$/m);
  assert.match(out.agent, /^stop: fourth_novel_round — .*; call close once this round ends/m);
});

withSandbox('a parked item prints in full when found and the loop keeps working', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1), { ...RETRIES, ruling: 'fix', opinion: 'ok' }, fix(3)]) });
  s.write('src/a.ts', 'export const a = 2;\n');
  const out = s.call('outcomes', {
    outcomes: [
      { id: 'F1', outcome: 'fixed' },
      { id: 'F2', outcome: 'parked', kind: 'user', tried: 'guarded with `??`; the caller then fails', tried_yours: true, options: OPTIONS },
      { id: 'F3', outcome: 'fixed' },
    ],
  });
  assert.equal(
    out.user,
    [
      '- **F1** ~~🐛 `src/f1.ts:1`: bug 1~~',
      '- **F2** 🐛🤔 `src/jobs/sync.ts:63`: `retries || 3` treats 0 as unset\\',
      '  → `retries: 0` configured → the job still retries 3 times\\',
      '  🔍 would confirm if `retries` can be configured 0\\',
      '  🧪 tried (your edit): guarded with `??`; the caller then fails',
      '  - ❓ Options:',
      '    - A, recommended: fix it. The case is real.',
      '    - B: skip. The path is rare.',
      '- **F3** ~~🐛 `src/f3.ts:3`: bug 3~~',
    ].join('\n'),
  );
  assert.match(out.agent, /^parked: F2; keep working/m);
  assert.match(out.agent, /^next: run the checks, .*\nthen: a delta round over .* delta_over \["F1","F3"\] /m);
});

withSandbox('a reverted batch parks as one item under the finding it answered', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1), fix(2), fix(3)]) });
  const out = s.call('outcomes', {
    outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user', with: ['F2', 'F3'], tried: 'reverted the batch; `f1.test.ts` stays red', options: OPTIONS }],
  });
  assert.match(out.user, /^ {2}🧪 tried \(reverted with F2, F3\): reverted the batch; `f1\.test\.ts` stays red$/m);
  assert.doesNotMatch(out.user, /\*\*F2\*\*/);
  assert.match(out.agent, /^next: call close$/m);
  const answered = s.call('answers', { answers: [{ id: 'F1', action: 'queue' }] });
  assert.match(answered.agent, /^next: apply F1–F3$/m);
});

withSandbox('a reverted batch lists only the rest of it, and its holder settled another way re-queues the rest', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1), fix(2)]) });
  const self = s.call('outcomes', {
    outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user', with: ['F1', 'F2'], tried: 'reverted the batch', options: OPTIONS }],
  });
  assert.equal(self.status, 2);
  assert.match(self.agent, /input\.outcomes\[0\]\.with\[0\]: F1 is the finding the batch parks under/);
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user', with: ['F2'], tried: 'reverted the batch', options: OPTIONS }] });
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }] });
  const delta = s.call('report', { ...VERIFIED, delta_over: ['F1'], arbiter: {}, candidates: [] });
  assert.match(delta.agent, /^next: apply F2$/m);
  // A member settled before its holder keeps its outcome.
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user', with: ['F2'], tried: 'reverted the batch again', options: OPTIONS }] });
  const both = s.call('outcomes', {
    outcomes: [
      { id: 'F2', outcome: 'fixed' },
      { id: 'F1', outcome: 'fixed' },
    ],
  });
  assert.match(both.agent, /delta_over \["F2","F1"\] /);
  const again = s.call('report', { ...VERIFIED, delta_over: ['F1', 'F2'], arbiter: {}, candidates: [] });
  assert.match(again.agent, /^next: call close$/m);
});

withSandbox('a red certifying pass is never clean: the red is settled before the run closes', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1)]) });
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user', tried: '`suite` stays red', options: OPTIONS }] });
  const red = s.call('report', { ...VERIFIED, checks: 'red', arbiter: {}, candidates: [] });
  assert.match(red.agent, /^next: settle the red checks as SKILL\.md says\nthen: call outcomes over any edit repaired or backed out in settling it; where none was, rerun the checks and call report with delta_over \[\] and no candidates$/m);
  assert.match(s.call('close').agent, /^input error: no ending reached: the checks are red$/m);
  const skipped = s.call('answers', { answers: [{ id: 'F1', action: 'skip', reason: 'you: a known flaky test' }] });
  assert.match(skipped.agent, /^next: settle the red checks/m);
  const rerun = s.call('report', { ...VERIFIED, delta_over: [], candidates: [] });
  assert.match(rerun.user, /^\*\*R3\*\* 🔬 delta over nothing · /);
  assert.match(rerun.agent, /^next: call close$/m);
  assert.match(s.call('close').user, /^`GREEN: /);
  const queued = s.call('report', { ...VERIFIED, checks: 'red', ...judged([fix(2)]) });
  assert.match(queued.agent, /^next: settle the red checks as SKILL\.md says\nnext: apply F2$/m);
});

withSandbox('answers re-queue or skip mid-run, and reject a finding that is not waiting', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1), fix(2), fix(3)]) });
  s.call('outcomes', {
    outcomes: [
      { id: 'F1', outcome: 'parked', kind: 'user', options: OPTIONS },
      { id: 'F2', outcome: 'parked', kind: 'user', options: OPTIONS },
    ],
  });
  const out = s.call('answers', {
    answers: [
      { id: 'F1', action: 'queue' },
      { id: 'F2', action: 'skip', reason: 'you: the path is test-only' },
    ],
  });
  assert.equal(out.status, 0);
  assert.equal(out.user, '');
  assert.match(out.agent, /^next: apply F1, F3$/m);
  assert.match(s.call('ledger').agent, /^- F2 `src\/f2\.ts:2`: bug 2 — skipped: you: the path is test-only$/m);
  const wrong = s.call('answers', { answers: [{ id: 'F3', action: 'queue' }] });
  assert.equal(wrong.status, 2);
  assert.match(wrong.agent, /input\.answers\[0\]\.id: F3 is not waiting on an answer/);
});

withSandbox('close reaches WAITING with parked items open, and answering resumes the run to GREEN', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', {
    ...VERIFIED,
    ...judged([
      { ...LRU, ruling: 'fix', opinion: 'ok' },
      { ...RETRIES, ruling: 'fix', opinion: 'ok' },
      { ...REUSE, ruling: 'decline', opinion: 'no abort signal there' },
    ]),
  });
  s.call('outcomes', {
    outcomes: [
      { id: 'F1', outcome: 'fixed' },
      { id: 'F2', outcome: 'parked', kind: 'user', tried: 'no case goes red', options: OPTIONS },
    ],
  });
  const early = s.call('close', {});
  assert.equal(early.status, 2);
  assert.match(early.agent, /^input error: no ending reached: F1 fixed but not yet re-reviewed$/m);
  const delta = s.call('report', { spec: true, level: 'low', checks: 'baseline', failing: 0, delta_over: ['F1'], candidates: [] });
  assert.match(delta.agent, /^next: call close$/m);
  const waiting = s.call('close');
  assert.equal(waiting.status, 0);
  assert.equal(
    waiting.user,
    [
      '`WAITING: nothing left to fix or re-review, checks pass; 1 parked — F2`\\',
      '⚖️ 1 declined (ask for it)\\',
      '🧾 1 certifying pass, 1 delta round · fixed 1 correctness · 1 settled inline',
      '',
      '🐛 correctness · 🤔 unconfirmed · ⚖️ arbiter',
      '',
      '⏸️ **Waiting on you** (answer as F2: A)',
      '',
      '- **F2** 🐛🤔 `src/jobs/sync.ts:63`: `retries || 3` treats 0 as unset\\',
      '  → `retries: 0` configured → the job still retries 3 times\\',
      '  🔍 would confirm if `retries` can be configured 0\\',
      '  🧪 tried: no case goes red',
      '  - ❓ Options:',
      '    - A, recommended: fix it. The case is real.',
      '    - B: skip. The path is rare.',
    ].join('\n'),
  );
  assert.equal(
    waiting.agent,
    'paste: everything above the delimiter into your message, unaltered\npointer: none until the user answers F2; answers resumes this run',
  );
  const resumed = s.call('answers', { answers: [{ id: 'F2', action: 'skip', reason: 'you: 0 is never configured' }] });
  assert.match(resumed.agent, /^next: call close$/m);
  const green = s.call('close');
  assert.match(green.user, /^`GREEN: nothing left to fix or re-review, checks pass`\\$/m);
  assert.match(green.user, /^- \*\*F2\*\* 🐛🤔 `src\/jobs\/sync\.ts:63`: `retries \|\| 3` treats 0 as unset\\\n {2}⏭️ you: 0 is never configured$/m);
  assert.doesNotMatch(green.user, /Waiting on you|~~/);
  assert.match(green.agent, /^pointer: \/ca-commit \(user-invoked\), since every fix was re-reviewed$/m);
});

withSandbox('every save records the phase the run is in, for the loop panel to mirror', (s) => {
  const phase = () => s.state().phase;
  s.call('start', { level: 'medium', target: 't' });
  assert.equal(phase(), 'reviewing');
  s.call('report', { ...VERIFIED, ...judged([fix(1), fix(2)]) });
  assert.equal(phase(), 'fixing');
  s.call('outcomes', {
    outcomes: [
      { id: 'F1', outcome: 'fixed' },
      { id: 'F2', outcome: 'parked', kind: 'user', tried: 'no case goes red', options: OPTIONS },
    ],
  });
  // F1's fix awaits its delta round.
  assert.equal(phase(), 'reviewing');
  s.call('report', { spec: true, level: 'low', checks: 'baseline', failing: 0, delta_over: ['F1'], candidates: [] });
  assert.equal(phase(), 'waiting');
  s.call('close');
  assert.equal(phase(), 'waiting');
  s.call('answers', { answers: [{ id: 'F2', action: 'skip', reason: 'you: rare' }] });
  s.call('close');
  assert.equal(phase(), 'green');
});

withSandbox('under --auto a question of worth the arbiter rules keeps the run off waiting', (s) => {
  const phase = () => s.state().phase;
  s.call('start', { level: 'medium', target: 't', autonomous: true });
  s.call('report', { ...VERIFIED, ...judged([fix(1)]) });
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'worth', options: OPTIONS }] });
  assert.equal(phase(), 'reviewing');
  s.call('answers', { answers: [{ id: 'F1', action: 'skip', reason: 'arbiter: rare' }] });
  s.call('close');
  assert.equal(phase(), 'green');
});

withSandbox('a run that closes on its stop records the phase stopped', (s) => {
  const phase = () => s.state().phase;
  loopWithFix(s, 2);
  s.call('outcomes', { outcomes: [{ id: 'F2', outcome: 'fixed' }] });
  s.call('report', { ...VERIFIED, delta_over: ['F1', 'F2'], arbiter: {}, candidates: [] });
  s.call('report', { ...VERIFIED, ...judged([{ ...bug(1), same_as: 'F1' }, fix(8)]) });
  // Tripped, the run still works until it closes.
  assert.notEqual(phase(), 'stopped');
  s.call('close', { standing: [1, 3].map((n) => ({ id: `F${n}`, options: OPTIONS })) });
  assert.equal(phase(), 'stopped');
});

withSandbox('a decline the user overruled rows at the close and leaves held', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([bug(1, { ruling: 'decline', opinion: 'rare' })]) });
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'routed', route: 'A', reason: 'fixed at your request' }] });
  assert.equal(s.call('held').user, 'Nothing was declined.');
  s.call('report', { ...VERIFIED, delta_over: ['F1'], arbiter: {}, candidates: [] });
  s.call('report', { ...VERIFIED, arbiter: {}, candidates: [] });
  const green = s.call('close');
  assert.match(green.user, /^`GREEN: /);
  assert.match(green.user, /^- \*\*F1\*\* /m);
  assert.doesNotMatch(green.user, /declined/);
});

withSandbox('answering after WAITING keeps the stop counts; after a STOP they start fresh', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1), fix(2)]) });
  s.call('outcomes', { outcomes: [{ id: 'F2', outcome: 'parked', kind: 'user', options: OPTIONS }] });
  let last = 1;
  const novel = () => {
    s.call('outcomes', { outcomes: [{ id: `F${last}`, outcome: 'fixed' }] });
    const id = s.call('report', { ...VERIFIED, delta_over: [`F${last}`], ...judged([fix(last + 10)]) });
    last = Number(/\*\*F(\d+)\*\*/.exec(id.user)?.[1]);
    return id;
  };
  novel();
  novel();
  novel();
  s.call('outcomes', { outcomes: [{ id: `F${last}`, outcome: 'fixed' }] });
  s.call('report', { ...VERIFIED, delta_over: [`F${last}`], arbiter: {}, candidates: [] });
  s.call('report', { ...VERIFIED, arbiter: {}, candidates: [] });
  assert.match(s.call('close').user, /^`WAITING: /);
  s.call('answers', { answers: [{ id: 'F2', action: 'queue' }] });
  last = 2;
  const stopped = novel();
  assert.match(stopped.agent, /stops on fourth_novel_round — R2–R4, R7$/m);
  s.call('close', { standing: [{ id: `F${last}`, options: OPTIONS }] });
  const continued = s.call('answers', { answers: [{ id: `F${last}`, action: 'queue' }] });
  assert.match(continued.agent, /^next: apply F\d+$/m);
  assert.doesNotMatch(novel().agent, /stops/);
});

withSandbox('a new start over a stopped run continues it; over a green one it starts afresh', (s) => {
  loopWithFix(s, 2);
  s.call('report', { ...VERIFIED, arbiter: {}, candidates: [{ ...bug(1), same_as: 'F1' }] });
  s.call('close', {
    standing: [
      { id: 'F1', options: OPTIONS },
      { id: 'F2', options: OPTIONS },
    ],
  });
  const continued = s.call('start', { level: 'high', target: 't' });
  assert.match(continued.agent, /^continuing the stopped run from R3, its stop counts fresh$/m);
  assert.match(continued.agent, /^still parked: F1, F2$/m);
  assert.match(s.call('close').agent, /^input error: no ending reached: a certifying pass is due$/m);
  const round = s.call('report', { ...VERIFIED, ...judged([fix(9)]) });
  assert.match(round.user, /^\*\*R3\*\* 🔎 certifying · high · /m);
  assert.match(round.user, /^- \*\*F3\*\* /m);
  s.write('src/a.ts', 'export const a = 3;\n');
  s.call('outcomes', { outcomes: [{ id: 'F3', outcome: 'fixed' }] });
  s.call('report', { ...VERIFIED, delta_over: ['F3'], arbiter: {}, candidates: [] });
  s.call('answers', { answers: [{ id: 'F1', action: 'skip', reason: 'r' }, { id: 'F2', action: 'skip', reason: 'r' }] });
  assert.match(s.call('close').user, /^`GREEN: /);
  s.call('start', { level: 'medium', target: 't' });
  const fresh = s.call('report', { ...VERIFIED, ...judged([fix(9)]) });
  assert.match(fresh.user, /^\*\*R1\*\* .*\n\n- \*\*F1\*\* /);
});

withSandbox('a new start over a run still at work or waiting picks it up where it stands; fresh: true starts over', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1), fix(2)]) });
  const fixing = s.call('start', { level: 'medium', target: 't' });
  assert.match(fixing.agent, /^continuing this session's unfinished run \(fixing, 1 round reported, at medium over t\)/m);
  assert.match(fixing.agent, /^next: apply F1, F2$/m);
  s.write('src/a.ts', 'export const a = 2;\n');
  s.call('outcomes', {
    outcomes: [
      { id: 'F1', outcome: 'fixed' },
      { id: 'F2', outcome: 'parked', kind: 'user', options: OPTIONS },
    ],
  });
  s.call('report', { ...VERIFIED, delta_over: ['F1'], arbiter: {}, candidates: [] });
  assert.match(s.call('close').user, /^`WAITING: /);
  const waiting = s.call('start', { level: 'medium', target: 't' });
  assert.match(waiting.agent, /^continuing this session's unfinished run \(waiting, 2 rounds reported, at medium over t\)/m);
  assert.match(waiting.agent, /^still parked: F2$/m);
  assert.match(waiting.agent, /^next: hand answers the user's replies to F2/m);
  assert.match(s.call('answers', { answers: [{ id: 'F2', action: 'queue' }] }).agent, /^next: apply F2$/m);
  s.call('start', { level: 'medium', target: 't', fresh: true });
  const fresh = s.call('report', { ...VERIFIED, ...judged([fix(9)]) });
  assert.match(fresh.user, /^\*\*R1\*\* .*\n\n- \*\*F1\*\* /);
});

withSandbox('a pickup hands a waiting run its close where a stop tripped, and names the level and target it keeps', (s) => {
  s.call('start', { level: 'low', target: 't-old' });
  s.call('report', { ...VERIFIED, ...judged([fix(1)]) });
  const other = s.call('start', { level: 'high', target: 't-new' });
  assert.match(other.agent, /^continuing this session's unfinished run \(fixing, 1 round reported, at low over t-old\)/m);
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user', options: OPTIONS }] });
  s.call('answers', { answers: [{ id: 'F1', action: 'queue' }] });
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user', tried: 'the fix broke `f1.test.ts`' }] });
  const tripped = s.call('start', { level: 'low', target: 't-old' });
  assert.match(tripped.agent, /the run stops on asked_twice — F1$/m);
  assert.doesNotMatch(tripped.agent, /hand answers/);
});

withSandbox('a --auto pickup switches the run hands off first: a question of worth goes to the arbiter, a novelty stop lifts', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1)]) });
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'worth', options: OPTIONS }] });
  const worth = s.call('start', { level: 'medium', target: 't', autonomous: true });
  assert.match(worth.agent, /^next: put F1 to the arbiter/m);

  s.call('start', { level: 'medium', target: 't', fresh: true });
  const { certifying, delta } = rounds(s);
  certifying([fix(1)]);
  delta(1, [fix(2)]);
  delta(2, [fix(3)]);
  delta(3, [fix(4)]);
  assert.match(delta(4, [fix(5)]).agent, /the run stops on fourth_novel_round — R2–R5$/m);
  const lifted = s.call('start', { level: 'medium', target: 't', autonomous: true });
  assert.match(lifted.agent, /^next: apply F5$/m);
  assert.doesNotMatch(lifted.agent, /stops on/);
});

withSandbox('ledger prints the finder-brief block for the agent only', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  assert.equal(s.call('ledger').agent, 'ledger: empty, nothing skipped or refuted yet');
  assert.equal(s.call('ledger', { same_as: true }).agent, 'ledger: the run holds no other findings yet');
  s.call('report', {
    ...VERIFIED,
    ...judged([
      { ...REUSE, ruling: 'decline', opinion: 'no abort signal there' },
      { ...bug(9), verdict: 'refuted', evidence: 'guarded at `f9.ts:3`' },
      fix(1, { also: ['src/g1.ts:5'] }),
    ]),
  });
  const out = s.call('ledger');
  assert.equal(out.user, '');
  assert.equal(
    out.agent,
    [
      'ledger, for every finder brief:',
      'Omit a candidate matching an entry below — same defect at the same location for the same reason; a different mechanism at a listed location, or a declined or refuted entry whose reason the tree no longer bears out, is new.',
      '- F1 `src/api/client.ts:88`, `src/api/admin.ts:12`: reimplements `retry()` from `utils/retry.ts` — skipped: ⚖️ declined: no abort signal there',
      '- `src/f9.ts:9`: bug 9 — refuted: guarded at `f9.ts:3`',
    ].join('\n'),
  );
  // What the finder-brief block leaves out, listed on request for the session's own same_as tags.
  const others = (status: string) =>
    ["the run's other findings, for your same_as tags and never for a finder brief:", `- F2 \`src/f1.ts:1\`, \`src/g1.ts:5\`: bug 1 — ${status}`].join('\n');
  assert.equal(s.call('ledger', { same_as: true }).agent, others('queued'));
  const next = s.call('outcomes', { outcomes: [{ id: 'F2', outcome: 'fixed' }] });
  assert.ok(next.agent.includes(out.agent), 'the ledger rides with the suggestion of a gate call');
  assert.match(next.agent, /delta_over \["F2"\] \(F2 `src\/f1\.ts:1` \+ `src\/g1\.ts:5`\)/);
  assert.ok(!next.agent.includes("the run's other findings"), 'the same_as listing never rides with a gate call');
  assert.equal(s.call('ledger', { same_as: true }).agent, others('fixed'));
  s.call('report', { ...VERIFIED, delta_over: ['F2'], arbiter: {}, candidates: [{ ...bug(8), verdict: 'refuted', evidence: 'e'.repeat(300) }] });
  assert.match(s.call('ledger').agent, /^- `src\/f8\.ts:8`: bug 8 — refuted: e{200}…$/m);
});

withSandbox("an arbiter's own finding renders under the class of the fix it answers; a back-out skips that finding", (s) => {
  loopWithFix(s);
  const out = s.call('report', {
    ...VERIFIED,
    delta_over: ['F1'],
    arbiter: {
      trajectory: 'polishing settled lines',
      findings: [
        { against: 'F1', action: 'back out', summary: 'the fix for F1 adds 40 lines for a path no caller takes', change: 'revert F1' },
        { against: 'F1', action: 'shrink', summary: 'the fix for F1 again', change: 'x' },
      ],
    },
    candidates: [],
  });
  assert.equal(
    out.user,
    [
      '**R2** 🔬 delta over F1 · medium · 1 found · 1 new · ⚖️ 0 declined · checks pass',
      '',
      '⚖️ *“polishing settled lines”*',
      '',
      '- **F2** 🐛 `src/f1.ts:1`: the fix for F1 adds 40 lines for a path no caller takes\\',
      '  back out: revert F1',
    ].join('\n'),
  );
  assert.match(out.agent, /^not queued: the arbiter already answered F1's fix$/m);
  assert.match(out.agent, /^next: apply F2$/m);
  const backedOut = s.call('outcomes', { outcomes: [{ id: 'F2', outcome: 'fixed' }] });
  assert.equal(
    backedOut.user,
    [
      '- **F1** 🐛 `src/f1.ts:1`: bug 1\\',
      '  ⚖️ backed out by F2: the fix for F1 adds 40 lines for a path no caller takes',
      '- **F2** ~~🐛 `src/f1.ts:1`: the fix for F1 adds 40 lines for a path no caller takes~~',
    ].join('\n'),
  );
  const wrong = s.call('report', {
    ...VERIFIED,
    delta_over: ['F2'],
    arbiter: { findings: [{ against: 'F1', action: 'shrink', summary: 's', change: 'c' }] },
    candidates: [],
  });
  assert.equal(wrong.status, 2);
  assert.match(wrong.agent, /against: F1 has no applied fix to answer/);
});

withSandbox('the round header and the verdict line say how the checks stand, in the same words', (s) => {
  const said = (checks: Record<string, unknown>) => {
    s.call('start', { level: 'medium', target: 't', fresh: true });
    const round = s.call('report', { spec: true, ...checks, candidates: [] });
    assert.equal(round.status, 0, round.agent);
    return [round.user.split(' · ').at(-1), s.call('close').user.split('\n')[0]];
  };
  const verdict = (words: string) => `\`GREEN: nothing left to fix or re-review, ${words}\`\\`;
  const same = (words: string) => [words, verdict(words)];
  const baseline = (failing: number, accepted?: number) => said({ checks: 'baseline', failing, accepted });
  assert.deepEqual(baseline(0), same('checks pass'));
  assert.deepEqual(baseline(3), same('3 checks failing as before the run'));
  assert.deepEqual(baseline(1), same('1 check failing as before the run'));
  assert.deepEqual(baseline(3, 1), same('3 checks failing as before the run, 1 more accepted'));
  assert.deepEqual(baseline(0, 1), same('1 check failing, accepted'));
  assert.deepEqual(baseline(0, 2), same('2 checks failing, accepted'));
  assert.deepEqual(said({ checks: 'none' }), ['no checks', verdict('the project has no checks')]);
});

withSandbox('the ending gives the last count of failing checks reported', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, failing: 3, ...judged([fix(1), fix(2)]) });
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }, { id: 'F2', outcome: 'parked', kind: 'user', options: OPTIONS }] });
  s.call('report', { ...VERIFIED, failing: 1, delta_over: ['F1'], candidates: [] });
  assert.match(s.call('close').user, /^`WAITING: nothing left to fix or re-review, 1 check failing as before the run; 1 parked — F2`\\$/m);
});

withSandbox('close takes the checks as they stand, so no ending passes over a red parked, or accepted by the user', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1)]) });
  const settled = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'skipped', reason: 'a case passes' }] });
  assert.match(settled.agent, /^next: call close$/m);
  const bare = s.call('close', { checks: 'red', failing: 0 });
  assert.equal(bare.status, 2);
  assert.match(bare.agent, /^input error: input\.checks: red, with nothing parked: settle it or park it for the user$/m);
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user', tried: 'the red survives the revert', options: OPTIONS }] });
  assert.match(s.call('close', { checks: 'red', failing: 0 }).user, /^`WAITING: nothing left to fix or re-review, checks red; 1 parked — F1`\\$/m);
  s.call('answers', { answers: [{ id: 'F1', action: 'skip', reason: 'you: ship it' }] });
  assert.match(s.call('close', { accepted: 1 }).agent, /^input error: input\.checks: missing$/m);
  const accepted = s.call('close', { checks: 'baseline', failing: 0, accepted: 1 });
  assert.match(accepted.user, /^`GREEN: nothing left to fix or re-review, 1 check failing, accepted`\\$/m);
});

withSandbox('a stop states the checks under its verdict, in the words of the round header', (s) => {
  const stopped = (checks: Record<string, unknown>) => {
    s.call('start', { level: 'medium', target: 't', fresh: true });
    s.call('report', { ...VERIFIED, ...checks, ...judged([fix(1)]) });
    for (const action of ['queue', '']) {
      s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user', options: OPTIONS }] });
      if (action) s.call('answers', { answers: [{ id: 'F1', action }] });
    }
    const [verdict, below] = s.call('close', {}).user.split('\n');
    assert.match(verdict, /^`STOP: asked_twice — F1`/);
    return below;
  };
  assert.equal(stopped({}), 'Checks pass\\');
  assert.equal(stopped({ failing: 2 }), '2 checks failing as before the run\\');
  assert.equal(stopped({ checks: 'red' }), 'Checks red\\');
  assert.equal(stopped({ checks: 'none', failing: undefined }), 'No checks\\');
});

withSandbox('a report without the state of the checks is rejected', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  const noChecks = s.call('report', { spec: true, candidates: [] });
  assert.equal(noChecks.status, 2);
  assert.match(noChecks.agent, /input\.checks: missing/);
  for (const [counts, message] of [
    [{ failing: undefined }, /input\.failing: missing/],
    [{ failing: -1 }, /input\.failing: expected a whole number/],
    [{ accepted: 'one' }, /input\.accepted: expected a whole number/],
  ] as const) {
    const out = s.call('report', { ...VERIFIED, ...counts, candidates: [] });
    assert.equal(out.status, 2);
    assert.match(out.agent, message);
  }
  assert.equal(s.call('answers', { answers: [] }).status, 2);
});

withSandbox('the arbiter answers a routed fix like an applied one', (s) => {
  loopWithFix(s, 2);
  s.call('outcomes', { outcomes: [{ id: 'F2', outcome: 'routed', route: 'A', reason: 'aligned the code' }] });
  const out = s.call('report', {
    ...VERIFIED,
    delta_over: ['F1', 'F2'],
    arbiter: { findings: [{ against: 'F2', action: 'shrink', summary: 'the route for F2 rewrote more than it needed', change: 'keep the guard '.repeat(8) }] },
    candidates: [],
  });
  assert.equal(out.status, 0);
  assert.doesNotMatch(out.agent, /^warning:/m);
  assert.match(out.agent, /^next: apply F3$/m);
});

withSandbox('answers names the overrule route for a finding the arbiter declined', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([bug(1, { ruling: 'decline', opinion: 'not worth it' })]) });
  const out = s.call('answers', { answers: [{ id: 'F1', action: 'queue' }] });
  assert.equal(out.status, 2);
  assert.match(
    out.agent,
    /^input error: input\.answers\[0\]\.id: F1 was declined by the arbiter: to overrule it, apply the fix and call outcomes$/m,
  );
});

withSandbox("at every level, a delta round that kept a finding is reported with the arbiter's reply", (s) => {
  assert.match(loopWithFix(s).agent, /; call report with delta_over \["F1"\] \(F1 `src\/f1\.ts:1`\) and that level and, where it kept a finding, the arbiter's reply$/m);
  s.call('start', { level: 'inline', target: 't', fresh: true });
  s.call('report', { spec: false, checks: 'baseline', failing: 0, candidates: [bug(1)] });
  s.write('src/a.ts', 'export const a = 3;\n');
  assert.match(s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }] }).agent, /; call report with delta_over \["F1"\] \(F1 `src\/f1\.ts:1`\) and that level and, where it kept a finding, the arbiter's reply$/m);
  const closing = s.call('report', { spec: false, checks: 'baseline', failing: 0, delta_over: ['F1'], candidates: [] });
  assert.match(closing.agent, /^next: call close$/m);
  assert.match(s.call('close').user, /^Every pass ran unverified · ⚖️ R1 ran unjudged\\$/m);
});

withSandbox('a certifying re-find the arbiter declines leaves the fix standing and is recorded as declined', (s) => {
  loopWithFix(s);
  s.call('report', { ...VERIFIED, delta_over: ['F1'], arbiter: {}, candidates: [] });
  const out = s.call('report', {
    ...VERIFIED,
    ...judged([{ ...bug(1), same_as: 'F1', ruling: 'decline', opinion: 'the fix stands; the re-find is a nit' }]),
  });
  assert.doesNotMatch(out.agent, /fix_not_taking/);
  assert.match(out.agent, /^next: call close$/m);
  assert.match(out.user, /· 1 found · 1 new · ⚖️ 1 declined ·/);
  assert.match(s.call('ledger').agent, /^- F2 `src\/f1\.ts:1`: bug 1 — skipped: ⚖️ declined: the fix stands; the re-find is a nit$/m);
  assert.match(s.call('held').user, /\*\*F2\*\*/);
});

withSandbox('the arbiter may shrink a routed fix but never back out the route the user picked', (s) => {
  loopWithFix(s, 2);
  s.call('outcomes', { outcomes: [{ id: 'F2', outcome: 'routed', route: 'A', reason: 'aligned the code' }] });
  const back = s.call('report', {
    ...VERIFIED,
    delta_over: ['F1', 'F2'],
    arbiter: { findings: [{ against: 'F2', action: 'back out', summary: 's', change: 'c' }] },
    candidates: [],
  });
  assert.equal(back.status, 2);
  assert.match(back.agent, /^input error: input\.arbiter\.findings\[0\]\.action: F2 took the route the user picked, so it can be shrunk, never backed out$/m);
});

// ── --auto ───────────────────────────────────────────────────────────────────────────────

const ANNOTATE = [{ ...ROUTES[0], recommended: false }, { ...ROUTES[1], recommended: true }];

withSandbox('start records a hands-off run, a relaunch keeps it, a fresh run drops it, and the stop pointer names --auto', (s) => {
  const typed = s.call('start', { level: 'medium', target: 't', autonomous: 'yes' });
  assert.match(typed.agent, /^input error: input\.autonomous: expected true, or leave it out$/m);
  s.call('start', { level: 'medium', target: 't', autonomous: true });
  s.call('report', { ...VERIFIED, ...judged([fix(1), fix(2)]) });
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user', options: OPTIONS }] });
  s.call('answers', { answers: [{ id: 'F1', action: 'queue' }] });
  const again = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user', tried: 'the fix broke `f1.test.ts`' }] });
  assert.match(again.agent, /the run stops on asked_twice — F1$/m);
  // A stop tripped and not yet closed keeps the run at work: a start hands back the close, the stop standing.
  assert.match(s.call('start', { level: 'medium', target: 't' }).agent, /the run stops on asked_twice — F1$/m);
  const closed = s.call('close', { standing: [{ id: 'F2', options: OPTIONS }] });
  assert.match(closed.agent, /^pointer: \/ca-review --auto \(user-invoked\) once the standing findings are settled/m);
  const continued = s.call('start', { level: 'medium', target: 't' });
  assert.match(continued.agent, /^continuing the stopped run from R2, its stop counts fresh, --auto standing$/m);
  // The stop parked F2 as the user's: it waits on them rather than holding the close for the arbiter.
  s.call('report', { ...VERIFIED, arbiter: {}, candidates: [] });
  assert.match(s.call('close').user, /^`WAITING: nothing left to fix or re-review, checks pass; 2 parked — F1, F2`\\$/m);
  s.call('start', { level: 'medium', target: 't', fresh: true });
  s.call('report', { ...VERIFIED, ...judged([fix(1)]) });
  const fresh = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'worth', options: OPTIONS }] });
  assert.match(fresh.user, /❓ Options:/);
  assert.match(fresh.agent, /^parked: F1; keep working/m);
});

withSandbox('answers switches --auto on mid-run, with no answer, lifting a pending novelty stop and never a churn stop', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  assert.equal(s.call('answers', { answers: [] }).status, 2);
  const { certifying, delta } = rounds(s);
  certifying([fix(1)]);
  delta(1, [fix(2)]);
  delta(2, [fix(3)]);
  delta(3, [fix(4)]);
  assert.match(delta(4, [fix(5)]).agent, /the run stops on fourth_novel_round — R2–R5$/m);
  const switched = s.call('answers', { autonomous: true });
  assert.equal(switched.status, 0);
  assert.match(switched.agent, /^next: apply F5$/m);
  assert.doesNotMatch(switched.agent, /stops on/);
  delta(5, [fix(6)]);
  assert.doesNotMatch(delta(6, [fix(7)]).agent, /fourth_novel_round/);
  s.call('outcomes', { outcomes: [{ id: 'F7', outcome: 'fixed' }] });
  s.call('report', { ...VERIFIED, delta_over: ['F7'], arbiter: {}, candidates: [] });
  const stood = s.call('report', { ...VERIFIED, arbiter: {}, candidates: [{ ...bug(1), same_as: 'F1' }] });
  assert.match(stood.agent, /the run stops on fix_not_taking — F1$/m);
  assert.match(s.call('answers', { autonomous: true }).agent, /the run stops on fix_not_taking — F1$/m);
});

withSandbox("under --auto a question of worth is rowed as the arbiter's call and holds the close until answers records its choice; the switch re-renders the next block", (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1), fix(2), fix(3)]) });
  const before = s.call('outcomes', {
    outcomes: [
      { id: 'F1', outcome: 'parked', kind: 'worth', options: OPTIONS },
      { id: 'F2', outcome: 'parked', kind: 'user', options: OPTIONS },
    ],
  });
  assert.equal((before.user.match(/❓ Options:/g) ?? []).length, 2);
  assert.match(before.agent, /^parked: F1, F2; keep working/m);
  s.call('answers', { autonomous: true });
  s.write('src/a.ts', 'export const a = 2;\n');
  const round = s.call('outcomes', { outcomes: [{ id: 'F3', outcome: 'fixed' }] });
  assert.match(round.agent, /^arbiter: F1 awaits its choice; send it with the gate call's message, where it sends one, and record it through answers$/m);
  const quiet = s.call('report', { ...VERIFIED, delta_over: ['F3'], arbiter: {}, candidates: [] });
  assert.match(quiet.agent, /^next: put F1 to the arbiter for its choices in a message of their own, as ARBITER\.md says, then record them through answers$/m);
  const blocked = s.call('close');
  assert.equal(blocked.status, 2);
  assert.match(blocked.agent, /^input error: no ending reached: F1 awaits the arbiter's choice$/m);
  const reparked = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'worth', options: OPTIONS }] });
  assert.equal(
    reparked.user,
    [
      '- **F1** 🐛 `src/f1.ts:1`: bug 1\\',
      '  → input 1 → wrong output\\',
      '  🔍 `f1.ts:1` reads it',
      "  - ⚖️ Arbiter's call:",
      '    - A, recommended: fix it. The case is real.',
      '    - B: skip. The path is rare.',
    ].join('\n'),
  );
  assert.match(reparked.agent, /^parked for the arbiter: F1$/m);
  const ruled = s.call('answers', { answers: [{ id: 'F1', action: 'skip', reason: '⚖️ the path is rare' }] });
  assert.match(ruled.agent, /^next: call close$/m);
  const waiting = s.call('close');
  assert.match(waiting.user, /^`WAITING: nothing left to fix or re-review, checks pass; 1 parked — F2`\\$/m);
  assert.match(waiting.user, /^- \*\*F2\*\* .*\n(?:.*\n)*? {2}- ❓ Options:$/m);
  assert.doesNotMatch(waiting.user, /Arbiter's call/);
});

withSandbox('a stop hands the unruled questions of worth back to the user under options, and answering continues the run with the flag standing', (s) => {
  s.call('start', { level: 'medium', target: 't', autonomous: true });
  s.call('report', { ...VERIFIED, ...judged([fix(1), fix(2)]) });
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'worth', options: OPTIONS }] });
  s.call('answers', { answers: [{ id: 'F1', action: 'queue' }] });
  const again = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'worth', tried: 'the fix broke `f1.test.ts`' }] });
  assert.match(again.agent, /stops on asked_twice — F1$/m);
  const closed = s.call('close', { standing: [{ id: 'F2', options: OPTIONS }] });
  assert.match(closed.user, /^⏸️ \*\*Waiting on you\*\* \(answer as F1: A, F2: A\)$/m);
  assert.equal((closed.user.match(/❓ Options:/g) ?? []).length, 2);
  assert.doesNotMatch(closed.user, /Arbiter's call/);
  const continued = s.call('answers', { autonomous: true, answers: [{ id: 'F2', action: 'queue' }] });
  assert.match(continued.agent, /^next: apply F2$/m);
  s.write('src/a.ts', 'export const a = 2;\n');
  const round = s.call('outcomes', { outcomes: [{ id: 'F2', outcome: 'fixed' }] });
  assert.match(round.agent, /^arbiter: F1 awaits its choice; send it with the gate call's message/m);
});

withSandbox("a parked outcome carries its kind, and a reverted batch's members take the head's", (s) => {
  s.call('start', { level: 'medium', target: 't', autonomous: true });
  s.call('report', { ...VERIFIED, ...judged([fix(1), fix(2), fix(3)]) });
  const bare = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', options: OPTIONS }] });
  assert.equal(bare.status, 2);
  assert.match(bare.agent, /^input error: input\.outcomes\[0\]\.kind: a parked finding is worth, a question of whether its fix is worth it, or user, what only the user can settle$/m);
  const typed = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'maybe', options: OPTIONS }] });
  assert.match(typed.agent, /input\.outcomes\[0\]\.kind: "maybe" is not one of worth, user/);
  const reverted = s.call('outcomes', {
    outcomes: [{ id: 'F1', outcome: 'parked', kind: 'worth', with: ['F2', 'F3'], tried: 'reverted the batch; `f1.test.ts` stays red', options: OPTIONS }],
  });
  assert.match(reverted.user, /Arbiter's call/);
  const findings = s.state().findings as { id: number; kind?: string }[];
  assert.deepEqual(findings.map((f) => f.kind), ['worth', 'worth', 'worth']);
  s.call('answers', { answers: [{ id: 'F1', action: 'skip', reason: '⚖️ not worth a second attempt' }] });
  assert.match(s.call('close').user, /^`GREEN: /);
});

withSandbox('under --auto a spec finding takes its recommended route: the advice names it at report and on a batch, and the switch takes the routes parked before it', (s) => {
  s.call('start', { level: 'medium', target: 't', autonomous: true });
  const missing = s.call('report', { ...VERIFIED, ...judged([{ ...SPEC, ruling: 'fix', opinion: 'ok' }]) });
  assert.equal(missing.status, 2);
  assert.match(missing.agent, /^input error: input\.candidates\[0\]\.options: under --auto a spec finding carries its routes as options, since the run takes the recommended one$/m);
  const flagged = s.call('report', { ...VERIFIED, ...judged([{ ...SPEC, ruling: 'fix', opinion: 'ok', options: ANNOTATE }, fix(2)]) });
  assert.match(flagged.agent, /^next: apply F2\nnext: take the recommended route of F1 \(B: annotate the spec\), as SKILL\.md's Hands off says\nthen: call outcomes over F1, F2$/m);

  s.call('start', { level: 'medium', target: 't', fresh: true });
  const parked = s.call('report', {
    ...VERIFIED,
    ...judged([{ ...SPEC, ruling: 'fix', opinion: 'ok', options: ROUTES }, { ...SPEC, section: 'Quotas §4', ruling: 'fix', opinion: 'ok', options: ANNOTATE }, fix(3)]),
  });
  assert.match(parked.agent, /^next: park F1, F2 with the two routes as options, since the user picks the route$/m);
  s.write('src/a.ts', 'export const a = 2;\n');
  s.call('outcomes', {
    outcomes: [
      { id: 'F1', outcome: 'parked', kind: 'user' },
      { id: 'F2', outcome: 'parked', kind: 'user' },
      { id: 'F3', outcome: 'fixed' },
    ],
  });
  // One call carries the switch and queues the align route; the annotate route is taken through outcomes after it.
  const switched = s.call('answers', { autonomous: true, answers: [{ id: 'F1', action: 'queue' }] });
  assert.match(switched.agent, /delta_over \["F3"\]/);
  const delta = s.call('report', { ...VERIFIED, delta_over: ['F3'], arbiter: {}, candidates: [] });
  // The answer picked the align route, so the batch applies it.
  assert.match(delta.agent, /^next: apply F1\nthen: call outcomes over F1$/m);
  const taken = s.call('outcomes', {
    outcomes: [
      { id: 'F1', outcome: 'fixed' },
      { id: 'F2', outcome: 'routed', route: 'B', reason: 'spec annotated: per user is deliberate', revision: 'the limit keys per user, deliberately' },
    ],
  });
  assert.match(taken.agent, /delta_over \["F1","F2"\]/);
  s.call('report', { ...VERIFIED, delta_over: ['F1', 'F2'], arbiter: {}, candidates: [] });
  const green = s.call('close');
  assert.match(green.user, /^`GREEN: /);
  assert.match(green.user, /\n\n📝 \*\*\/ca-compound material\*\* — the spec revisions this run annotated\n\n- \*\*F2\*\* `spec: Quotas §4`: the limit keys per user, deliberately$/);
  assert.equal(green.agent.split('\n').at(-1), 'pointer: /ca-commit (user-invoked), since every fix was re-reviewed');
});

withSandbox('a WAITING close lists the spec revisions and still renders no pointer, and a close without any lists none', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([{ ...SPEC, ruling: 'fix', opinion: 'ok', options: ROUTES }, fix(2)]) });
  s.call('outcomes', {
    outcomes: [
      { id: 'F1', outcome: 'routed', route: 'B', reason: 'spec annotated', revision: 'per user is deliberate' },
      { id: 'F2', outcome: 'parked', kind: 'user', options: OPTIONS },
    ],
  });
  s.call('report', { ...VERIFIED, delta_over: ['F1'], arbiter: {}, candidates: [] });
  const waiting = s.call('close');
  assert.match(waiting.user, /^`WAITING: /);
  assert.match(waiting.user, /📝 \*\*\/ca-compound material\*\*/);
  assert.equal(waiting.agent.split('\n').at(-1), 'pointer: none until the user answers F2; answers resumes this run');
  s.call('start', { level: 'medium', target: 't', fresh: true });
  s.call('report', { ...VERIFIED, ...judged([{ ...SPEC, ruling: 'fix', opinion: 'ok', options: ROUTES }]) });
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'routed', route: 'A', reason: 'code aligned' }] });
  s.call('report', { ...VERIFIED, delta_over: ['F1'], arbiter: {}, candidates: [] });
  const green = s.call('close');
  assert.match(green.user, /^`GREEN: /);
  assert.doesNotMatch(green.user, /compound/);
  assert.equal(green.agent.split('\n').at(-1), 'pointer: /ca-commit (user-invoked), since every fix was re-reviewed');
});

// ── a review without edits ─────────────────────────────────────────────────────────────────────

const REVIEWED = (n: string) => `\`REVIEWED: ${n}, nothing edited\` · say "fix them" to go on`;

// A review without edits, at medium, whose report kept the candidates ruled fix.
function reviewed(s: ReturnType<typeof sandbox>, candidates: Record<string, unknown>[], start: Record<string, unknown> = {}) {
  s.call('start', { level: 'medium', target: 't', no_edits: true, ...start });
  return s.call('report', { ...VERIFIED, ...judged(candidates) });
}

withSandbox('a review without edits ends on its findings: the count, each serious decline, and no step handed over', (s) => {
  const out = reviewed(s, [
    { ...LRU, ruling: 'fix', opinion: 'one line' },
    { ...SPEC, ruling: 'fix', opinion: 'ok', options: ROUTES },
    bug(3, { ruling: 'decline', opinion: 'the path is test-only' }),
    { ...REUSE, ruling: 'decline', opinion: 'no abort signal there' },
  ]);
  assert.equal(out.status, 0);
  assert.equal(
    out.user,
    [
      '🐛 correctness · 📜 spec · ⚖️ arbiter',
      '',
      '**R1** 🔎 certifying · medium · 4 found · 4 new · ⚖️ 2 declined · checks pass',
      '',
      '- **F1** 🐛 `src/cache/lru.ts:42`: `evict()` drops the entry it just inserted\\',
      '  → capacity=2, set a, b, c → `get(c)` is undefined',
      '- **F2** 📜 `spec: Rate limiting §2`: the limit is keyed per user, but the spec says per API key\\',
      '  → a user with 2 keys gets half the quota the spec promises',
      '  - ❓ Options:',
      '    - A, recommended: key the limit per API key. The spec is the contract.',
      '    - B: annotate the spec. Per user may have been deliberate.',
      '',
      REVIEWED('2 findings'),
      '',
      '- **F3** 🐛 `src/f3.ts:3`: bug 3\\',
      '  ⚖️ declined: the path is test-only',
    ].join('\n'),
  );
  assert.equal(out.handoff, undefined);
  assert.equal(
    out.shown,
    'paste: everything above the delimiter into your message, unaltered\nended: the review stops here without edits; end your message on the block, with no flow pointer',
  );
  assert.equal(s.state().phase, 'done');
  for (const kind of ['fix', 'round', 'close']) assert.deepEqual(s.hook(kind), { status: 0, stdout: '', stderr: '' });
  assert.ok(reviewed(s, [fix(1)]).user.endsWith(`\n\n${REVIEWED('1 finding')}`));
});

withSandbox('a review without edits still says the tree moved, and one that kept nothing ends as any other run', (s) => {
  s.call('start', { level: 'medium', target: 't', no_edits: true });
  s.write('src/a.ts', 'export const a = 2;\n');
  assert.equal(s.call('report', { ...VERIFIED, ...judged([fix(1)]) }).user.split('\n')[0], MOVED);
  const clean = reviewed(s, [bug(1, { ruling: 'decline', opinion: 'rare' })]);
  assert.doesNotMatch(clean.user, /REVIEWED/);
  assert.match(clean.agent, /^next: call close$/m);
  assert.match(s.call('close').user, /^`GREEN: /);
});

withSandbox('a spec finding of a review without edits needs its routes, which its row shows', (s) => {
  const out = reviewed(s, [{ ...SPEC, ruling: 'fix', opinion: 'ok' }]);
  assert.equal(out.status, 2);
  assert.match(out.agent, /^input error: input\.candidates\[0\]\.options: a review without edits shows a spec finding's two routes$/m);
});

withSandbox('"fix them" resumes a review without edits with its first batch, and the run then loops as any other', (s) => {
  reviewed(s, [fix(1), fix(2)]);
  const out = s.call('resume');
  assert.equal(out.status, 0);
  assert.equal(out.user, '');
  assert.equal(out.agent, 'next: apply F1, F2\nthen: call outcomes over F1, F2');
  s.write('src/a.ts', 'export const a = 2;\n');
  const batch = s.call('outcomes', { outcomes: [1, 2].map((id) => ({ id, outcome: 'fixed' })) });
  assert.equal(batch.handoff, 'round');
  assert.match(handedDiff(s, batch).text, /^\+export const a = 2;$/m);
  s.call('report', { ...VERIFIED, delta_over: ['F1', 'F2'], candidates: [] });
  assert.match(s.call('close').user, /^`GREEN: /);
});

withSandbox('a review without edits resumed in part skips the findings the user left', (s) => {
  reviewed(s, [fix(1), fix(2), fix(3), fix(4)]);
  const left = s.call('outcomes', { outcomes: [1, 3].map((id) => ({ id, outcome: 'skipped', reason: 'you: leave it' })) });
  assert.equal(left.handoff, undefined);
  assert.match(left.agent, /^recorded: the review stays ended; call resume once the user asks for the fixes$/m);
  assert.match(s.call('resume').agent, /^next: apply F2, F4$/m);
});

withSandbox("the user's own fixes after a review without edits leave it ended, and resuming starts on their delta round", (s) => {
  reviewed(s, [fix(1), fix(2)]);
  s.write('src/a.ts', 'export const a = 2;\n');
  const own = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }] });
  assert.equal(own.handoff, undefined);
  assert.doesNotMatch(own.agent, /^(next|then):/m);
  assert.equal(s.state().phase, 'done');
  const resumed = s.call('resume');
  assert.match(resumed.agent, /delta_over \["F1"\]/);
  assert.match(handedDiff(s, resumed).text, /^\+export const a = 2;$/m);
  assert.match(s.call('report', { ...VERIFIED, delta_over: ['F1'], candidates: [] }).agent, /^next: apply F2$/m);
});

withSandbox('a route picked in reply to a review without edits is recorded before it resumes, so the finding is applied rather than parked', (s) => {
  reviewed(s, [{ ...SPEC, ruling: 'fix', opinion: 'ok', options: ROUTES }, fix(2)]);
  const picked = s.call('answers', { answers: [{ id: 'F1', action: 'queue' }] });
  assert.equal(picked.status, 0);
  assert.equal(picked.handoff, undefined);
  assert.match(picked.agent, /^recorded: the review stays ended; call resume once the user asks for the fixes$/m);
  assert.equal(s.call('resume').agent, 'next: apply F1, F2\nthen: call outcomes over F1, F2');
  // A route left unpicked is parked for them, as in any run.
  reviewed(s, [{ ...SPEC, ruling: 'fix', opinion: 'ok', options: ROUTES }], { fresh: true });
  assert.match(s.call('resume').agent, /^next: park F1 with the two routes as options/m);
});

withSandbox('a new start after a review without edits begins a fresh run, and one asking for no edits never continues a run at work', (s) => {
  reviewed(s, [fix(1)]);
  assert.match(s.call('start', { level: 'medium', target: 't' }).agent, /^next: run Scope and the gate, then call report$/m);
  assert.match(s.call('report', { ...VERIFIED, ...judged([fix(9)]) }).user, /^\*\*R1\*\* .*\n\n- \*\*F1\*\* /);
  assert.match(s.call('start', { level: 'medium', target: 't', no_edits: true }).agent, /^next: run Scope and the gate, then call report$/m);
  // Relaunched before its report, as a compaction leads to, the run keeps the ask.
  s.call('start', { level: 'medium', target: 't' });
  assert.match(s.call('report', { ...VERIFIED, ...judged([fix(1)]) }).user, /^`REVIEWED: 1 finding, nothing edited`/m);
});

withSandbox('a hands-off review without edits stops the same, and resumes hands off', (s) => {
  const out = reviewed(s, [{ ...SPEC, ruling: 'fix', opinion: 'ok', options: ROUTES }], { autonomous: true });
  assert.match(out.user, /^`REVIEWED: 1 finding, nothing edited`/m);
  assert.match(s.call('resume').agent, /^next: take the recommended route of F1 \(A: key the limit per API key\)/m);
});

// ── what a run proves ──────────────────────────────────────────────────────────────────────────

const UNPROVEN = [
  { choice: 'apply the fix unproven', reasoning: 'The race is real, if rare.', recommended: true },
  { choice: 'leave it', reasoning: 'No test guards the change.' },
];
const BLOCKED = 'the race needs two processes, which the suite cannot start';

withSandbox('a fix whose case cannot be built is asked, then lands unproven, its row and the ending saying what blocked the case', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1)]) });
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'worth', tried: BLOCKED, options: UNPROVEN }] });
  assert.match(s.call('answers', { answers: [{ id: 'F1', action: 'queue' }] }).agent, /^next: apply F1$/m);
  s.write('src/a.ts', 'export const a = 2;\n');
  const out = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed', unproven: true }] });
  const row = `- **F1** ~~🐛 \`src/f1.ts:1\`: bug 1~~\\\n  🧪 unproven: ${BLOCKED}`;
  assert.equal(out.user, row);
  assert.doesNotMatch(out.agent, /asked_twice/);
  s.call('report', { ...VERIFIED, delta_over: ['F1'], candidates: [] });
  assert.equal(
    s.call('close').user,
    [
      '`GREEN: nothing left to fix or re-review, checks pass`\\',
      '1 fix unproven: F1\\',
      '🧾 1 certifying pass, 1 delta round · fixed 1 correctness',
      '',
      '🐛 correctness',
      '',
      row,
    ].join('\n'),
  );
});

withSandbox('an unproven fix takes what blocked its case with the outcome, and is refused without it or on another outcome', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1)]) });
  const bare = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed', unproven: true }] });
  assert.equal(bare.status, 2);
  assert.match(bare.agent, /^input error: input\.outcomes\[0\]\.tried: say what blocked the case of an unproven fix$/m);
  const skipped = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'skipped', reason: 'r', unproven: true }] });
  assert.equal(skipped.status, 2);
  assert.match(skipped.agent, /^input error: input\.outcomes\[0\]\.unproven: marks a fixed outcome only$/m);
  assert.match(s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed', unproven: true, tried: BLOCKED }] }).user, /\n {2}🧪 unproven: the race needs/);
});

// A spec finding whose align route the user or their deputy picked, or that the switch to hands off took.
for (const taken of [false, true]) {
  withSandbox(`a spec finding ${taken ? 'the switch to hands off routed' : 'the user routed'} and no case proves does not trip the stop on a question asked twice`, (s) => {
    s.call('start', { level: 'medium', target: 't' });
    s.call('report', { ...VERIFIED, ...judged([{ ...SPEC, ruling: 'fix', opinion: 'ok', options: ROUTES }]) });
    s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user' }] });
    s.call('answers', { autonomous: taken || undefined, answers: [{ id: 'F1', action: 'queue' }] });
    if (taken) {
      const asked = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'worth', tried: BLOCKED, options: UNPROVEN }] });
      assert.match(asked.user, /⚖️ Arbiter's call:/);
      assert.match(asked.agent, /^next: put F1 to the arbiter/m);
      s.call('answers', { answers: [{ id: 'F1', action: 'queue' }] });
    }
    const fixed = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed', unproven: true, tried: BLOCKED }] });
    assert.equal(fixed.status, 0);
    assert.doesNotMatch(fixed.agent, /asked_twice/);
  });
}

withSandbox('a hands-off run puts an unprovable fix to the arbiter, for a correctness and a spec finding alike, and leaving it counts it unfixed', (s) => {
  s.call('start', { level: 'medium', target: 't', autonomous: true });
  s.call('report', { ...VERIFIED, ...judged([fix(1), { ...SPEC, ruling: 'fix', opinion: 'ok', options: ROUTES }]) });
  const asked = s.call('outcomes', { outcomes: [1, 2].map((id) => ({ id, outcome: 'parked', kind: 'worth', tried: BLOCKED, options: UNPROVEN })) });
  assert.match(asked.agent, /^next: put F1, F2 to the arbiter/m);
  s.call('answers', { answers: [1, 2].map((id) => ({ id, action: 'skip', reason: '⚖️ too rare to ship blind' })) });
  assert.match(s.call('close').user, /^1 correctness finding left unfixed: F1 · 1 spec finding left unfixed: F2\\$/m);
});

withSandbox("the ending names the correctness findings left unfixed, a backed-out one included, never a decline, a quality finding or the arbiter's own", (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', {
    ...VERIFIED,
    ...judged([fix(1), fix(2), { ...REUSE, ruling: 'fix', opinion: 'ok' }, bug(4, { ruling: 'decline', opinion: 'rare' }), bug(5, { ruling: 'decline', opinion: 'rare' })]),
  });
  s.write('src/a.ts', 'export const a = 2;\n');
  s.call('outcomes', {
    outcomes: [
      { id: 'F1', outcome: 'fixed' },
      { id: 'F2', outcome: 'skipped', reason: '`f2.test.ts` passes on the unfixed code' },
      { id: 'F3', outcome: 'skipped', reason: 'the helper moved' },
      // The user overruled this decline, then left the finding.
      { id: 'F5', outcome: 'parked', kind: 'user', options: OPTIONS },
    ],
  });
  s.call('answers', { answers: [{ id: 'F5', action: 'skip', reason: 'you: leave it' }] });
  const own = (against: string) => ({ findings: [{ against, action: 'back out', summary: `the fix for ${against} costs too much`, change: 'revert it' }] });
  s.call('report', { ...VERIFIED, delta_over: ['F1'], arbiter: own('F1'), candidates: [] });
  s.call('outcomes', { outcomes: [{ id: 'F6', outcome: 'fixed' }] });
  s.call('report', { ...VERIFIED, delta_over: ['F6'], candidates: [] });
  assert.match(s.call('close').user, /^⚖️ 1 declined, 1 listed · 3 correctness findings left unfixed: F1, F2, F5\\$/m);
});

// ── hand-off ───────────────────────────────────────────────────────────────────────────────────

withSandbox('a block the run acts on ends the turn, and the Stop hook resumes it with the step once', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  const out = s.call('report', { ...VERIFIED, candidates: [bug(1)] });
  assert.equal(out.shown, HANDOFF);
  assert.equal(out.handoff, 'fix');
  assert.equal(s.hook('round').status, 0);
  assert.equal(s.pending().length, 1);
  const resumed = s.hook('fix');
  assert.equal(resumed.status, 2);
  assert.equal(resumed.stdout, '');
  assert.match(resumed.stderr, /^next: apply F1\nthen: call outcomes over F1$/m);
  assert.deepEqual(s.pending(), []);
  assert.deepEqual(s.hook('fix'), { status: 0, stdout: '', stderr: '' });
});

withSandbox('each step hands over under its kind; a clean pass and a close hand nothing over', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  assert.equal(s.call('report', { spec: false, checks: 'baseline', failing: 0, arbiter: {}, candidates: [bug(1)] }).handoff, 'fix');
  assert.equal(s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }] }).handoff, 'round');
  const clean = s.call('report', { spec: false, checks: 'baseline', failing: 0, delta_over: ['F1'], candidates: [] });
  assert.equal(clean.handoff, undefined);
  assert.match(clean.agent, /^next: call close$/m);
  assert.equal(s.call('close').handoff, undefined);
});

withSandbox('an edit repaired in settling a red is recorded first, and blocks the close until a round covers it', (s) => {
  loopWithFix(s);
  const red = s.call('report', { ...VERIFIED, checks: 'red', delta_over: ['F1'], candidates: [] });
  assert.match(
    red.agent,
    /^then: call outcomes over any edit repaired or backed out in settling it; where none was, rerun the checks and call report with delta_over \[\] and no candidates$/m,
  );
  const repaired = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }] });
  assert.match(repaired.agent, /; call report with delta_over \["F1"\] /m);
  assert.match(s.call('close').agent, /^input error: no ending reached: F1 fixed but not yet re-reviewed$/m);
});

withSandbox("a delta round that leaves out a fix its diff holds is rejected, since the handed diff spans every fix on the record", (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1), fix(2)]) });
  s.call('outcomes', { outcomes: [1, 2].map((n) => ({ id: `F${n}`, outcome: 'fixed' })) });
  const partial = s.call('report', { ...VERIFIED, delta_over: ['F1'], candidates: [] });
  assert.equal(partial.status, 2);
  assert.match(partial.agent, /^input error: input\.delta_over: the round's diff holds F2 too: name every fix it covers$/m);
  assert.match(s.call('report', { ...VERIFIED, delta_over: ['F1', 'F2'], candidates: [] }).agent, /^next: call close$/m);
});

withSandbox('a round whose candidates were all refuted, with no arbiter reply, carries no arbiter count', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  const out = s.call('report', { ...VERIFIED, candidates: [{ ...bug(1), verdict: 'refuted', settled_inline: true }] });
  assert.doesNotMatch(out.user, /⚖️/);
});

withSandbox('the run certifies once, and the arbiter may ask for one more pass, once, a stop notwithstanding', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  assert.match(s.call('close').agent, /^input error: no ending reached: a certifying pass is due$/m);
  s.call('report', { ...VERIFIED, ...judged([fix(1)]) });
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }] });
  const asked = s.call('report', { ...VERIFIED, delta_over: ['F1'], ...judged([fix(2)], { recertify: true }) });
  assert.match(asked.user, /^\*\*R2\*\* 🔬 delta over F1 · medium · 1 found · 1 new · ⚖️ 0 declined · ⚖️ asks a certifying pass · /);
  s.call('outcomes', { outcomes: [{ id: 'F2', outcome: 'fixed' }] });
  // A round with no candidate wakes no arbiter, so its block carries none.
  const delta = s.call('report', { ...VERIFIED, delta_over: ['F2'], candidates: [] });
  assert.doesNotMatch(delta.user, /⚖️/);
  assert.match(delta.agent, /^next: a certifying pass over the whole target at medium, then call report, tagging a re-find `same_as` from `ledger` with `same_as: true` where you no longer hold the run's findings$/m);
  const certified = s.call('report', { ...VERIFIED, ...judged([fix(3)], { recertify: true }) });
  assert.match(certified.agent, /^not granted: the arbiter's one extra certifying pass is spent$/m);
  s.call('outcomes', { outcomes: [{ id: 'F3', outcome: 'parked', kind: 'user', options: OPTIONS }] });
  s.call('answers', { answers: [{ id: 'F3', action: 'queue' }] });
  s.call('outcomes', { outcomes: [{ id: 'F3', outcome: 'parked', kind: 'user', tried: 'the fix broke `f3.test.ts`' }] });
  assert.match(s.call('close').user, /STOP: asked_twice/);
  s.call('answers', { answers: [{ id: 'F3', action: 'queue' }] });
  s.call('outcomes', { outcomes: [{ id: 'F3', outcome: 'fixed' }] });
  const again = s.call('report', { ...VERIFIED, delta_over: ['F3'], arbiter: { recertify: true }, candidates: [] });
  assert.match(again.agent, /^not granted: the arbiter's one extra certifying pass is spent\nnext: call close$/m);
  assert.match(s.call('close').user, /^`GREEN: /);
});

withSandbox('a fix answered in after a GREEN close continues the run into a delta round', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { spec: false, checks: 'baseline', failing: 0, ...judged([bug(1, { ruling: 'decline', opinion: 'no' })]) });
  assert.match(s.call('close').user, /GREEN/);
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user', options: OPTIONS }] });
  assert.match(s.call('answers', { answers: [{ id: 'F1', action: 'queue' }] }).agent, /^next: apply F1$/m);
  const out = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }] });
  assert.equal(out.handoff, 'round');
  assert.match(out.agent, /delta_over \["F1"\]/);
});

withSandbox('a stop tripped after a GREEN close is announced, and the run it continues re-reviews its fixes', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { spec: false, checks: 'baseline', failing: 0, ...judged([bug(1, { ruling: 'decline', opinion: 'no' })]) });
  assert.match(s.call('close').user, /GREEN/);
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user', options: OPTIONS }] });
  s.call('answers', { answers: [{ id: 'F1', action: 'queue' }] });
  const again = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user', tried: 'the fix broke `f1.test.ts`', options: OPTIONS }] });
  assert.match(again.agent, /^next: call close; the run stops on asked_twice — F1$/m);
  assert.match(s.call('close', { standing: [] }).user, /STOP: asked_twice/);
  s.call('answers', { answers: [{ id: 'F1', action: 'queue' }] });
  assert.match(s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }] }).agent, /delta_over \["F1"\]/);
});

withSandbox('a fix recorded after a STOP hands nothing over and points at what continues the run', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1), fix(2)]) });
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user', options: OPTIONS }] });
  s.call('answers', { answers: [{ id: 'F1', action: 'queue' }] });
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'parked', kind: 'user', tried: 'the fix broke `f1.test.ts`' }] });
  assert.match(s.call('close', { standing: [{ id: 'F2', options: OPTIONS }] }).user, /STOP/);
  const out = s.call('outcomes', { outcomes: [{ id: 'F2', outcome: 'fixed' }] });
  assert.equal(out.handoff, undefined);
  assert.match(out.shown, /^next: the run stopped; answers or a new start continues it$/m);
});

withSandbox(
  'a harness without the Stop hook keeps the block and its step in one output, the block to be sent before a step that edits',
  (s) => {
    s.call('start', { level: 'medium', target: 't' });
    const out = s.call('report', { spec: false, checks: 'baseline', failing: 0, candidates: [bug(1)] });
    assert.equal(out.handoff, undefined);
    assert.match(
      out.shown,
      /^paste: everything above the delimiter into a message of its own, unaltered, and send it before the first edit\nnext: apply F1$/m,
    );
    const round = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }] });
    assert.match(round.shown, /^paste: everything above the delimiter into your message, unaltered\nnext: run the checks, /m);
  },
  { CODEX_THREAD_ID: 'codex-thread' },
);

withSandbox('a later call drops the hand-off its turn end never collected', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, candidates: [bug(1)] });
  assert.equal(s.pending().length, 1);
  s.call('held');
  assert.equal(s.pending().length, 1);
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }] });
  assert.deepEqual(s.pending(), [`test-session-${s.hash}.round.pending`]);
});

withSandbox('a run the user resumes, no hook having run, takes its step from resume', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, candidates: [bug(1)] });
  const out = s.call('resume');
  assert.equal(out.status, 0);
  assert.equal(out.user, '');
  assert.match(out.agent, /^next: apply F1$/m);
  assert.deepEqual(s.pending(), []);
  assert.match(s.call('resume').agent, /^nothing handed over: no step is pending$/);
});

withSandbox('a hand-off older than its turn never wakes the agent, and waits for the run its user resumes', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, candidates: [bug(1)] });
  const [marker] = s.pending();
  const old = new Date(Date.now() - 11 * 60 * 1000);
  fs.utimesSync(path.join(s.dir, marker), old, old);
  assert.deepEqual(s.hook('fix'), { status: 0, stdout: '', stderr: '' });
  assert.equal(s.pending().length, 1);
  assert.match(s.call('resume').agent, /^next: apply F1$/m);
});

test('each hand-off kind has a Stop hook in the frontmatter, run by node alone and its exit code kept, so any shell runs it', () => {
  const skill = fs.readFileSync(fileURLToPath(new URL('../SKILL.md', import.meta.url)), 'utf8');
  const frontmatter = skill.split('\n---\n')[0];
  const commands = [...frontmatter.matchAll(/^ +command: '(.*)'$/gm)].map((m) => m[1]);
  assert.deepEqual(
    commands,
    ['fix', 'round', 'close'].map((kind) => `node "\${CLAUDE_PLUGIN_ROOT}/skills/ca-review/scripts/findings.ts" resume ${kind}; exit $LASTEXITCODE`),
  );
});

withSandbox("the Stop hook never wakes the agent on a bad input, a missing run or another session's hand-off", (s) => {
  assert.equal(s.hook('fix', 'not json').status, 1);
  assert.equal(s.hook('fix', { session_id: 'other', cwd: s.repo }).status, 0);
  assert.equal(s.hook('sideways').status, 1);
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, candidates: [bug(1)] });
  assert.deepEqual(s.hook('fix', { session_id: 'other', cwd: s.repo }), { status: 0, stdout: '', stderr: '' });
  assert.equal(s.pending().length, 1);
});

// ── the tree a round reviewed ──────────────────────────────────────────────────────────────────

withSandbox('a report over a tree that changed since its round was handed over says so at its top, and still hands its step over', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.write('src/a.ts', 'export const a = 2;\n');
  const out = s.call('report', { ...VERIFIED, ...judged([fix(1)]) });
  assert.equal(out.status, 0);
  assert.equal(out.user.split('\n')[0], MOVED);
  assert.equal(out.user.split('\n')[1], '');
  assert.equal(out.shown, `${HANDOFF}\n${MOVED_AGENT}`);
  assert.equal(out.handoff, 'fix');
  assert.match(out.agent, /^next: apply F1/m);
});

withSandbox('a report over an unchanged tree, or one edited and restored, says nothing of the tree', (s) => {
  for (const edit of [() => {}, () => s.write('src/a.ts', 'export const a = 2;\n')]) {
    s.write('src/a.ts', 'export const a = 3;\n');
    s.call('start', { level: 'medium', target: 't', fresh: true });
    edit();
    s.write('src/a.ts', 'export const a = 3;\n');
    const out = s.call('report', { ...VERIFIED, ...judged([fix(1)]) });
    assert.doesNotMatch(out.user, /working tree/);
    assert.equal(out.shown, HANDOFF);
  }
});

withSandbox('a newly created untracked file counts as a change, an ignored one does not', (s) => {
  s.write('.gitignore', 'dist/\n');
  s.call('start', { level: 'medium', target: 't' });
  s.write('dist/out.js', 'built\n');
  assert.doesNotMatch(s.call('report', { ...VERIFIED, ...judged([fix(1)]) }).user, /working tree/);
  s.call('start', { level: 'medium', target: 't', fresh: true });
  s.write('src/new.ts', 'export const b = 1;\n');
  assert.equal(s.call('report', { ...VERIFIED, ...judged([fix(1)]) }).user.split('\n')[0], MOVED);
});

withSandbox('an edit made in the second the index was written, its size unchanged, still counts as a change', (s) => {
  // git trusts a file whose stat data matches its index entry unless the index is no younger than the file, so a
  // copy of the index has to keep the index's own timestamp. The file and the index are given that one second.
  const second = Math.floor(Date.now() / 1000) - 3600;
  const edit = (content: string) => {
    s.write('src/a.ts', content);
    fs.utimesSync(path.join(s.repo, 'src/a.ts'), second, second);
  };
  s.git('config', 'core.trustctime', 'false');
  edit('export const a = 2;\n');
  s.git('add', '--all');
  fs.utimesSync(path.join(s.repo, '.git/index'), second, second);
  s.call('start', { level: 'medium', target: 't' });
  edit('export const a = 3;\n');
  assert.equal(s.call('report', { ...VERIFIED, ...judged([fix(1)]) }).user.split('\n')[0], MOVED);
});

withSandbox("a run's calls leave the index, the refs and the stash as they were", (s) => {
  s.write('src/a.ts', 'export const a = 2;\n');
  s.git('stash');
  s.write('src/staged.ts', 'staged\n');
  s.git('add', 'src/staged.ts');
  s.write('src/staged.ts', 'staged, then edited\n');
  s.write('src/untracked.ts', 'untracked\n');
  const git = () => [s.git('ls-files', '--stage'), s.git('status', '--porcelain'), s.git('for-each-ref'), s.git('stash', 'list')];
  const before = git();
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1), fix(2)]) });
  s.write('src/a.ts', 'export const a = 4;\n');
  s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }, { id: 'F2', outcome: 'parked', kind: 'user', options: OPTIONS }] });
  s.call('answers', { answers: [{ id: 'F2', action: 'skip', reason: 'no' }] });
  s.git('checkout', 'src/a.ts');
  assert.deepEqual(git(), before);
});

withSandbox('a rejected report records no tree: resent corrected after the tree changed, it still says so', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.write('src/a.ts', 'export const a = 2;\n');
  assert.equal(s.call('report', { ...VERIFIED, candidates: [{ ...bug(1), category: 'style' }] }).status, 2);
  assert.equal(s.call('report', { ...VERIFIED, ...judged([fix(1)]) }).user.split('\n')[0], MOVED);
});

withSandbox("a delta round is handed a `git diff` of its batch's edits alone, a created file included, each starting where the last ended", (s) => {
  // Feature work the run reviews but never wrote, uncommitted like the batches.
  s.write('src/a.ts', 'export const a = 2;\n');
  s.write('src/feature.ts', 'export const feature = 1;\n');
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1)]) });
  s.write('src/a.ts', 'export const a = 3;\n');
  s.write('src/created.ts', 'export const created = 1;\n');
  const first = handedDiff(s, s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }] }));
  assert.match(first.text, /^-export const a = 2;\n\+export const a = 3;$/m);
  assert.match(first.text, /^\+export const created = 1;$/m);
  assert.doesNotMatch(first.text, /feature/);
  const delta = s.call('report', { ...VERIFIED, delta_over: ['F1'], ...judged([fix(2)]) });
  assert.doesNotMatch(delta.user, /working tree/);
  s.write('src/a.ts', 'export const a = 4;\n');
  const second = handedDiff(s, s.call('outcomes', { outcomes: [{ id: 'F2', outcome: 'fixed' }] }));
  assert.equal(second.from, first.to);
  assert.match(second.text, /^-export const a = 3;\n\+export const a = 4;$/m);
  assert.doesNotMatch(second.text, /created/);
});

withSandbox("edits made before a report fall inside the next delta round's diff", (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.write('src/a.ts', 'export const a = 2;\n');
  assert.equal(s.call('report', { ...VERIFIED, ...judged([fix(1), fix(2)]) }).user.split('\n')[0], MOVED);
  s.write('src/created.ts', 'export const created = 1;\n');
  const diff = handedDiff(s, s.call('outcomes', { outcomes: [1, 2].map((id) => ({ id, outcome: 'fixed' })) }));
  assert.match(diff.text, /^-export const a = 1;\n\+export const a = 2;$/m);
  assert.match(diff.text, /^\+export const created = 1;$/m);
});

withSandbox("an answers call between a round's hand-over and its report hides no change", (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1), fix(2)]) });
  s.write('src/a.ts', 'export const a = 2;\n');
  const handed = handedDiff(s, s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }, { id: 'F2', outcome: 'parked', kind: 'user', options: OPTIONS }] }));
  s.write('src/a.ts', 'export const a = 3;\n');
  const answered = handedDiff(s, s.call('answers', { answers: [{ id: 'F2', action: 'skip', reason: 'no' }] }));
  assert.deepEqual([answered.from, answered.to], [handed.from, handed.to]);
  const delta = s.call('report', { ...VERIFIED, delta_over: ['F1'], ...judged([fix(3)]) });
  assert.equal(delta.user.split('\n')[0], MOVED);
  s.write('src/a.ts', 'export const a = 4;\n');
  const next = handedDiff(s, s.call('outcomes', { outcomes: [{ id: 'F3', outcome: 'fixed' }] }));
  assert.equal(next.from, handed.to);
  assert.match(next.text, /^-export const a = 2;\n\+export const a = 4;$/m);
});

withSandbox('an outcomes call after a red batch was settled hands the delta round a diff holding the settling edits', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1)]) });
  s.write('src/a.ts', 'export const a = 2;\n');
  const batch = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }] });
  assert.match(
    batch.agent,
    /^next: run the checks, settling a red batch as SKILL\.md says and then calling outcomes over any edit repaired or backed out, which hands the round a fresh diff$/m,
  );
  s.write('src/a.ts', 'export const a = 3;\n');
  const settled = handedDiff(s, s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }] }));
  assert.equal(settled.from, handedDiff(s, batch).from);
  assert.match(settled.text, /^-export const a = 1;\n\+export const a = 3;$/m);
  const delta = s.call('report', { ...VERIFIED, delta_over: ['F1'], candidates: [] });
  assert.doesNotMatch(delta.user, /working tree/);
});

withSandbox('a batch that changed nothing the tree shows is handed no diff, and its round is reported with no candidates', (s) => {
  s.write('.gitignore', '.scratch/\n');
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { ...VERIFIED, ...judged([fix(1)]) });
  s.write('.scratch/spec.md', 'annotated\n');
  const out = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }] });
  assert.doesNotMatch(out.agent, /git diff/);
  assert.match(out.agent, /^then: the batch changed nothing the tree shows; call report with delta_over \["F1"\] \(F1 `src\/f1\.ts:1`\) and no candidates$/m);
  assert.match(s.call('report', { ...VERIFIED, delta_over: ['F1'], candidates: [] }).agent, /^next: call close$/m);
});

withSandbox('a red round settled with no edit is reported against the tree at the red report, and starts no diff there', (s) => {
  const round = handedDiff(s, loopWithFix(s));
  s.write('src/a.ts', 'export const a = 3;\n');
  const red = s.call('report', { ...VERIFIED, checks: 'red', delta_over: ['F1'], candidates: [] });
  assert.equal(red.user.split('\n')[0], MOVED);
  assert.doesNotMatch(s.call('report', { ...VERIFIED, delta_over: [], candidates: [] }).user, /working tree/);
  // No round has reviewed the edit made before the red report, so the next diff starts where the red round's ended.
  const next = handedDiff(s, s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }] }));
  assert.equal(next.from, round.to);
  assert.match(next.text, /^-export const a = 2;\n\+export const a = 3;$/m);
});

// ── a repository whose object store refuses writes ─────────────────────────────────────────────

// The store as a sandbox that mounts .git read-only leaves it, restored for the cleanup.
function withReadOnlyStore(name: string, body: (s: ReturnType<typeof sandbox>, side: string) => void) {
  withSandbox(name, (s) => {
    if (process.getuid?.() === 0) return; // root writes through the read-only mode
    const objects = path.join(s.repo, '.git', 'objects');
    const chmod = (mode: number) => {
      for (const dir of [objects, ...fs.readdirSync(objects).map((name) => path.join(objects, name))]) fs.chmodSync(dir, mode);
    };
    chmod(0o500);
    try {
      body(s, path.join(s.dir, `test-session-${s.hash}.objects`));
    } finally {
      chmod(0o700);
    }
  });
}

withReadOnlyStore('a store that refuses a snapshot leaves its objects beside the state, and the diff handed over reads from both', (s, side) => {
  const objects = () => fs.readdirSync(path.join(s.repo, '.git', 'objects'), { recursive: true }).sort();
  const before = objects();
  s.write('src/new.ts', 'export const b = 1;\n');
  const start = s.call('start', { level: 'medium', target: 't' });
  assert.equal(start.status, 0, start.agent);
  assert.doesNotMatch(s.call('report', { ...VERIFIED, ...judged([fix(1)]) }).user, /working tree/);
  s.write('src/a.ts', 'export const a = 2;\n');
  const out = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'fixed' }] });
  const [, command] = /over `(GIT_ALTERNATE_OBJECT_DIRECTORIES=\S+ git diff [0-9a-f]{40} [0-9a-f]{40})` /.exec(out.agent) ?? [];
  assert.ok(command?.includes(side), out.agent);
  const diff = spawnSync('sh', ['-c', command], { cwd: s.repo, encoding: 'utf8' });
  assert.equal(diff.status, 0, diff.stderr);
  assert.match(diff.stdout, /^-export const a = 1;\n\+export const a = 2;$/m);
  assert.doesNotMatch(diff.stdout, /new\.ts/);
  assert.deepEqual(objects(), before);
});

withReadOnlyStore('a side store is pruned with its run and never before it, and a fresh run starts with none left over', (s, side) => {
  const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
  const age = (name: string) => fs.utimesSync(path.join(s.dir, name), eightDaysAgo, eightDaysAgo);
  s.write('src/new.ts', 'export const b = 1;\n');
  s.call('start', { level: 'medium', target: 't' });
  assert.ok(fs.existsSync(side));
  // A run at work keeps its store however old, since only its state file is written at every call.
  age(path.basename(side));
  for (const name of ['old', 'orphan']) {
    fs.mkdirSync(path.join(s.dir, `${name}.objects`, 'ab'), { recursive: true });
    fs.writeFileSync(path.join(s.dir, `${name}.objects`, 'ab', 'cd'), '', { mode: 0o400 });
  }
  fs.writeFileSync(path.join(s.dir, 'old.json'), '{}');
  for (const name of ['old.json', 'old.objects', 'orphan.objects']) age(name);
  const again = s.call('start', { level: 'medium', target: 't' });
  assert.equal(again.status, 0, again.agent);
  assert.deepEqual(fs.readdirSync(s.dir).sort(), [`test-session-${s.hash}.json`, path.basename(side)]);

  fs.writeFileSync(path.join(side, 'left-over'), '');
  s.call('start', { level: 'medium', target: 't', fresh: true });
  assert.ok(!fs.existsSync(path.join(side, 'left-over')));
});

withSandbox('a store that takes the snapshot gets no side directory', (s) => {
  loopWithFix(s);
  assert.deepEqual(fs.readdirSync(s.dir).filter((name) => name.endsWith('.objects')), []);
});

// ── failures ───────────────────────────────────────────────────────────────────────────────────

withSandbox('input errors exit 2 and name the field or ID below the delimiter', (s) => {
  const early = s.call('report', { spec: true, candidates: [] });
  assert.equal(early.status, 2);
  assert.equal(early.agent, 'input error: no run in this session and worktree: call start first');

  s.call('start', { level: 'medium', target: 't' });
  const cases: [string, unknown, RegExp][] = [
    ['report', '{not json', /^input error: stdin: malformed JSON/],
    ['report', { ...VERIFIED, candidates: [{ ...LRU, category: 'style' }] }, /input\.candidates\[0\]\.category: "style"/],
    ['report', { ...VERIFIED, candidates: [{ ...LRU, verdict: undefined }] }, /input\.candidates\[0\]\.verdict: missing/],
    ['report', { candidates: [] }, /input\.spec: expected true or false/],
    ['report', { ...VERIFIED, candidates: [{ ...LRU, failure_scenario: undefined }] }, /\.failure_scenario: missing/],
    ['report', { ...VERIFIED, candidates: [{ ...SPEC, options: [ROUTES[1], ROUTES[1]] }] }, /options: mark exactly one recommended/],
    ['outcomes', { outcomes: [{ id: 'F99', outcome: 'fixed' }] }, /input\.outcomes\[0\]\.id: unknown finding "F99"/],
    ['start', { level: 'max', target: 't' }, /input\.level: "max" is not one of inline, low, medium, high/],
  ];
  for (const [command, input, message] of cases) {
    const out = s.call(command, input);
    assert.equal(out.status, 2, `${command} ${JSON.stringify(input)}`);
    assert.equal(out.user, '');
    assert.match(out.agent, message);
  }
  s.call('report', { spec: true, checks: 'baseline', failing: 0, candidates: [LRU] });
  const skipped = s.call('outcomes', { outcomes: [{ id: 'F1', outcome: 'skipped' }] });
  assert.equal(skipped.status, 2);
  assert.match(skipped.agent, /input\.outcomes\[0\]\.reason: missing/);
});

withSandbox('a stdin held open with nothing written reads as no input', (s) => {
  const run = spawnSync('sh', ['-c', 'sleep 1 | "$0" "$1" close', process.execPath, SCRIPT], {
    env: { ...process.env, CLAUDE_CODE_SESSION_ID: 'test-session', XDG_STATE_HOME: path.dirname(path.dirname(s.dir)) },
    cwd: s.repo,
    encoding: 'utf8',
  });
  assert.equal(run.status, 2);
  assert.match(run.stdout, /^input error: no run in this session and worktree/m);
});

withSandbox('a call that takes input says so when its stdin delivers none', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  const empty = s.call('report', '');
  assert.equal(empty.status, 2);
  assert.match(empty.agent, /^input error: stdin: no JSON read; .*redirect it from a file/);
  const held = spawnSync('sh', ['-c', 'sleep 1 | "$0" "$1" report', process.execPath, SCRIPT], {
    env: { ...process.env, CLAUDE_CODE_SESSION_ID: 'test-session', XDG_STATE_HOME: path.dirname(path.dirname(s.dir)) },
    cwd: s.repo,
    encoding: 'utf8',
  });
  assert.equal(held.status, 2);
  assert.match(held.stdout, /^input error: stdin: no JSON read/m);
});

withSandbox('a rejected call leaves the run as it was', (s) => {
  s.call('start', { level: 'medium', target: 't' });
  s.call('report', { spec: true, candidates: [LRU, { ...LRU, category: 'style' }] });
  const out = s.call('report', { spec: true, checks: 'baseline', failing: 0, candidates: [LRU] });
  assert.match(out.user, /^- \*\*F1\*\*/m);
});

withSandbox('a fault exits 1 with the error and the state file path', (s) => {
  const start = s.call('start', { level: 'medium', target: 't' });
  const file = /^state: (.+)$/m.exec(start.agent)?.[1] as string;
  fs.writeFileSync(file, 'corrupt');
  const out = s.call('report', { spec: true, candidates: [] });
  assert.equal(out.status, 1);
  assert.equal(out.user, '');
  assert.match(out.agent, /^fault: /);
  assert.ok(out.agent.endsWith(`state: ${file}`));
});
