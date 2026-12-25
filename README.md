# cantrips art

The sources of the pictures the cantrips README shows, and the tools that render and check them.
This branch holds nothing else, and shares no history with `main`.

Check it out beside the main tree, where `.scratch/` is git-ignored:

```sh
git worktree add .scratch/art art
```

## Render the pictures

```sh
node .scratch/art/render.mjs docs/art            # all of them
node .scratch/art/render.mjs docs/art loop       # one, by name
```

- `diagrams/*.html` each render to `<name>-light.png` and `<name>-dark.png`, which the README pairs
  in a `<picture>`. `diagrams/theme.css` holds the two palettes.
- `terminals/*.html` each render to one `<name>.png`: a reply as a terminal draws it, dark on both
  themes. `terminals/term.css` holds the look. The text of `report.html` is what
  `skills/ca-review/scripts/findings.ts` printed over a `low --auto` run on sample findings; the others
  follow the format their skill states. When a skill changes a format, change its example here.

Every page is cropped to its `.art` element and rendered at twice the size the README displays it.
Shrink the PNGs with `oxipng -o 4 --strip safe` where it is installed. Commit the HTML here and the
PNGs on `main`.

## Check a page as GitHub shows it

```sh
node .scratch/art/page.mjs README.md /tmp/page            # desktop, light
node .scratch/art/page.mjs README.md /tmp/page --dark
node .scratch/art/page.mjs README.md /tmp/page --mobile
```

It writes screen-sized slices, `01.png` onwards, to read back or to hand to a reviewer. GitHub's own
API renders the Markdown, so it needs `gh` logged in.

## What it needs

- `node` 22.18 or later, and nothing from npm.
- Google Chrome, or another Chromium named by `CHROME`.
- The fonts Inter (or Adwaita Sans) and Fira Code, and an emoji font.
- `gh`, for `page.mjs` only.
