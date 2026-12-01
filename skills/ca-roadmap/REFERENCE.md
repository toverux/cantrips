# Roadmap items on GitHub

## An item

One issue per item: a title stating the item in a few words, a body of plain prose saying what is wanted and why, copied as written.
Labels:

- `roadmap` on every item, which the script adds itself;
- triage, both optional: one `priority: high|medium|low` and one `cost: trivial|cheap|moderate|large`; an item with neither is untriaged;
- `in flight` while a published spec delivers the item;
- the repo's own labels, listed on the config's `- Labels:` line.

## A hit

A hit is a comment on the item, when the item is met again, which the script's `hit` writes:

```
Hit <N> · <YYYY-MM-DD>
<One line of evidence.>
Session: <the session's transcript identifier>
```

## In `/ca-compound`'s round

The round drains this repo's inbox as a bare [`/ca-roadmap`](SKILL.md) does, and from each other repo's checkout `claim`s the candidates this session parked there, as far as it still knows them.
Its proposals follow the knowledge candidates in `/ca-compound`'s list, continuing their numbering, and the closing line goes under the list.
They are judged on the roadmap bar in place of `/ca-compound`'s: a gap that no existing item, ticket or commit already holds.

## Delivery

A spec lists every item its feature delivers on one `Roadmap items:` line, and each ticket the items it delivers on its own: `#N` on the config's tracker, `owner/repo#N` on any other.

- Publishing the spec: run the script's `in-flight <feature folder>`.
- `/ca-commit`: adds `Fixes #N` for the items of each ticket it resolved, as its Step 2 says.

## Plain `gh`

Check a text for secrets and email addresses before writing it, since only the script checks for you.
Every command takes `--repo <the config's tracker>`.

- Read an item: `gh issue view <N>`, and its hits with a separate `--comments` run.
- Re-triage: `gh issue edit <N> --add-label "priority: high" --remove-label "priority: low"`.
- Close: `gh issue close <N> --reason completed`, or `--reason "not planned"`.
