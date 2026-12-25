---
name: ca-commit
description: Scan the session for compound-worthy learnings, then commit the working tree with a repo-appropriate, value-communicating message.
disable-model-invocation: true
version: 2.1.1
source: EveryInc/compound-engineering-plugin@3.42.0 (ce-commit)
---

Close the loop: harvest the session's learnings first, then create well-crafted git commits from the working tree — learning writes included, so the tree is clean when the loop ends.

## Step 1: Scan for compound candidates

Scan the whole session for candidate learnings: root causes uncovered, gotchas hit, approaches that failed, conventions or preferences decided along the way — plus anything `/ca-review` flagged as compound material.

Judge each against compound's quality bar — _would it change a future agent's behavior in a different session, and is it non-obvious and stable?_
Session-specific trivia dies here.

Where the work **completes** a feature — its last ticket resolved, or its whole spec built where it has no tickets — fetch its spec (the fetch-spec verb) and read its decisions and dated comments for candidates too: closing the feature deletes them.
The loop config translates the storage verbs: it is `docs/agents/cantrips-loop.md`, and when that doc is absent the plugin defaults ([defaults.md](../ca-setup-loop/defaults.md)) govern.

- Any candidate might clear the bar → invoke `/ca-compound` with the candidates; it routes each to a destination and gates every write.
  Once the approved writes land, present their diff and wait for the user's verdict on the wording — approve, edit, or drop each document — since the destination gate cleared a one-line proposal, not the prose itself.
  Where this session engaged a deputy through `/ca-deputy` and has not dismissed it, what is put to the user here goes to the deputy instead, as [ROUNDS.md](../ca-deputy/ROUNDS.md) says, and the deputy's reply is printed verbatim under a one-line header before anything acts on it; otherwise it goes to the user as written.
  Writes that survive ride into the commits below.
- None → say so in one line and move on.

## Step 2: Gather context

Gather context with each command as its **own** shell tool call (program + args only). Do **not** join with `;`, `&&`, `||`, pipes, `$(...)`, or redirects — that syntax fails under Windows PowerShell. A non-zero exit is a normal state to interpret, not a failure to suppress.

- `git status` — working-tree state.
  Clean tree → report there is nothing to commit and stop.
- `git diff HEAD` — the uncommitted changes.
- `git branch --show-current` — empty output means detached HEAD.
- `git log --oneline -10` — recent commit style.
- `git rev-parse --abbrev-ref origin/HEAD` — the default branch (strip the `origin/` prefix).
  If unset, fall back to `main`.
- `Roadmap items:` on a ticket the commit resolved, or on the spec where the work completes the feature — add `Fixes #N` to the message for each item listed there that no unresolved ticket of the feature lists too, as `owner/repo#N` where the commit's repo is not the item's tracker, which `docs/agents/cantrips-loop.md` names.

Treat this as a snapshot. Re-read branch and staged set immediately before committing if anything may have changed.

## Step 3: Choose the branch

**Detached HEAD → cut a feature branch before committing, and do not ask** — even where the user asked only for a commit, since a commit reachable from nothing is lost as soon as HEAD moves.
On the default branch, follow the repo's workflow instead: where the documented conventions or recent history show feature branches (or the user asked for one), branch off it before committing.
Where the history shows commits landing directly on it (trunk-based), commit where you are.
On any other branch, commit where you are unless the user asked for a new one.

Whenever this step cuts a branch: derive the name from the change content, `git checkout -b <branch-name>`, then confirm with `git branch --show-current`.

## Step 4: Determine the message convention

In priority order:

1. **Documented repo conventions** already in context (AGENTS.md, CLAUDE.md, or similar).
2. **Recent commit history** — if the last 10 commits show a clear pattern (conventional commits, ticket prefixes, emoji prefixes), match it.
3. **Default: conventional commits** — `type(scope): description`, type one of `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `perf`, `ci`, `style`, `build`.
   Where `fix:` and `feat:` both fit, prefer `fix:` — a change that remedies broken or missing behavior is a fix even when implemented by adding code; reserve `feat:` for capabilities the user could not previously accomplish.

Message discipline, whatever the convention:

- **Subject**: the whole line at most 100 characters, imperative mood, focused on _why_ the change has value, not what changed.
  A documented limit alone replaces the number.
  Where the claim will not fit, cut it to the value and let the body carry the rest.
- **Body**: for non-trivial changes, a blank line then the problem the change solves and why this approach — a few short paragraphs at most.
  The body records _why_ the code is now this way; the diff already shows _how_, and the process — attempts, dead ends, how the change was verified — dies with the session.
  Write it plain and self-contained: direct declarative sentences a stranger can skim years later, each claim one that stays true about the code; non-obvious trade-offs and costs qualify, the story of the work does not.
  Omit for obvious single-purpose changes.
- **Credit**: When the commit carries someone else's work that will not otherwise land under their name (ported from their branch or PR, or applied from their patch), end the message with a `Co-authored-by: Name <email>` trailer for each person that work credits: its commit authors and anyone their `Co-authored-by` trailers name. Copy each identity exactly from those commits or the patch. Never guess an email: when none is recorded, name them in the message body instead.
- **Formatting details** (wrapping, trailers, sign-offs) follow the repo's documented rules and the user's own global instructions; where neither says anything, keep the message plain prose.

## Step 5: Group, stage, and commit

Scan the changed files for naturally distinct concerns; if they clearly group into separate logical changes, commit each group — Step 1's learning writes usually form their own `docs`-type commit.
Keep it lightweight: group at the file level only (no hunk splitting), split only when the separation is obvious, and stay at two or three commits at most.

For each group, stage specific files by name, never `git add -A` or `git add .` — that keeps sensitive files (.env, credentials) and unrelated changes out.
Stage and commit as two calls per commit group, the full message — subject line, blank line, optional body — on stdin:

```bash
git add file1 file2 file3
```

```bash
git commit -F - -- file1 file2 file3 <<'CA_COMMIT_MESSAGE_END'
type(scope): subject line

Optional body.
CA_COMMIT_MESSAGE_END
```

The quoted delimiter keeps the message literal, `$` and backticks included.

Under PowerShell:

```powershell
$OutputEncoding = [Console]::InputEncoding = [Text.UTF8Encoding]::new()
@'
<message>
'@ | git commit -F - -- file1 file2 file3
```

The trailing path list on `git commit` is required: a bare `git commit` takes the whole index, so anything already staged before this run (work the user staged and did not name) would ride into the commit. Naming the paths commits exactly the group and leaves other index entries alone.

During a merge or rebase, git refuses a partial commit: drop the trailing path list, and — the bare commit taking the whole index — check nothing unrelated sits staged before running it.
The path list also commits the named files' working-tree content, not the staged copy, so commit right after the `git add` above, before anything else touches those files.

## Step 6: Report where the work stands

Verify with `git status`, then close with this report:

```
📦 **Committed** · <feature> · 3 of 5 tickets resolved

- `<hash>` <subject line>
- Left uncommitted: `<file>`, `<file>`
```

The feature is its folder's name, and the count its resolved tickets over all it has: "all 5 tickets resolved" once none is left, "spec delivered" where it has none.
A commit that delivered no part of a feature heads its report `📦 **Committed**` alone.
"Left uncommitted" prints only where files remain.

Under it goes the one of these that holds, and no commentary anywhere:

- **The feature has work left** → a flow pointer (the message's final paragraph, a blockquote in full italics opening `Next:` — or `Next steps:` over one bullet per pointer — each pointer naming its skill the way this skill was itself invoked, same prefix and namespace, and ending in a one-clause rationale after an em dash) reading "`/ca-implement <the next ticket>` (user-invoked) — in a fresh session, <why this one>": the lowest-numbered unresolved ticket that no unresolved one blocks, by its full path or reference.
  Where this session engaged a deputy through `/ca-deputy` and has not dismissed it, a choice is put to the deputy as [ROUNDS.md](../ca-deputy/ROUNDS.md) says and rendered as the one step it chose, any other closing is rendered as written, and each rendered step that names a skill is then taken: one marked `(user-invoked)` by notifying the user where the harness has a tool for it and waiting for them to type it, any other by invoking it, notifying nobody.
- **The work completes the feature** → the question of closing it, below.
- **Neither** → "The next unit of work deserves a fresh session."

### Closing the feature

The loop config says what closing takes.
Ask before any of it, on another branch than the default one too:

```
❓ **Close the feature?**
This takes `in flight` off #72 and deletes `.scratch/<feature>/`, its spec and tickets included. Git cannot bring them back.

➡️ Yes.
```

Where this session engaged a deputy through `/ca-deputy` and has not dismissed it, what is put to the user here goes to the deputy instead, as [ROUNDS.md](../ca-deputy/ROUNDS.md) says, and the deputy's reply is printed verbatim under a one-line header before anything acts on it; otherwise it goes to the user as written.

The second line names what closing does in this repo and nothing else.
Its last sentence prints only where nothing else holds the files; for a mirrored feature it reads "Its issues keep the spec and tickets."
The answer is a bare "Yes.", or "No, not yet: <the reason>" where the session knows of something that still needs the folder, such as a review to come or a criterion nobody has seen work.

On a yes, close it as the config says and print `✅ **Feature closed** · <feature>`, then "The next unit of work deserves a fresh session."; where a step fails, report that instead and keep the folder.
On a no, print "Kept: `<folder>`. Ask me to close the feature once you are done with it."
