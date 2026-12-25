# Flow-pointer authoring

A pipeline skill closes by pointing at the next step(s) of the loop.
An agent closing a skill holds that skill alone, so every closing carries the format itself; this file is what those copies are stamped from, word for word.

## The closing's shape

A closing reads in this order: its trigger ("Spec published →"), "close with a flow pointer" followed by the format clause, then the steps.

- One step stays a sentence.
- Several steps are declared a **chain** — rendered in order — or a **choice** — rendering the step whose condition holds — then listed one bullet per step.

`/ca-review`'s two closings stay sentences: `LOOP.md` for its sixty-line budget, `SKILL.md` because its first step names no skill.

Each step names its target by this repo's bare name, adds `(user-invoked)` when the target is a user-invoked skill — a mark for the agent, which hands that invocation to the user instead of making a Skill call the harness rejects, and never prints it — and carries what decides it: the condition, the argument rule or the session hint, where there is one.
A step taken in a fresh session gives its command whole, the spec or ticket by its full path or reference.
The session picks a choice's step itself, with a deputy engaged as without one.

## The format clause

> (the message's final paragraph, a blockquote in full italics opening `Next:` — or `Next steps:` over one bullet per pointer — each pointer naming its skill the way this skill was itself invoked, same prefix and namespace, its `(user-invoked)` mark left out, and ending in a one-clause rationale after an em dash)

## The compact hint

A closing whose first rendered step naming a skill can be `/ca-review` carries this line after its steps:

> Where the first rendered step that names a skill is `/ca-review`, precede the blockquote with a paragraph of its own recommending that the user compact the conversation first.

## The closing's deputy step

Every closing carries this line after its steps and its compact hint:

> Where this session engaged a deputy through `/ca-deputy`, in deciding mode, and has not dismissed it, each rendered step that names a skill is then taken: one marked `(user-invoked)` by notifying the user where the harness has a tool for it and waiting for them to type it, any other by invoking it, notifying nobody.

## The routing clause

A gate that puts a decision to the user — a numbered round, a write gate, a verdict, a parked route — carries this sentence right after the line that puts it to the user:

> Where this session engaged a deputy through `/ca-deputy` and has not dismissed it, what is put to the user here goes to the deputy instead, as [ROUNDS.md](../ca-deputy/ROUNDS.md) says, and the deputy's reply is printed verbatim under a one-line header before anything acts on it; otherwise it goes to the user as written.

## What a closing message looks like

One step, from a skill invoked as `/ca-compound`:

> _Next: `/ca-commit` — lands these writes with the rest of the diff._

A chain with a hint due, from a skill invoked as `/cantrips:ca-diagnosing-bugs`:

Compact the conversation before the gate.

> _Next steps:_
>
> - _`/cantrips:ca-review medium` — hunts bugs in the fix before the commit._
> - _`/cantrips:ca-commit` — once the gate stands._
