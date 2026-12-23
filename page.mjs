#!/usr/bin/env node
// Render a Markdown file the way github.com shows it, and cut the page into screen-sized PNG
// slices: the check that a README reads well before it is pushed. GitHub's own API renders the
// Markdown (through gh), github-markdown-css styles it, and relative images load from the file's
// folder. Mermaid blocks stay code: the API does not draw them.
//
// usage: page.mjs <file.md> <out dir> [--dark] [--mobile]

import { execFileSync } from 'node:child_process'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { launch } from './lib/chrome.mjs'

const flags = process.argv.slice(2).filter((arg) => arg.startsWith('--'))
const [file, out] = process.argv.slice(2).filter((arg) => !arg.startsWith('--'))
if (!file || !out) {
  console.error('usage: page.mjs <file.md> <out dir> [--dark] [--mobile]')
  process.exit(2)
}
const dark = flags.includes('--dark')
const mobile = flags.includes('--mobile')

const cache = join(import.meta.dirname, '.cache')
const sheet = join(cache, 'github-markdown.css')
await mkdir(cache, { recursive: true })
const css = await readFile(sheet, 'utf8').catch(async () => {
  const response = await fetch('https://cdn.jsdelivr.net/npm/github-markdown-css@5/github-markdown.css')
  if (!response.ok) throw new Error(`fetching github-markdown-css: ${response.status}`)
  const text = await response.text()
  await writeFile(sheet, text)
  return text
})

// The API renders a file as a README is rendered, but for two things github.com adds: its script
// picks a <picture>'s themed source, which the link the API wraps the <img> in defeats here, and an
// alert stays a plain blockquote.
const body = execFileSync(
  'gh',
  ['api', 'markdown', '-F', `text=@${resolve(file)}`],
  { encoding: 'utf8', maxBuffer: 1 << 26 },
)
  .replace(/(<picture>[^]*?)<a [^>]*>(<img [^>]*>)<\/a>/g, '$1$2')
  .replace(
    /<blockquote>\s*<p>\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*([^]*?)<\/blockquote>/g,
    (_, kind, rest) =>
      `<div class="markdown-alert markdown-alert-${kind.toLowerCase()}">` +
      `<p class="markdown-alert-title">${kind[0]}${kind.slice(1).toLowerCase()}</p><p>${rest}</div>`,
  )

// The README box of a repository's home page: 32px of padding inside a bordered box, 16px on a
// phone, where it fills the width.
const html = `<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<base href="${pathToFileURL(dirname(resolve(file))).href}/">
<style>
${css}
body { margin: 0; background: ${dark ? '#0d1117' : '#ffffff'}; }
.box { box-sizing: border-box; margin: 24px auto; width: 912px; padding: 32px;
  border: 1px solid ${dark ? '#3d444d' : '#d1d9e0'}; border-radius: 6px; }
@media (max-width: 600px) { .box { margin: 0; width: 100%; padding: 16px; border: 0; } }
</style>
<article class="markdown-body box">${body}</article>`

await rm(out, { recursive: true, force: true })
await mkdir(out, { recursive: true })
const source = join(out, 'page.html')
await writeFile(source, html)

const viewport = mobile ? { width: 390, height: 844, scale: 2 } : { width: 1280, height: 1000, scale: 1 }
const chrome = await launch()
const page = await chrome.open(pathToFileURL(resolve(source)).href, { ...viewport, dark, mobile })
const height = await page.evaluate('document.documentElement.scrollHeight')
for (let y = 0, index = 1; y < height; y += viewport.height, index++) {
  const slice = { x: 0, y, width: viewport.width, height: Math.min(viewport.height, height - y) }
  await writeFile(join(out, `${String(index).padStart(2, '0')}.png`), await page.shot(slice))
}
await chrome.close()
await rm(source)
console.log(`${out}: ${Math.ceil(height / viewport.height)} slices of a ${height}px page`)
