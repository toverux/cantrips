# Why cantrips

What this plugin does differently from the skill collections it forks, and the reasoning behind each
choice. [README.md](README.md) is the short tour and [docs/reference.md](docs/reference.md)
describes *what* each skill does; this file is *why they are shaped that way*, for anyone deciding
whether the shape suits them.

## What it is for

Cantrips exists to lower the stress of working with agents. That work tires in three ways:

- **Decisions pile up.** The high-level ones, which only you can make.
- **Output buries the signal.** What you need to read sits in the noise around it.
- **You lose track of each project.** Switch often, and you no longer know precisely where each one
  stands.

Every change to a skill, a ceremony or the panel is weighed by what it costs your attention. Between
two designs that both work, the one that asks less of it wins. Two rules follow from that:

- A question, a report or a closing always takes the same format, so you tell it from the session's
  own prose at a glance.
- No stage leaves work "for later" on its own. You are told what is put off, and asked at the right
  time.

[Issue #139](https://github.com/toverux/cantrips/issues/139) lists the stress points still open.

## Where it came from

Two skill sets are commonly run side by side: [Matt Pocock's
skills](https://github.com/mattpocock/skills) as the drivers — grill the plan, write the spec, slice
the tickets — and [Every's Compound
Engineering](https://github.com/EveryInc/compound-engineering-plugin) as the executant, which does
the work and remembers what happened. The pairing works, and it has two costs:

- **The two sets do not know about each other.** Nothing hands off, so you are the integration layer
  on every task.
- **CE skills are long.** Several run into the hundreds of lines, which makes it hard to audit what
  an agent is about to do.

Cantrips is one loop instead: leaner than CE, more integrated than Pocock's, running on both
harnesses from a single skills tree. It is not a superset — plenty of upstream skills are
deliberately not ported, each with its reason recorded in [FORKS.md](FORKS.md).

It targets engineers who want a deliberate loop they stay in control of: its gates wait for you
unless you hand them to a deputy or to the gate's hands-off flag.

## The design decisions

### A pipeline, not a menu

Every skill ends by naming the next step, and whether to take it in this session or break to a fresh
context.

The alternative — a bag of independent commands — makes you carry the pipeline in your head and
re-answer "which skill now?" at every step. That question was the main tax of running two
uncoordinated sets, so removing it was the first design goal.

Skills also brief each other rather than starting cold: the spec records the test seams `/ca-tdd`
will bite at, `/ca-implement` suggests a `/ca-review` effort level scaled to the diff it just
produced, and `/ca-review` flags anything worth remembering for `/ca-commit`'s learnings scan.

### Ceremony scales to the work

Four tiers — small fix, feature, a part worth landing alone, bug — because a process that only has
one gear gets abandoned on the work that does not need it. A typo fix does not get a spec.

### Two harnesses, one skills tree

Claude Code and Codex CLI, from the same `skills/` directory, with dual plugin manifests and a
per-skill `agents/openai.yaml` sidecar. The sidecar is load-bearing: Codex ignores
`disable-model-invocation`, so without it a deliberate gate would auto-fire there.

### Storage is a set of verbs, not a path

No skill hard-codes where a spec or a ticket lives. They speak verbs — publish, fetch and
annotate the spec; publish, fetch, annotate and resolve the ticket — and one plain-prose doc per repo
translates each verb for the backend in use: local markdown, GitHub issues via `gh`, local markdown
mirrored one way to GitHub issues, or a tracker you describe in a paragraph.

A bare install runs on defaults with no configuration step, so the abstraction costs nothing to
ignore.

### Memory is gated, tiered, and read back

Automatic memory fails in two ways: it hoards trivia, and it is often write-only. Three rules
address that.

- **Every write is gated.** Approve, redirect, or kill. Nothing lands without a yes, yours or that
  of a deputy you engaged.
- **A two-part bar** gates what is even proposed: would it change a future agent's behavior in a
  *different* session, and is it non-obvious and stable? Session-specific noise dies there.
- **It is read back.** `/ca-spec` reads decision memory before proposing anything, `/ca-review`
  re-checks matched learnings against the diff, and `/ca-diagnosing-bugs` opens by searching past
  learnings before it builds a repro. A root cause you already paid for gets caught again.

Learnings route to the cheapest store that serves them: the project's `AGENTS.md`, a decision record,
a problem-shaped solution doc, a rules file, a skill, or your own global memory file. The knowledge
stores are opt-in, and skills skip reads and writes against a store that is off.

A refresh (`/ca-compound refresh`) garbage-collects, because memory that is never pruned eventually
lies. Its prime directive is *match docs to reality*.

### A spec is a point-in-time record

A spec's body freezes once implementation starts; until then, the session that published it can
still rewrite it. Work-status lines never enter it, because execution state already lives in git
and in the backend. Afterthoughts arrive as dated annotations, so the original decision and its
revisions stay distinguishable.

The consequence is deliberate: post-loop drift between spec and code is not an error. Code and git
are truth; the spec is history. `/ca-spec` also never mines past specs, so decisions that
implementation abandoned stop propagating. A feature closes only on your yes: `/ca-commit` asks once
its last ticket is committed. Mirroring to GitHub doesn't change that for the local files; only the
spec's issue closes by itself, once the last ticket is resolved.

### Finders find, verifiers judge

`/ca-review` is a three-way fork: Pocock's `code-review` for the design principles, a
finder/verifier architecture modeled on Claude Code's built-in reviewer, CE's compounding, and
additions of its own.

A single reviewer reading a diff top to bottom misses bugs for two reasons — attention dilutes across
concerns, and the finder of a candidate bug is a poor judge of it. So finders each hold exactly one
concern, and an independent verifier judges every candidate, returning CONFIRMED, PLAUSIBLE or
REFUTED with evidence. Refuted and unverified candidates never reach a report above `inline`.
A finder that silently drops a bug it half-believes is the failure this structure exists to prevent.

Two further properties:

- **A spec-conformance angle** compares the diff against the spec's requirements, catching "built the
  wrong thing, correctly" — which no code-only review can see. A mismatch is reported neutrally with
  both fixes, because the code may be the side that is right.
- **Effort is a precision/recall dial**, stated as such: `inline` is one inline pass, `low` one
  finder and one verifier, `medium` favors precision, `high` favors recall and adds a gap-hunting
  sweep. At any level the run converges until green — a certifying pass, then fix batch, project
  checks, delta re-review — parking anything that needs you and working on, asking again at the end.

### The arbiter rules what is worth fixing

Finders are built to raise every defect, and a verifier only settles whether one is true. Left
there, a review that fixes what it finds grows the code with each pass. So one more agent, the
arbiter, rules on every one kept: is this finding worth fixing *here*? It reads the target first,
since a throwaway script and a payment path earn different bars, then weighs how likely and how
costly the failure is against the lines and concepts the fix adds for every later reader. A true
defect whose fix costs more than its failure is declined, and listed for you to overrule. It also
watches the run drift, and can have a fix that cost more than its finding shrunk or backed out.

### Auto-fix has a boundary

`/ca-review` and `/ca-simplify` both respect a **mutation boundary**: the run's target plus the
seams it needs, narrowed to any files you named. A fix that cannot stay inside is handed back rather
than granted a wider scope, and the report says which fixes that cost you.

Safety checks are never simplified away — and in agent-facing prose, a gate or a prohibition counts
as one. Since this plugin is itself prose, both review paths carry a preservation contract for it:
repetition and sediment may go, but no directive, prohibition, gate or completion criterion may be
cut or weakened.

### Tests at agreed seams; refactoring outside the cycle

`/ca-tdd` names the three ways agent-written suites rot and blocks each: **implementation-coupled**
tests that break on refactor, **tautological** assertions that recompute the expected value the way
the code does, and **horizontal slicing** — all tests first, then all code — which verifies imagined
behavior.

Tests live only at seams approved at spec time, while the decisions are fresh. And refactoring is
deliberately not part of the red-green-refactor cycle here: it belongs to the review tail,
`/ca-simplify` and `/ca-review`.

### Diagnosis starts with the feedback loop

`/ca-diagnosing-bugs` builds a tight, deterministic, red-capable repro *before* entertaining any
theory, because jumping straight to a hypothesis is the failure it exists to prevent. Hypotheses are
then generated three to five at a time, each falsifiable, because single-hypothesis debugging
anchors on the first plausible idea.

### Grilling inverts the agent's default posture

Agents are agreeable: they fill gaps with silent assumptions and build the wrong thing confidently.
`/ca-grilling` runs rounds over a design tree, asking the whole frontier each round — every
question whose prerequisites are settled — each numbered and carrying a recommended answer. Facts
get looked up in the environment; *decisions* stay yours, save the small ones, which the agent
settles and lists for you to change.

### Faithfulness to upstream is a maintenance strategy

The obvious failure mode of any fork is drift into an unmergeable state. The answer here is
discipline rather than optimism:

- Where a hunk can stay **byte-identical to upstream, it does** — even where a quality pass finds a
  real improvement in it, because that edit would trade a permanent sync divergence for a redundancy
  upstream chose.
- [FORKS.md](FORKS.md) is a **divergence ledger**: every upstream skill has an entry, forks listing
  exactly how they differ and why, the rest marked not-ported with the reason.
- Each skill's frontmatter pins the exact upstream version it synced from, so updating is a diff
  against upstream rather than guesswork.

### No build

No dependencies, no package manager, no build, no lint step. The repository is Markdown, a handful
of JSON manifests, a few dependency-free scripts, the one `/ca-review` runs carrying its own
tests, and the loop panel's TypeScript, which Claude Code loads as is; you can read the whole thing
before trusting it with your codebase.

The cost is real and worth naming: every invariant here is honored by hand, and nothing fails when
one drifts. [AGENTS.md](AGENTS.md) lists them.

## What this is not

- **Not autonomous by default.** There is no hands-off ship-to-PR mode. Every gate that matters
  waits for you unless you delegate it, through `/ca-deputy` or `/ca-review --auto`, and that
  is a design choice, not a missing feature. If you want an autonomous outer loop, CE's is the
  better fit.
- **Not a superset of its upstreams.** Roughly half of each upstream is deliberately not ported.
  [FORKS.md](FORKS.md) says which and why; the
  [roadmap](https://github.com/toverux/cantrips/issues?q=label%3Aroadmap) holds what was deferred
  rather than rejected.
- **Not team-scale tooling.** It targets a solo workflow. PR shepherding, issue triage and inbound
  flows are deferred, not built.
- **Not battle-tested by many people yet.** It is dogfooded daily on this repository and a handful of
  others. Expect rough edges, and please report them.

## Questions

**Does the memory actually get used, or just written?** Read back by three skills: `/ca-spec`,
`/ca-review` and `/ca-diagnosing-bugs`. That was the point of building it.

**Can I run it alongside the upstreams?** Not as whole plugins — uninstall those two first, because
the forks carry the same trigger vocabulary under new names and the duplicates fight each other.
Individual upstream skills are fine: install them one at a time, skipping whatever cantrips already
forks — `npx skills add mattpocock/skills --skill wizard`, say, for one of the skills this plugin
does not port. Roughly half of each upstream is not ported, so this is a real option rather than a
technicality; [FORKS.md](FORKS.md) is the pick list.

**Is it locked to one harness or one tracker?** Neither. Claude Code and Codex CLI both, storage
configurable per repo, MIT-licensed, and both upstreams remain independently installable.

**Is the ceremony worth it on small work?** On a small fix the loop is `/ca-grilling` (optional) →
implement → `/ca-review` → `/ca-commit`. Skip what does not earn its place.

## Where to look next

- [README.md](README.md) — the short tour, and how to install.
- [docs/reference.md](docs/reference.md) — what each skill does.
- [FORKS.md](FORKS.md) — every divergence from upstream, with its reason.
- [The roadmap](https://github.com/toverux/cantrips/issues?q=label%3Aroadmap) — what was considered and deliberately deferred.
- [AGENTS.md](AGENTS.md) — the authoring standard and the invariants held by hand.
- `skills/<name>/SKILL.md` — the authoritative source for any skill. They are meant to be read.
