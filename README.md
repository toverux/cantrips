<div align="center">

# 🪄 cantrips

**One engineering loop for Claude Code and Codex CLI, built to lower the stress of working with
agents.**

Five commands take a feature from idea to commit. Twenty more skills wait until you need them. It
merges [Matt Pocock's skills](https://github.com/mattpocock/skills) and
[Compound Engineering](https://github.com/EveryInc/compound-engineering-plugin), and adds a review
that rules which of its findings are worth fixing.
[Which of the three should you take?](#which-one-should-you-take)

[![Release](https://img.shields.io/github/v/release/toverux/cantrips?label=release&color=4c6f9c)](https://github.com/toverux/cantrips/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-4c6f9c)](LICENSE)

[Install](#install) · [Your first loop](#your-first-loop) · [What you get](#what-you-get) ·
[Which one?](#which-one-should-you-take) · [The skills](#the-skills) ·
[Reference](docs/reference.md)

</div>

Working with coding agents tires you in three ways. cantrips is built against each.

| What tires you                      | What cantrips does                                                                                                                  |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| **Decisions pile up.**              | Every question comes numbered, with a recommended answer: `yes` takes it. A deputy can answer in your place.                        |
| **Output buries the signal.**       | Every question, report and closing keeps one fixed format. A review drops the findings that are false, and those not worth fixing.    |
| **You lose track of each project.** | Every skill ends by naming the next command. The roadmap and each feature's progress sit in GitHub issues, where you left them.     |

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/art/loop-dark.png">
    <img src="docs/art/loop-light.png" width="800"
      alt="The loop as a rail of five stages, under a band that reads: /ca-deputy, a second agent that answers each stage's questions for you. Plan: /ca-grilling and /ca-spec. Build: /ca-implement. Review: /ca-review. Remember: /ca-compound. Commit: /ca-commit, which runs Remember first, when there is something to keep. An arrow runs from Remember back to Plan: what it learned is read back next time.">
  </picture>
</p>

## Install

Claude Code:

```
/plugin marketplace add toverux/cantrips
/plugin install cantrips@cantrips
```

Codex CLI, where a skill is called with `$` and not `/`:

```sh
codex plugin marketplace add toverux/cantrips
codex plugin add cantrips@cantrips
```

It runs with no configuration, and needs `node` 22.18 or later. `/ca-setup-loop`, once per repo,
turns on what persists: the memory, the roadmap and the GitHub mirror.

To try it, run `/ca-review low --auto` on your uncommitted changes. It fixes what is worth fixing,
re-reviews its own fixes, and repeats until nothing is left. `--auto` means "don't wait for me": it
asks you only what you alone can settle.

cantrips replaces Matt Pocock's skills plugin and Compound Engineering. Uninstall them first, or
both sides answer the same requests. [Migrating](docs/reference.md#migrating-from-the-upstreams)
has the details.

<details>
<summary>What it writes to your repo, and how to remove it</summary>

<br>

- `.scratch/`, git-ignored: the spec and tickets of a feature in progress, deleted when it closes.
- `docs/agents/cantrips-loop.md`, once you run `/ca-setup-loop`: where things are stored.
- `docs/adr/` and `docs/solutions/`, only if you turn them on: decisions and solved problems.
- `AGENTS.md` and your other agent files: the learnings you approve.
- GitHub issues, only if you turn on the roadmap or the mirror.

To remove it: `/plugin uninstall cantrips@cantrips` on Claude Code,
`codex plugin remove cantrips@cantrips` on Codex CLI.

</details>

## Your first loop

Each command ends by naming the next.

| You type                   | What happens                                             |
| -------------------------- | -------------------------------------------------------- |
| `/ca-grilling <your idea>` | It questions your plan, and looks up the facts itself.   |
| `/ca-spec`                 | It writes your decisions down as a spec.                 |
| `/ca-implement`            | It builds the spec, test first where you agreed to test. |
| `/ca-review`               | It finds problems, checks each, fixes what is worth it.  |
| `/ca-commit`               | It proposes what to remember, then writes the commit.    |

Questions come in rounds, each with a recommended answer. Here are two, for a made-up feature:

<p align="center">
  <img src="docs/art/question.png" width="720"
    alt="A terminal. The user types: /ca-grilling add rate limiting to the public API. The reply asks Q1, Limit key: do we limit per API key, or per IP address? Recommended: per API key, since one IP address can front many customers. Then Q2, Over the limit: do we reject the request, or queue it? Recommended: reject with a 429 and a Retry-After header, since a queue hides the overload. The user answers: Q1 yes. Q2 yes, and log each rejection.">
</p>

The loop shrinks and grows with the work:

| The work                   | The path                                                                |
| -------------------------- | ----------------------------------------------------------------------- |
| A small fix                | Ask for the fix, then `/ca-review low --auto` and `/ca-commit`.         |
| A feature                  | The five commands above. Skip `/ca-spec` when the change is small.      |
| A part worth landing alone | Add `/ca-tickets` after the spec, then `/ca-implement` once per ticket. |
| A bug                      | Start with `/ca-diagnosing-bugs`. It builds a repro before it guesses.  |

## What you get

### A review that knows what is worth fixing

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/art/review-dark.png">
    <img src="docs/art/review-light.png" width="800"
      alt="The review in three steps, each asking one question. Find: what is wrong? Four finders hunt bugs and five judge quality: nine by default, one concern each. Verify: is it true? Confirmed and plausible findings are kept, refuted ones dropped; a separate agent checks each finding. Arbiter: is it worth fixing? Fix, when it is worth its cost; decline, when it is too costly. It rules as the developer who will maintain this code.">
  </picture>
</p>

A lone reviewer judges its own guesses, and wants everything fixed. Here the finders raise every
defect they can, and a verifier settles whether each one is true.

Then the arbiter settles whether fixing it is worth what the fix costs here. It rules as the
developer who will maintain this code for years. It declines a true defect whose fix costs more than
its failure, and you can overrule it. This is what keeps a hands-off review from over-engineering
your code.

The run fixes what the arbiter kept, and re-reviews its own fixes. A question it cannot settle is
set aside for you, with options and a recommendation, while it works on. With `--auto`, it stops
waiting for you:

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/art/modes-dark.png">
    <img src="docs/art/modes-light.png" width="800"
      alt="What a review does by default, and with --auto. Both runs find, fix and re-review until nothing is left, and in both the arbiter rules which findings are worth fixing. Who answers when a fix cannot be proven, or costs more than it looked: you by default, the arbiter with --auto. When code and spec disagree: you, or the recommended side. When a fourth re-review still finds something new: the run stops for you, or keeps going. When only you can settle it: you, and still you. By default the run usually ends GREEN, or WAITING on your answers; with --auto, GREEN, or WAITING on what is yours alone.">
  </picture>
</p>

Here is a hands-off run. Round 1 reviews the whole change, round 2 only the fixes:

<p align="center">
  <img src="docs/art/report.png" width="720"
    alt="A terminal. The user types /ca-review low --auto. Round 1, certifying, low: 3 found, 3 new, 1 declined, checks pass. The arbiter writes: two real bugs, both small to fix; the duplicated parser stays, merging it is a refactor of its own. F1, correctness, src/limiter.ts:42: the window resets on every request, so the limit never trips; a client sending 1000 requests a second is never limited. F2, correctness, unconfirmed, src/limiter.ts:51: two requests arriving together can both take the last slot; a burst goes over the limit by a few requests. Round 2, a delta over F1 and F2, low: 0 found, checks pass. The arbiter writes: settled, both fixes hold. Then: GREEN, nothing left to fix or re-review, checks pass. 1 declined, ask for it. 1 certifying pass, 1 delta round, fixed 2 correctness.">
</p>

A review spends tokens, so its size is yours to set: `low` runs one finder, `medium`, the default,
nine, and `high` eleven, then a sweep. The finder and verifier design follows Claude Code's built-in
reviewer. To get the findings and an untouched tree, ask for no edits in plain words.
[More on the review](docs/reference.md#ca-review).

### Every project where you left it

Every skill closes on where the work stands and what to type next:

<p align="center">
  <img src="docs/art/commit.png" width="720"
    alt="A terminal. The user types /ca-commit. The reply reads: Committed, rate-limit, 2 of 3 tickets resolved. Then the commit: 3f9c2ab feat(api): limit requests per API key, so one client cannot starve the rest. Then, as a quote: Next: /ca-implement .scratch/rate-limit/03-retry-after.md, in a fresh session, the last ticket, and nothing blocks it.">
</p>

Come back after a week, and GitHub says where each project stands:

- **The feature's issue.** The spec is an issue and each ticket a sub-issue, closed as it lands.
  [See one](https://github.com/toverux/cantrips/issues/125).
- **The roadmap.** `/ca-roadmap <an idea>` files it as an issue, from any session. Agents park the
  gaps they meet, and you approve them later.
  [See this repo's](https://github.com/toverux/cantrips/issues?q=label%3Aroadmap).

On Claude Code, a [panel](docs/reference.md#the-loop-panel) beside the chat shows the stage, the
tickets and the review run, with a Resume button for a feature another session left.

### Lessons it keeps

`/ca-commit` proposes what the session learned, and saves only what gets a yes. The next spec,
review and bug diagnosis read it back. [More on `/ca-compound`](docs/reference.md#ca-compound).

### A deputy for the technical decisions

`/ca-deputy` hands the loop's questions to a second agent. It decides the technical ones. It hands
back to you the commit, any change to what the feature is, and anything that costs money or involves
a third party. You read what it decided in one recap:

<p align="center">
  <img src="docs/art/deputy.png" width="720"
    alt="A terminal. A recap reads: Decided for you, 3 questions, look at Q4. Q3: which algorithm counts the requests? A sliding window; a fixed one lets a burst through at each reset. Q4: where do the counters live? In bold: in Redis, not in memory; the API runs on three instances. Q5: how do we test the limit? With a fake clock, through the limiter's interface. Last line: Name a number to change it.">
</p>

[More on `/ca-deputy`](docs/reference.md#ca-deputy).

## Which one should you take?

cantrips forks two far larger projects. Much of what runs here is their work, and one of them may
suit you better.

- Take **[Matt Pocock's skills](https://github.com/mattpocock/skills)** for small pieces you adapt
  yourself, on more agents.
- Take **[Compound Engineering](https://github.com/EveryInc/compound-engineering-plugin)** for a
  hands-off pipeline that opens the pull request, for a team, on more agents.
- Take **cantrips** for both in one loop, built for one developer: short questions, a review that
  knows what is worth fixing, and each project where you left it.

What to know first:

- One person maintains it and uses it daily, on Claude Code far more than on Codex CLI.
- It has had six major versions since July 2026, mostly for renamed or removed commands.
- It ports about half of each upstream. [FORKS.md](FORKS.md) records what is left out and every
  difference, with its reason.
- It is small enough to read first: Markdown skills and a few scripts, no build, no packages.
- It runs its own loop on itself. Its [decision records](docs/adr/), its roadmap and the
  [stress points it still has](https://github.com/toverux/cantrips/issues/139) are public.

[WHY.md](WHY.md) gives the reasoning behind each design choice.

## The skills

<details>
<summary>The eleven skills of the loop</summary>

<br>

| Skill                                                         | What it does                                             |
| ------------------------------------------------------------- | -------------------------------------------------------- |
| [`/ca-grilling`](docs/reference.md#ca-grilling)               | Questions your plan until every decision is settled.     |
| [`/ca-spec`](docs/reference.md#ca-spec)                       | Writes the decisions down as a spec.                     |
| [`/ca-tickets`](docs/reference.md#ca-tickets)                 | Slices a spec into tickets, where a split is worth it.   |
| [`/ca-implement`](docs/reference.md#ca-implement)             | Builds the spec or one ticket.                           |
| [`/ca-tdd`](docs/reference.md#ca-tdd)                         | Keeps the tests honest: red, then green.                 |
| [`/ca-simplify`](docs/reference.md#ca-simplify)               | Cleans up before review, without changing behavior.      |
| [`/ca-review`](docs/reference.md#ca-review)                   | Reviews the diff, every finding verified.                |
| [`/ca-compound`](docs/reference.md#ca-compound)               | Files each learning where the next session will read it. |
| [`/ca-commit`](docs/reference.md#ca-commit)                   | Runs `/ca-compound`, then writes the commit.             |
| [`/ca-diagnosing-bugs`](docs/reference.md#ca-diagnosing-bugs) | Finds a bug's cause, starting from a repro.              |
| [`/ca-deputy`](docs/reference.md#ca-deputy)                   | Answers the loop's questions in your place.              |

</details>

<details>
<summary>Fourteen more for everyday needs</summary>

<br>

| Skill                                                                                     | What it does                                           |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| [`/ca-setup-loop`](docs/reference.md#ca-setup-loop)                                       | Sets a repo's storage, memory and roadmap.             |
| [`/ca-setup-git-guardrails`](docs/reference.md#ca-setup-git-guardrails)                   | Blocks destructive git commands before they run.       |
| [`/ca-roadmap`](docs/reference.md#ca-roadmap)                                             | Files an idea on the roadmap, or reads it.             |
| [`/ca-storage`](docs/reference.md#ca-storage)                                             | Mirrors a feature's spec and tickets to GitHub issues. |
| [`/ca-handoff`](docs/reference.md#ca-handoff)                                             | Packs the session into a note for a fresh one.         |
| [`/ca-wait-what`](docs/reference.md#ca-wait-what)                                         | Has the agent explain again, in plain words.           |
| [`/ca-afk`](docs/reference.md#ca-afk)                                                     | Keeps the prompt cache warm across a break.            |
| [`/ca-prototype`](docs/reference.md#ca-prototype)                                         | Answers a design question with throwaway code.         |
| [`/ca-research`](docs/reference.md#ca-research)                                           | Researches primary sources in the background.          |
| [`/ca-questionnaire`](docs/reference.md#ca-questionnaire)                                 | Drafts questions for someone who holds the facts.      |
| [`/ca-codebase-design`](docs/reference.md#ca-codebase-design)                             | Gives the other skills one design vocabulary.          |
| [`/ca-improve-codebase-architecture`](docs/reference.md#ca-improve-codebase-architecture) | Scans for modules worth deepening.                     |
| [`/ca-teach`](docs/reference.md#ca-teach)                                                 | Teaches you a concept from your own workspace.         |
| [`/ca-writing-for-agents`](docs/reference.md#ca-writing-for-agents)                       | Holds the standard for writing skills and agent files. |

</details>

The [reference](docs/reference.md) describes each one in full.

## Development

Nothing to install or build. `claude --plugin-dir path/to/cantrips` loads your working tree, and
[AGENTS.md](AGENTS.md) holds the rest.

## License

MIT, see [LICENSE](LICENSE). The forked material is credited in [NOTICE.md](NOTICE.md).
