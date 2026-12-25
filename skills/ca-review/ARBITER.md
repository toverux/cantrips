# The arbiter

The run's guard against over-engineering: one independent sub-agent that rules whether each finding is worth fixing here, where a verifier rules only whether it is true.
Its ruling binds.
These rules govern every run that applies fixes — `--fix` and `--loop` — at every level: dispatched at `low`, `medium` and `high`, and run by the session itself in a run invoked at `inline`, under At `inline` below.

## Dispatch

Dispatch `cantrips:arbiter` at the first gate call that kept a finding, once every verdict is in, a `high` sweep's included, its message carrying the scope block, the fetched spec where there is one, with the loop config's annotate-spec line quoted, and the round's message.
Where the harness loads no plugin agent definitions, read [`arbiter.md`](../../agents/arbiter.md), skip its frontmatter, paste its body into a general-purpose dispatch run in the background, and apply the model its frontmatter names where the dispatch primitive exposes a selector.
It is one agent for the whole run: keep what the dispatch returned to address it by, send each further round under `--loop` as a follow-up message to that same agent, and close it when the run ends, where the harness has a close step.

## At `inline`

The session is the arbiter: before applying any finding its inline pass found, it rules on every one under the arbiter's brief — the body of [`arbiter.md`](../../agents/arbiter.md), past its frontmatter, its write-nothing clause excepted, since the session also applies the fixes — taking under `--loop` the drift data a round's message would carry from what the run holds, and writing from it the trajectory, the recertify request and its own findings.
It hands `report` the `arbiter` object a dispatched arbiter's reply would fill, its `rulings` under indices of the session's own numbering, and Acting on what comes back and The arbiter's own findings govern them.
Once the run is hands off, it rules the `worth` items too, recording each through `answers`.
The author ruling on its own diff is a bias `inline` accepts.

## Each round's message

One message per gate call, its rulings awaited before `report`:

- The findings kept, merged and ranked, indexed, each with its verdict and evidence.
- Under `--loop`, the drift data — the target's size when the run began and now, and the lines each round's fixes added and removed — and the previous round's outcomes, one line per finding, naming it by both the index it was ruled under and its `F` ID, each labelled.
- Once the run is hands off, the parked `worth` items `answers` has not yet recorded, each with its options and the recommended one marked, for a `choices` entry each; where the script's `next:` line asks, they go in a message of their own.

A gate call that kept nothing sends no message: the next one with a finding carries the drift data of every round since.

## Acting on what comes back

- A ruling stands once given: where the run holds evidence against its reason, name the finding and the evidence above the pasted block, for the user to overrule.
- A `decline` is dispositioned `skipped` with the opinion as its reason, whatever the finding's category or verdict, and is never put to the user.
  Where it leaves the work to a ticket that does not already hold it, annotate that ticket before `report` (the annotate-ticket verb) and name it above the pasted block.
- A `fix` goes on through the gate as it would have; its opinion travels to whoever writes the fix, as advice that fix may depart from.
- Each `choices` entry is recorded through `answers` as the user's answer would be: `queue` for an option that fixes, `skip` with the arbiter's reason otherwise.
- A `worth` item the response, or a failed dispatch, left without a choice takes its recommended option as its choice.
- A finding left unruled by the arbiter's response, or by a dispatch that failed, is a `fix`, and the report names the findings or rounds that ran unjudged.
- The report carries how many findings the arbiter declined and, under `--loop`, every round's `trajectory`.

## The arbiter's own findings

One of the arbiter's `findings` skips Verify and joins the queue; its edit is applied, recorded and re-reviewed like any other fix.
