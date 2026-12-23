#!/usr/bin/env node
// Render the art to PNGs at twice the size the README displays them, each cropped to its page's
// `.art` element: every diagrams/*.html to <out>/<name>-light.png and <name>-dark.png, and every
// terminals/*.html, which carries its own dark background, to <out>/<name>.png.
//
// usage: render.mjs <out dir> [name…]

import { mkdir, readdir, writeFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { launch } from './lib/chrome.mjs'

const [out, ...only] = process.argv.slice(2)
if (!out) {
  console.error('usage: render.mjs <out dir> [name…]')
  process.exit(2)
}

const here = import.meta.dirname
const pages = async (folder) =>
  (await readdir(join(here, folder)))
    .filter((file) => file.endsWith('.html'))
    .map((file) => basename(file, '.html'))
    .filter((name) => only.length === 0 || only.includes(name))
    .map((name) => ({ name, url: pathToFileURL(join(here, folder, `${name}.html`)).href }))

await mkdir(out, { recursive: true })
const chrome = await launch()
const shoot = async ({ name, url }, dark, suffix) => {
  const page = await chrome.open(url, { width: 900, scale: 2, dark })
  const clip = await page.evaluate(`(() => {
    const { x, y, width, height } = document.querySelector('.art').getBoundingClientRect()
    return { x, y, width, height }
  })()`)
  const file = resolve(out, `${name}${suffix}.png`)
  await writeFile(file, await page.shot(clip))
  await page.close()
  console.log(`${file}  ${clip.width}×${clip.height} @2x`)
}
for (const diagram of await pages('diagrams')) {
  await shoot(diagram, false, '-light')
  await shoot(diagram, true, '-dark')
}
for (const terminal of await pages('terminals')) await shoot(terminal, true, '')
await chrome.close()
