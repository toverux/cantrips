---
date: 2026-12-25
status: accepted
---

# The arbiter rules once per gate call, with the verdicts in hand

## Context

ADR 0005 dispatched the arbiter beside the verifiers, so that a gate call waited for the slower of the two rather than for both.
Ruling without the verdicts needed rules of its own: ADR 0012's listed premises and its send-back of a ruling the evidence contradicted, fresh indices within a gate call, and merged entries whose members were ruled apart.

What that order cost was measured over 305 sessions and 11,458 rulings, from 2026-09-22 to 2026-12-25:

- 388 rulings were sent back with verdict evidence and 105 of them flipped, 101 on evidence a verdict of the same gate call held.
- 221 more were restated unasked, two of them changed.
- About a fifth of the findings a verifier judged were refuted, so their rulings were wasted.
- Ruling after the verdicts adds an estimated 60 seconds to the median gate call and 1.8 minutes to the median run, of about 27 minutes of activity.

The send-back caught most of what the order got wrong: four rulings were found standing against a verdict, and none in a random sample of 40 declines of confirmed findings.

Two other forms were live.
Keeping the order and its rules: the fastest, and none of them could go.
Dispatching the arbiter early to read the target and messaging it the verdicts to rule on: it wins back part of the first call's wait, for a two-step dispatch and an agent that may rule early.

## Decision

The arbiter gets one message per gate call, once every verdict is in, a `high` sweep's included: the findings kept, merged and ranked, each with its verdict and evidence.
It settles for itself a fact no verdict covers, lists no premises, and is sent no finding twice in a gate call; evidence met after a ruling goes above the pasted block, for the user to overrule.
This supersedes ADR 0012, and revises the clauses of ADR 0005 that ran the arbiter beside the verifiers and sent it the last round's verdicts.

What settled it is that the rules it removes cost every applying run their length, where the wait it adds is about 7% of a median one.
It is not a gain in correctness worth claiming: the machinery it replaces already recovered nearly all of those flips.

## Consequences

The findings script takes one index per candidate, and a merged entry has one ruling.
Every gate call that keeps a finding waits for the verifiers and then for the arbiter; putting the two back side by side for speed brings back the rules above.
Evidence the session finds after a ruling no longer reaches the arbiter in that gate call; the measurement holds three such cases, all flips.
A premise no verdict covers rests on the arbiter's own check, which nothing verifies.
