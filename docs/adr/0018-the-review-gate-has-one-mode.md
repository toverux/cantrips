---
date: 2026-12-25
status: accepted
---

# The review gate has one mode: the loop, with `--auto` to hand it off

## Context

`/ca-review` had four modes: a read-only report with no flag, `--fix` for one batch of fixes, `--loop` to fix and re-review until green, and `--fsd` for the same loop hands off.
Their names did not say what they did: the maintainer could not recall what separated `--loop` from `--fsd`, and all three test readers of the README stopped on `--fsd`.
The mode a bare command gave was among the least used: over about three months the maintainer typed `--fsd` 192 times, `--loop` 94 times, no flag 15 times and `--fix` 5 times.

For the bare command, two were live: the loop that parks its questions, or the hands-off run, which is two uses in three.
For a review without edits, two were live: a mode of its own, or the loop stopped after its first findings.
For the flag's name, `--hands-off` said as much at more length, and `--afk` already means something else here, in `/ca-afk`.

## Decision

The gate finds, fixes and re-reviews until nothing is left, at every level, and parks its questions for the user while it carries on.
One flag, `--auto`, means "don't wait for me": the arbiter answers whether a doubtful fix is worth it, a code-versus-spec mismatch takes the recommended side, and what only the user can settle still waits.
A review without edits is no mode: the user asks for it in words, the run stops after its first findings, and "fix them" goes on from there.

What settled it is that both runs do the same work and differ only in who answers, which one flag can say.
The bare command keeps the user as the one who answers, so handing that over is always something they typed.

`LOOP.md` is folded into `SKILL.md`, since every run now needs its rules; `ARBITER.md` stays apart, read once there is a finding to rule on.

## Consequences

Removing the flags is a breaking change.
`--fsd` is still read as `--auto`, and goes once #115 settles how skills take arguments; `--loop` and `--fix` ask for what the default does, and get no clause.
A bare `/ca-review` now edits files, so the skill's description and its Codex sidecar say so.
The findings script has to know that a run stopped on purpose, so that no Stop hook wakes it and the panel does not show it at work.
`SKILL.md` has a budget of 218 lines, the length the fold landed on: cut before adding.
It replaces the sixty-line ceiling ADR 0006 kept on `LOOP.md`; the rest of ADR 0006 stands, the script still pacing the loop.
A new way to run the gate is asked in words first, and earns a flag only where words fail.
