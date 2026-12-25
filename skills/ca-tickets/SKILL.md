---
name: ca-tickets
description: Break a spec, plan, or the current conversation into tracer-bullet tickets, each declaring its blocking edges.
disable-model-invocation: true
version: 2.1.0
source: mattpocock/skills@1.3.2 (to-tickets)
---

# Tickets

Break a plan, spec, or conversation into a set of **tickets**: tracer-bullet vertical slices, each declaring the tickets that **block** it.

## Process

### 1. Gather context

Work from whatever is already in the conversation context. If the user names a spec, fetch it in full — the fetch-spec verb.
The loop config translates the storage verbs: it is `docs/agents/cantrips-loop.md`, and when that doc is absent the plugin defaults ([defaults.md](../ca-setup-loop/defaults.md)) govern.

### 2. Explore the codebase (optional)

If you have not already explored the codebase, do so to understand the current state of the code. Ticket titles and descriptions should use the project's domain vocabulary.

Look for opportunities to prefactor the code to make the implementation easier. "Make the change easy, then make the easy change."

### 3. Draft vertical slices

Break the work into **tracer bullet** tickets.

<vertical-slice-rules>

- Each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests): vertical, NOT a horizontal slice of one layer
- A completed slice is demoable or verifiable on its own
- Keep the work whole by default, as one ticket.
  Each ticket is one `/ca-implement` run, and costs the user another session to drive: a build, a review and a commit.
  Split off only a part that repays it: the user would want it landed even if the rest slipped, its result decides whether or how the rest is built, or a bug in it would do lasting damage and the rest of the diff is large enough to hide it.
- Any prefactoring should be done first

</vertical-slice-rules>

Give each ticket its **blocking edges**: the other tickets that must complete before it can start. A ticket with no blockers can start immediately.

**Wide refactors are the exception to vertical slicing.** A **wide refactor** is one mechanical change (rename a column, retype a shared symbol) whose **blast radius** fans across the whole codebase, so a single edit breaks thousands of call sites at once and no vertical slice can land green. Don't force it into a tracer bullet; sequence it as **expand–contract**. First expand: add the new form beside the old so nothing breaks. Then migrate the call sites over in batches sized by blast radius (per package, per directory), each batch its own ticket blocked by the expand, keeping CI green batch to batch because the old form still exists. Finally contract: delete the old form once no caller remains, in a ticket blocked by every migrate batch. When even the batches can't stay green alone, keep the sequence but let them share an integration branch that all block a final integrate-and-verify ticket; green is promised only there.

### 4. Quiz the user

Present the proposed breakdown in this format, its `⛔` line only where a ticket has blockers.
The `✂️` line goes above any `⛔` line, and only on a ticket split off: the one that holds the rest of the work has none, and neither do a wide refactor's tickets.
A lone ticket has neither line, and comes after one sentence that opens the message, saying why no part repays a split:

```
🎟️ **T1** - **<title>**
<the end-to-end behaviour this ticket makes work, in one sentence>
✂️ Split so that: <what the split buys, in one clause>

🎟️ **T2** - **<title>**
<the end-to-end behaviour this ticket makes work, in one sentence>
⛔ Blocked by: 1
```

Ask the user:

- Does the granularity feel right? (too coarse / too fine)
- Are the blocking edges correct: does each ticket only depend on tickets that genuinely gate it?
- Should any tickets be merged or split further?

Iterate until the user approves the breakdown.
Where this session engaged a deputy through `/ca-deputy` and has not dismissed it, what is put to the user here goes to the deputy instead, as [ROUNDS.md](../ca-deputy/ROUNDS.md) says, and the deputy's reply is printed verbatim under a one-line header before anything acts on it; otherwise it goes to the user as written.

### 5. Publish the tickets

Publish the tickets — the publish-tickets verb, translated by the loop config from step 1 — in dependency order (blockers first).
Use the template below — one ticket per artifact, never a single combined one.
Blocking edges ride the backend's native dependency links where it has them (e.g. tracker issue links); otherwise each ticket's "Blocked by" line carries them as prose.
That line names only the tickets that gate this one, since the loop panel and `/ca-storage` read every ticket number before a `**Blocks:**` label on it as a blocker; a ticket this one gates follows that label on the same line.
Do NOT close or modify the parent spec.

<ticket-template>

# <NN>: <Ticket title>

**What to build:** the end-to-end behaviour this ticket makes work, from the user's perspective, not a layer-by-layer implementation list.

**Blocked by:** the numbers/titles of the tickets that gate this one, or "None (can start immediately)".

- [ ] Acceptance criterion 1
- [ ] Acceptance criterion 2

</ticket-template>

Avoid specific file paths or code snippets in tickets: they go stale fast. Exception: if a prototype produced a snippet that encodes a decision more precisely than prose can (state machine, reducer, schema, type shape), inline it and note briefly that it came from a prototype. Trim to the decision-rich parts, not a working demo, just the important bits.

Tickets published → close with a flow pointer (the message's final paragraph, a blockquote in full italics opening `Next:` — or `Next steps:` over one bullet per pointer — each pointer naming its skill the way this skill was itself invoked, same prefix and namespace, its `(user-invoked)` mark left out, and ending in a one-clause rationale after an em dash): `/ca-implement <ticket>` (user-invoked) — in a fresh session, as each ticket after it: the lowest-numbered ticket on the **frontier**, any ticket whose blockers are all done, by its full path or reference.
Where this session engaged a deputy through `/ca-deputy`, in deciding mode, and has not dismissed it, each rendered step that names a skill is then taken: one marked `(user-invoked)` by notifying the user where the harness has a tool for it and waiting for them to type it, any other by invoking it, notifying nobody.
