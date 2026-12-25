# Fork divergence ledger

How this plugin relates to every skill of its two upstreams — [mattpocock/skills](https://github.com/mattpocock/skills) at v1.3.2 and [EveryInc/compound-engineering-plugin](https://github.com/EveryInc/compound-engineering-plugin) at compound-engineering-v3.42.0.
Every upstream skill has a section: a forked skill lists how it deliberately differs and why — a wholesale rewrite's section naming the divergences worth recording rather than every one there is — and the rest are marked "Not ported." with the reason where one is known.
Updated in the same edit that creates or ends a difference, whether a sync skips an upstream delta or a session rewrites a fork's own text; `/sync-upstream` keeps every listed difference standing without re-litigation, save a divergence whose bullet offers no justification beyond house formatting — that class its audit may re-propose until the bullet records a reason.
That standing is anchored, not permanent: a listed difference stands for as long as the upstream text its bullet was anchored to survives, and once upstream rewrites that text the delta is judged afresh.
An entry stays until the difference is gone.
One sync policy lives here because it describes no divergence in any fork's text: upstream deltas to `/ca-simplify`'s retired persona files are evaluated as content candidates for the lens finder definitions under [`agents/finder/`](agents/finder/) and rewritten in this repo's voice, never merged back as text.
A section's "Verified against `<tag>`." line means a diff against that tag was actually run on it: for a carried fork, the hunk↔bullet correspondence was checked both ways; for a wholesale rewrite, only the weaker check — every bullet names a real difference and every byte-identity claim holds — which cannot see a divergence no bullet describes.
An annotated stamp, "Verified against `<tag>`. — `<reason>`.", weakens that claim by its reason — `<n> findings unresolved` for a section whose findings a sync deferred or held back, each listed under "Deferred to the next `/ca-spec`", `not fully compared: <what>` for one a sync could not fully measure, the two chained `;`-separated where both hold — and a later refresh carries the annotation forward until its cause is resolved.
Each fork's sync point lives in its own `source:` frontmatter — the per-fork truth, which may lag the preamble's pin where a sync could not measure that fork at the new tag; upstream credits live in [NOTICE.md](NOTICE.md).

## Systematic conventions

Differences every fork shares, recorded once; per-skill sections list only what goes beyond these.

- Named with the `ca-` prefix before upstream's name or this repo's own, with cross-skill references rewritten to this repo's names and the sidecar's `display_name` titlecasing the name behind the prefix where upstream's differed.
- Frontmatter reworked: `version` and `source` added, `description` rewritten where the invocation mode needs it, `disable-model-invocation` and `argument-hint` set per invocation mode.
- Every sidecar (`agents/openai.yaml`) states `policy.allow_implicit_invocation` explicitly, per AGENTS.md rule 2 — upstream ships sidecars of its own but leaves the policy block off its model-invoked skills — and the three CE forks carry a sidecar upstream lacks entirely.
- A closing flow pointer naming the next pipeline step(s), where the fork hands on to one, carrying the format clause from [flow-pointers.md](skills/ca-writing-for-agents/flow-pointers.md) word for word and declaring several bulleted steps a chain or a choice.
  `(user-invoked)` marks a step for the agent and is not printed, since it tells the user nothing.
  A closing whose first rendered step naming a skill can be `/ca-review` also carries that file's compact hint — a full loop pass outgrows one context window, the agent cannot observe its own context level, and the user was compacting by hand before that step; a step into `/ca-simplify` earns none, since a compaction before it loses the session's evidence of which tests proved the work.
  Where a review-tail pointer leads into `/ca-review`, the command ends at the level: a flag is the user's to add, and agents told of the gate's flags there picked one at random; the gate takes no path, and an agent whose work shared the tree with other edits invented one.
  A pointer with a settled answer names its flag outright instead, as `/ca-review --auto` does when a hands-off run stops short of green.
  Every closing also carries that file's deputy step, which has a session with a deciding deputy engaged through `/ca-deputy` take the step it rendered — a session-wide stand-in upstream has no counterpart for.
  The choice of step stays the session's: a deputy asked for it confirmed what the session already knew, at the price of a round trip.
- Prose written here goes one sentence per line (AGENTS.md rule 8); a carried passage keeps upstream's line breaks.
- Storage-touching steps speak the storage verbs, translated per repo by the loop config (`docs/agents/cantrips-loop.md`, plugin defaults otherwise) — never a path or a CLI in the skill body.
- Reads and writes against the opt-in knowledge stores (`docs/adr/`, `docs/solutions/`) condition on the loop config enabling the store, so a repo that left one off gets no phantom read.
- Every general-purpose sub-agent dispatch asks for a background dispatch and names the Claude Code parameter that gets it wrong (`run_in_background: false`) — no upstream says this, and a blocking dispatch freezes the session for as long as the agent runs.
  The parameter is named because the degradation is invisible from inside the skill and no harness-neutral wording reaches it; the model-selection paragraph `/ca-spec` carries from compound-engineering's `ce-simplify-code` for its rereader, and the fallback clause a step dispatching a plugin agent definition carries, are the only other harness-specific settings a skill body names.
- Upstream's v1.3.x "call the Skill tool with "x"" pointers stay written as `/x` skill references — the Skill tool is Claude Code's name for the primitive, the plugin ships on Codex CLI too, and AGENTS.md rule 5 keeps harness-specific names out of skill bodies.
- Every gate that puts a decision to the user carries the routing clause from [flow-pointers.md](skills/ca-writing-for-agents/flow-pointers.md) word for word, sending what the gate would put to the user to a deputy the session engaged through `/ca-deputy` instead — upstream has no stand-in to route to, and one identical clause lets an agent read where a round goes rather than weigh it.
- The domain glossary is the `AGENTS.md` glossary section graduating to `CONCEPTS.md`, compound-engineering's name, owned by `/ca-compound`, its writer; mattpocock's `GLOSSARY.md` and `GLOSSARY-MAP.md` are not ported — two upstreams name the one artifact differently, so AGENTS.md rule 2's "take upstream's name" leaves the choice to the owner.

## Deferred to the next `/ca-spec`

Findings a sync set aside for a product decision, the questions the annotated stamps below count; a `/ca-spec` that settles one deletes it here and clears the stamps it annotates.

None open.

## mattpocock/skills

### /ca-codebase-design (codebase-design)

Verified against `v1.3.2`.

- DESIGN-IT-TWICE.md step 2 asks for "the project's domain glossary (the `AGENTS.md` glossary section or `CONCEPTS.md`, where present)" in the sub-agent brief instead of upstream's bare "GLOSSARY.md vocabulary" (`CONTEXT.md` before v1.3.0) — `GLOSSARY.md` is an upstream-only file convention this repo lacks.

### /ca-diagnosing-bugs (diagnosing-bugs)

Verified against `v1.3.2`.

- "Phase 0 — Search past learnings and decisions" added ahead of Phase 1 — its solutions search has no upstream counterpart, opening the loop on `/ca-compound`'s `docs/solutions/` store so a recorded root cause can short-circuit the diagnosis before any harness gets built.
- Upstream's opening `GLOSSARY.md`-and-ADRs sentence (`CONTEXT.md` before v1.3.0) is adapted into Phase 0 rather than carried: its `GLOSSARY.md` mental-model read is dropped outright, not retargeted — `GLOSSARY.md` is an upstream-only file convention this repo lacks — and the ADR check becomes a read of the loop-config-gated ADR store, so the fix is designed against the standing decisions without a phantom read where the store is off.
- Phase 6 keeps its "+ post-mortem" heading and the closing "what would have prevented this bug?" paragraph, recommending `/ca-improve-codebase-architecture` (user-invoked), which upstream deleted at v1.3.0 — here it is the only route from a diagnosis into the architecture scan, and the target being user-invoked the agent can only recommend it.

### /ca-grilling (grilling)

Verified against `v1.3.2`.

- The `description`'s "Use when" half is rewritten beyond what the systematic frontmatter rework covers — upstream triggers on stress-testing "or uses any 'grill' trigger phrases", the fork on being grilled about a plan, a decision stress-tested, or requirements fuzzy before a spec is written — `/ca-grilling` opens this loop, and the fuzzy-requirements trigger is what fires it ahead of `/ca-spec`, a pipeline position upstream's skill does not hold.
- Upstream's "design tree" is a "decision tree" throughout — the fork grills any plan, decision, or idea, code-related or not, so design-specific framing would misdescribe its own trigger.
- A rule carried over from the fork's retired "How to ask" section: a question or remark inside the user's answers is answered before the next round opens — upstream's rounds model says nothing about the reply direction, and a fresh round is exactly what buries a reply.
- `/ca-research` proposed mid-interview when a frontier fact lives in external docs rather than the environment — upstream ships the skill but its grilling routes to it nowhere, leaving the user to remember it exists; here `/ca-grilling` is a pipeline step, so it names the next one.
- Question numbers run sequentially across the whole interview rather than restarting each round — upstream's rounds model says only "number each question", and per-round numbering makes an answer naming "Q2" ambiguous once a third round exists.
- Presented questions are locked (revisable only by user feedback) and every interview message ends with its new questions plus a one-line tally of the numbers still open — upstream has no stability rule, and in practice returning sub-agents read as license to amend presented questions in prose, leaving the user to reconcile a round scattered across messages.
- The downstream test for a running exploration is spelled out (a question whose wording the report could change is held; in doubt, hold) — the fork's own earlier "only the questions downstream of it wait" was applied by vibes, shipping questions whose bodies cited the pending result and guaranteeing their revision.
- When an exploration reports, its findings get one short paragraph and fold into the questions they unblock, a finding that bears on a locked question staying commentary while the question stands as asked — upstream says nothing about how a report re-enters the interview, and the lock rule needs the return path stated, a returning report otherwise reading as license to amend presented questions.
- Upstream's closing sentence keeps its frontier-empty done condition, but the fork's "## Closing" section adds the one-sentence close with no summary beyond the recap of what a deputy decided, the flow pointer, and the wait for go-ahead — this fork ends in a pipeline handoff rather than in the agent enacting the plan itself.
  That section also carries a hand-back branch for an interview another skill invoked, so the callee stops owning the close — `/ca-improve-codebase-architecture` runs the interview mid-step and has work left after it, which upstream's grilling, having no in-repo caller, never had to allow for.
- A fifth closing branch offering `/ca-questionnaire` when the unresolved fact is held by a person rather than published anywhere — it completes the out-of-the-room case the `/ca-research` branch opens, and it alone names when its answer arrives, since a recipient replies on their own clock while every other branch resolves in session.

### /ca-handoff (handoff)

Verified against `v1.3.2`.

- Added paragraph ruling a handoff out as a spec substitute, routing decisions that outlive the session into the feature's spec through the annotate-spec verb, or to `/ca-compound` when the work has no spec — without it the skill invites durable decisions into a temp-directory file this pipeline never reads again.
- Added closing line requiring the document's path be reported back — a checkable completion criterion, and the user cannot point a fresh session at a temp-directory file whose path was never surfaced.

### /ca-implement (implement)

Verified against `v1.3.2`.

- Body rewritten rather than carried; only the typechecking line is upstream bytes.
- Opening fetches the spec or ticket through the fetch-spec / fetch-ticket verbs and requires it in full first, plus a ticket's parent spec — the fork's inputs come from `/ca-spec` and `/ca-tickets`, so the parent link is known; a ticket's title is stated before work starts and an ambiguous reference is asked about, upstream's v1.3.x rule carried in the verbs' vocabulary.
- The `/ca-tdd` sentence splits in two: TDD is driven at the seams the spec already approved without re-asking, and work with no agreed seam gets explicit verification criteria stated up front — upstream's "where possible, at pre-agreed seams" leaves both the mandate and the no-seam case undefined.
- Ticket acceptance criteria are ticked as each one is verified — `/ca-tickets` writes checkbox criteria that nothing else closes out.
- A ticket is annotated at the end of each step it names, and before a stop that leaves it unfinished, with what the next agent could not learn elsewhere — upstream's implementer keeps no record between contexts, and a ticket larger than one window loses its findings at each compaction.
- A ticket whose criteria are all verified is resolved through the resolve-ticket verb, with the note that a wrong resolve is one human reopen away, while the spec stays as published, `/ca-commit` asking the user about closing the feature — upstream's terse imperatives carry no ticket lifecycle.
- A checkable "done when" criterion replaces upstream's open-ended ending — the `/ca-writing-for-agents` standard requires a verifiable finish.
- Upstream's "Commit your work to the current branch." not carried — committing is `/ca-commit`'s user-gated step here, and AGENTS.md forbids a skill committing on its own.
- The review tail adds a `/ca-review` severity suggestion (low for a trivial or mechanical diff, high for a large or risky one, medium otherwise) — it keeps the chain runnable in one session with the working diff as context, which renaming upstream's `/code-review` pointer alone would not.
- The `/ca-simplify` step renders the command to type with the run's proving tests as `proof-test:` tokens, under a one-sentence selection rule — `/ca-simplify` is user-invoked here, so this closing plays the caller that passes them upstream.

### /ca-improve-codebase-architecture (improve-codebase-architecture)

Verified against `v1.3.2`.

- The inline vocabulary enumeration — the seven terms and the three principles — not carried; the fork points at `/ca-codebase-design` instead, since restating a referenced skill's glossary duplicates both the file the reader is about to load and HTML-REPORT.md's own "Use exactly" list.
- `GLOSSARY.md` (`CONTEXT.md` before v1.3.0) replaced throughout by the project's domain glossary (an `AGENTS.md` glossary section or `CONCEPTS.md`) — this pipeline's knowledge stores, set by `/ca-compound` and echoed by `/ca-tdd` and `/ca-codebase-design`, have no `GLOSSARY.md`.
- HTML-REPORT.md's "ADR callout" renamed "Settled-decision callout", and the settled decisions this scan must not re-litigate are read from whichever of `docs/adr/` and `docs/solutions/` the loop config enables — upstream assumes an always-present ADR tree, where both stores are opt-in here and a recorded rejection may sit in either.
- "Don't list every theoretical refactor an ADR forbids." not carried — the retained "only surface it when the friction is real enough to warrant revisiting the decision" already carries that constraint.
- The `/domain-modeling` side-effect block, including the offer to write an ADR, replaced by capture through `/ca-compound` — this repo has no `/domain-modeling` skill, and `/ca-compound` owns both glossary and `docs/solutions/` writes under a user gate.
- Upstream's gate on the rejection capture — offer it only when the reason would be needed by a future explorer to avoid re-suggesting the same thing — is not carried, its skip clause (ephemeral and self-evident reasons) standing alone — the capture routes through `/ca-compound`, whose user gate is where worth-recording is decided here.
- Step 3 owns the close, offering `/ca-codebase-design`, `/ca-implement` or `/ca-spec` by what the interview settled, and naming a rejection as the outcome with an offer to rerun on the next candidate, because the `/ca-grilling` it runs hands back instead of closing — upstream ends on its own side-effect block and never delegates an interview, so nothing there had to decide which skill closes or what a rejection leaves behind.

### /ca-prototype (prototype)

Verified against `v1.3.2`.

- Rule 6's capture destination is the feature's spec — a dated annotation through the annotate-spec verb carrying the branch pointer, the verdict, and the question it settled, falling back to the folding commit when no spec exists — where upstream leaves a context pointer on the implementation issue; this pipeline has no tracker, and the spec is where a prototype's verdict re-enters the loop.
- LOGIC.md anti-patterns "Don't add tests" and "Don't wire it to the real database" not carried — both restate SKILL.md's "Skip the polish" and "No persistence by default" rules.
- UI.md anti-pattern "Variants that differ only in colour or copy" not carried — restates step 2's structural-difference requirement.

### /ca-questionnaire (to-questionnaire)

Verified against `v1.3.2`.

- Step 3 writes `questionnaire-<slug>.md` where upstream writes `to-questionnaire-<slug>.md` — the rename drops the `to-` prefix, and this filename is the one the recipient sees.
- The closing points at `/ca-grilling` and holds that step until the user brings the recipient's answers — they arrive on the recipient's clock, and the deputy step would otherwise open the interview at once.

### /ca-research (research)

Verified against `v1.3.2`.

No divergences beyond the systematic conventions.

### /ca-review (code-review)

Verified against `v1.3.2`.

- Upstream's two fixed axes (Standards + Spec, two parallel sub-agents, reports aggregated verbatim) replaced wholesale by an effort-scaled finder/verifier pipeline — `inline`/`low`/`medium`/`high`, six correctness angles, five quality lenses, independent verifiers returning CONFIRMED/PLAUSIBLE/REFUTED, a `high`-only sweep, a ranked report with outcome tracking, and a loop that fixes what it finds — because independent verification of every candidate is what buys precision at `medium` and recall at `high`, which unverified side-by-side axis reports cannot.
  `low` is the light dispatched level: one finder dispatched with the angles among `medium`'s four and the lenses the gate picked from the diff's shape, hunting them one at a time under a total cap of 8, then one verifier over all its candidates — the inline pass is the author re-reading its own work, and `medium`'s fan-out cost a small diff a dozen agents and a dozen novel candidates on text that had not changed.
- Findings are deduped, merged by root cause and ranked, reversing upstream's explicit "do not merge or rerank findings" and dropping its _Why two axes_ rationale section — the separation upstream protected with that rule is served here by finder isolation, so ranking no longer lets one axis mask another, and by dedup keeping a `spec` candidate apart from another category's, since a pair judged as spec alone had its correctness defect refuted; the rank order itself is stated — class, then verdict, then severity — since the run orders its batches by it.
- The finder briefs live in plugin agent definitions rather than inline in SKILL.md — one per correctness angle and per quality lens under [`agents/finder/`](agents/finder/), plus the `low` carrier and the sweep there and the verifier at [`agents/verifier.md`](agents/verifier.md), each body the role's framing, its angle or lens text with the restraints under it and, on a lens, the governing rules the retired lens file's preamble carried, and the shared finder contract, which the five lens bodies extend with a `fix` field carrying the concrete, preserving fix — so each finder loads only its own angle or lens and the session pastes none of them; the lens text is the single source for what the two skills hunt on every path but one, and for what a fix to prose must preserve, while deliberately carrying no limit on where a fix may reach, since a carrier handed such a limit withholds the candidate rather than the fix — `/ca-simplify` dispatching the three mechanical lens finders by the same names, its preservation contract riding in the message.
  `inline` is that one path and is not a lapse: it dispatches nothing, loads no lens definition, and so restates two of the lenses' items — the Reuse lens's duplicated helper and the Simplification lens's dead code — inline in its own turn 2.
  `/ca-simplify`'s inline fallback dispatches nothing either but still hunts from the definitions — it reads the lens of each finder it stands in for — so it sits inside the claim rather than beside `inline`.
- That limit is a section of its own, "The mutation boundary": the run's target plus the import/export lines it needs, plus every line a CONFIRMED finding's evidence cites and every line still naming a symbol the diff removed or renamed, narrowed to whatever files the arguments named, with a fix that cannot stay inside it parked as `user` rather than granted a wider scope.
  A fix on an admitted line outside the target applies unasked, the session naming the lines it touched beyond the target, and the removed-behavior finder searches the repository, docs and comments included, for each symbol the diff removes or renames — a doc the diff's own deletion had falsified was handed back as a question whose answer was always yes, and no finder looked where the stale reference lived.
  Upstream's review applies nothing, so nothing there bounds where a fix may reach; the boundary earns its own section because every path arrives at it there, `inline` loading no lens definition.
  It carries `/ca-simplify`'s name, which is upstream's own, so the two review paths in this plugin name their edit-reach limits one way.
- Each restraint is stated under the lens it qualifies and is self-contained there, and no lens names a phase of the skill that dispatched it, since a carrier is handed one lens section and both a pointer across to another lens and a reference to a caller's step resolve to nothing in its context.
  Simplification's consolidation restraint names the Reuse lens without pointing into it: the platform-guarantee route out of a duplicate is Reuse's call, and the restraint forbids proposing it from Simplification, which a carrier handed that section alone can obey whole.
  The route still gets proposed, since wherever Simplification is carried Reuse runs beside it — in the same finder, a parallel finder, or the one context of an inline fallback.
- The three mechanical lenses draw on what this fork and `/ca-simplify`'s retired personas each knew, carrying defect classes upstream's briefs never had — reimplemented primitives, parameter sprawl, stringly-typed values, comments deleted by default, N+1, TOCTOU pre-checks, memory leaks — held to roughly six items each so a merged brief stays pasteable, with Design and Conventions outside that budget.
  Neither of those two is carried untouched: Design's divergences are recorded below, and Conventions is written here, upstream having no standalone lens but a Standards sub-agent brief whose "cite the standard" it tightens into quoting the exact rule and the exact line that breaks it.
- The Design lens opens by loading `/ca-codebase-design` and judging the whole lens in its vocabulary — depth, seam, leverage, locality, the deletion test — which upstream's baseline has no counterpart to.
  Upstream binds its smells with two rules the fork carries, the repo overriding and each smell being a judgement call, but names no vocabulary to judge them in; this plugin already carries one as a skill to point at.
- Reuse, Simplification, Efficiency and Design each gloss what the lens means on agent-facing prose, and the file's preamble carries the prose preservation rule as a governing rule, since this plugin is itself prose and both skills now review it.
- Design's prose gloss rules the smells themselves out on prose and carries altitude alone across — upstream's smell baseline asks the depth question nowhere, and a carrier handed ten code shapes against a Markdown diff returned empty or forced object-oriented vocabulary onto skill files.
- The altitude paragraph inside the Design lens absorbs the call-site and symptom-patch cases and a restraint against flagging a one-off — a bare "prefer generalizing the mechanism" invites the finding on every local fix.
- The twelve-smell baseline is compressed to ten inside the Design lens, the carried entries trimmed toward a noun phrase plus its fix — Duplicated Code and Speculative Generality are dropped because the Reuse and Simplification lenses already cover them, and the trim keeps a brief short enough to paste into every quality finder.
  Two entries carry upstream's fuller detector cues instead — Mysterious Name and Primitive Obsession, restored where the trim had cost a lone carrier the detector cue — and Message Chains rides byte-identical.
- Scope establishes the untracked files alongside the diff (`git ls-files --others --exclude-standard`) and marks them in the scope block as files a carrier reads whole — upstream reviews only committed work from a user-supplied fixed point, so this fork's working-tree default opened a hole no diff can close, and an unreviewed new file fails silently.
- Scope names the standards sources rather than leaving them to upstream's "every file that documents how code should be written": the `AGENTS.md`/`CLAUDE.md` files governing the changed files at every level (user, repo root, ancestor directories), `CODING_STANDARDS.md`, `CONTRIBUTING.md`, and the style skills loaded in this session — a hierarchy has to be named to be walked, and a style skill the session loaded is a standard in force that no file in the repo documents.
  The scope block carries them to every finder, the Conventions lens being able to cite only what it was handed.
- Upstream's issue-tracker dependency (`docs/agents/issue-tracker.md`, the setup-skill precondition, commit-message issue refs) is not carried — an upstream-only setup convention; this fork fetches the spec or ticket through the fetch verbs and additionally matches `docs/solutions/` learnings against the diff.
- The spec-conformance finder compares the diff against the spec as amended by its annotations and reports a mismatch neutrally, its fix offering both routes — align the code, or annotate the spec with the mid-implementation revision (the annotate-spec verb) and flag it for `/ca-compound` at loop end — with the user picking at fix time, and verifiers citing deliberateness evidence (session transcript, commit messages) without suppressing the finding; a spec here is a point-in-time decision record, so a Spec axis that presumed the code wrong, or that ignored the annotation channel, would re-report a deliberate revision forever.
- Verify opens on an inline-triage path upstream has no counterpart to: a candidate this session can settle from evidence it already holds — a recorded decision, a rule-quote check, a fact established earlier in the session — is settled without a dispatch, and the closing summary reports how many were, so the user sees how much of the run never reached a verifier.
  One prohibition binds it: never settle REFUTED inline on code this session itself wrote, an author refuting a bug report about their own code being the bias the finder/verifier split exists to route around.
- The report is printed by a script shipped with the skill, [scripts/findings.ts](skills/ca-review/scripts/findings.ts), which holds the run's findings and renders every surface the user reads — run-wide `F<n>` IDs, two-line rows, a legend of the emojis used, a one-line footer, each batch reprinted with its outcomes — while the agent keeps every judgement, declares it as JSON, and pastes the script's block unaltered.
  Between two blocks the agent writes a bare count where it only waits: every returning agent wakes it, and it answered each with a status message the next block repeated.
  On Claude Code a block followed by more work ends the agent's turn, and Stop hooks the skill's frontmatter registers resume the run with the step the script handed over: an agent holds a report-shaped tool result back until its turn ends, whatever it is told, and relays one reliably only there; Codex CLI has no skill-scoped hooks, so there the step prints in the same output as its block, which the agent sends as a message before a step that edits.
  The script joins the arbiter's rulings to the candidates by the index each was sent under, so a reported ruling is one the arbiter gave and a finding it never saw prints as unjudged.
  It also snapshots the working tree at each call, as a tree object no ref points at, kept beside its state where the repository's object store refuses the write, as under Codex CLI's default sandbox: a report over a tree that changed since its round was handed over says so on its first line, and each delta round is handed the `git diff` between the tree the last gate call reviewed and the one it reviews, uncommitted batches leaving no other fixed point.
  Upstream reports only as prose, and reporting rules written as prose were improvised differently every run, so the format lives in the script and the skill body carries none of it.
  The report is printed on every harness, never sent through a typed findings tool: the tool rendered neither the failure scenario nor the verdict, and rejected a whole call over one long summary.
  The gate therefore needs `node` 22.18 or later, and refuses to run without it.
- A cross-model second pass is offered on a high-stakes change where the harness provides another vendor's model, and is never required — every other part of this pipeline routes around one model's blind spots, and the orchestrator's own are the ones it cannot route around from inside.
- Added rule that user-supplied arguments are scope guidance only and never carry actions to perform — the diff and the arguments both reach sub-agents, so the injection boundary has to be stated where the scope is assembled.
- The gate loops, on every path, `inline` included, to a defined green state, its one mode: fix batches verified by the project's own checks, self-scaling delta rounds between them, green declared once the run's certifying pass at the invoked level is behind it and a delta round has re-reviewed every fix since, with nothing parked — the arbiter may ask for one more full pass, once — park-and-continue escalation of everything needing the user — each item printed when parked, the user's answers folded in at the next round boundary, and a `WAITING:` ending where only those answers stand between the run and green, which answering resumes — fix-not-taking, repeat-question and novelty guards — the novelty guard counting only what survives the arbiter and lapsing where its round leaves nothing to fix or re-review, the repeat-question guard never counting an unanswered item, and a stopped run continuing with fresh counts, a new start picking up any run short of green where it stands unless told to start fresh — a disposition ledger whose skipped and refuted entries reach every later gate call's finders as a do-not-re-raise list carried in the brief rather than the scope block verifiers also read, one round block per gate call carrying the arbiter's trajectory, and a closing report carrying the round ledger, the disposition ledger's skipped and spec-routed entries, and every item still waiting on the user; the script paces the run and evaluates the guards from the agent's `same_as` tags and the user's answers, leaving the skill only the judgement it cannot make — the checks, a delta round's level, a red batch, and what to park.
  Asked in words for no edits, a run stops on its first list of findings, and "fix them" goes on from there: reviewing another person's branch wants the findings and an untouched tree.
  The ending says how the project's checks stand, no checks and checks failing since before the run included, and names the correctness and spec findings left unfixed and the fixes that landed unproven, since a `GREEN` that reads as tested where nothing was is believed.
  No upstream source loops review→fix→re-review before the PR, and compound-engineering re-reviews only once a diff has changed materially, so this diverges knowingly, adapting the patterns of `ce-babysit-pr`, upstream's one true loop ([docs/research/review-fix-looping-upstream.md](docs/research/review-fix-looping-upstream.md)).
- Applying a batch, fork-added above, writes each fix from the line the finding quotes rather than its summary, rereads any prose it wrote before reporting the outcome, and applies in the report's rank order — a fix is a claim, and one written from a finding's summary was what the next round kept catching.
  A prose fix stays on the lines the diff wrote or the boundary admits, and a sentence the arbiter dictated is checked against the code before it lands — one conventions fix reworded twenty-two lines the diff never wrote, and dictated wording entered as errors of fact in three runs.
- Applying a batch leaves a one-line comment where a CONFIRMED or REFUTED verdict rests on an experiment, a trace through code outside the target or a decompile, and the verifier's `evidence` says how such a verdict was established — a question the run paid to settle was recorded only in the ledger, which binds no later session, and a later round reopened it.
- Applying a batch writes nothing a round's findings call for, the red case included, until that round's `report` has returned and its block has reached the user, and states why: the report is what lets the user interrupt a fix before it lands, and a run that read `report` as bookkeeping applied whole batches ahead of it.
- Applying a batch lands a fix to code that runs, answering a correctness finding or a spec finding routed to align the code, only once the finding's failure scenario, built as a case, goes red on the unfixed code, leaving `skipped` a finding whose case the unfixed code passes, and keeps the proving test only where the arbiter's opinion says to keep it — runs withdrew behaviour fixes the arbiter had ruled on premises no case could reproduce.
  A case that cannot be built is a question of worth, apply the fix unproven or leave it, and a fix so applied is marked `unproven` on its row and in the ending — skipped in silence, a real bug sat under a `GREEN`.
- Applying a batch parks as `user` a fix that would change what the target's users see or do, unless a correctness or spec finding names that behaviour as the defect — a design fix the arbiter ruled worth it changed a highlight the user had approved by eye, which no finder or arbiter can read, and the arbiter's own finding dictated the same edit, so the test rides on the fix rather than on the finding's category.
- Every dispatched role runs on the model its definition's frontmatter pins — the mid-tier alias on the three mechanical lens finders, the `/ca-simplify`-only test-value finder pinned to the same tier, the top-tier alias on the arbiter, the next alias down on every other finder, the sweep and the verifier — at every level, `high` included, and no dispatch passes a model of its own; this reverses the earlier arrangement, where only `medium`'s mechanical-lens finder was tiered under `/ca-simplify`'s carried model-selection paragraph and every other dispatch inherited the parent model, `high` untiered for recall — two roles tiered alike ran on different models once the session had to rank the models itself, and a pin in frontmatter is read by the harness rather than the session.
  Upstream dispatches every sub-agent on the parent model; the tiers are narrower than compound-engineering's `ce-code-review` (`references/dispatch-reviewers.md` at `compound-engineering-v3.24.0`), which exempts only its correctness, security and adversarial personas and would tier the judgement lenses too.
- Each dispatch names its definition by scoped name and carries the fallback clause AGENTS.md's rule 5 fixes — where the harness loads no plugin agent definitions, read the definition, skip its frontmatter, paste the body into a general-purpose dispatch run in the background, and apply its model where the primitive exposes a selector — as this repo's own carried text, identical wherever a skill dispatches a definition, so a harness whose plugins ship no agents keeps every path; upstream has no agent definitions and no such clause.
- An **arbiter** added, its brief the body of [`agents/arbiter.md`](agents/arbiter.md) and its orchestrator-side rules disclosed to [ARBITER.md](skills/ca-review/ARBITER.md), loaded once a finding is kept: one plugin agent pinned to the top-tier alias, messaged once per gate call, the verdicts in hand — at `inline`, the session running its brief itself — whose `fix` or `decline` on each finding binds — a decline is `skipped` with its reason and never put to the user — and whose opinion on how to fix is advisory; it is one agent messaged every round with the target's measured growth, and may have an overbuilt fix shrunk or backed out, once per fix ([ADR 0005](docs/adr/0005-an-authoritative-arbiter-of-proportionality-in-the-review-gate.md)).
  It settles for itself a fact no verdict covers, and a ruling once given is not sent back: ruling beside the verifiers cost a second ruling wherever a verdict contradicted the first, and the rules that carried it ([ADR 0016](docs/adr/0016-the-arbiter-rules-once-with-the-verdicts-in-hand.md)).
  The closing, and the end of a review without edits, row each confirmed correctness or spec finding it declined, asking nothing, and counts the rest: a bare count hid a confirmed bug among style remarks.
  A decline that leaves work to a ticket is annotated on that ticket, where the user was the only one to carry it over.
  Upstream applies nothing and so has nothing to hold proportionate; here every loop round was locally reasonable and a small script still grew fivefold, which no stateless verifier and no standing instruction caught.
  Its brief has an unverifiable claim in a comment or doc deleted rather than rephrased, and rules one sweep over every line the target adds on the first finding of a mechanical rule, declining later isolated findings of it as covered — each rephrasing of one claim was wrong in a new way, and one wrapping rule took three delta rounds.
- The sidecar's `short_description` is rewritten ("Effort-scaled, verified review of the changes since a fixed point, fixing what it finds") — upstream's "Review a diff on standards and spec" describes the two-axis design this fork replaced wholesale.
- The routing clause sits on the spec finding's route alone, under What needs the user, and on nothing else the run parks, since a route is the one parked item a judgement settles; the rest park an action or a fact only the user holds.
- An `--auto` flag added, "don't wait for me", `--fsd` still read as its old name, switchable on mid-run through `answers`, that hands the arbiter every parked question of worth — a parked item carries a `kind`, `worth` or `user`, the script rowing a `worth` item as the arbiter's call, holding the close until its `choices` entry is recorded through `answers`, and handing it back to the user only on a stop — takes a spec finding's recommended route without parking, and never trips the novelty stop, so only what the user alone can settle still waits on them, or on their deputy where one is engaged; the flag survives a relaunch, and the stop pointer names it — three recorded runs delegated every parked item up front and still stopped on items the arbiter could have ruled or routes it could have taken.
  The skill also states the overrule path the script enforces, a skipped finding the user asks fixed after all, a decline included, being fixed directly and recorded through `outcomes`, since `answers` takes only what waits on an answer and the path otherwise lived in the script's error alone.
- A `routed` outcome carries the `revision` its annotation recorded, and the closing report lists each as `/ca-compound` material — a spec revision the loop annotated otherwise lived only in the agent's memory, and `/ca-commit`'s scan missed it.
- A delta round's level follows what its batch changes rather than how many files it touches — `inline` for comments, docstrings or one expression, the invoked level the ceiling and `inline` reachable under every ceiling, the script accepting `inline` on a delta round in a run invoked above it and an `inline` delta round sending its findings to the run's dispatched arbiter — since a batch of docblock rewraps over four files paid for six finders, and a two-line comment fix under `high` could not run inline.

### /ca-setup-git-guardrails (git-guardrails-claude-code)

Verified against `v1.3.2`.

- Generalized from Claude Code alone to both harnesses: step 1 asks which one, step 2 lists four script destinations, step 4 edits every copy it wrote rather than upstream's singular "the copied script".
  Codex ships a wire-compatible `PreToolUse` hook, so one unmodified script serves both and only the config around it differs.
- The config lives in [HOOK-CONFIG.md](skills/ca-setup-git-guardrails/HOOK-CONFIG.md), a section per harness, with step 3 pointing at it — four blocks inline filled over half the body and buried the steps after them, where upstream's two fitted.
  The per-harness mechanics live there rather than here, the Codex blocks being templates the reader substitutes into.
- Step 3 makes trusting the Codex entry under `/hooks` part of installing — a hook Codex has not been told to trust never runs, and upstream, having no Codex, had nothing between writing the file and arming it.
- The blocks invoke the script through an explicit `bash` prefix, and the Claude pair adds `"shell": "bash"` — upstream leans on an undocumented `.sh` auto-prefix and on the executable bit surviving, neither of which holds across two harnesses and three shells.
- Step 2 states the script's `bash`/`jq`/`grep` prerequisites and what their absence costs — missing `jq` empties the command the patterns match against, so the script exits 0 and the guardrail passes everything; upstream's single-platform audience made the dependency invisible rather than absent.
- Step 4 adds that the entries are extended regexes rather than literal text, since it invites the user to edit them and `grep -qE` silently mis-matches a pattern written as literal.
- "before Claude executes them" and "Claude sees a message" say "the agent" instead — the fork covers two harnesses, and only one of them is Claude.
- Step 5's payload spells the blocked command in split quoting, so the test command's own text never matches a pattern — upstream's plain payload is denied by the very hook it is meant to test once one is installed, and a denied test proves nothing about the script or about anything the user changed in step 4.
  It then adds a live-fire step upstream has no counterpart to, a real `git push --dry-run` whose denial is the only evidence the wiring carries, since a script test that dodges the hook by design can say nothing about it.
- Step 5 adds the Windows note to run the test through Git Bash by its full path — `bash` on the Windows PATH is the WSL stub, which reaches no script and reports no verdict — upstream's single-platform, executable-bit install never routes the test through a Windows shell.
- HOOK-CONFIG.md's Codex `commandWindows` string carries its own contract, upstream having no Windows or Codex counterpart to any of it: the `&` call operator, the `; exit $LASTEXITCODE` re-raise (pwsh reports every non-zero native exit as 1, a hook error that lets the command through), the two substitution notes (the Git Bash path, the project path where the project is not the repository root), and a hand-run of the finished string from PowerShell before moving on — every mistake in that string fails open, and a wrong path shows up nowhere else.
- The Claude blocks match `Bash|PowerShell` where upstream matches `Bash` — Claude Code ships a second shell tool named `PowerShell`, and `matcher` being a regex over the tool name, the upstream matcher leaves the agent a route around the guardrail wherever that tool is enabled.

### /ca-spec (to-spec)

Verified against `v1.3.2`.

- Issue-tracker publication and the `ready-for-agent` triage label not carried — the fork publishes through the publish-spec verb, and the label vocabulary has no counterpart here.
- The `/setup-matt-pocock-skills` prerequisite line not carried — per-repo setup is `/ca-setup-loop`'s job here, reached through the loop config the fork already points at rather than a prerequisite line.
- Opening paragraph rewritten to imperative voice, replacing upstream's "Do NOT interview the user" prohibition with a pointer to `/ca-grilling` — the interview is a separate pipeline step here, and the standard prefers stating what to do over what not to do.
- Step 1's "domain glossary vocabulary" trimmed to "domain vocabulary" — upstream's provisioned glossary is a convention this pipeline never establishes.
- New step 2 reading `AGENTS.md` plus the config-enabled knowledge stores (ADRs for decisions already made, solutions for gotchas) — the spec is where `/ca-compound`'s stores re-enter the loop, and past specs are deliberately not mined, so decisions implementation abandoned stop propagating.
- Step 2 puts every standing ADR the feature touches to the user — keep, revise or retire, with what keeping it preserves, the ones judged compatible included — and routes a revision through `/ca-compound` at loop end — upstream's "respect any ADRs" clause left silent override open, a conflict-only flag left "compatible" to the agent's verdict, and `/ca-compound` is the ADR store's sole writer here.
- Opening paragraph adds the empty start, recommending `/ca-grilling` and drafting nothing where the conversation holds no design decision of the user's — upstream synthesizes whatever is there, and a spec with nothing to trace to is invented wholesale.
- Upstream's "Check with the user that these seams match their expectations." replaced by one numbered round holding the seams and step 2's ADR questions, in `/ca-grilling`'s question block and its "yes" sentence copied word for word and numbered on from the interview — the seams check and the ADR questions are one stop before drafting, and a numbered question with a recommendation is what a user answers in one word.
- New steps 4 to 6 with no upstream counterpart: the draft is a file, a background mid-tier sub-agent rereads it on three checks (traced, evidenced, covered) until a pass changes no decision, claim or gap, the agent being the draft's only writer, and what only the user can settle arrives as one numbered round — upstream publishes its first synthesis unread, and specs published that way carried decisions the user never made and claims firmer than their evidence.
- The publish step, upstream's step 3, publishes once from the corrected draft file, and states the freeze-and-annotate rule — work-status lines out, body rewritable in the publishing session until implementation starts and carried into the tickets it touches, dated annotations via the annotate-spec verb anywhere else — because downstream sessions read the spec as a point-in-time decision record, a lifecycle upstream delegates to its tracker, while a correction made before anything read the spec has no record to preserve.
- Seams step opens on a sentence of this fork's, naming `/ca-implement` and `/ca-codebase-design`, in place of upstream's "Sketch out the seams at which you're going to test the feature." — the seams are `/ca-implement`'s to drive, and the fork owns the seam vocabulary in a dedicated skill; the four rule sentences after it ride byte-identical.
- Upstream's "Testing Decisions" template section replaced by "Test Seams" carrying the seams approved in step 3 — the fork's contract with `/ca-implement` is the approved seam list, not a general description of what makes a good test.
- The routing clause sits at each of the skill's three rounds (step 3's, step 6's residue and the extra round at step 6's close), and the opening guard and the reread's Traced check count a deputy's answer as the user's — `/ca-spec` is the one skill that asks what the user decided, and a delegated interview would otherwise draft nothing and trace to nothing.

### /ca-tdd (tdd)

Verified against `v1.3.2`.

- Domain-vocabulary sentence rewritten to point at the `AGENTS.md` glossary section or `CONCEPTS.md` — `GLOSSARY.md` (`CONTEXT.md` before v1.3.0) is an upstream-only file convention this repo lacks.
- Upstream's "respect ADRs in the area you're touching" is carried in substance rather than in text, scoped to the case where nothing upstream of this skill has read those records — a spec that folded them in, as `/ca-spec` step 2 does, stands in for the read.
- Seam definition gains "(full vocabulary: `/ca-codebase-design`)" — this repo ships the deep-module vocabulary as its own skill, so the reference here stays one clause; upstream's v1.2.0 paragraph spelling out the same pointer is not carried on top of it.
- "Test only at agreed seams" relaxed so seams the user already approved in `/ca-spec` need no re-asking — the pipeline hands `/ca-tdd` an approved spec, and upstream's unconditional confirmation would re-litigate it every cycle.
- Upstream's "Ask: 'What's the public interface, and which seams should we test?'" not carried — a scripted question the preceding paragraph already mandates, and no-op prompts are what `/ca-writing-for-agents` prunes; the seam-note sentence upstream appended to it at v1.3.x rides in the confirm sentence instead.
- "Bug fixes start red on the bug" paragraph added — this skill is model-invoked on "fix bugs test-first" and upstream states the failing-repro-first rule nowhere; nothing routes a fix here from `/ca-diagnosing-bugs`, which writes its own regression test.
- Refactoring pointer names `/ca-simplify` and `/ca-review` as the review tail instead of upstream's single `code-review` skill — this repo splits that tail into two steps, so a rename alone would drop the second target.

### /ca-teach (teach)

Verified against `v1.3.2`.

- The Glossaries closing line links GLOSSARY-FORMAT.md — upstream ships the file but no upstream skill body points at it.

### /ca-tickets (to-tickets)

Verified against `v1.3.2`.

- Ticket publication runs through the publish-tickets verb instead of upstream's issue-tracker conventions, and the spec is fetched through the fetch-spec verb the same way.
- Blocking edges ride the backend's native dependency links where it has them, each ticket's "Blocked by" prose otherwise — one breakdown serves a files-backed and a tracker-backed repo alike; upstream's v1.3.x sub-issue clause (parent a tracker-sourced ticket to its source issue) is not carried — the parent here is the spec, and the publish-tickets verb's translation owns how a backend ties a ticket to it.
- Upstream's `<issue-template>` not carried, and `<local-ticket-template>` renamed `<ticket-template>` now that it is the only one — a tracker-backed repo here shapes its issues from that single template.
  The closing passage's "In either form," opener goes with it, reworded to "in tickets" inside the sentence.
- The ticket template's `**Status:** ready-for-agent` line not carried — it is upstream's triage label vocabulary, which has no counterpart here.
- The `/setup-matt-pocock-skills` prerequisite line not carried — per-repo setup is `/ca-setup-loop`'s job here, reached through the loop config the fork already points at.
- Step 2's "domain glossary vocabulary" trimmed to "domain vocabulary" — upstream's provisioned glossary is a convention this pipeline never establishes.
- Step 2's "respect ADRs in the area you're touching" not carried — the ADR read belongs to `/ca-spec` step 2 in this pipeline, which flags conflicts into the spec body this skill breaks down; the conversation-only route runs without the read, an accepted gap.
- The vertical-slice rule on context-window sizing replaced by one that keeps the work whole unless a part repays a session of its own — a size rule over-splits ([ADR 0017](docs/adr/0017-a-spec-or-a-split-is-earned-by-what-it-buys.md)).
- Step 4's numbered list and its three field bullets replaced by a fixed format with a `T` handle per ticket, the behaviour in one sentence and, on a ticket split off, a line naming what the split buys — the free fields came out in another layout each run, up to a paragraph per ticket, and the user approves a split on its reason.
- The publish step's "Do NOT close or modify any parent issue." says "the parent spec" — this pipeline's parent artifact is the `/ca-spec` document, not a tracker issue.
- Upstream's "Work the **frontier**" sentence moves out of the publish step into the closing flow pointer — it decides which ticket `/ca-implement` takes next, not how tickets are published.
- The publish step says the "Blocked by" line names only the ticket's blockers, and a ticket it gates follows a `**Blocks:**` label — the panel and `/ca-storage` read every ticket number before that label as a blocker, and `/ca-storage` mirrors each as a GitHub dependency, which GitHub refuses where it closes a cycle.
- `mod/core/feature.ts` parses this template's title, `**Blocked by:**` line, checkboxes and status line, so a delta there is checked against it, whatever its disposition.

### /ca-wait-what (wait-what)

Verified against `v1.3.2`.

- The body is carried byte-identical but for its closing clause: "use the ubiquitous language from `GLOSSARY.md` (follow `GLOSSARY-MAP.md` to the right one if the repo has more than one)" (`CONTEXT.md` before v1.3.0) becomes "use the project's ubiquitous language", naming no file.
  The other forks point at a domain glossary because they are composing something; this one re-says a message already on screen, where a file read would cost the interrupt the speed that is its whole value.

### /ca-writing-for-agents (writing-for-agents)

Verified against `v1.3.2`.

- The `description` is rewritten beyond what the systematic frontmatter rework covers — a deliberate widening of the model-invocation trigger from upstream's skills, `AGENTS.md` and `CLAUDE.md` to any file an agent will load and act on, rules files included — because the vocabulary applies to every agent-facing document, and a description scoped to skills left the skill unfired on the rest.
- SKILL-MECHANICS.md's three claims that a user-invoked skill has no description — "keeps a `description`" in the model-invoked bullet, "with no descriptions" on shared reference, "user-invoked skills have no description" under router skills — are corrected to say the description is out of the agent's reach, fixing a contradiction in upstream's own text: its user-invoked bullet says the `description` becomes human-facing, so the skill has one and only the agent cannot see it.
- "Pipeline closings" section added, sending the author to the sibling [flow-pointers.md](skills/ca-writing-for-agents/flow-pointers.md) — the pipeline skills here all end on a flow pointer, and that file is the one home every stamped block is copied from.
  The copies ride in each closing because a pointer to the file failed twice: read as a citation under its `([presentation](…))` wording, then skipped under the verb-first "read … for the format", the agent inventing a closing format both times.
- A **gate** bullet added to Pruning — any line conditioning behaviour fails the no-op test when its condition names competence the agent already shows, and fails it worse when the agent cannot observe the condition — because upstream's no-op entry reaches only a weak leading word, and an audit of this repo's own skills found conditionals to be where no-ops actually accumulate, the unobservable condition worst of all since it reads to a maintainer as an enforced rule.
  The same bullet extends the test to rationale — a justification the reader would have followed the rule without — because a persuasive voice is where no-ops survive a pruning pass that catches bare restatement.
- Two more Pruning bullets, **Director's commentary** and **Snapshot** — upstream's failure modes catch prose that went stale (**sediment**) or grew too long (**sprawl**), and neither reaches prose that was never load-bearing: a derivation shipped beside its conclusion, or a count standing where an invariant belongs.
- The **gate** and **Snapshot** bullets each keep the limb that says when the thing is legitimate — a gate whose condition encodes what the model cannot infer, a version baseline reading as of-a-date — carried over from the retired GLOSSARY.md, which was the only place those criteria lived.
  Without them the two bullets read as blanket prohibitions, and this repo's own loop-config gates and `source:` baselines are the first things a pruning pass would take.
- SKILL-MECHANICS.md's opening line drops upstream's "frontmatter" from what the file promises and writes the skill name with the `/` prefix (AGENTS.md rule 7) — the file's three sections are Invocation, Splitting by invocation and Router skills, so an agent routed there for frontmatter finds no rule for `name`, `argument-hint`, `version` or `source`; the same trim applies to SKILL.md's pointer at it, and README describes the skill without naming the split at all, its roster staying at the altitude a reader installing the plugin can act on.
  Frontmatter for this repo is AGENTS.md rule 2's job.

### ask-matt

Not ported. Personal to upstream's author.

### chief-of-staff

Not ported. Upstream marks it in-progress.

### claude-handoff

Not ported. Upstream marks it in-progress; `/ca-handoff` forks the finished variant.

### domain-modeling

Not ported. Deferred in [#37](https://github.com/toverux/cantrips/issues/37); the AGENTS.md glossary section and its CONCEPTS.md graduation path (via `/ca-compound`) cover the need.

### grill-me

Not ported. An earlier variant of grilling; this repo forks grilling instead.

### grill-with-docs

Not ported. A docs-driven grilling variant; `/ca-grilling` plus `/ca-research` cover it.

### implement-spec

Not ported. Drives a whole spec through the tracker on an integration branch; `/ca-implement` runs one ticket per session here, and `/ca-tickets` orders the frontier.

### loop-me

Not ported. Upstream marks it in-progress.

### migrate-to-shoehorn

Not ported. Migration tooling for upstream's own stack.

### pr

Not ported. The loop ends at `/ca-commit`; pushing and PRs stay user-driven.

### resolving-merge-conflicts

Removed with upstream: mattpocock/skills dropped the skill at v1.3.0 ("No longer needed"), and the fork `/resolving-merge-conflicts` was retired at the v1.3.2 sync.

### retro

Not ported. A retrospective on the agent's environment; `/ca-compound` captures a session's learnings here, every write gated.

### scaffold-exercises

Not ported. Course-content tooling personal to upstream's author.

### setup-matt-pocock-skills

Not ported. Provisions upstream's tracker and label conventions; per-repo setup is `/ca-setup-loop`'s job here.

### setup-pre-commit

Not ported. Check tooling outside the loop's scope.

### setup-ts-deep-modules

Not ported. Upstream marks it in-progress, and it wires one stack's lint tooling; `/ca-codebase-design` carries the deep-module vocabulary harness-free.

### triage

Not ported. Needs an issue tracker and an inbound issue flow; deferred in [#33](https://github.com/toverux/cantrips/issues/33).

### wayfinder

Not ported. A local-files adaptation is sketched in [#32](https://github.com/toverux/cantrips/issues/32); adopt when a decision surface outgrows `/ca-grilling` → `/ca-spec`.

### wizard

Not ported. Generates a bash wizard for manual human-only procedures — provisioning, credentials, dashboards; outside the loop's scope.

### writing-beats

Not ported. Upstream marks it in-progress.

### writing-fragments

Not ported. Upstream marks it in-progress.

### writing-shape

Not ported. Upstream marks it in-progress.

## EveryInc/compound-engineering-plugin

### /ca-commit (ce-commit)

Verified against `compound-engineering-v3.42.0`.

- Step 4 body discipline rewritten: the body states the problem and why this approach, plain and self-contained, and the session's process (attempts, verification) dies with the session — upstream-style open-ended guidance produced verbose session-narrative bodies.
- Step 1's compound-candidate scan added — with a diff-review stop on `/ca-compound`'s written prose before it enters a commit, since the destination gate clears a one-line proposal, not the document — along with the loop-closing frame around it (the opening line and Step 5's note that learning writes form their own `docs`-type commit) — `/ca-commit` closes this repo's engineering loop and must leave the tree clean including `/ca-compound`'s writes, which upstream's single-purpose commit skill has no equivalent for.
- Step 6 replaces upstream's one-line report with a fixed one saying where the feature stands: the next ticket's command, or, once the feature is complete, the question of closing it, its spec read for learnings first — upstream's commit skill knows no feature, and here finished ones stayed open until the user noticed.
- Step 3's branch choice defers to the repo's own workflow on the default branch, committing in place where history is trunk-based — upstream mandates cutting a feature branch whenever the current branch is the default and forbids asking, which is upstream's workflow, not a universal one.
  The other half holds in substance rather than in text: a detached HEAD cuts a branch and Step 3 does not ask, over a rationale this fork spells out where upstream leaves it bare.
  Step 3 also answers for the branch state upstream's rule never fires on — already on a feature branch, commit where you are — since a step named for choosing a branch that says nothing about the commonest state reads as an instruction to cut one.
- Upstream's `gh repo view --json defaultBranchRef` fallback not carried — `git rev-parse` plus a `main` default resolves the branch without adding a `gh` dependency to the skill.
- The body is a condensed rewrite in this repo's voice: the H1 and the standalone Context table are gone, and upstream's `## Context` section merges with the Workflow step 0 that only re-runs it into one Step 2 bullet list.
  The table itself is not restored — it carries a not-a-git-repo stop and an unborn-repo column the fork's bullets lack, while the fork's clean-tree stop and `origin/`-strip rule run the other way, both recorded below.
- Step 4 caps the subject at 100 characters for the whole line, a documented limit alone replacing the number, and sends what will not fit to the body — upstream asks only for a concise subject, which a long-subject history stretches past what a changelog line or a commit list renders.
- Step 4's conventional-commit default names the type enum where upstream gives the shape `type(scope): description` with only a fix-over-feat tie-break — handed the shape without the set, an agent invents types outside it, and a repo whose release tooling keys on the type then skips the commit silently.
  The tie-break is carried reworded into Step 4 with its why test spelled out; upstream's closing "User override wins." is not carried.
- Upstream's Bad/Good subject examples not carried — Step 4 states the subject rule as its own bullet with the _why_ test spelled out.
- A "Formatting details" bullet added, deferring wrapping, trailers, and sign-offs to the repo's documented rules and the user's global instructions — the plugin must stay distributable, so per-user commit-message habits belong outside the skill body.
- Upstream's "**Done when:** / **Stop when:**" header and its "Do not use `git diff HEAD` alone as cleanliness (it misses untracked files)" and "never compare against `origin/<name>`" guards not carried — each states what the fork already does elsewhere.
  Step 2's clean-tree stop and Step 6's report state the header's both limbs, and the fork's done condition has to include Step 1's learning writes, which upstream's has no equivalent for; the two guards prohibit a path the fork does not take: Step 2 reads cleanliness from `git status` and strips the `origin/` prefix.
- Upstream's `exclude:<paths>` invocation contract not carried — no caller here passes one, `/ca-commit` being invoked bare — and Step 5's staged-index rationale drops upstream's "a caller's `exclude:` paths" example with it, the rest of the passage riding byte-identical.
- Upstream's plan-unit subject trailer (append the unit's U-ID, `(U3)`, when a plan Implementation Unit is in hand) not carried — it is ce-plan's plan-format vocabulary, which has no counterpart here; `/ca-spec` is this pipeline's plan artifact and defines no unit IDs.
- Step 2 has the message add a `Fixes #N` for each item on the `Roadmap items:` line of a resolved ticket, or of the spec once the feature is complete, that no unresolved ticket still lists, conditioned on the line itself so a repo without a roadmap pays no read — a delivered item otherwise stays open, one split over several tickets otherwise closes with the first, and upstream has no roadmap.
- Step 5's heredoc delimiter reads `CA_COMMIT_MESSAGE_END` where upstream writes `CE_COMMIT_MESSAGE_END` — `CE` is upstream's plugin prefix, and this plugin's is `ca-`; the rest of the stdin commit step rides byte-identical.
- Step 5 adds two guard lines after upstream's path-list rationale — during a merge or rebase drop the path list (git refuses a partial commit) and check the index first, the bare commit taking it whole; and commit straight after staging, since the path list takes the named files' working-tree content — edges upstream's own text leaves undocumented.

### /ca-compound (ce-compound)

Verified against `compound-engineering-v3.42.0`.

- Capture, the body of SKILL.md, is original: written from scratch, with no upstream text carried.
  Upstream's deltas to its capture text are evaluated as content candidates for it and rewritten in this repo's voice, never merged back as text.
- The refresh job is one sibling file, [refresh.md](skills/ca-compound/refresh.md), an original-words reimplementation of upstream's `references/refresh/` rather than carried text, and the bullets below record the divergences worth naming rather than every one there is.
  The two judgment rules merged at v3.21.2 are the exception: "Unverifiable is not false" keeps upstream's wording nearly intact and "Shared code is not shared problem" condenses upstream's clause, so a future sync reconciles those two against upstream and the rest against this entry.
  One limb of Unverifiable is deliberately absent there — upstream's never-stale-mark limb, which prohibits an act the fork cannot perform, the mode that needs it being uncarried below.
- The job choice is narrower than upstream's "Choosing the job": only the user's own request starts a refresh, with no `mode:refresh` token and no question on an ambiguous request — `/ca-commit`'s scan invokes `/ca-compound` on every loop, the non-interactive mode that token serves is uncarried below, and a capture is the default that deletes nothing.
- The store-neutral judgment rules — Match docs to reality, Age alone is clean, Unverifiable is not false, Skip cosmetic churn — sit above both audits, where upstream has one store and so one list: a repo with the solutions store off runs the `AGENTS.md` audit alone, which those rules otherwise never reached.
- A second store is audited, unconditionally: the project's `AGENTS.md`, through a bloat / contradictions / staleness lens held to `/ca-writing-for-agents` — upstream reviews `<root>/solutions/` only — while the opt-in `docs/adr/` store gets no garbage collection, supersession being the ADR store's own hygiene mechanism.
- Four verdicts instead of upstream's five, with Replace folded into Update — the fork's Update already covers rewriting a contradicted fix to the current truth and presenting it as the rewrite it is.
- Upstream's worth audit (`references/refresh/worth-audit.md`, judged on every refresh as of v3.35.0) reduces to one judgment rule, "Redundant needs a quoted artifact", carrying its positive-evidence test and its partly-recoverable route to Update in upstream's phrases, so a future sync reconciles that rule against that file.
  The bar the audit applies is a block shared with upstream's capture, `/ca-compound` stating its own.
  Its Standards job (v3.35.0: removing, narrowing or adding `CODING_STANDARDS.md` conditions as checks come to cover them) is not carried — that file is upstream's convention, drafted by `ce-setup`, and no skill here writes it.
- Upstream's non-interactive mode (`mode:non-interactive`, with `mode:headless` its deprecated alias) not carried, and with it the stale-marking that mode falls back on — `status`, `stale_reason` and `stale_date` written into a doc's frontmatter whenever a classification is too ambiguous to act on unattended.
  Every change in this pipeline passes a gate, the user's or an engaged deputy's, so no classification falls to an ungated fallback, and the fork's format contract defines no such fields.
- Upstream's blocking-question protocol not carried — host-neutral capability matching, tool-discovery loading, a numbered-options fallback, and ask-one-at-a-time / recommended-option-first principles, in `references/refresh/modes.md` — the fork presents its verdicts for approval together, in plain prose.
- The pattern-doc tier (`<root>/solutions/patterns/`, which upstream classifies as derived guidance) and the `_archived/` legacy cleanup not carried — [solutions-format.md](skills/ca-compound/solutions-format.md) defines one flat directory with no derived tier and no archive.
- Scope matching is filename, then `area`/`tags`, then content keyword — this repo's frontmatter has `area` and `tags` where upstream has `module`, `component`, and category subdirectories.
- Upstream's run-word rule (`references/refresh/scope.md`: an operation word, a cleanup or drift-only request, or a mode token is removed before the argument is read as a scope hint) holds in substance, without the list — the scope is what the request names beyond the refresh itself, an argument here being the user speaking rather than tokens to strip.
- The `CONCEPTS.md` vocabulary machinery — upstream's `## CONCEPTS.md bootstrap requests` disambiguation, its `## Vocabulary Capture` step and the `references/concepts-vocabulary.md` that step reads — reduces to a single pointer, `/ca-compound` owning the glossary-graduation convention here.
- Upstream's `## Discoverability Check` not carried, its `CONCEPTS.md` check included — it appends a pointer to the project's instruction files so a reader without the plugin finds the store, where here every storage-touching skill reaches the store through the loop config instead, and this fork's `AGENTS.md` lens prunes what stopped earning its always-loaded cost rather than adding to it.
- The subagent strategy (investigation versus replacement roles, and the rules picking between the main thread, parallel agents and batches) not carried — orchestration is the harness's business, not the skill's.
- Upstream's `## Commit` section (its per-mode branch, PR and staging choices, and its commit-message rule) not carried — `/ca-commit` owns landing changes, and the fork closes by pointing at it.
- Upstream's auto-memory scan not carried — its investigation step reads Claude Code's injected auto-memory block for same-domain drift signals and demotes a memory-only signal below codebase evidence.
  Naming a harness tool is outside what the systematic conventions permit a skill body, and the fork's own "Act only on contradiction, where the code demonstrably does otherwise" already keeps a memory note from carrying a verdict.
- Upstream's broad-sweep triage not carried — past a doc-count threshold it clusters, works the highest-impact cluster first, and confirms continuation between batches.
  The fork investigates every doc in scope before a single gate, so there is no batch to order and no continuation to confirm.
- Upstream's `retire_when` (v3.33.x) carried as one optional line in [solutions-format.md](skills/ca-compound/solutions-format.md) and one judgment rule, "A met retirement condition", in upstream's phrases, so a future sync reconciles that rule against `references/refresh/classify.md` and `references/refresh/investigate.md`.
  Upstream's recommendation to remove the workaround from the code not carried, nor its Keep beside that recommendation: "whether the code should have changed is outside this skill" stands here, so while the code carries the workaround the verdict is Update, the doc saying its premise is gone so a reader stops believing the outside bug live.
- Upstream's v3.42.0 return rule (`references/form.md`'s "When the lesson has come back", with the assembly, report and refresh passages that serve it: a lesson that recurs although a learning recorded it moves up to a check, a `CODING_STANDARDS.md` condition or a Compound Pack rule, the learning cut down or deleted) not carried — every stronger form it names is upstream's: no capture here writes a check or a standard, and packs are unbundled below; a recurrence here folds into the existing doc, as step 5 says.
- Upstream's v3.42.0 citation rule carried as the Root cause line of [solutions-format.md](skills/ca-compound/solutions-format.md)'s body template, in upstream's phrases — the file and the function, class, or config key that defines the behavior, a line number only when no name identifies the spot — so a future sync reconciles that line against the extractor brief in `references/research.md`; its refresh half, a drifted line number swapped for a name, carried as one sentence under [refresh.md](skills/ca-compound/refresh.md)'s Update verdict, in upstream's phrases, reconciled against `references/refresh/overview.md`; the brief itself, the validator's flag for a line past the end of its file and the copies of the rule in the sub-agent prompts of `references/refresh/investigate.md` and `references/refresh/per-action-flows.md` ride files and a sub-agent strategy the fork does not carry.
- Upstream's v3.42.0 tree rule (a capture's code claims verify against the code the learning will merge with, read from a branch ref where the working tree holds other unmerged work; a refresh judges citations against the default branch) not carried — it serves a working tree shared by several unmerged branches, a workspace no skill here sets up, and both jobs here read the tree their writes are committed from.
- Upstream's `assets/` and its schema references (`schema.yaml`, `yaml-schema.md`) not bundled — they encode a richer doc schema (`problem_type`, `component`, `severity` enums, resolution templates) that [solutions-format.md](skills/ca-compound/solutions-format.md) supersedes.
- Step 2 drains the roadmap inbox where the loop config keeps the roadmap in GitHub issues or the session parked a candidate in another repo, through one pointer sentence to `/ca-roadmap`, its hits written without asking as `/ca-roadmap`'s own writes — upstream has no roadmap, and a round whose only material is roadmap proposals must still run.
- Upstream's `scripts/` not bundled — its Python validators, pack resolver and session-history extractors would reintroduce a dependency and a check step this repo deliberately lacks, and there is no enum schema left to validate.

### /ca-simplify (ce-simplify-code)

Verified against `compound-engineering-v3.42.0`.

- Body rewritten; the mutation boundary paragraph merged from upstream stays byte-identical.
  The pre-release compatibility scaffolding rule sits where upstream's v3.33.x moved it, in the review lens: an item of the Simplification finder in this repo's voice, carrying its own permission because `/ca-review` sends no preservation contract, its exemption sentence word-identical to the one in the contract's code limb, which binds Step 3's check — two sites, so an edit to one finds the other.
  The model-selection paragraph, carried byte-identical while the fixers were general-purpose dispatches, is folded into Step 2's fallback clause now that the lens finders' definitions pin the tier in frontmatter; `/ca-spec` still carries it for its rereader, with the noun swapped; upstream's v3.33.x override sentence (a model named in the user's instructions or the live prompt outranks the tier) is not carried — a definition's frontmatter is the one place a model is named here, and a per-dispatch override would outrank the pin; upstream's v3.42.0 Antigravity sentence (`invoke_subagent`, pass `flash`) is not carried into `/ca-spec`'s copy either — the plugin ships on Claude Code and Codex CLI alone.
- The reviewer personas and `references/personas/` are gone: Step 2 dispatches `/ca-review`'s three mechanical lens finders — `cantrips:finder:reuse`, `cantrips:finder:simplification` and `cantrips:finder:efficiency`, the hunt taxonomy living in their definitions under [`agents/finder/`](agents/finder/) — and, where the scope holds a test file, the `/ca-simplify`-only `cantrips:finder:test-value`, by scoped name, the preservation contract and the resolved scope the whole message save for the proof tests the test-value message also carries, and carries the fallback clause AGENTS.md rule 5 fixes for a plugin agent dispatch, text of this repo's that a sync preserves; the fixer preamble each persona separately repeated is gone with them, since a finder edits nothing and returns each candidate with its `fix`, which is all the preamble asked for — upstream and this fork maintained the same three dimensions in two separately-authored texts that had already drifted apart in both directions, so refining either meant editing both or letting the gap widen.
- Upstream's code-reuse rule 3 is compressed into the Reuse finder's lens — the **Hand-maintained guarantee** item and the restraint printed under it — and upstream's code-quality rule 3 into the Simplification finder's lens, the copy-paste item plus the consolidation restraint, which states the behavior-preservation gate on consolidating in upstream's own words ("otherwise consolidate only when behavior-preserving") so a finder handed that lens alone carries it without `/ca-simplify`'s preservation contract.
  What the Simplification restraint does not carry is three of that rule's clauses: the platform-guarantee route out of a duplicate, which is the Reuse lens's call here, and the two brakes closing upstream's rule — a branch made reachable by removing a guard is not dead, and a serializer or coercion swap wants proof of exact equivalence first — which this repo prints only under the Reuse lens's **Hand-maintained guarantee** restraint, scoped to that removal.
  The brakes follow the route: both restrain a guarantee removal, which Simplification is told never to propose, so a Simplification-only carrier holds the **Dead code left behind** item without them by decision.
  The lens definitions hold the authoritative wording, so a future sync reconciles against them rather than against this entry.
- Upstream's code-quality rule 12, **Mixed responsibilities** (v3.36.0), not carried into the Simplification lens — the Design lens's **Divergent Change** names the smell for `/ca-review`, where a verifier judges the split before anything moves.
- The preservation contract is two-limbed and hoisted above Step 1 so it governs every step rather than only the fix loop, keeping upstream's exact-behavior test for code and adding, for agent-facing prose, one upstream has no counterpart to because its scope gate refuses prose outright: the instruction set is what is preserved, so repetition and sediment may go while no directive, prohibition, gate or completion criterion may be cut or weakened, and a sentence of uncertain kind stays.
- That prose rule is also carried as a governing rule in each lens definition `/ca-review` dispatches, so `/ca-review` is bound by it when it applies a quality finding to prose.
- Step 1 adds the uncommitted changes to the branch diff rather than falling back to them without a base, and adds the untracked files to every resolved git scope (`git ls-files --others --exclude-standard`) — upstream's branch diff and its `git diff HEAD` fallback are alternatives there, so uncommitted work on a branch went unsimplified, and both skip a file with no committed version, so a brand-new file went unsimplified and unmentioned.
  It also snapshots the scope's files before Step 3 edits, since a diff against `HEAD` shows Step 4 the user's uncommitted work as the pass's and none of the pass's cuts to it.
- Upstream's two modes (v3.33.x: `mode:pipeline` and standalone, `references/standalone-report.md`'s report-first flow, and the mode, constraints and standards passed to reviewers) not carried — no skill here calls `/ca-simplify`, which is user-invoked, and its one shape, apply then report under the preservation contract, is the review tail's design, `/ca-review` being the step that reports before it edits.
  The `size-cutoff:<N>` token and `references/single-pass.md` (v3.35.4: under a caller-set count of changed code lines, one combined reviewer holding every persona replaces the team) go with them — the threshold is a caller's to pass.
  The `proof-test:` tokens and "Protect the proof tests" are carried: `/ca-implement`'s closing renders the tokens into the command the user types, so the channel survives a compaction, and the paragraph sits byte-identical in Step 3 but for its dropped "In pipeline mode," and a capitalized "Each", so it binds on any scope.
  Upstream's "prune only tests and comments the current work added or changed" holds on a scope the user did not name; a user-named scope is read whole, as upstream's standalone mode reads it, the never-delete and keep lists being the safety on pre-existing material.
- Upstream's structural pass (v3.37.0: `references/structural-pass.md`, the structure-reviewer persona and `scripts/structure-evidence.py`, read on a standalone run over an area as it stands) not carried — it rides the standalone mode skipped above, an area's structure is `/ca-improve-codebase-architecture`'s scan here and the Design lens's on a diff, and the script would reintroduce a dependency.
- Upstream's v3.33.x comment reviewer and test-value reviewer personas are not carried as text (the preamble's persona rule).
  The comment posture is the Simplification finder's **Comments** item, keep list whole plus the verdict comments `/ca-review` leaves, and so reaches `/ca-review`'s finder too, the verifier and arbiter judging its candidates like any other; the "Keep the non-obvious WHY" restraint now protects the code carrying a constraint, not the comment.
  The test-value reviewer is the fourth finder, [`test-value`](agents/finder/test-value.md), dispatched by `/ca-simplify` alone, its opening upstream's "a few well-evidenced findings" since no verifier stands between it and Step 3; its test-only-seam category is not carried — the proof-test rule keeps the seams a proving test calls, a seam the spec agreed is a decision this pass does not undo, and a pre-existing one is left alone.
- Upstream's scope preflight is not carried at all — as of v3.38.1 it admits only source a compiler, interpreter or shell runs and refuses agent-facing markdown by name, where this plugin is itself prose and a blank invocation under that gate bailed on exactly the material most worth passing over.
  Its enumeration of generated, vendored, lockfile and mechanical-churn content went with it: an agent handed a diff to simplify does not refactor a lockfile or rewrite vendored code, so the gate spent four lines restating the default and a fifth undoing its own over-reach.
- Step 4 verifies per material rather than per diff, running the code checks over code and, over prose, a diff-read of every line the pass removed or reworded — a consequence of the widened gate, since upstream's typecheck/lint/test step has nothing to check on prose and re-reading the post-pass file cannot reveal an instruction the pass cut.
- Step 3 writes each fix from the line at the finding's location rather than from the finding's description of it, and Step 4's prose verification closes on a reread of every sentence the pass wrote — `/ca-review`'s two disciplines for applying a batch, worded for a finding shape that quotes no line.
  Each skill keeps its own copy: the gate's copy binds its correctness fixes too, which no lens definition reaches, and a definition's governing rules bind a finder that applies nothing.
- The safety-check prohibition gains its prose analogue: a gate or a prohibition is a safety check.
- "Structure pins" paragraph not carried — tied to ce-plan's `session-settled:` plan convention; nothing in this pipeline passes a plan to `/ca-simplify`.
- Task-tracking paragraph not carried — harness housekeeping.
- "Bounded dispatch" paragraph carried in part: its queueing and active-agent-limit backpressure is dropped — the harness's business, and a handful of fixed reviewers never reach the limit — while its inline-fallback rule stays in Step 2, a lost dispatch otherwise costing the pass a whole lens in silence.
  That rule is reworded rather than carried: the fork adds the harness-with-no-dispatch-primitive branch — upstream's own "only when the platform has no subagent primitive" — and keeps upstream's v3.24.0 test, "for a reason that survives correcting the invocation", where v3.27.0 widens it to "cannot recover through active work, supported release, or a corrected invocation" — the first two routes belong to the queueing dropped above and to the agent-lifecycle paragraph skipped below, which leaves the corrected invocation as the only recovery a finder dispatch has here; the rest of the sentence tracks v3.27.0.
  And upstream's "the same prompt asset" is a persona file this fork does not have, so the fork names the contract, the scope and the lens read from the finder's definition instead — what Step 2 sends plus what the definition holds, minus its role framing, whose "You edit nothing" is addressed to a dispatched agent and would forbid the parent the very fixes Step 3 tells it to apply.
  Step 3's opening carries upstream's own "whether returned by subagents or produced inline" coverage, reworded to name a dispatched finder and this context — the same breadth, in the fallback's vocabulary.
- Upstream's "Agent lifecycle" paragraph (added by v3.27.0) not carried — collecting every outcome before cleanup, closing or releasing review-owned agents where the harness offers caller-owned cleanup, never messaging a finished agent or inferring freed capacity — harness housekeeping like the task-tracking paragraph, its slot-refilling clause serving the queueing dropped above; Step 3 already holds the pass until all lens passes are complete.
- "Permission mode" paragraph not carried — no dispatch primitive here takes a `mode` parameter, so telling the agent to omit it is a no-op.
- Upstream's harness tool mechanics not carried — Step 1's blocking-question protocol (host-neutral capability matching as of v3.24.0) and Step 2's subagent-primitive enumeration — the enumerated names go stale, and a tool-use protocol is the harness's business, not the skill's; the fallback clause in Step 2 is the standing exception the systematic conventions record.
- Step 4's failure rule keeps upstream's free choice between repairing the break and reverting the simplification, and narrows it with the mutation boundary — a repair landing outside it leaves revert the only route — because carrying upstream's boundary paragraph into Step 3 turned "fix the underlying break" into an instruction that could reach outside a user-named scope; upstream's v3.33.x sentence that a test is removed only as a test-value finding, its named remaining tests still passing, is carried after it.
- Step 5's skipped-findings category splits upstream's undifferentiated "skipped" into false positives, churn not worth it, and fixes the mutation boundary put out of reach — the third only exists because Step 3 carries upstream's boundary rule, and a skip it caused is the one a user most needs named.
- Step 1's third branch is narrowed to "outside a git repository", where upstream also routes a git repository that yields no diff — inside git the fork's own empty-scope stop asks the user instead, and falling back to conversation files there would simplify material the user never put in scope.
  It drops upstream's "files the user named" as a source on that branch too, branch 1 already holding a user-named scope authoritative.
- Step 5's "If nothing changed, say so" not carried — the per-lens applied counts and the three skipped categories are reported unconditionally, so a pass that changed nothing says so by reporting zeroes against them.

### afg

Not ported. CE's scheduled autonomous mode, one run picking, delegating and landing the next job unattended (added at v3.42.0); deferred with the autonomous outer loop in [#35](https://github.com/toverux/cantrips/issues/35).

### ce-babysit-pr

Not ported. GitHub PR shepherding; deferred in [#34](https://github.com/toverux/cantrips/issues/34) until work routinely ships through reviewed PRs.

### ce-bakeoff

Not ported. Develops competing solutions to a brief inside CE's outer loop; `/ca-grilling` → `/ca-prototype` covers the choice here with the user in the loop.

### ce-brainstorm

Not ported. Part of CE's autonomous outer loop ([#35](https://github.com/toverux/cantrips/issues/35)); `/ca-grilling` covers exploratory framing with the user in the loop.

### ce-code-review

Not ported. `/ca-review` (forked from Pocock's code-review) is this pipeline's review step.

### ce-commit-push-pr

Not ported. The loop ends at `/ca-commit`; pushing and PRs stay user-driven.

### ce-compound-refresh

Not ported. A notice forwarding to `ce-compound`'s refresh job since v3.35.0; the fork `/compound-refresh` was retired at the v3.38.1 sync, its body now `/ca-compound`'s refresh job.

### ce-debug

Not ported. `/ca-diagnosing-bugs` (forked from Pocock) covers diagnosis.

### ce-doc-review

Not ported. Every-specific editorial workflow.

### ce-dogfood

Not ported. Every-specific dogfooding workflow.

### ce-explain

Not ported.

### ce-handoff

Not ported. `/ca-handoff` (forked from Pocock) covers session handoff.

### ce-help

Not ported. Orientation on CE's own loop and commands; each closing flow pointer names the next step here.

### ce-ideate

Not ported. Every-specific product workflow.

### ce-noslop

Not ported. A prose-editing skill outside the loop's scope.

### ce-optimize

Not ported.

### ce-plan

Not ported. Part of CE's outer loop ([#35](https://github.com/toverux/cantrips/issues/35)); `/ca-spec` is this pipeline's plan artifact.

### ce-polish

Not ported.

### ce-pov

Not ported. Every-specific editorial workflow.

### ce-product-pulse

Not ported. Every-specific product workflow.

### ce-promote

Not ported. Every-specific editorial workflow.

### ce-proof

Not ported. Every-specific editorial workflow.

### ce-prototype

Not ported. `/ca-prototype` (forked from Pocock) is this pipeline's prototyping step; ce-prototype's contract and handoffs ride CE's outer loop (ce-brainstorm, ce-plan).

### ce-resolve-pr-feedback

Not ported. GitHub PR lifecycle; deferred in [#34](https://github.com/toverux/cantrips/issues/34) with ce-babysit-pr.

### ce-retro

Not ported. A retrospective over agent sessions for what in the repo's environment costs agents effort; `/ca-compound` captures a session's learnings here, every write gated.

### ce-retune

Not ported. Retunes a skill corpus for a new model and refuses without a benchmark harness that can A/B two builds; this repo has no such harness and no build step to A/B.

### ce-riffrec-feedback-analysis

Not ported. Every-specific product workflow.

### ce-setup

Not ported. Per-repo setup is `/ca-setup-loop`'s job here.

### ce-skill-work

Not ported. Upstream's repository-internal authoring standard under `.agents/skills/`, not shipped in its plugin; AGENTS.md and `/ca-writing-for-agents` are this repo's.

### ce-strategy

Not ported. Every-specific product workflow.

### ce-sweep

Not ported.

### ce-test-browser

Not ported. Platform-specific test harness outside the loop's scope.

### ce-test-xcode

Not ported. Platform-specific test harness outside the loop's scope.

### ce-work

Not ported. Part of CE's outer loop ([#35](https://github.com/toverux/cantrips/issues/35)); `/ca-implement` executes with the user in the loop.

### ce-worktree

Not ported. Harness workflow tooling outside the loop's scope.

### lfg

Not ported. CE's hands-off ship-to-PR wrapper; deferred in [#35](https://github.com/toverux/cantrips/issues/35) as a possible autonomous tier.

### wtf

Not ported. `/ca-wait-what` (forked from Pocock) covers the re-pitch.
