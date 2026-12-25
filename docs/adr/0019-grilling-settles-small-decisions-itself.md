---
date: 2026-12-25
status: accepted
---

# `/ca-grilling` settles small decisions itself, and lists them

## Context

`/ca-grilling` put every decision to the user, as upstream does, so a round gave the trivial and the decisive the same weight.
In the two months before, the maintainer opened three interviews by asking for the high-level questions only, and issue #118 asked for an option to get them.

Three forms were live: ask everything, settle the small decisions only behind an option, or settle them by default.

## Decision

The agent settles a small decision itself and lists it under `📌 **Assumed**`, by default, with no option to turn it off.
A decision is small where the user could undo it cheaply later and would not be surprised to find it in the result; where the agent doubts it, it asks.

What settled it is that the list keeps each decision visible and open to change by its number, so the default saves an answer and hides nothing, where an option has to be recalled at each interview.
`--1` is an option because it changes only the pace, which the user picks for each interview; it settles nothing in their place.
An assumed decision takes its number from the questions' own sequence, so a deputy, a recap and a spec name it as they name a question.

## Consequences

Two interviews on one subject can draw the line differently, asking in one what the other lists.
An assumed decision the user leaves unchanged counts as approved, in `/ca-spec` too, whose reread accepts one without a rule of its own.
It departs from upstream, whose rounds put every decision to the user, so a sync that brings a rule of upstream's own for small decisions reopens this record.
The rounds of `/ca-spec` still ask everything.
