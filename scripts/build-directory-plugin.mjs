// Builds plugins/codalio-blueprint/, the folder submitted to Anthropic's plugin
// directory. The directory reads the whole submitted folder and accepts only
// Markdown, text, JSON, YAML and images from organizations that aren't
// Verified, so the repo root (scripts, the pane's code, AGENTS.md) can't be
// submitted. Skills stay in skills/ at the root, where Gemini CLI, Antigravity
// and the Agent Plugins format look for them; this script copies them here.
//
// Generated: .claude-plugin/plugin.json and icon.png, LICENSE, skills/.
// Hand-written: README.md, which the directory shows on the listing.
//
//   node scripts/build-directory-plugin.mjs           write it
//   node scripts/build-directory-plugin.mjs --check   fail if it is out of date
//                                                     or holds a refused file
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { dirname, join, relative, extname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = 'plugins/codalio-blueprint'
const HAND_WRITTEN = new Set(['README.md'])
const TEXT = new Set(['.md', '.json'])
const IMAGES = new Set(['.png'])
// The directory's limit on everything but images, together.
const MAX_TEXT_BYTES = 500 * 1024

const walk = dir => readdirSync(join(repo, dir), { withFileTypes: true }).flatMap(e => {
  const p = join(dir, e.name)
  return e.isDirectory() ? walk(p) : [p.split('\\').join('/')]
})

// Line endings normalised, so a Windows checkout builds the same bytes as CI.
const load = p => IMAGES.has(extname(p))
  ? readFileSync(join(repo, p))
  : Buffer.from(readFileSync(join(repo, p), 'utf8').replace(/\r\n/g, '\n'))

// path inside OUT -> source path at the repo root
const sources = new Map([
  ['.claude-plugin/plugin.json', '.claude-plugin/plugin.json'],
  ['.claude-plugin/icon.png', '.claude-plugin/icon.png'],
  ['LICENSE', 'LICENSE'],
  ...walk('skills').map(p => [p, p]),
])

const problems = []

// What the directory refuses from an organization that isn't Verified.
let textBytes = 0
for (const [target, source] of sources) {
  const ext = extname(target)
  const bytes = load(source)
  if (target !== 'LICENSE' && !TEXT.has(ext) && !IMAGES.has(ext)) {
    problems.push(`${source}: only Markdown, JSON and PNG files can go in the directory plugin; move scripts out of skills/`)
  }
  if (!IMAGES.has(ext)) {
    textBytes += bytes.length
    if (bytes.subarray(0, 2).toString() === '#!') problems.push(`${source}: starts with #!, which the directory refuses`)
  }
  if (/^(claude|claude\.local|agents)\.md$/i.test(basename(target))) {
    problems.push(`${source}: the directory refuses files named ${basename(target)}`)
  }
}
if (textBytes > MAX_TEXT_BYTES) {
  problems.push(`${OUT}: ${Math.round(textBytes / 1024)} KiB of non-image files; the directory allows ${MAX_TEXT_BYTES / 1024} KiB`)
}
if (!existsSync(join(repo, OUT, 'README.md'))) problems.push(`${OUT}/README.md: missing; it is written by hand`)

if (process.argv.includes('--check')) {
  const present = existsSync(join(repo, OUT)) ? walk(OUT).map(p => relative(OUT, p).split('\\').join('/')) : []
  for (const p of present) {
    if (!sources.has(p) && !HAND_WRITTEN.has(p)) problems.push(`${OUT}/${p}: not generated from the repo root; remove it`)
  }
  for (const [target, source] of sources) {
    const out = join(repo, OUT, target)
    if (!existsSync(out) || !load(join(OUT, target)).equals(load(source))) {
      problems.push(`${OUT}/${target}: out of date with ${source}`)
    }
  }
  if (problems.length) {
    for (const p of problems) console.error(p)
    console.error(`Run: node scripts/build-directory-plugin.mjs`)
    process.exit(1)
  }
  console.log(`OK: ${OUT} is up to date and holds only files the directory accepts`)
} else {
  if (problems.length) {
    for (const p of problems) console.error(p)
    process.exit(1)
  }
  for (const p of existsSync(join(repo, OUT)) ? walk(OUT) : []) {
    if (!HAND_WRITTEN.has(relative(OUT, p).split('\\').join('/'))) rmSync(join(repo, p))
  }
  for (const [target, source] of sources) {
    const out = join(repo, OUT, target)
    mkdirSync(dirname(out), { recursive: true })
    writeFileSync(out, load(source))
  }
  // Drop folders left empty by a skill or file that was removed.
  const prune = dir => {
    for (const e of readdirSync(dir, { withFileTypes: true })) if (e.isDirectory()) prune(join(dir, e.name))
    if (dir !== join(repo, OUT) && readdirSync(dir).length === 0) rmSync(dir, { recursive: true })
  }
  prune(join(repo, OUT))
  console.log(`Wrote ${OUT} (${sources.size} files)`)
}
