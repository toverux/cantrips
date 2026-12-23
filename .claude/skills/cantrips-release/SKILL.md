---
name: cantrips-release
description: Merge the open release PR, wait for the release, then write its GitHub notes and publish them on your go.
argument-hint: '[release tag ...]'
disable-model-invocation: true
version: 1.1.0
---

# Release

The arguments are zero or more release tags.
Given tags, run `git fetch --tags`, cover exactly those releases, and skip to "Write the notes".

## Merge and wait

1. Fetch, then wait for the release-please run of `main`'s latest pushed commit to finish.
2. If a release PR is open:
   - Stop if that run failed or `main` has unpushed commits.
   - Squash-merge it with `--delete-branch`, without asking.
     It carries no checks.
3. Whoever merged the release PR, wait for the release-please run of its merge commit.
   If it fails, find out why and finish the release with the user before the notes.
4. `git fetch --tags`, then `git pull --rebase`.
   If the pull can't run, say so and go on.
5. Cover, oldest first, every release whose body lacks the "Full commits list" fold and whose `created_at` is the same as or later than that of the newest release that has it.
   If there is none, say there is nothing to release and stop.

## Write the notes

For each release, read the full message of every commit from the previous tag to its own, and the diff where a message doesn't say what users notice.

**Title:** `<tag>: <short title>`, naming the one or two changes that matter most.

**Body:**

```md
<notes>

**Full Changelog**: https://github.com/toverux/cantrips/compare/<previous tag>...<tag>

<details>
<summary>Full commits list</summary>

<release-please's own notes>

</details>
```

**Notes:** write for developers who run cantrips' skills in their own projects, who want to know which skills behave differently after the upgrade and what they must do about it.

- "User experience" section: each change in how a skill behaves or what it shows, the one that matters most first.
  Each bullet opens on a bold sentence naming the skill and what it now does, then says in two or three sentences what happened before and what the user sees or does now.
- "Fixes" section: every other change, one plain sentence each.
- Leave out a section with nothing in it.
  A release with one fix is a sentence or two, with no section.
- Write every skill name with its slash, in the title too: `/ca-commit`.
- Breaking changes come before everything else, each with what users must do.
  One that needs a migration gets a "Breaking changes" section, with the room it takes, instead of a bullet.
- Say what users notice or must do, and skip the details behind it.
- Leave out CI, dependency, docs, fork-tracking (`FORKS.md`) and internal changes that users don't notice.
  When nothing is left, the notes are "Maintenance release."
- Plain words and facts, no hype: never "major", "enhanced", "powerful", "seamless", "more effective".
- No author credits, no commit hashes.

**Fold:** every release gets it.
Keep an existing fold as it is and replace only what stands above it.
Otherwise fill it with the release's body if that is still release-please's own, or else with the version's section of `CHANGELOG.md` at that tag.

## Show, then edit

Print one code fence per covered release, holding its title and full body.
Edit nothing on GitHub until the user says go; after a correction, show the result and wait again.
On the go, edit the title and body of every covered release.
