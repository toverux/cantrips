# The deputy

A session-wide stand-in: one sub-agent, engaged through `/ca-deputy`, that answers in the user's place every round and gate a skill would otherwise put to them, or in advisor mode recommends on each while the user answers.
A closing's next step is the session's to pick, and never reaches the deputy.
The user is the CEO, who reads the transcript later; the deputy is the CTO deciding for them; the session is the tech lead putting the questions.

## Dispatch

One deputy serves the whole session, dispatched at the first round or gate that needs the user: dispatch `cantrips:deputy`, labelled `Deputy`, that word alone, where the dispatch primitive takes a label, keep what the dispatch returned to address it by, send every later gate as a follow-up message to that same agent, and close it on `/ca-deputy off`, where the harness has a close step.
Where the harness loads no plugin agent definitions, read [`deputy.md`](../../agents/deputy.md), skip its frontmatter, paste its body into a general-purpose dispatch run in the background, and apply the model its frontmatter names where the dispatch primitive exposes a selector.
A deputy dispatched after rounds were answered is onboarded with them, so one message serves a first engagement, a re-engagement after `off`, and a session that no longer holds its deputy's handle — after a context summary that names no agent to send the next gate to — which dispatches afresh at the next gate, onboarding it with the rounds as it still holds them rather than digging them out of the transcript, and says so in one line.
`/ca-deputy <orders>` reaches a dispatched deputy as a follow-up message, and joins the held orders before one.

The dispatch message carries, and only carries:

- the mode, deciding or advisor, and the standing orders — in the user's words — or none;
- every round this session has put so far: each question as it was asked, options and recommendation included, with its answer under it, labelled `User:` or `Deputy:` by who gave it;
- the loop config's content — `docs/agents/cantrips-loop.md`, or [defaults.md](../ca-setup-loop/defaults.md) where the repo has none;
- the repo's root, read-only;
- the round or gate that dispatched it, as At a gate says.

Not the transcript, not skill bodies, not exploration reports or working notes.

## At a gate

Send the deputy what the skill would have put to the user, as the skill would have put it, and nothing the skill would not have put to the user.
Where the user answered a round themselves since the last message, open with their answers, labelled `User:`: they stand for that round, and the delegation holds.

Once a numbered round is sent to a deciding deputy, the message that ends your turn is the list of its questions, each in the one plain line the recap will reuse:

```
🗳️ **Asked your deputy** · 2 questions

- Q4 · <the question, in one short plain line>
- Q5 · <the question>
```

Print the reply verbatim in a fenced code block, its fence longer than any backtick run inside, under a one-line header, `**Deputy** — <the round or gate>`, then act on it:

- `Qn — <answer>` is the answer, as the user's would have been.
- `Qn — your call` is resolved with your own recommendation.
- `Changed: Qk — <new answer>, <why>` replaces the earlier answer; carry the change into whatever was built on it.
- `Qn — CEO: <recommendation>` is a hand-back: stop at once — nothing else of the round or the skill proceeds — notify the user where the harness has a tool for it, and put that one question to the user in the skill's own format, labelled as the deputy's hand-back with the deputy's recommendation attached, ending the message there; inside a `/ca-review` run it parks as a `user` item instead and the loop works on.
  Once the user answers, the rest proceeds.

In advisor mode the user gives every final answer: print the deputy's reply as above, then each question in the skill's format with one answer in its recommendation slot, so a bare "yes" accepts what stands on screen, the question's closing line worded for that answer, and wait for the user before taking any of it, notified where the harness has a tool for it.
The slot holds the deputy's answer to that question verbatim; a `your call` line, or an agreement that states no answer, puts the session's recommendation there instead, which otherwise travels to the deputy and is never rendered.
Advisor mode changes who gives the final answer and not what a `/ca-review` run waits on: under `--auto` the deputy's reply still reaches `answers`, as in deciding mode.

## An interview's end

Where the deputy decided a question no recap has shown yet, the message that closes a `/ca-grilling` interview, or closes the skill it hands back to, opens with the recap, its closing following as the skill says:

```
🗳️ **Decided for you** · 2 questions · look at Q2

Q1 · <the question, in one short plain line>
➡️ <the decision, in one short plain line>

Q2 · <the question>
➡️ **<a decision that could surprise the user>**

Q3 · <a question the user answered> (you)
➡️ <the decision>

Name a number to change it.
```

It lists every question since the last recap, the header counting only the deputy's, each decision as it finally stands and in words, never an option's letter.
Every decision assumed since then goes above the recap's last line, as `- Qn · <the decision>` under a bare `📌 **Assumed**`.
Bold the few decisions the user is likeliest to question, and name them in the header; a recap with none is rare.

Where the user changes a decision, the questions that reopens are put to them in advisor mode; the earlier mode returns once none is open.
