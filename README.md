<div align="center">

# 🪄 cantrips

_“Basic spells a caster always has prepared.”_

**A curated set of agent skills for Claude Code and Codex, and a panel that shows the loop they
run.**

One engineering loop (grill, spec, implement, review, commit) that _remembers what it learns_ and
_runs on without you_ once you delegate. \
And a set of utilities for day to day needs.

Inspired by and kept in sync with [Matt Pocock's skills](https://github.com/mattpocock/skills) and
[Every's Compound Engineering](https://github.com/EveryInc/compound-engineering-plugin).

[Why cantrips](WHY.md) · [The loop](#the-loop) · [The panel](#the-loop-panel) ·
[Storage](#storage-and-memory) · [The skills](#the-skills) · [Install](#install) ·
[Development](#development)

</div>

---

Cantrips is one pipeline, `/ca-grilling` → `/ca-spec` → `/ca-implement` (TDD at agreed seams) →
`/ca-review` → `/ca-commit` → `/ca-compound`, built from its two upstreams: Pocock's skills to
steer, a Compound-Engineering-style pipeline to execute and remember. On Claude Code, a pane beside
the chat shows where that loop stands.

<p align="center">
  <img src="docs/loop-panel.png" width="520"
    alt="The loop panel: the stage rail with review lit, the feature's ticket board, a --loop gate run with two findings parked for you, the finders at work and the deputy advising.">
</p>

## The loop

- **Every pipeline skill ends by naming the next step** and whether to take it in this session or
  break to a fresh one, so the loop tells you where you are.
- **The loop remembers.** `/ca-compound` routes what a session learned into knowledge stores, and
  `/ca-spec`, `/ca-review` and `/ca-diagnosing-bugs` read them back.
- **The loop runs without you.** `/ca-deputy` engages a stand-in that answers every round, gate and
  closing in your place and hands back only the decisions you kept.

Each tier adds ceremony only when the work warrants it:

```mermaid
flowchart TD
    subgraph tiers ["&nbsp;&nbsp;Pick your tier&nbsp;&nbsp;"]
        small["🩹 <b>Small fix</b><br/>/ca-grilling <i>(optional)</i> → implement"]
        feature["🏗️ <b>Feature</b><br/>/ca-grilling → /ca-spec → /ca-implement + /ca-tdd"]
        big["🗺️ <b>Big / multi-session</b><br/>… /ca-spec → /ca-tickets → /ca-implement ×N"]
        bug["🐛 <b>Bug</b><br/>/ca-diagnosing-bugs"]
        %% Invisible edges grid the tiers 2×2 (a subgraph's `direction` is ignored once
        %% edges attach to the container, so the grid is shaped by rank instead).
        small ~~~ feature
        big ~~~ bug
    end
    tiers ==> simplify["🧹 /ca-simplify <i>(optional)</i>"]
    simplify ==> review["🔍 /ca-review<br/>parallel finders → verify → report"]
    review ==> commitPhase
    subgraph commitPhase ["&nbsp;&nbsp;📦 /ca-commit&nbsp;&nbsp;"]
        compound["🧠 <b>/ca-compound</b> scan<br/>capture learnings, user-gated"] --> craft["craft the commit(s)"]
    end
    compound -. "read back into<br/>future specs, reviews,<br/>and diagnoses" .-> tiers

    classDef tierNode fill:#4f46e5,stroke:#a5b4fc,color:#ffffff
    classDef gateNode fill:#0f766e,stroke:#5eead4,color:#ffffff
    classDef memoryNode fill:#b45309,stroke:#fcd34d,color:#ffffff
    class small,feature,big,bug tierNode
    class simplify,review,craft gateNode
    class compound memoryNode
    style tiers fill:transparent,stroke:#a5b4fc,stroke-dasharray:4 4,color:#94a3b8
    style commitPhase fill:transparent,stroke:#5eead4,stroke-dasharray:4 4,color:#94a3b8
```

`/ca-handoff` breaks context at any point. A closing whose next step is `/ca-review` recommends
compacting the conversation first: a full pass rarely fits one context window, and only you can see
how full yours is.

## The loop panel

On Claude Code the pane opens on its own when a session starts in a repository that runs the loop
(one holding the loop config or a feature under `.scratch/`) and the terminal is wide enough (144
columns); close it and it stays closed for the session. It shows the stage rail, the feature's spec
and ticket board and the features in flight under `.scratch/`, the `/ca-review` run and the agents
at work. A Resume button appears where another session last worked on a feature, a gate run stopped
or waiting on you is repeated in the status line under the prompt, and the arbiter's and the
deputy's rows open their conversation.

A chip above the prompt, `🪄 review · 07/7 · 2 for you · 5 running`, keeps the glance when
the pane is hidden or the terminal narrow; it opens the pane and `/cantrips` toggles it. While the
session works on a feature or has a deputy engaged, every compaction carries a keep list the mod
builds from the loop's state.

The pane is built from the files the loop writes, the engine's events and a tool the mod registers
for Claude to report its feature and ticket; it reads nothing from the chat. The mod writes only its
own store, registers no permission-deciding hook, passes every tool call on but its own tool's,
fetches nothing over the network and writes no file in your tree; it acts on the session only when
you press one of its buttons, except for the keep list, and `claude plugin validate` lists every
engine call it makes.

## Storage and memory

No skill hard-codes where a spec or a ticket lives. The storage-touching skills speak a set of
**verbs** — _publish_, _fetch_, and _annotate_ the spec; _publish_, _fetch_, _annotate_, and
_resolve_ the ticket — and one per-repo doc, `docs/agents/cantrips-loop.md`, translates each verb
for the repo's backend, lists which knowledge stores are enabled, and says where the roadmap lives
in a `## Roadmap` section, if the repo keeps one: a git-ignored `.scratch/ROADMAP.md`, or the repo's
GitHub issues, one issue per item. Without that section agents file nothing on their own, and
`/ca-roadmap <an idea>` still writes to the local file. When that doc is absent, the plugin's
defaults govern, so a bare install runs with no configuration step.

A repo can also mirror its features to GitHub issues. The spec and tickets stay local files, and
`/ca-storage`'s script copies each feature one way to the tracker: the spec becomes an issue, and
each ticket a sub-issue of it. A folder holding a `no-mirror` file is never published. On Claude
Code a Stop hook the plugin ships runs that copy at the end of every turn, so it never depends on
the agent remembering; it first publishes a feature once it holds a ticket, since a spec alone may
still be a draft, and a spec never ticketed is published only when the agent syncs it after
publishing it. Codex CLI runs no plugin hook, so there the agent syncs after each write verb, as the
loop config says.

| Artifact  | Default home                                  | Role                                                                                 |
| --------- | --------------------------------------------- | ------------------------------------------------------------------------------------ |
| Specs     | `.scratch/<feature>/spec.md`, gitignored      | Point-in-time record of one feature's decisions; deleted at feature close.           |
| Tickets   | `.scratch/<feature>/NN-<slug>.md`, gitignored | Execution slices of a spec; resolved by `/ca-implement`, deleted with it.            |
| ADRs      | `docs/adr/`, committed — **opt-in**           | Durable decisions with supersession chains; `/ca-compound` writes, `/ca-spec` reads. |
| Solutions | `docs/solutions/`, committed — **opt-in**     | Problem-shaped learnings; re-read by reviews and diagnoses.                          |

> [!IMPORTANT]
> Nothing breaks without it, but one [`/ca-setup-loop`](#ca-setup-loop) run per repo is
> what makes the loop *remember*: on the bare defaults both knowledge stores stay **off**, so the
> loop executes and never accumulates decision memory.

A spec's body **freezes once implementation starts**, and afterthoughts arrive as **dated
annotations**. A feature closes on your yes: `/ca-commit` asks once its last ticket is committed, and
closing deletes its `.scratch/` folder on local markdown. In a repo that mirrors its features to
GitHub issues, the spec's issue closes once every ticket is resolved and reopens if one is added or
reopened, and `/ca-storage`'s close command closes it for a feature that ends with tickets
unresolved.

## The skills

Each skill name links to its section below; each skill's `SKILL.md` under [skills/](skills/) is the
authoritative source. 🧑 you type it; 🤖 the agent loads it on its own when its triggers match
(agent-invokable skills show both: you can still type them).

**The loop:**

| Skill                                        | Invoked by | Role                                                                         |
| -------------------------------------------- | ---------- | ---------------------------------------------------------------------------- |
| [`/ca-grilling`](#ca-grilling)               | 🧑🤖       | Relentless round-by-round interview to stress-test the plan.                 |
| [`/ca-spec`](#ca-spec)                       | 🧑         | Publish the conversation as a spec, test seams included.                     |
| [`/ca-tickets`](#ca-tickets)                 | 🧑         | Slice a big spec into tracer-bullet tickets, one per fresh context.          |
| [`/ca-implement`](#ca-implement)             | 🧑         | Execute the spec or one ticket, driving `/ca-tdd` at the agreed seams.       |
| [`/ca-tdd`](#ca-tdd)                         | 🧑🤖       | Red-green-refactor discipline, with its anti-patterns catalogue.             |
| [`/ca-simplify`](#ca-simplify)               | 🧑         | Optional preserving quality pass before review.                              |
| [`/ca-review`](#ca-review)                   | 🧑         | The gate: effort-scaled finder angles, every finding independently verified. |
| [`/ca-commit`](#ca-commit)                   | 🧑         | Scan the session for learnings, then craft the commit(s).                    |
| [`/ca-compound`](#ca-compound)               | 🧑🤖       | Route learnings to the right store; refresh the stores when asked.           |
| [`/ca-diagnosing-bugs`](#ca-diagnosing-bugs) | 🧑🤖       | The bug entry point: diagnosis loop replacing grill/spec.                    |
| [`/ca-deputy`](#ca-deputy)                   | 🧑         | Answer in your place for the rest of the session: the loop, unattended.      |

**The utilities:**

| Skill                                                                    | Invoked by | Role                                                                       |
| ------------------------------------------------------------------------ | ---------- | -------------------------------------------------------------------------- |
| [`/ca-setup-loop`](#ca-setup-loop)                                       | 🧑         | Configure a repo's storage backend, knowledge stores and roadmap.          |
| [`/ca-setup-git-guardrails`](#ca-setup-git-guardrails)                   | 🧑         | Install a hook that blocks dangerous git commands before they run.         |
| [`/ca-roadmap`](#ca-roadmap)                                             | 🧑🤖       | File an idea on the repo's roadmap, or read what it holds.                 |
| [`/ca-storage`](#ca-storage)                                             | 🧑🤖       | Mirror a feature's spec and tickets to GitHub issues.                      |
| [`/ca-handoff`](#ca-handoff)                                             | 🧑         | Compact the session into a handoff for a fresh context.                    |
| [`/ca-wait-what`](#ca-wait-what)                                         | 🧑         | Interrupt: re-pitch a message that did not land.                           |
| [`/ca-afk`](#ca-afk)                                                     | 🧑         | Keep the session's prompt cache warm across a break.                       |
| [`/ca-prototype`](#ca-prototype)                                         | 🧑🤖       | Throwaway prototype to answer a design question empirically.               |
| [`/ca-research`](#ca-research)                                           | 🧑🤖       | Background primary-source research, captured in the repo.                  |
| [`/ca-questionnaire`](#ca-questionnaire)                                 | 🧑         | Draft a questionnaire pulling knowledge out of another person.             |
| [`/ca-codebase-design`](#ca-codebase-design)                             | 🧑🤖       | Deep-module vocabulary other skills lean on.                               |
| [`/ca-improve-codebase-architecture`](#ca-improve-codebase-architecture) | 🧑         | Scan for module-deepening opportunities.                                   |
| [`/ca-teach`](#ca-teach)                                                 | 🧑         | Learn a concept from this workspace, tutor-style.                          |
| [`/ca-writing-for-agents`](#ca-writing-for-agents)                       | 🧑🤖       | The authoring standard, loaded before editing skills, AGENTS.md, or rules. |

### `/ca-grilling`

**A relentless interview that stress-tests a plan before any code exists.** The interview runs in
**rounds** over a decision tree, each round asking the whole **frontier**, every question whose
prerequisites are settled, numbered and each with a recommended answer. Facts are looked up in the
environment, a fact living in external docs routes to `/ca-research`, and _decisions_ are yours. It
closes when the frontier is empty, pointing at `/ca-spec` for feature-sized outcomes or
`/ca-implement` for small fixes. Where a deputy answered, it closes on a recap of every question and
its decision, the surprising ones in bold; change one, and any question it reopens comes to you.

### `/ca-spec`

**Synthesize the conversation into a published spec — the contract `/ca-implement` executes and
`/ca-review` reviews against.** It reads the decision memory (`AGENTS.md`, plus ADRs and solutions
where those stores are enabled, never past specs) and stops on numbered rounds of questions: before
drafting, on every standing ADR the design touches and the proposed **test seams**; after drafting,
on what a reread of the draft left unsettled. A conversation holding no design decisions gets
`/ca-grilling` recommended instead. Next is `/ca-tickets` when the work spans sessions, else
`/ca-implement`, in a fresh context either way.

### `/ca-tickets`

**Slice a big spec into tracer-bullet tickets, one per fresh context window.** Each ticket is a
**vertical slice** that lands demoable and green on its own, with **blocking edges** exposing which
ones can start at once; wide mechanical refactors get expand-contract sequencing instead. It drafts
the slices, quizzes you on granularity and edges until you approve, then publishes one ticket per
slice, numbered in dependency order, with acceptance criteria.

### `/ca-implement`

**Execute the spec or one ticket, driving `/ca-tdd` at the agreed seams.** The spec carries the
decisions and the approved seams, so implementation tests at them without re-asking and states
explicit verification criteria where no seam was agreed. A ticket whose criteria are all verified is
**resolved** through the backend; the spec itself stays as published. Next is `/ca-simplify`
(optional), rendered as the command to type with the tests that proved the run as `proof-test:`
tokens, then `/ca-review` with an effort level scaled to the diff, then `/ca-commit`, all in
session.

### `/ca-tdd`

**The red → green loop, plus the reference that makes it produce tests worth keeping.** The skill
blocks **implementation-coupled** tests that break on refactor, **tautological** assertions that
recompute the expected value the way the code does, and **horizontal slicing** (all tests first,
then all code) that verifies imagined behavior. Tests live only at **seams** you agreed, via the
spec or confirmed before the first test. Refactoring is deliberately not part of the cycle; it
belongs to the review tail.

### `/ca-simplify`

**An optional quality pass between implementation and review that changes nothing about what the
material does.** It dispatches the three mechanical lens finders `/ca-review` runs (reuse,
simplification, efficiency), plus a **test-value** finder where the scope holds a test file, over
the scope (your words, or the branch diff plus anything uncommitted), applies the worthwhile fixes
that fit inside it and names the ones it skipped. Comments are deleted by default unless a keep list
saves them, and tests that protect nothing go, each removal naming the test that still covers the
ground. **Proof tests stay as they are**, whether named by `proof-test:` tokens or by the session's
evidence, and **safety checks are never simplified away**, a gate or a prohibition in prose counting
as one.

### `/ca-review`

**The gate between implementation and commit: effort-scaled, multi-angle review of the working diff
(or the changes since a fixed point), every finding independently verified.** **Finders** each hold
one concern; **verifiers** judge every candidate on its own evidence, so a finder never silently
drops a bug it half-believes. A **spec angle** compares the diff against the spec, catching "built
the wrong thing correctly"; a code-vs-spec mismatch is reported neutrally with both fixes, since the
code may be the side that is right.

```mermaid
flowchart TD
    scope["🔭 <b>Scope</b><br/>target diff · spec · standards · docs/solutions/ learnings"]
    scope ==> corr["🐞 Correctness finders — one per angle<br/>diff scan · removed behavior · cross-file<br/>spec conformance · language pitfalls* · wrappers*"]
    scope ==> qual["🧹 Quality finders<br/>reuse · simplification · efficiency<br/>design (Fowler smells) · conventions"]
    corr ==> verify["⚖️ <b>Verify</b> — independent verifiers, one per file or section<br/>CONFIRMED / PLAUSIBLE / REFUTED, with evidence"]
    qual ==> verify
    verify -- "high only" --> sweep["🕵️ Sweep — a fresh finder<br/>hunting only gaps"]
    sweep -- "re-verified" --> verify
    verify ==> report["📋 Ranked report, capped per level<br/>correctness before quality · confirmed before plausible"]

    classDef gateNode fill:#0f766e,stroke:#5eead4,color:#ffffff
    class scope,verify,report gateNode
```

<sup>\* `high` effort only.</sup>

- **Four effort levels.** `inline` is one diff pass by the session itself, no sub-agents (≤4
  findings); `low` one finder over the angles the diff's shape calls for, then one verifier (≤4);
  `medium` 4 correctness + 5 quality finders for **precision** (≤8); `high` 6 + 5 for **recall**,
  then a gap-hunting sweep (≤15). The finders, the verifier and the arbiter are plugin agents.
- **`--fix`** applies the surviving findings that fit inside the reviewed scope and names any it had
  to hand back, among them a fix that would change what users see when no bug calls for it; a fix
  to running code lands only once a test or command goes red on the unfixed code.
- **`--loop`** implies `--fix` and converges instead of reporting once: a certifying pass, then fix
  batch, project checks, delta re-review of what changed, repeat, until nothing is left to fix.
  Anything needing you is printed the moment it is parked, with lettered options and a
  recommendation, and the loop keeps fixing the rest; answer whenever you like (`F4: A, F13: B`).
  The run ends on `GREEN:`, on `WAITING:` when only your answers stand between it and green, or on
  `STOP:` when a guard hands you the wheel; answering picks the run back up. Under the sandbox's
  filesystem isolation you resume each step yourself.
- **`--fsd`**, full self-driving, implies `--loop`: every parked question of whether a fix is worth
  it goes to the arbiter, a code-vs-spec mismatch takes the route the gate recommends, and only what
  you alone can settle still waits on you, or goes to your deputy where one is engaged.
- **The arbiter** rules beside the verifiers wherever fixes are applied, deciding whether each
  finding is worth fixing _here_; its ruling binds, and a declined finding is listed for you to
  overrule.

### `/ca-commit`

**Close the loop: harvest the session's learnings, then craft the commit(s).** The learnings scan
comes _first_ so `/ca-compound`'s approved writes join the working tree and ride into the same
commit ceremony. Messages communicate value in a subject of at most 100 characters, follow the
repo's observed convention, and distinct concerns split into at most two or three file-level
commits, staged by name. The closing report says where the feature stands: how many tickets are
resolved, what is left uncommitted, and the command for the next ticket. After the last one it reads
the spec for learnings, then asks whether to close the feature, and does it on your yes.

### `/ca-compound`

**The loop's memory: capture durable learnings and route each to the right knowledge store, every
write gated on you or your deputy.** Every candidate faces a two-part bar: _would it change a future
agent's behavior in a different session, and is it non-obvious and stable?_ Session-specific noise
dies there. Survivors go to the cheapest store that serves them: the project's `AGENTS.md`, a
`docs/adr/` record, a `docs/solutions/` entry, a rules file, a skill, or your user-global memory
file. It fires from `/ca-commit`'s opening scan, from `/ca-diagnosing-bugs`' close, or when you ask
to capture or remember something. On a GitHub roadmap it also drains the roadmap inbox: a candidate
that matches an existing item is written during the drain as a hit on it, without asking, and only
new items join the list you approve.

It garbage-collects the stores too, but only when you ask for a refresh (`/ca-compound refresh`). A
refresh audits `AGENTS.md` for bloat, contradictions and staleness, and every `docs/solutions/` doc
against the current code where that store is enabled. Each doc gets a verdict (keep, update,
consolidate, or delete) under the prime directive _match docs to reality_, and every change is gated
on you or your deputy.

### `/ca-diagnosing-bugs`

**The bug entry point: a feedback-loop-first diagnosis discipline that replaces grill/spec.** A
tight, red-capable, deterministic repro command is built before any theory is entertained, then
hypotheses come three to five at a time, each falsifiable, instrumented one variable at a time. A
regression test goes red, the fix turns it green, and `/ca-commit`'s scan turns the root cause and
what didn't work into a durable learning.

### `/ca-deputy`

**A stand-in that runs the loop in your place, or advises while you run it.** Type it once before
stepping away, with standing orders in plain words or nothing at all, and every round, gate and
closing a later skill would put to you goes to the deputy for the rest of the session; where the
step it picks is one you type, the session notifies you and waits for the keystroke, and a round you
answer yourself stands on your answer. Ask it to advise instead and it recommends on each while you
give every final answer. It decides broadly and hands back only what you kept: the commit, a change
to what the feature is, anything that commits money or a third party, and a taste call your orders
do not settle. Add `--retroactive` and it also takes the questions already on the table: it answers
the ones still open and reviews the ones already answered. A later `/ca-deputy` takes new orders, a
switch of mode, or a dismissal.

### `/ca-setup-loop`

**Configure how a repo runs the loop.** Asks which opt-in knowledge stores to enable, which backend
seed translates the storage verbs (local markdown, GitHub through the `gh` CLI, local markdown
mirrored to GitHub issues, or freeform), and whether the repo keeps a roadmap (none by default, a
git-ignored local file, or the repo's GitHub issues), then writes `docs/agents/cantrips-loop.md`. On
GitHub issues or the mirror it creates the labels and marks the clone as one where agents may write
to GitHub without asking. When you pick the mirror in a repo that already has feature folders, it
lists what would go public, flagging secrets, email addresses and home paths, and publishes only the
folders you keep. Re-runnable: a second run edits the existing doc.

### `/ca-setup-git-guardrails`

**A hook that blocks destructive git commands before they run.** Installs a `PreToolUse` hook, in
Claude Code, Codex CLI, or both, for this project or every project, that denies what matches a
short list of destructive-git patterns: extended regexes shipped narrow and yours to widen at
install time. On Codex the hook stays inert until you trust it under `/hooks`.

### `/ca-roadmap`

**The repo's roadmap, kept off the commit history.** Type `/ca-roadmap` followed by an idea and it
is filed at once: on the GitHub backend it searches the tracker first, records a hit on an item that
already holds the idea, and otherwise opens an issue with its labels; a text that looks like it
holds a secret or an email address is not published. On the local file, or in a repo that keeps no
roadmap, it adds the entry to `.scratch/ROADMAP.md`. Agents load it too when asked what the roadmap
holds. On the GitHub backend, an agent that meets a gap mid-task parks it as a file in the target
repo's git-ignored `.scratch/roadmap-inbox/` and goes on without asking you, so the candidate
survives a context summary or a session that ends early. `/ca-compound` or a bare `/ca-roadmap`
drains that inbox: matches become hits, new items wait for your approval. A spec names the roadmap
items its feature delivers. They are marked in flight while the work is under way, the commit that
delivers the last ticket of an item closes it with a `Fixes` line, and closing an abandoned feature
puts its open items back in the pool.

### `/ca-storage`

**The mirror's script.** In a repo that mirrors its features to GitHub issues, the plugin's Stop
hook runs it at each turn's end on Claude Code, and elsewhere the agent loads it after each write
verb. Its script copies the feature folder one way to the tracker, and its close command closes the
feature's issues before you delete the folder.

### `/ca-handoff`

**Compaction for resuming work.** Writes a handoff document to the OS temp directory that a fresh
session can pick up: state, references to specs and commits by path, and the skills the next session
should invoke. Not a spec substitute: decisions that should outlive the session are annotated onto
the feature's spec first.

### `/ca-wait-what`

**The interrupt for a message that did not land.** One canned re-pitch: more context, ASD-STE100
Simplified Technical English, and the project's own ubiquitous language. Optionally, pass the part
that lost you.

### `/ca-afk`

**A keepalive for a session you are coming back to.** Chains self-scheduled wakeups fifty minutes
apart, capped at ten, so a long break ends in a cache read rather than a full re-encode. Claude Code
on a subscription plan only; Codex CLI has no in-session scheduler.

### `/ca-prototype`

**Throwaway code that answers a design question.** A logic question gets a single shareable HTML
file that pushes the state model through hard cases and that a non-developer can drive; a UI
question gets radically different variations switchable on one route. When the question is
answered, the decision folds into the real code, the prototype is committed to a throwaway branch,
and the branch pointer and verdict land on the feature's spec as a dated annotation.

### `/ca-research`

**Background primary-source research.** A background agent reads primary sources only, official
docs, source code and specs, and captures the findings with every claim cited as a Markdown file
where the repo keeps such notes, while the session keeps working.

### `/ca-questionnaire`

**A document that pulls knowledge out of someone else.** For a decision another person holds the
facts for: it interviews you about the _send_ (who receives it, what you need back), then writes a
Markdown questionnaire aimed at that gap, most-important-first, one idea per question, answer stubs
inline.

### `/ca-codebase-design`

**The deep-module vocabulary the rest of the loop leans on.** Module, interface, seam, adapter,
depth, leverage, locality, the deletion test, used exactly so design conversations, specs and
reviews share one language; also the deepening playbook and a design-it-twice pattern that explores
alternative interfaces with parallel sub-agents.

### `/ca-improve-codebase-architecture`

**A deepening-opportunity scan.** Walks the codebase's hot spots, hunts shallow modules and friction
with the deletion test, and presents candidates as a self-contained HTML report. Pick one and it
grills you through the redesign decision tree.

### `/ca-teach`

**A tutor that lives in a workspace.** Grounds every lesson in your stated mission, tracks resources
and learning records, and produces short self-contained HTML lessons built for retention, with
printable reference sheets as the durable output.

### `/ca-writing-for-agents`

**The authoring standard behind every skill in this repo.** Predictability as the root virtue:
leading words, checkable completion criteria, progressive disclosure, positive phrasing, no no-ops,
prune sediment. Loaded before editing any skill, `AGENTS.md`, or rules file.

## Install

Register this repository as a plugin source once, then install cantrips from it. The scripts of
`/ca-review`, `/ca-roadmap` and `/ca-storage` need `node` 22.18 or later.

> [!IMPORTANT]
> **Migrating from the upstreams?** Cantrips _replaces_ the Matt Pocock skills and the
> Compound Engineering plugin it forks (renamed: `to-spec` → `/ca-spec`, `ce-commit` → `/ca-commit`,
> `code-review` → `/ca-review`, …). Uninstall those two plugins first, or the duplicate triggers
> will fight each other. Individual upstream skills can still sit alongside cantrips;
> [FORKS.md](FORKS.md) records which are forked and which are not ported, so it doubles as the pick
> list:
>
> ```sh
> npx skills add mattpocock/skills --skill wizard
> ```

### Claude Code

```
/plugin marketplace add toverux/cantrips
/plugin install cantrips@cantrips
```

Or from your terminal: `claude plugin marketplace add …` / `claude plugin install …` with the same
arguments.

The [loop panel](#the-loop-panel) needs Claude Code 2.1.310 or later; an older release loads the
skills and skips the panel. The mod API is early access, so a Claude Code release may break the
panel until the next plugin release.

### Codex CLI

```sh
codex plugin marketplace add toverux/cantrips
codex plugin add cantrips@cantrips
```

Codex CLI has no mod API and gets the skills alone.

> [!TIP]
> Codex runs three sub-agents at a time by default, so `/ca-review`'s nine to eleven finders run in
> waves. Raise the cap in `~/.codex/config.toml` to have them run at once:
>
> ```toml
> [agents]
> max_threads = 12
> ```

## Development

There is nothing to install and nothing to build: this repository is Markdown, a handful of JSON
manifests, a few scripts, and the loop panel's TypeScript, which Claude Code loads as is.
`mise run test` runs the scripts' tests and the panel's; `mise run dev:mod-preview` starts a tmux
session that shows the panel while you edit it, and `mise run dev:mod-shot <out.png>` renders that
pane to an image, which is how the capture above was taken. [AGENTS.md](AGENTS.md) holds the
layout, the authoring standard and the release process, [mod/AGENTS.md](mod/AGENTS.md) the panel's,
and the [roadmap](https://github.com/toverux/cantrips/issues?q=label%3Aroadmap) the deferred ideas;
cantrips runs its own loop on itself, and [docs/agents/cantrips-loop.md](docs/agents/cantrips-loop.md)
is the config that says how.

### Trying your changes locally

Claude Code's dev mode loads the plugin straight from the working tree, session-scoped, no install:

```sh
claude --plugin-dir path/to/cantrips
```

To dogfood unreleased edits from your other projects, `mise run dev:sync-install` mirrors the
working tree over the installed copies, and `/reload-plugins` or a new session picks them up.

## License

MIT — see [LICENSE](LICENSE). Forked material is credited in [NOTICE.md](NOTICE.md)
([mattpocock/skills](https://github.com/mattpocock/skills), MIT, © Matt Pocock;
[EveryInc/compound-engineering-plugin](https://github.com/EveryInc/compound-engineering-plugin),
MIT, © Every); every forked skill records its upstream in its frontmatter `source` key, and
[FORKS.md](FORKS.md) records how each fork deliberately differs from its upstream and why.
