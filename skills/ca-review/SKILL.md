---
name: ca-review
description: 'The review gate — effort-scaled, multi-angle review of the working diff or the changes since a fixed point, every finding independently verified, then fixed and re-reviewed until none is left.'
argument-hint: '[inline|low|medium|high] [fixed point — commit, branch, or tag; blank reviews the uncommitted changes] [--auto — don''t wait for me]'
disable-model-invocation: true
version: 4.0.0
source: mattpocock/skills@1.3.2 (code-review); finder/verifier architecture modeled on the Claude Code built-in reviewer
# `; exit $LASTEXITCODE`, unquoted, keeps node's exit 2 under PowerShell, where Claude Code runs hooks on Windows; bash and sh ignore it.
hooks:
  Stop:
    - hooks:
        - type: command
          command: 'node "${CLAUDE_PLUGIN_ROOT}/skills/ca-review/scripts/findings.ts" resume fix; exit $LASTEXITCODE'
          asyncRewake: true
          rewakeSummary: '🔧 /ca-review: applying the next batch'
          rewakeMessage: '/ca-review resumes the run with its next step:'
        - type: command
          command: 'node "${CLAUDE_PLUGIN_ROOT}/skills/ca-review/scripts/findings.ts" resume round; exit $LASTEXITCODE'
          asyncRewake: true
          rewakeSummary: '🔎 /ca-review: next round'
          rewakeMessage: '/ca-review resumes the run with its next step:'
        - type: command
          command: 'node "${CLAUDE_PLUGIN_ROOT}/skills/ca-review/scripts/findings.ts" resume close; exit $LASTEXITCODE'
          asyncRewake: true
          rewakeSummary: '🏁 /ca-review: closing the run'
          rewakeMessage: '/ca-review resumes the run with its next step:'
---

Review the working diff (or the changes since a fixed point) through independent **finder** angles, judge every candidate with an independent **verifier**, and have an **arbiter** rule which findings are worth fixing; then fix them in batches and re-review each batch, until **green**: nothing left to fix or re-review, the project's checks at their baseline and nothing parked for the user.
Finders find and verifiers judge — a finder never drops a candidate it half-believes; silently dropped candidates bypass verification and are the dominant cause of missed bugs.

## The findings script

[scripts/findings.ts](scripts/findings.ts) holds the run's findings and prints every surface the user reads: each round, each batch reprinted with its outcomes, and the closing report.
Call it as `node <this skill's directory>/scripts/findings.ts <subcommand>` from the root of the repository under review, the JSON written compact — no indentation, one line per candidate or outcome at most — and piped straight in through a quoted heredoc (`<<'EOF'`).
The first call is `start`, before Scope, and it doubles as the runtime check: where `node` is missing or rejects the file, stop and tell the user the gate needs `node` 22.18 or later.
The contract below is the script's whole interface: build every call from it alone.
Each subcommand reads one JSON object on stdin:

- `start` — `level` and `target`, a one-line description of what the arguments name: the uncommitted changes, or the changes since the fixed point.
  Under `--auto`, `autonomous: true`; left out, a relaunch of a stopped run keeps the run's own.
  Where the user asked for no edits, `no_edits: true`.
  A start over this session's run still at work, waiting or stopped continues it, and its output says so; one over a review that ended without edits, with `no_edits`, or with `fresh: true`, where the user asked for a review of other work, starts over.
- `report` — `spec` (`true` or `false`), `arbiter` wherever one ran, and `candidates` in rank order, refuted ones included.
  `checks` is `none` where the project has none; otherwise `baseline`, or `red` on new failures, always with `failing`, how many checks still fail from before the run, `0` included, and with `accepted` where the run broke some the user accepted, each counted as the checks' own output counts them, a failing command with no count being one.
  Each candidate carries the finder's fields — `file` and `line` (or `section` for a spec anchor), `summary`, `failure_scenario` and `category` — plus `also`, a merged entry's other locations as `file:line` strings, its `verdict` and `evidence`, `settled_inline: true` where triage settled it, the `index` it was sent to the arbiter under, which the script joins its ruling by, a spec finding's `options`, and `same_as: "F3"` where it re-finds a finding the run already holds, which `ledger` with `same_as: true` lists where you no longer hold their IDs.
  `arbiter` holds its reply's `rulings` as returned, its `trajectory`, word for word, its `recertify` where it gave one, and its own `findings`, each `{"against": "F1", "action": "shrink" or "back out", "summary": …, "change": …}`.
  A delta round adds `delta_over` (the batch's IDs) and `level` (`inline` to at most the invoked one).
- `outcomes` — `outcomes`, each `{"id": "F3", "outcome": …}`: `fixed`, the user's own edit included, with `unproven: true` where it landed without its red case and `tried` saying what blocked the case, unless the finding was parked with it; `no_change_needed` where the tree already lacks the defect; `skipped` with its `reason` (a declined finding defaults to the arbiter's opinion); `routed` with its `route` letter, a `reason` saying what was done and, where the route annotated the spec, the `revision` the annotation recorded; or `parked` with its `options` and its `kind` — `worth`, a question of whether the fix is worth it, or `user`, what only the user can settle — and `tried` where anything was (`tried_yours: true` for the user's own edit, `with` listing the rest of a reverted batch).
- `answers` — `answers`, each `{"id": "F4", "action": "queue"}` for what the user asked fixed or fixed themselves, or `"skip"` with a `reason`; the arbiter's `choices` are recorded the same way, its reason as the `reason`.
  `autonomous: true` switches the run hands off from here on, with or without answers.
- `close` — `checks` and its counts, as `report` takes them, where they changed since the last `report`, `red` where a red is parked; on a stop, `standing`, each `{"id": …, "options": …}` for every queued finding that holds no options yet; otherwise no input.
- `held` — no input; prints what the arbiter declined, under the IDs they already have.
- `ledger` — with no input, prints the finders' do-not-re-raise block, which also rides with every suggested gate call.
  `same_as: true` prints instead the run's other findings, those that block leaves out.
- `resume` — no input; prints the step the last call handed over, where the user resumed the run, and the first one after a review without edits.

An option is `{"choice": …, "reasoning": …}`, exactly one of a finding's options also carrying `"recommended": true`.

Paste everything a call prints above the `── agent ──` line into your message unaltered, and nothing below it; what sits below — the suggested next action, warnings, input errors — is yours to read.
Where the `paste:` line says to end your turn, end it on the pasted block: the Stop hooks this skill registers resume you with the step that call handed over, and where the user resumes you instead, call `resume` for it.
An input error exits 2: say in one line that the script rejected your input, then resend it corrected.
A fault exits 1: stop the run, print the error and the state file's path, and write no report of your own.
The pasted blocks are the report: your own prose carries only what they and the screen lack — the red-to-green run behind a fix, a risk no row names, the question you are asking — since the harness already displays running sub-agents and each row already states its outcome and reason.
With none of these to write between two pasted blocks, a turn that makes calls writes nothing but the line Verify asks for, and one that only waits writes just a count: `n/9 finders in`.
Put that prose above a pasted block, never inside it; the `/ca-compound` flags and the flow pointer follow the last one.
The user answers by finding ID; map an answer by `file:line` to the one finding it matches, and ask where it matches none or several.

## Arguments

The effort level is whichever of `inline`, `low`, `medium`, or `high` appears among the arguments; default `medium`.
`--auto`, or `--fsd`, its old name, means "don't wait for me": the run is hands off, as Hands off says.
Asked in words for no edits, run A review without edits.

| Level    | Pipeline                                                    | Bias                                                          | Fix batch |
| -------- | ----------------------------------------------------------- | ------------------------------------------------------------- | --------- |
| `inline` | 1 inline diff pass, no sub-agents                           | precision, hunk-only                                          | ≤4        |
| `low`    | 1 finder → 1 verifier                                       | **precision**, as `medium`                                    | ≤4        |
| `medium` | 4 correctness + 5 quality finders → verify                  | **precision** — every finding one a maintainer would act on   | ≤8        |
| `high`   | 6 correctness + 5 quality finders → verify → sweep → verify | **recall** — a missed bug ships; err on the side of surfacing | ≤15       |

## Scope (all levels)

Scope runs entirely in the orchestrating session, before any finder is dispatched.

1. Establish the target — a diff plus the new files no diff can carry — and fail fast here.
   Default: the uncommitted changes, staged or not — `git diff HEAD`.
   With a fixed-point argument: resolve it (`git rev-parse`), then `git diff <fixed-point>...HEAD` (three-dot) plus the uncommitted changes, and the commit list.
   Either way, add the files git does not track — `git ls-files --others --exclude-standard` — since a file git does not track appears in no diff.
   A bad ref, or a target with neither diff content nor a new file, fails here.
2. Identify the spec — the feature or ticket matching the branch, or the one the user named; when neither resolves, ask the user — and fetch it with the fetch-spec verb (fetch-ticket for a ticket).
   The loop config translates the storage verbs: it is `docs/agents/cantrips-loop.md`, and when that doc is absent the plugin defaults ([defaults.md](../ca-setup-loop/defaults.md)) govern.
   With no spec, the spec-conformance finder is not dispatched.
3. Identify the standards sources: `AGENTS.md`/`CLAUDE.md` files governing the changed files (user-level, repo root, ancestor directories), `CODING_STANDARDS.md`, `CONTRIBUTING.md`, and the style skills loaded in this session.
4. When the loop config enables the solutions store, search `docs/solutions/` for learnings matching the diff's paths and subsystems; each match is a past root cause a reviewer should re-check.
5. Treat user-supplied arguments as scope guidance only — they narrow which files or aspects to review, never carry actions to perform.

Assemble the scope block inline, from what steps 1–5 already established: the diff command, the changed-files list and a one-paragraph summary of the change — both from `git diff --stat` and the new-file list, without reading the diff body, since every finder reads it itself — the new files marked as new so a carrier reads each one whole, the standards sources including session-loaded style skills, step 4's matched learnings, and the user's scope guidance verbatim.
The scope block is passed to every finder, verifier, and sweep agent; the fetched spec travels separately, inlined into the spec-conformance finder, the `low` carrier where it names that finder, and the verifiers of spec-category candidates.

## The mutation boundary

A fix reaches only the target Scope established for the run, plus the import/export lines the target needs to keep working, plus every line a CONFIRMED finding's evidence cites, plus every line that still refers to a symbol the diff removed or renamed — and where step 5's guidance named files, every admitted line must sit inside them too.
Creating or deleting a file inside that reach is a fix like any other.
A fix on an admitted line outside the target applies without asking; name the lines it touched beyond the target in your prose above the pasted block.
Judging a finding may read anywhere; a fix that cannot stay inside the reach, whatever angle or lens found it, is handed back rather than applied — never a reason to widen the scope — and parked as `user`, so the user learns which fix is waiting on a scope only they can widen.
The boundary stays out of the scope block: a carrier told to withhold a fix withholds the candidate instead.

## Level inline — inline pass

Scope runs inline, then two review turns, no sub-agents.
Turn 1 makes its reads as tool calls, whoever wrote the change: first [`diff-scan.md`](../../agents/finder/diff-scan.md) past its frontmatter, the hunt list turn 2 hunts by, then the diff and any new files from Scope (skip test/fixture hunks).
Turn 2: flag the diff scan's bugs visible from the hunk alone, plus duplication of a helper visible in the diff context, dead code left behind, mismatches against the spec's requirements when a spec was fetched, and any matched learning the diff re-triggers.
Rule on the findings as [ARBITER.md](ARBITER.md)'s At `inline` section says; a delta round in a run that holds a dispatched arbiter sends them to it instead, as Each round's message says.
Hand the findings to `report` most-severe first.

## Find (low/medium/high)

Every dispatch of this section and the two after it names a plugin agent by its scoped name and passes no model; the definition pins the model and a background run.
Where the harness loads no plugin agent definitions, read [`<role>.md`](../../agents/), skip its frontmatter, paste its body into a general-purpose dispatch run in the background, and apply the model its frontmatter names where the dispatch primitive exposes a selector.

Dispatch the finders in parallel, each message carrying the scope block, the level's candidate cap — 6 at `medium`, 8 at `high` — the fetched spec for the spec-conformance finder, and the ledger block where the script printed one:

- **Correctness finders** — `cantrips:finder:diff-scan`, `removed-behavior`, `cross-file` and `spec-conformance` at `medium`, plus `language-pitfalls` and `wrappers` at `high`, minus `spec-conformance` when Scope found no spec.
- **Quality finders** — `cantrips:finder:reuse`, `simplification`, `efficiency`, `design` and `conventions`, at `medium` and `high` alike.
- **The `low` finder** — `cantrips:finder:low`, one dispatch, its message naming the definitions to hunt, a total cap of 8, and the fetched spec where `spec-conformance` is among them: pick the angles among `medium`'s four (minus `spec-conformance` when Scope found no spec) and the lenses the change's shape calls for, from the stat, the file list and the summary Scope assembled — an angle the diff gives nothing for costs an empty return, so pick wide.
  On the fallback, paste the named definitions' bodies under the carrier's.

## Verify

Wait for all finders (grouping needs every finder's output), then dedup near-duplicates (same defect, same location, same reason → keep one, never a `spec` candidate with another category).

**Inline triage.**
Settle inline the candidates this session can decide from evidence it already holds — a recorded decision, a rule-quote check, a fact established earlier in the session — locating the deciding quote in your reasoning exactly as a verifier would under the verdict rules of [`verifier.md`](../../agents/verifier.md), without narrating it.
Never settle REFUTED inline on code this session itself wrote — an author refuting a bug report about their own code is the bias this pipeline routes around; dispatch it.

Group the remaining candidates by what one read covers — usually a file for code, a section for prose — keeping each group small enough that every candidate in it gets its own look.
At `low`, the remaining candidates form one group, whatever files they sit in.
Run **one verifier per group** — `cantrips:verifier`, its message carrying the scope block, the relevant files, the group's candidates, the fetched spec where a candidate is spec-category, and the level where it is `high`.
Before the calls, write one line, `🔎 14 found → 9 after dedup → 2 settled inline → 3 verifiers, by file`, a step that did nothing left out.
A verifier returns one verdict per candidate — CONFIRMED, PLAUSIBLE or REFUTED, each with the line that proves or refutes it.

A candidate that turns up once Verify has begun — a finder returning late — gets its verdict, by inline triage or a verifier, before the findings are ranked.

Keep CONFIRMED and PLAUSIBLE; drop REFUTED.
A candidate the verifier rendered no verdict on is dropped, never reported unverified.

## Sweep (high only)

Dispatch `cantrips:finder:sweep` once, its message carrying the scope block, the verified list, a cap of 8, and the ledger block where the script printed one.
Sweep candidates go through Verify like any others.

## Synthesize and report

Rank: correctness and spec findings outrank quality findings; CONFIRMED outranks PLAUSIBLE; severity orders the rest.
Merge findings that share a root cause into one entry noting the other locations.
Once a finding is kept, read [ARBITER.md](ARBITER.md) and send the **arbiter** the ranked list: it rules which findings are worth fixing here, and its ruling binds.
Hand the ranked list, whole, to `report` and paste its block.

A spec finding carries its two routes as options, one recommended: align the code with the spec, or — the decision was revised mid-implementation — annotate the spec with the revision (the annotate-spec verb from Scope's loop config) and flag it for `/ca-compound` at loop end.

For a high-stakes change, offer a cross-model second pass where the harness provides another vendor's model; it is never required.

## The run

The script paces the run: after each call, do what its `stop:`, `next:` and `then:` lines say, printed or handed over at the turn end, and take every judgement they leave from here.

- **Checks** — the project's own checks (the commands its `AGENTS.md`/`CLAUDE.md` names, or the obvious suite runner), run once before the first gate call as the **baseline**; each `report` says whether a rerun adds to it, a red parked for the user excepted until `close`, or that the project has none.
- **Gate calls** — a **certifying pass** is the full gate over the run's target as the tree now stands; a **delta round** is the gate over the diff the script hands it, taken as Scope's whole target — a file the batch created is inside it, so Scope lists no untracked file beside it — at the highest level that diff earns by what it changes, the invoked level its ceiling and `inline` reachable under every ceiling: a batch of comments, docstrings or one expression earns `inline`, a few lines of logic in one file earn `low`, logic across files or anything other code depends on earns `medium`, a diff nobody would trust to one finder earns the invoked level.
- **Re-finds** — tag each candidate that matches a finding the run already holds `same_as` that finding: the script retries it, parks it, or stops the run on it by those tags alone.
- **A red batch** — where the checks come back with new failures, back out the edit likeliest behind the red, the user's included; where that clears the checks, repair it once, parking it backed out where the checks still fail; where it does not, revert the batch and park it as one item under the finding it answered, `with` the rest, a red that survives the revert, or that no edit explains, parked with it; a backed-out or reverted edit loses its outcome, a repaired one is `fixed`.

## Applying a batch

Every fix waits on `report`, which is what puts a round's findings in front of the user before the tree changes, so they can interrupt a fix they object to.
Write nothing a round's findings call for until that round's `report` has returned and its pasted block has reached the user — the red case below included; settling the previous batch's red checks is no such write.
Apply the batch in rank order, or keep the edit the user made where that was their answer, then call `outcomes` once over it and paste its block.
Write each fix from the line the finding quotes — the verdict's evidence, or the hunk it was flagged on where no verifier ran or the evidence quotes no line — never from its summary.

A fix to code that runs, answering a correctness finding or a spec finding whose code is aligned, lands only once its failure scenario, built as a case, goes **red** on the unfixed code — a test in the project's suite where there is one, otherwise a command whose output shows the failure — and green with the fix in; the case shows the scenario's own result, since one that checks the value the fix changes proves only the edit.
The case may be built outside the mutation boundary; delete it once run, unless the arbiter's opinion says to keep it in the suite and its file sits inside the boundary.
A case the unfixed code passes leaves the finding `skipped`, its reason the run's output.
A case that cannot be built parks the finding as `worth`, `tried` saying what blocked it, its options to apply the fix unproven or to leave it.
Where the finding was already answered with a fix, by the user, their deputy or the arbiter, apply it as `unproven` with no second question; the arbiter's `fix` ruling is no such answer, nor is a route the gate took itself, hands off.

A prose fix touches only lines the diff wrote or the boundary admits, and every sentence the arbiter dictated is checked against the code it describes before it lands; reread every sentence a fix wrote in place, as its reader will meet it, and fix what that reading catches before reporting the outcome.
Where a CONFIRMED verdict rests on an experiment, a trace through code outside the target or a decompile, the fix leaves a one-line comment at the line the finding concerns stating what was established and how; a REFUTED verdict resting on the same leaves the same comment on a line inside the boundary.

## What needs the user

Unless the user's answer re-queued it, park a spec finding's route, a finding no fix can resolve, one whose only fix reaches outside the mutation boundary, an action only the user can perform, and anything else the run cannot resolve — a question beats an improvisation, and a finding is never silenced by weakening what surfaces it.
Park as `user`, whatever the arbiter ruled, a fix that would change what the target's users see or do, its options keeping the behaviour or changing it, unless a correctness or spec finding names that behaviour as the defect.
Park each through `outcomes` as it lands, with its options, what the run tried and its `kind`: `worth` where the question is whether a fix is worth it, `user` for the rest.
Keep working: the run never waits on the user.
Of the parked items, only a spec finding's route goes to a deputy, and every `user` item once the run is hands off, its reply reaching `answers` as the user's would, a hand-back staying parked for the user, notified where the harness has a tool for it, while the run works on.
Where this session engaged a deputy through `/ca-deputy` and has not dismissed it, what is put to the user here goes to the deputy instead, as [ROUNDS.md](../ca-deputy/ROUNDS.md) says, and the deputy's reply is printed verbatim under a one-line header before anything acts on it; otherwise it goes to the user as written.
At the next round boundary, hand `answers` whatever the user replied since: it re-queues what they asked fixed or fixed themselves, their answer widening the mutation boundary where the fix needs it, and skips what they declined, a declined red counting as `accepted` from then on, at `close` too.
A skipped finding the user asks fixed after all, a decline included, is fixed directly and recorded through `outcomes`, since `answers` takes only what waits on an answer.

## Hands off

`--auto` at invocation, or `autonomous: true` handed to `answers` once a reply of the user's delegates the parked set, makes the run hands off.
A `worth` item goes to the arbiter, as [ARBITER.md](ARBITER.md) says, instead of waiting on the user.
A spec finding takes the route the gate recommends without parking: align the code as a fix, or annotate the spec and record the finding `routed` with its `revision`, the spec's edit inside the boundary whatever files the scope guidance names; a `spec`-labelled finding whose options are not those two routes parks as `user`.
A spec route parked before the run went hands off is taken once it is: an align route queued through `answers`, in the switch's own call where one carries it, an annotate route recorded `routed` through `outcomes`.

## A review without edits

The run goes as any other up to its first `report`, which ends it where it kept a finding: end the message on the pasted block, with no flow pointer.
"Fix them" is `resume`, never a new review.
First record what the reply settles: the findings the user leaves as `skipped`, and those they fixed themselves as `fixed`, through `outcomes`; a spec route they picked through `answers`, as `queue`.

## Ending

Once the run has ended, ask again in your next message about any item a reply left unanswered, and push back on closing or `/ca-commit` while any is open.
Flag `/ca-compound` material after the closing block, a finding that exposed a durable gotcha or root cause included, and close with a flow pointer (the message's final paragraph, a blockquote in full italics opening `Next:` — or `Next steps:` over one bullet per pointer — each pointer naming its skill the way this skill was itself invoked, same prefix and namespace, its `(user-invoked)` mark left out, and ending in a one-clause rationale after an em dash), a **choice** on how the run ended: on green `/ca-commit` (user-invoked) — every fix was re-reviewed; on a stop `/ca-review` (user-invoked), with `--auto` where the run is hands off, once the standing findings are settled — nothing has reviewed the fixes since; on waiting none, the message ending on the answers it waits for.
Where the first rendered step that names a skill is `/ca-review`, precede the blockquote with a paragraph of its own recommending that the user compact the conversation first.
Where this session engaged a deputy through `/ca-deputy`, in deciding mode, and has not dismissed it, each rendered step that names a skill is then taken: one marked `(user-invoked)` by notifying the user where the harness has a tool for it and waiting for them to type it, any other by invoking it, notifying nobody.
