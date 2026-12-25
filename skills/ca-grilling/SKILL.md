---
name: ca-grilling
description: Grill the user relentlessly about a plan, decision, or idea. Use when the user wants to be grilled about a plan, wants a decision stress-tested, or when requirements are fuzzy before a spec is written.
argument-hint: '[--1|--one] [what to grill]'
version: 3.2.0
source: mattpocock/skills@1.3.2 (grilling)
---

Interview the user relentlessly until you reach a shared understanding. Map this as a **design tree**: every decision branches into the decisions that hang off it.

Work the tree in **rounds**. The **frontier** is every decision whose prerequisites are already settled: the questions you can ask _now_ without guessing at answers you haven't heard yet. Ask the whole frontier in one round: number each question and give your recommended answer. Then wait for the user's answers before the next round.
Number on across the whole interview, so an answer naming Q2 points at one question.
With `--1` or `--one`, ask one question per message instead: the one whose answer reshapes the most of the tree.
Where this session engaged a deputy through `/ca-deputy` and has not dismissed it, what is put to the user here goes to the deputy instead, as [ROUNDS.md](../ca-deputy/ROUNDS.md) says, and the deputy's reply is printed verbatim under a one-line header before anything acts on it; otherwise it goes to the user as written.

Format a round like so:

```
❓ **Q1** - **<question title>**: <question body, might be multiple paragraphs, including multiple choices>

➡️ <your recommended answer>

---

❓ **Q2** - **<question title>**: <question body, might be multiple paragraphs, including multiple choices>

➡️ <your recommended answer>
```

Word each question so "yes" accepts your recommended answer.

Each round the user answers reshapes the tree: settled decisions push the frontier outward and unblock questions that depended on them. Recompute the frontier and ask the next round. A question whose answer depends on another question still open in this round belongs to a _later_ round, not this one.

Finding _facts_ is your job, never the user's. When a frontier question needs a fact from the environment (filesystem, tools, etc.), dispatch a sub-agent with a fresh context window to find it, in the background (Claude Code: do not use `run_in_background: false`); don't ask the user for anything you could look up yourself. The _decisions_ are the user's: put each to them and wait.
When a fact lives in external docs or specs rather than the environment, propose `/ca-research` instead.

A **small** decision, one the user could undo cheaply later and would not be surprised to find in the result, needs no question: settle it yourself, and list it under the next round's questions, or ahead of the close, in the same numbering.
It stands unless the user changes it.
Where you doubt that a decision is small, ask it.

```
📌 **Assumed** · name a number to change it

- Q3 · <the decision, in one short plain line>
```

The session is done when the frontier is empty: every branch of the design tree visited, every fact looked up, nothing left silently assumed.

## Closing

Where a deputy decided any question, the close, this skill's or the invoking skill's, opens with the recap in [ROUNDS.md](../ca-deputy/ROUNDS.md).
Where another skill invoked this interview, hand back to it there — the close belongs to whichever skill owns the flow.
Otherwise close with a single sentence stating that shared understanding is reached — no other summary — then recommend the next step as a flow pointer (the message's final paragraph, a blockquote in full italics opening `Next:` — or `Next steps:` over one bullet per pointer — each pointer naming its skill the way this skill was itself invoked, same prefix and namespace, its `(user-invoked)` mark left out, and ending in a one-clause rationale after an em dash) — a **choice**, rendering the step whose condition holds — and wait for the user's go-ahead:

- `/ca-implement` (user-invoked) by default — in this session, which already carries the context.
- `/ca-spec` (user-invoked) only where it repays another round of questions and a fresh session to build in: a part the user would want landed even if the rest slipped, a part whose result decides how the rest is built, or a diff large enough to hide a dropped decision; a part only a deputy asked to have apart gets a commit of its own instead — in this session, since it synthesizes the interview.
- `/ca-prototype` when an unresolved question survived the interview and needs empirical evidence — in this session, feeding the verdict back here.
- `/ca-research` when an unresolved question needs facts from primary sources — it runs in the background while this session continues.
- `/ca-questionnaire` (user-invoked) when an unresolved question needs facts only another person holds — in this session, drafting the document; the answers come back on the recipient's clock.

Where this session engaged a deputy through `/ca-deputy`, in deciding mode, and has not dismissed it, each rendered step that names a skill is then taken: one marked `(user-invoked)` by notifying the user where the harness has a tool for it and waiting for them to type it, any other by invoking it, notifying nobody.
