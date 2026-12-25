---
date: 2026-12-25
status: accepted
---

# A spec or a split is earned by what it buys, not by the work's size

## Context

The loop asks twice whether work needs more ceremony: after an interview, whether it needs a spec, and after a spec, whether it needs tickets.
Both turned on size: `/ca-tickets` cut each ticket to fit one fresh context window, `/ca-spec` sent there the work that spans several, and `/ca-grilling` weighed "a feature worth a written contract" against "a small fix".
An agent cannot measure what a session holds, and guesses low: `/ca-tickets` already warned it that its first estimate ran short, and still, in probes, a feature the rule below cuts in two came out as five to seven tickets.
Each ticket too many costs the user a session to drive: a build, a review and a commit.

Three other tests were live.
Judging better what one session holds, as issue #135 asked: the agent still guesses at what it cannot observe.
Asking whether someone without this context will do the work: the agent cannot know that, and a user who wants a handoff says so.
Splitting off dangerous code whatever the size of the change: it gives a one-field migration in a twenty-line diff a session of its own, where one review sees the whole diff anyway.

## Decision

Work stays whole by default, and a part is split off only where it repays a session of its own: the user would want it landed even if the rest slipped, its result decides how the rest is built, or a bug in it would do lasting damage and the rest of the diff is large enough to hide it.
The agent names what each split buys, so the user can refuse a weak reason at a glance.
After an interview the next step is `/ca-implement`, and `/ca-spec` only where one of the first two reasons holds or the diff is large enough to hide a dropped decision, since `/ca-review` checks the code against decisions only where a spec holds them.

What settled it is that each reason can be read off the work, where size had to be guessed.
"Large enough to hide it" is still an estimate, but of the diff, which the agent has read the code for.

## Consequences

No ticket has a size limit, and a breakdown may be a single ticket.
One that outgrows its context relies on the notes `/ca-implement` leaves on it; work built from a bare spec leaves no such notes.
Work kept whole without a spec gets no spec-conformance check at the gate.
The conditions sit in `/ca-grilling`, `/ca-improve-codebase-architecture`, `/ca-spec` and `/ca-tickets`, worded for each, so a change to one is checked against the other three.
A wide refactor is cut to keep CI green and stands outside the rule.
