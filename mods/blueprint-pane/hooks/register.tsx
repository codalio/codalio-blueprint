import { atom, read, update } from 'claude-code'
import type { Register, RenderChildren } from 'claude-code'

import type { Commit, Doc, FoundersApp, Progress, Ui, View } from '../types'
import { DEMO_DOCS, DEMO_PREFIX, DEMO_PROGRESS } from './demo'
import { FOUNDERS_APP_HTML } from './founders-app'

const PANE = 'blueprint-pane'
const TITLE = 'Blueprint'
// For people who don't use Claude Code: the planning skills in the Claude and Gemini chat apps.
const CHAT_GUIDE = 'https://github.com/codalio/codalio-blueprint/blob/main/docs/blueprint-web.md'

// Blueprint for Founders: the planning flow as a web app. The pane publishes a
// private copy into the person's own Claude account through Claude's artifacts
// service, which Claude Code reaches as this MCP server.
const ARTIFACTS = 'claude-artifacts'
const APP_TITLE = 'Blueprint for Founders'
const APP_STORE_KEY = 'foundersApp'
// What the app's page asks of Claude: answers from Claude, file downloads, speech to text.
const APP_CAPABILITIES = { sample: {}, downloads: {}, dictation: {} }
/** A short fingerprint of the app page, so the pane can tell when a newer one ships. */
const APP_BUILD = (() => {
  let h = 0x811c9dc5
  for (let i = 0; i < FOUNDERS_APP_HTML.length; i++) h = Math.imul(h ^ FOUNDERS_APP_HTML.charCodeAt(i), 0x01000193)
  return (h >>> 0).toString(16)
})()
const NO_APP: FoundersApp = { busy: false }

type ToolResult = { content: { type: string; text?: string }[]; isError: boolean }
/** The text of an MCP result, and the named fields it reports ("slug", "version", ...). */
function readResult(r: ToolResult): { text: string; field: (name: string) => string | undefined } {
  const text = r.content.map(b => b.text ?? '').join('\n')
  const field = (name: string) => (text.match(new RegExp(`"${name}"\\s*:\\s*"([^"]+)"`)) || [])[1]
  return { text, field }
}
/** Arguments that say who an artifact is already shared with, as the service asks on a republish. */
function sharedArgs(read: string | undefined, title: string | undefined): Record<string, string> {
  if (!read || read === 'owner') return {}
  return read === 'public' && title ? { shared_live: read, artifact_title: title } : { shared_live: read }
}

const PLAIN = ' Explain the result in plain words for someone who is not a developer.'
const CLICK = ' Ask each question with the AskUserQuestion tool so I can click an answer.'

// Codalio's colors, from codalio.com's design tokens (src/index.css and
// tailwind.config.js). Text sits in the person's own theme color; Codalio's
// colors fill boxes and borders, with white or near-white text on the fills,
// so every button and callout reads clearly in a light or a dark theme.
const C = {
  purple: '#9146FF', // primary-purple: borders and the current step
  purpleDeep: '#7a3be0', // primary-hover: fills behind white text (5.9:1)
  yellow: '#FFCC00', // secondary-accent: the "Next" marker, under charcoal text
  charcoal: '#1e1e1e', // --cd-charcoal-dark
  white: '#ffffff',
  track: '#e5e7eb', // --border (light): the empty part of a progress bar
}

// The loop, in the order Blueprint presents it.
const STEP_SKILLS = ['prd-builder', 'mvp-checklist', 'gtm-plan']
const REVIEW_SKILLS = ['secure-coding', 'efficient-coding', 'test-planning', 'regression-analysis']
const QUALITY_SKILLS = ['code-quality']
const REVIEW = new Set(REVIEW_SKILLS)

/** The tabs: view, hotkey, name. */
const TABS: readonly (readonly [View, string, string])[] = [
  ['home', 'h', 'Home'], ['plan', 'p', 'Plan'], ['check', 's', 'Security Audit'], ['measure', 'q', 'Code Quality'], ['docs', 'd', 'Documents'],
]
const TAB_NAME: Partial<Record<View, string>> = Object.fromEntries(TABS.map(([v, , name]) => [v, name]))

/** Each skill in plain words: its button, what it does, what the pane says while it runs, and the prompt that runs it. */
const SKILLS: Record<string, { label: string; what: string; doing: string; prompt: string }> = {
  'prd-builder': { label: 'Write my PRD', what: 'turn an idea into a product plan', doing: 'writing your PRD', prompt: 'Use the codalio-blueprint prd-builder skill to write a PRD for this idea: ' },
  'mvp-checklist': { label: 'Scope your V1', what: 'what ships first, what waits, what is cut', doing: 'scoping your V1', prompt: 'Use the codalio-blueprint mvp-checklist skill on my PRD to decide what goes in version 1.' + CLICK },
  'gtm-plan': { label: 'Plan your launch', what: 'who to reach, where, pricing and launch steps', doing: 'planning your launch', prompt: 'Use the codalio-blueprint gtm-plan skill on my PRD to plan the launch.' + CLICK },
  'doc-generation': { label: 'Turn my PRD into a task list', what: 'Break the plan into tasks a developer can pick up.', doing: 'turning your PRD into tasks', prompt: 'Use the codalio-blueprint doc-generation skill to turn my PRD into a backlog.' },
  'arch-evaluation': { label: 'Check my code against my PRD', what: 'Does the code built so far fit the plan?', doing: 'checking your code against your PRD', prompt: "Use the codalio-blueprint arch-evaluation skill to check this codebase's architecture against the requirements in my PRD." + PLAIN },
  'code-to-prd': { label: 'Write a PRD from my existing code', what: 'Already have an app? Describe what it does today.', doing: 'writing a PRD from your code', prompt: 'Use the codalio-blueprint code-to-prd skill to write a PRD from this codebase.' },
  'secure-coding': { label: 'Data leaks and break-ins', what: "Can someone see or change data that isn't theirs?", doing: 'checking for data leaks and break-ins', prompt: '' },
  'efficient-coding': { label: 'Slowdowns', what: 'What gets slow when many people use it at once?', doing: 'checking for slowdowns', prompt: '' },
  'test-planning': { label: 'Missing tests', what: 'Which tests should exist before you ship?', doing: 'planning your tests', prompt: '' },
  'regression-analysis': { label: 'What could break', what: 'Features that worked before and might stop.', doing: 'checking what could break', prompt: '' },
  'code-quality': { label: 'Score my code', what: 'a score out of 10 against public benchmarks', doing: 'scoring your code', prompt: 'Use the codalio-blueprint code-quality skill to score this codebase.' + PLAIN },
  'productivity-metrics': { label: 'Team delivery report', what: 'How quickly changes get reviewed and released, from your git history.', doing: 'writing your team delivery report', prompt: 'Use the codalio-blueprint productivity-metrics skill: how is our delivery going?' + PLAIN },
}
const ALL = new Set(Object.keys(SKILLS))

/** The three Plan steps, each with the folder its document lands in. */
const STEPS = [
  { skill: 'prd-builder', folder: 'prd', doc: 'PRD', title: 'Describe your idea and get a PRD', what: 'A PRD is a short product plan: who it is for, what it does and why. Claude asks a few quick questions you answer by clicking.' },
  { skill: 'mvp-checklist', folder: 'mvp', doc: 'V1 scope', title: 'Decide what goes in version 1', what: 'Pick the few features your first version (V1) needs, and what can wait. Uses your PRD.' },
  { skill: 'gtm-plan', folder: 'gtm', doc: 'launch plan', title: 'Plan how you will launch', what: 'Who to reach first, where to find them, what to charge, and the launch steps. Uses your PRD.' },
]

/** Where the skills save their documents, and what to call each kind. */
const KINDS: Record<string, string> = {
  prd: 'PRD', mvp: 'V1 scope', gtm: 'Launch & go-to-market plan', 'mvp-progress': 'MVP progress',
  'arch-eval': 'Code vs. plan check', security: 'Security audit', performance: 'Slowdown check', 'test-plan': 'Test plan',
  regression: 'What could break', 'code-quality': 'Code quality report', productivity: 'Team delivery report',
  backlog: 'Task list', api: 'API sketch', onboarding: 'Onboarding guide',
}
/** The plan documents, shown first in Documents, with the Plan step that writes each. */
const PLAN_DOCS = [
  { folder: 'prd', name: 'PRD (product plan)', step: 1 },
  { folder: 'mvp', name: 'V1 scope', step: 2 },
  { folder: 'gtm', name: 'Launch & go-to-market plan', step: 3 },
]

/** What the Security Audit can look at. */
const SCOPES: { value: Ui['scope']; label: string; help: string }[] = [
  { value: 'latest', label: 'Latest commit', help: 'Your most recent saved change (commit), plus anything changed since that is not committed yet.' },
  { value: 'commit', label: 'Choose a commit', help: 'One earlier change, picked from the list below.' },
  { value: 'project', label: 'Entire codebase', help: 'Every file in this project. Takes longer.' },
]

// Not a skill: Claude compares the V1 scope with the code and saves the count, which the Code Quality tab reads back.
// How a quality score out of 10 reads in words, best first.
const GRADES = [
  { from: 8.5, name: 'great', note: 'Great: your code is easy to change safely. Keep it that way.' },
  { from: 7, name: 'good', note: 'Good: most of your code is easy to change. The report lists a few spots to tidy.' },
  { from: 5, name: 'fair', note: 'Fair: some parts are hard to change without breaking things. The report says which to fix first.' },
  { from: 0, name: 'needs work', note: 'Needs work: changes are likely to break things. Fix the top items in the report before adding features.' },
]
const MVP_LINE = /MVP progress:\s*(\d+)\s*of\s*(\d+)/i
const MVP_PROGRESS_PROMPT = 'Check how much of my first version (MVP) is built. Read my latest V1 scope in docs/mvp/ and list every feature in its "Now (v1 scope)" section. For each one, look at this codebase and decide whether it is done (works end to end), partly done, or not started; count only done features as done. Save the result to docs/mvp-progress/YYYY-MM-DD-mvp-progress.md with today\'s date. Its first line after the title must read exactly "MVP progress: X of Y planned features done (Z%)". Then list each feature with its status and, for anything not done, what is left, in plain words for someone who is not a developer.'

const EMPTY: Progress = { status: {}, editedSinceReview: false, hasEdited: false }
const HOME: Ui = { view: 'home', scope: 'latest', checks: [...REVIEW_SKILLS], open: [] }
// Change a tag when its value changes shape: it declines what an older version stored.
const progress = atom({ plugin: 'blueprint-pane', key: 'progress' } as const, EMPTY, { shape: 'progress-1' })
const ui = atom({ plugin: 'blueprint-pane', key: 'ui' } as const, HOME, { shape: 'ui-2' })
const docs = atom({ plugin: 'blueprint-pane', key: 'docs' } as const, [] as Doc[], { shape: 'docs-1' })
const app = atom({ plugin: 'blueprint-pane', key: 'app' } as const, NO_APP, { shape: 'app-1' })
const commits = atom({ plugin: 'blueprint-pane', key: 'commits' } as const, [] as Commit[], { shape: 'commits-1' })

/** "codalio-blueprint:prd-builder" -> "prd-builder"; undefined if it isn't a Blueprint skill. */
function blueprintSkill(name: string): string | undefined {
  const bare = name.includes(':') ? name.slice(name.indexOf(':') + 1) : name
  return ALL.has(bare) ? bare : undefined
}

const isDone = (p: Progress, s: string) => p.status[s] === 'done'
const isDocs = (path: string) => /(^|\/)docs\//.test(path)
const mark = (p: Progress, s: string) => (p.status[s] === 'done' ? '✓' : p.status[s] === 'running' ? '●' : '○')
/** Whether a document sits in docs/<folder>/ (demo paths start "demo:docs/"). */
const inFolder = (doc: Doc, folder: string) => doc.path.includes(`docs/${folder}/`) && /(^|[/:])docs\//.test(doc.path)
/** The newest document in docs/<folder>/; the list is kept newest first. */
const latestIn = (d: Doc[], folder: string) => d.find(x => inFolder(x, folder))

/** "2026-12-05-pawpal-prd" -> "Pawpal"; empty when the file name holds only its kind. */
function docTitle(doc: Doc): string {
  const bare = doc.name
    .replace(/^\d{4}-\d{2}-\d{2}-?/, '')
    .replace(/(^|-)(prd|mvp-checklist|mvp|gtm-plan|gtm|launch|security-review|safety|quality|code-quality-assessment|productivity-report|test-plan|mvp-progress|arch-eval|backlog)$/, '')
  return bare.split('-').filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
}
/** "3 days ago", from a file time. */
function ago(ms: number): string {
  const min = Math.round((Date.now() - ms) / 60_000)
  if (min < 1) return 'just now'
  if (min < 60) return `${min} min ago`
  const hours = Math.round(min / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.round(hours / 24)
  if (days === 1) return 'yesterday'
  if (days < 30) return `${days} days ago`
  return `on ${new Date(ms).toISOString().slice(0, 10)}`
}
/** A bar of `width` cells, `part` of `whole` filled. */
/** Cuts a line to `max` characters, ending in "…" when cut. */
const short = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text)

const bar = (part: number, whole: number, width = 10) => {
  const filled = whole > 0 ? Math.max(0, Math.min(width, Math.round((part / whole) * width))) : 0
  return ['█'.repeat(filled), '░'.repeat(width - filled)] as const
}

/** A code edit: remembers it, and whether it came after a finished review. */
function markEdited(old: Progress): Progress {
  const reviewed = [...REVIEW].some(s => isDone(old, s))
  return { ...old, hasEdited: true, editedSinceReview: old.editedSinceReview || reviewed }
}

/** The prompt that runs the security audit, in plain words. */
function auditPrompt(u: Ui, commit?: Commit): string {
  const what = u.scope === 'project' ? 'the entire codebase (this whole project)'
    : u.scope === 'commit' && commit ? `the changes made in commit ${commit.hash} ("${commit.subject}")`
    : 'the changes in my latest commit, plus any changes since it that are not committed yet'
  const skills = REVIEW_SKILLS.filter(s => u.checks.includes(s))
  return `Run a security audit of ${what} with these codalio-blueprint skills: ${skills.join(', ')}. Run each one as a separate subagent at the same time. Then give me one short report in plain words for someone who is not a developer. For each problem, say what could break or who could be put at risk, how serious it is (High, Medium or Low), and what to fix first. Put the High ones first. If nothing serious turned up, say so plainly.`
}

/** The project's last 15 commits, newest first; none if git can't say. */
async function loadCommits(run: (argv: readonly string[]) => Promise<{ exitCode: number; stdout: string }>): Promise<Commit[]> {
  const out = await run(['git', 'log', '-15', '--format=%h%x1f%cr%x1f%s']).catch(() => undefined)
  if (!out || out.exitCode !== 0) return []
  return out.stdout.split('\n').filter(Boolean).map(line => {
    const [hash = '', when = '', subject = ''] = line.split('\x1f')
    return { hash, when, subject }
  }).filter(c => c.hash)
}

/** One suggestion for what to do next, from what has run so far. */
function nextStep(p: Progress, d: Doc[]): { text: string; skill: string; view?: View } {
  const hasPrd = isDone(p, 'prd-builder') || !!latestIn(d, 'prd')
  if (!hasPrd && !p.hasEdited) return { text: 'Start with your idea. Blueprint turns it into a short product plan (PRD).', skill: 'prd-builder', view: 'plan' }
  if (hasPrd && !isDone(p, 'mvp-checklist') && !p.hasEdited) return { text: 'You have a PRD. Next, decide what goes in version 1.', skill: 'mvp-checklist' }
  if (p.hasEdited && !isDone(p, 'secure-coding')) return { text: 'Your code changed. Run a security audit before you share it.', skill: 'secure-coding', view: 'check' }
  if (p.editedSinceReview && !isDone(p, 'regression-analysis')) return { text: 'Code changed after the last audit. See what it could break.', skill: 'regression-analysis', view: 'check' }
  if (isDone(p, 'secure-coding') && !isDone(p, 'test-planning')) return { text: 'Decide which tests you need before you ship.', skill: 'test-planning', view: 'check' }
  if (p.hasEdited && !isDone(p, 'code-quality')) return { text: 'Score your code to see how it holds up.', skill: 'code-quality' }
  if (hasPrd && !isDone(p, 'gtm-plan')) return { text: 'Plan how you will launch.', skill: 'gtm-plan' }
  return { text: 'All caught up. Start your next feature with a new PRD.', skill: 'prd-builder', view: 'plan' }
}

const AREAS = [
  { name: 'Plan', skills: STEP_SKILLS },
  { name: 'Security Audit', skills: REVIEW_SKILLS },
  { name: 'Code Quality', skills: QUALITY_SKILLS },
]
function statusLine(p: Progress): string {
  const part = (g: { name: string; skills: string[] }) => {
    const done = g.skills.filter(s => isDone(p, s)).length
    return `${g.name} ${done === 0 ? '–' : done === g.skills.length ? '✓' : `${done}/${g.skills.length}`}`
  }
  return `Blueprint · ${AREAS.map(part).join(' · ')}`
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'blueprint', description: 'Open Blueprint: plan your idea, run a security audit, check code quality, read your documents', argumentHint: '[demo | demo off]' })
    $.ui.status(statusLine(await read($, progress)))
    // The documents Blueprint wrote in this project, newest first.
    const found: Doc[] = []
    if (await $.fs.exists('docs').catch(() => false)) {
      for (const dir of await $.fs.list('docs').catch(() => [])) {
        if (dir.kind !== 'dir') continue
        for (const f of await $.fs.list(`docs/${dir.name}`).catch(() => [])) {
          if (f.kind === 'file' && f.name.endsWith('.md')) {
            found.push({ path: `docs/${dir.name}/${f.name}`, kind: KINDS[dir.name] ?? dir.name, name: f.name.replace(/\.md$/, ''), mtimeMs: f.mtimeMs })
          }
        }
      }
    }
    found.sort((a, b) => b.mtimeMs - a.mtimeMs)
    await update($, docs, () => found.slice(0, 30))
    const recent = await loadCommits(argv => $.process.run(argv))
    await update($, commits, () => recent)
    // The person's own Blueprint for Founders app, kept across sessions.
    const saved = (await $.store.get(APP_STORE_KEY).catch(() => undefined)) as Partial<FoundersApp> | undefined
    if (saved && typeof saved.url === 'string' && typeof saved.slug === 'string') {
      await update($, app, () => ({ url: saved.url, slug: saved.slug, build: typeof saved.build === 'string' ? saved.build : undefined, busy: false }))
    }
    return next(e)
  })

  on('command.run', { command: 'blueprint' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()
    if (arg === 'demo' || arg === 'demo off') {
      const load = arg === 'demo'
      const p = await update($, progress, () => (load ? DEMO_PROGRESS : EMPTY))
      await update($, docs, old => [...(load ? DEMO_DOCS : []), ...old.filter(d => !d.path.startsWith(DEMO_PREFIX))])
      await update($, ui, () => HOME)
      $.ui.status(statusLine(p))
      await $.ui.open({ id: PANE, title: TITLE, focus: true })
      return { text: load ? 'Blueprint demo data loaded (a made-up project, PawPal). Nothing was written to your project. /blueprint demo off clears it.' : 'Blueprint demo data cleared.' }
    }
    await $.ui.open({ id: PANE, title: TITLE, focus: true })
    return { text: 'Blueprint opened. Click a button, or press a letter; Esc returns to the prompt.' }
  })

  // A Blueprint skill starts: mark it running and open the pane.
  on('tool.call', { tool: 'Skill' }, async ($, e, next) => {
    const skill = blueprintSkill(e.skill)
    if (skill) {
      const p = await update($, progress, old => ({ ...old, status: { ...old.status, [skill]: 'running' as const } }))
      $.ui.status(statusLine(p))
      $.ui.toast(`Blueprint is ${SKILLS[skill]?.doing ?? `running ${skill}`}`)
      void $.ui.open({ id: PANE, title: TITLE })
    }
    return next(e)
  })

  // Code changes feed the next-step hint; documents the skills write feed the shelf.
  on('tool.call', { tool: 'Edit' }, async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny === undefined && !ran.isError && !isDocs(e.file_path)) await update($, progress, markEdited)
    return ran
  })
  on('tool.call', { tool: 'Write' }, async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny === undefined && !ran.isError) {
      const m = e.file_path.match(/(?:^|\/)(docs\/([^/]+)\/([^/]+)\.md)$/)
      if (m) {
        const doc: Doc = { path: m[1]!, kind: KINDS[m[2]!] ?? m[2]!, name: m[3]!, mtimeMs: Date.now() }
        await update($, docs, list => [doc, ...list.filter(x => x.path !== doc.path)].slice(0, 30))
      } else if (!isDocs(e.file_path)) await update($, progress, markEdited)
    }
    return ran
  })

  // The main turn ends: every running skill has finished.
  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      const p = await update($, progress, old => {
        const status = { ...old.status }
        const finished = Object.keys(status).filter(s => status[s] === 'running')
        for (const s of finished) status[s] = 'done'
        const reviewed = finished.some(s => REVIEW.has(s))
        return { ...old, status, editedSinceReview: reviewed ? false : old.editedSinceReview }
      })
      $.ui.status(statusLine(p))
    }
    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Button, Input, Link, Markdown, Progress, Select, Text } = $.ui.resolve(e)
    try {
    const p = await read($, progress)
    const u = await read($, ui)
    const d = await read($, docs)
    const a = await read($, app)
    const cs = await read($, commits)
    const go = (view: View, extra: Partial<Ui> = {}) => update($, ui, old => ({ ...old, ...extra, view }))
    const refreshCommits = async () => {
      const recent = await loadCommits(argv => $.process.run(argv))
      await update($, commits, () => recent)
    }
    // A press that runs a skill: sent as the person's own request, since they pressed it.
    const run = (text: string, label: string) => $.prompt.submit({ text, consent: `Pressed "${label}" in the Blueprint pane` })
    const runSkill = (s: string) => run(SKILLS[s]!.prompt, SKILLS[s]!.label)
    const docText = async (doc?: Doc) => (doc ? doc.text ?? await $.fs.read(doc.path).catch(() => '') : '')
    const openDoc = (doc: Doc) => go('doc', { openDoc: doc.path })
    const step = nextStep(p, d)

    // Publish (or update) the person's own copy of Blueprint for Founders.
    const publishApp = async () => {
      if (a.busy) return
      await update($, app, old => ({ ...old, busy: true, error: undefined }))
      try {
        const conn = await $.mcp.connect(ARTIFACTS)
        if (!conn.isConnected) throw new Error(`Claude Code can't reach Claude's artifacts service here (${conn.message}). Sign in to Claude Code with your Claude account, then try again.`)
        const server = conn.server
        // An update republishes the same app, so its link stays the same.
        let existing: { slug: string; version: string; read?: string; title?: string } | undefined
        if (a.slug) {
          const got = await $.mcp.call(server, 'get_artifact', { slug: a.slug }).catch(() => undefined)
          const info = got && !got.isError ? readResult(got) : undefined
          const version = info?.field('version')
          if (info && version) existing = { slug: a.slug, version, read: info.field('read'), title: info.field('title') }
        }
        const shared = sharedArgs(existing?.read, existing?.title)
        const pub = await $.mcp.call(server, 'publish_version', existing
          ? { slug: existing.slug, base_version: existing.version, content: FOUNDERS_APP_HTML, ...shared }
          : { title: APP_TITLE, icon: 'checklist', content: FOUNDERS_APP_HTML })
        const out = readResult(pub)
        const slug = out.field('slug') ?? existing?.slug
        const version = out.field('version')
        const url = out.field('url')
        if (pub.isError || !slug || !version || !url) throw new Error(`Publishing the app didn't work: ${out.text.slice(0, 300)}`)
        const dec = await $.mcp.call(server, 'declare_capabilities', { slug, base_version: version, capabilities: APP_CAPABILITIES, ...shared })
        if (dec.isError) throw new Error(`The app was published but couldn't be given what it needs to run: ${readResult(dec).text.slice(0, 300)}`)
        const saved: FoundersApp = { url, slug, build: APP_BUILD, busy: false }
        // Kept across sessions; if saving fails, the link still works for this session.
        await $.store.set(APP_STORE_KEY, { url, slug, build: APP_BUILD }).catch(() => undefined)
        await update($, app, () => saved)
        $.ui.toast(existing ? 'Your Blueprint for Founders app is up to date.' : 'Your Blueprint for Founders app is ready. Open it from the pane.')
      } catch (err) {
        await update($, app, old => ({ ...old, busy: false, error: err instanceof Error ? err.message : String(err) }))
      }
    }

    // ---- Building blocks. On every surface a Button is drawn as a card: it
    // holds a Box that carries Codalio's colors, so a desktop draws our purple
    // button, not its own grey one inside a purple frame. A Claude Code too old
    // to draw a card falls back to the simple view at the end of this file.
    // Keys are shown only in the terminal, where they are the way to press.
    const T = e.surface === 'terminal'
    const hk = (k?: string) => (T ? k : undefined)
    /** A Button whose look is the Box inside it. */
    const press = (key: string, label: string, onPress: () => unknown, look: RenderChildren, opts: { hotkey?: string; autoFocus?: true } = {}) => (
      <Box key={`wrap:${key}`} alignItems="center">
        <Button key={key} plain label={label} hotkey={hk(opts.hotkey)} autoFocus={opts.autoFocus} onPress={onPress}>{look}</Button>
      </Box>
    )
    /** The main action of a section: white text on Codalio purple. */
    const primary = (key: string, label: string, onPress: () => unknown, opts: { hotkey?: string; autoFocus?: true } = {}) =>
      press(key, label, onPress, (
        <Box backgroundColor={C.purpleDeep} borderStyle={T ? undefined : 'round'} borderColor={C.purpleDeep} paddingX="md" paddingY="xs">
          <Text color={C.white} weight="semibold">{label}</Text>
        </Box>
      ), opts)
    /** Any other action: a purple outline. */
    const secondary = (key: string, label: string, onPress: () => unknown, hotkey?: string) =>
      press(key, label, onPress, (
        <Box borderStyle="round" borderColor={C.purple} paddingX="md">
          <Text weight="semibold">{label}</Text>
        </Box>
      ), { hotkey })
    /** A quiet text action: purple words, no frame. */
    const textLink = (key: string, label: string, onPress: () => unknown, hotkey?: string) =>
      press(key, label, onPress, <Box><Text color={C.purple} weight="semibold">{label}</Text></Box>, { hotkey })
    /** A card. `accent` gives it the purple border; others stay quiet. */
    const card = (key: string, content: RenderChildren, accent = false) => (
      <Box key={`card:${key}`} flexDirection="column" borderStyle="round" borderColor={accent ? C.purple : undefined} borderDimColor={accent ? undefined : true} paddingX="md" paddingY="sm" gap="md">
        {content}
      </Box>
    )
    /** A small purple label over a group: NEXT STEP, YOUR PLAN. */
    const eyebrow = (text: string) => <Text size="caption" weight="semibold" color={C.purple}>{text.toUpperCase()}</Text>
    /** A colored tag. */
    const pill = (text: string, fill: string, ink: string) => (
      <Box backgroundColor={fill} borderStyle={T ? undefined : 'round'} borderColor={fill} paddingX={1}><Text size="caption" weight="semibold" color={ink}>{text}</Text></Box>
    )
    /** A tab's title and the one line that says what it is for. */
    const heading = (title: string, about: string) => (
      <Box flexDirection="column" gap="xs">
        <Text size="title" weight="semibold">{title}</Text>
        <Text dimColor>{about}</Text>
      </Box>
    )
    /** A progress bar in Codalio purple. */
    const meter = (label: string, part: number, whole: number, note: string) => (
      <Progress label={label} value={part} max={Math.max(whole, 1)} valueText={note} color={C.purple} />
    )
    /** A plain progress bar: purple fill on a light grey track, the figure at its right. */
    const bar2 = (key: string, part: number, whole: number, figure: string) => {
      const done = Math.max(0, Math.min(part, whole))
      return (
        <Box key={`bar:${key}`} gap="md" alignItems="center">
          <Box flexGrow={1}>
            {done > 0 ? <Box flexGrow={done} backgroundColor={C.purple}><Text size="caption"> </Text></Box> : null}
            {whole - done > 0 ? <Box flexGrow={whole - done} backgroundColor={C.track}><Text size="caption"> </Text></Box> : null}
          </Box>
          <Text weight="semibold">{figure}</Text>
        </Box>
      )
    }
    /** Not started, working on it, or done. */
    const state = (done: boolean, running: boolean) => (running
      ? <Text color="warning" weight="semibold">● Working on it…</Text>
      : done ? <Text color="success" weight="semibold">✓ Done</Text> : <Text dimColor>○ Not started</Text>)
    /** Left and right ends of one line. */
    const line = (key: string, left: RenderChildren, right: RenderChildren) => (
      <Box key={`line:${key}`} justifyContent="space-between" alignItems="center" gap="md" flexWrap="wrap">
        <Box gap="sm" alignItems="center">{left}</Box>
        <Box gap="sm" alignItems="center">{right}</Box>
      </Box>
    )
    /** A section that opens on a press, for detail most people can skip. */
    const expander = (id: string, label: string, content: RenderChildren) => {
      const open = u.open.includes(id)
      return (
        <Box key={`more:${id}`} flexDirection="column" gap="sm">
          {press(`toggle:${id}`, label, () => update($, ui, old => ({ ...old, open: open ? old.open.filter(x => x !== id) : [...old.open, id] })), (
            <Box gap="xs">
              <Text color={C.purple} weight="semibold">{open ? '▾' : '▸'}</Text>
              <Text weight="semibold">{label}</Text>
            </Box>
          ))}
          {open ? <Box flexDirection="column" paddingLeft="md" gap="sm">{content}</Box> : null}
        </Box>
      )
    }
    /** A clickable row: a title, a line under it, and something on the right. */
    const row = (key: string, label: string, onPress: () => unknown, title: RenderChildren, under?: string, right?: RenderChildren) => (
      <Box key={`row:${key}`} flexDirection="column">
        <Button key={key} plain label={label} onPress={onPress}>
          <Box justifyContent="space-between" gap="md" paddingY="xs">
            <Box flexDirection="column" flexShrink={1}>
              {title}
              {under ? <Text size="footnote" dimColor>{under}</Text> : null}
            </Box>
            {right ?? <Text color={C.purple}>›</Text>}
          </Box>
        </Button>
      </Box>
    )
    /** A skill as a row: what it is called, what it does. */
    const skillRow = (s: string) => row(`run:${s}`, SKILLS[s]!.label, () => runSkill(s),
      <Text weight="semibold" color={p.status[s] === 'running' ? 'warning' : undefined}>{SKILLS[s]!.label}</Text>,
      SKILLS[s]!.what, isDone(p, s) ? <Text color="success">✓</Text> : undefined)
    /** A document as a row: what it is and its name, then when it changed. */
    const docRow = (doc: Doc, label = doc.kind) => row(`doc:${doc.path}`, label, () => openDoc(doc),
      <Text weight="semibold">{label}</Text>, docTitle(doc) || undefined,
      <Text size="footnote" dimColor>{`Updated ${ago(doc.mtimeMs)}`}</Text>)

    const nav = (
      <Box flexDirection="column" gap="md">
        <Box gap="sm" alignItems="center">
          <Text color={C.purple} weight="bold">◆</Text>
          <Text size="heading" weight="semibold">Blueprint</Text>
          <Text size="footnote" dimColor>by Codalio</Text>
        </Box>
        <Box gap="xs" flexWrap="wrap" alignItems="center" borderStyle="round" borderDimColor paddingX="xs" alignSelf="flex-start">
          {TABS.map(([v, k, name]) => {
            const here = u.view === v || (v === 'docs' && u.view === 'doc')
            const label = v === 'docs' && d.length ? `${name} (${d.length})` : name
            return (
              <Button key={`nav:${v}`} plain label={label} hotkey={hk(k)} onPress={async () => {
                await go(v)
                if (v === 'check') await refreshCommits()
              }}>
                <Box backgroundColor={here ? C.purpleDeep : undefined} borderStyle={here && !T ? 'round' : undefined} borderColor={here ? C.purpleDeep : undefined} paddingX="md" paddingY="xs">
                  <Text weight={here ? 'semibold' : 'medium'} color={here ? C.white : undefined} dimColor={here ? undefined : true}>{label}</Text>
                </Box>
              </Button>
            )
          })}
        </Box>
      </Box>
    )

    let body
    if (u.view === 'home') {
      const area = (v: View, about: string, skills: string[]) => {
        const done = skills.filter(s => isDone(p, s)).length
        return (
          <Box key={`area:${v}`} justifyContent="space-between" alignItems="center" gap="lg" flexWrap="wrap">
            <Button key={`card:${v}`} plain label={TAB_NAME[v]!} onPress={() => go(v)}>
              <Box flexDirection="column">
                <Box gap="xs"><Text weight="semibold">{TAB_NAME[v]!}</Text><Text color={C.purple}>›</Text></Box>
                <Text size="footnote" dimColor>{about}</Text>
              </Box>
            </Button>
            <Box width={30}>{meter(`${TAB_NAME[v]} progress`, done, skills.length, `${done} of ${skills.length}`)}</Box>
          </Box>
        )
      }
      body = (
        <Box flexDirection="column" gap="lg">
          {heading('Home', 'Plan your app, check it is safe, and see how far along it is.')}
          {card('next', [
            <Box key="next:head" flexDirection="column" gap="xs">
              {eyebrow('Next step')}
              <Text size="heading" weight="semibold">{step.text}</Text>
            </Box>,
            primary('next', step.view ? `Go to ${TAB_NAME[step.view]}` : SKILLS[step.skill]!.label, async () => {
              if (step.view) return go(step.view)
              return runSkill(step.skill)
            }, { hotkey: 'n', autoFocus: true }),
          ], true)}
          {card('progress', [
            eyebrow('Your progress'),
            area('plan', 'Idea → PRD → version 1 scope → launch plan', STEP_SKILLS),
            area('check', 'What could break or leak data, before you ship', REVIEW_SKILLS),
            area('measure', 'A quality score, and how much of version 1 is built', QUALITY_SKILLS),
          ])}
          {card('app', [
            eyebrow(APP_TITLE),
            <Text key="app:about">The Plan steps as a web app in your Claude account. Use it on claude.ai or your phone, and share it with your team.</Text>,
            a.url ? (
              <Box key="app:links" gap="md" flexWrap="wrap" alignItems="center">
                <Link href={a.url} label="Open my app" />
                {a.build !== APP_BUILD ? secondary('app:update', a.busy ? 'Updating…' : 'Update my app', publishApp) : null}
              </Box>
            ) : secondary('app:create', a.busy ? 'Creating your app…' : 'Create my app', publishApp),
            a.error ? (
              <Box key="app:error" borderStyle="round" borderColor="error" paddingX="md">
                <Text color="error">{a.error}</Text>
              </Box>
            ) : null,
          ])}
          <Box gap="xs" flexWrap="wrap">
            <Text size="footnote" dimColor>Not using Claude Code?</Text>
            <Link href={CHAT_GUIDE} label="Use Blueprint in the Claude or Gemini chat apps" />
          </Box>
        </Box>
      )
    } else if (u.view === 'plan') {
      const prd = latestIn(d, 'prd')
      const done = STEPS.map(s => isDone(p, s.skill) || !!latestIn(d, s.folder))
      const current = done.indexOf(false)
      const count = done.filter(Boolean).length
      body = (
        <Box flexDirection="column" gap="lg">
          {heading('Plan', 'Turn your idea into a product plan in three steps, in order. Start here, before you build.')}
          {meter('Plan progress', count, STEPS.length, `${count} of ${STEPS.length} steps done`)}
          {STEPS.map((s, i) => {
            const doc = latestIn(d, s.folder)
            const running = p.status[s.skill] === 'running'
            const here = i === current
            const lit = here || done[i]
            const action = here ? primary : secondary
            return card(`step:${i}`, [
              <Box key="head" justifyContent="space-between" alignItems="flex-start" gap="md">
                <Box flexDirection="column" gap="xs" flexShrink={1}>
                  <Box gap="sm" alignItems="center">
                    <Text size="caption" weight="semibold" color={lit ? C.purple : undefined} dimColor={lit ? undefined : true}>{`Step ${i + 1}`}</Text>
                    {here ? pill('Next', C.yellow, C.charcoal) : null}
                  </Box>
                  <Text size="heading" weight="semibold">{s.title}</Text>
                  <Text dimColor>{s.what}</Text>
                </Box>
                {state(done[i]!, running)}
              </Box>,
              i === 0 ? (
                <Box key="idea" flexDirection="column" gap="xs">
                  <Text weight="semibold">{done[0] ? 'Have another idea?' : 'Your idea'}</Text>
                  <Text size="footnote" dimColor>Who is it for, and what does it do? A few sentences is enough. Press Enter to send.</Text>
                  <Input key="idea" placeholder="An app that helps dog owners find a trusted walker nearby…" rows={4} submitLabel="Write my PRD" autoFocus={here ? true : undefined}
                    onSubmit={async value => {
                      const idea = value.trim()
                      if (idea.length < 12) return $.ui.toast('Tell Blueprint a little more about your idea first.')
                      await run(SKILLS['prd-builder']!.prompt + idea + '.' + CLICK, 'Write my PRD')
                    }} />
                </Box>
              ) : !prd && !done[i] ? <Text key="hint" size="footnote" dimColor>Works best once step 1 is done: it reads your PRD.</Text> : null,
              i > 0 || doc ? (
                <Box key="actions" gap="md" flexWrap="wrap" alignItems="center">
                  {i > 0 ? action(`run:${s.skill}`, done[i] ? `${SKILLS[s.skill]!.label} again` : SKILLS[s.skill]!.label, () => runSkill(s.skill)) : null}
                  {doc ? textLink(`open:${s.folder}`, `Open my ${s.doc} ›`, () => openDoc(doc)) : null}
                </Box>
              ) : null,
            ], here)
          })}
          {expander('plan-more', 'More planning tools', ['doc-generation', 'arch-evaluation', 'code-to-prd'].map(skillRow))}
        </Box>
      )
    } else if (u.view === 'check') {
      const scope = SCOPES.find(x => x.value === u.scope) ?? SCOPES[0]!
      const chosen = cs.find(c => c.hash === u.commit) ?? cs[0]
      const last = latestIn(d, 'security')
      const toggle = (s: string, k: string) => {
        const picked = u.checks.includes(s)
        return (
          <Box key={`pick:${s}`} flexDirection="column">
            <Button key={`chk:${s}`} plain label={SKILLS[s]!.label} hotkey={hk(k)} onPress={() => update($, ui, old => ({ ...old, checks: picked ? old.checks.filter(x => x !== s) : [...old.checks, s] }))}>
              <Box gap="sm">
                <Text color={picked ? C.purple : undefined} dimColor={picked ? undefined : true} weight="semibold">{picked ? '☑' : '☐'}</Text>
                <Box flexDirection="column" flexShrink={1}>
                  <Text weight="semibold">{SKILLS[s]!.label}</Text>
                  <Text size="footnote" dimColor>{SKILLS[s]!.what}</Text>
                </Box>
              </Box>
            </Button>
          </Box>
        )
      }
      body = (
        <Box flexDirection="column" gap="lg">
          {heading('Security Audit', 'Finds what could break or put your users and their data at risk. Run it before you share or release your code.')}
          {card('audit', [
            eyebrow('New audit'),
            <Box key="scope" flexDirection="column" gap="xs">
              <Select key="scope" label="What should the audit look at?" value={u.scope} options={SCOPES.map(({ value, label }) => ({ value, label }))}
                onSelect={async v => {
                  await update($, ui, (old): Ui => ({ ...old, scope: v === 'project' ? 'project' : v === 'commit' ? 'commit' : 'latest' }))
                  if (v === 'commit') await refreshCommits()
                }} />
              <Text size="footnote" dimColor>{scope.help}</Text>
            </Box>,
            u.scope === 'commit' ? (cs.length ? (
              <Select key="commit" label="Which commit?" value={chosen?.hash} options={cs.map(c => ({ value: c.hash, label: `${short(c.subject, 44)} · ${c.when}` }))}
                onSelect={v => update($, ui, old => ({ ...old, commit: v }))} />
            ) : <Text key="nocommits" color="warning">No commits found in this project yet. Pick "Latest commit" or "Entire codebase".</Text>) : null,
            expander('checks', `What to look for (${u.checks.length} of ${REVIEW_SKILLS.length} selected)`, REVIEW_SKILLS.map((s, i) => toggle(s, String(i + 1)))),
            <Box key="go" flexDirection="column" gap="sm">
              {primary('runchecks', 'Run security audit', async () => {
                if (!u.checks.length) return $.ui.toast('Pick at least one thing to look for.')
                if (u.scope === 'commit' && !chosen) return $.ui.toast('Pick a commit first, or choose "Latest commit".')
                await run(auditPrompt(u, chosen), 'Run security audit')
              }, { hotkey: 'r' })}
              <Text size="footnote" dimColor>You get one short report in plain words: what could go wrong, how serious it is (High, Medium or Low), and what to fix first.</Text>
            </Box>,
          ], true)}
          {last ? card('last', [eyebrow('Last report'), docRow(last, 'Security audit')]) : null}
          {expander('audit-tech', 'Technical details', (
            <Text size="footnote" dimColor>{`Runs these codalio-blueprint skills side by side, one subagent each: ${REVIEW_SKILLS.filter(s => u.checks.includes(s)).join(', ') || 'none picked'}. "Latest commit" reviews HEAD plus uncommitted changes; "Choose a commit" reviews that commit's diff.`}</Text>
          ))}
        </Box>
      )
    } else if (u.view === 'measure') {
      const scope = latestIn(d, 'mvp')
      const progressDoc = latestIn(d, 'mvp-progress')
      const qualityDoc = latestIn(d, 'code-quality')
      const mvp = (await docText(progressDoc)).match(MVP_LINE)
      const quality = await docText(qualityDoc)
      const score = (quality.match(/Overall:?\**\s*([\d.]+)\s*\/\s*10/i) || quality.match(/([\d.]+)\s*\/\s*10/) || [])[1]
      const builtDone = mvp ? Number(mvp[1]) : 0
      const planned = mvp ? Number(mvp[2]) : 0
      const pct = planned ? Math.round((builtDone / planned) * 100) : 0
      const scoring = p.status['code-quality'] === 'running'
      const grade = GRADES.find(g => Number(score ?? 0) >= g.from) ?? GRADES[GRADES.length - 1]!
      const half = (key: string, content: RenderChildren, accent = false) => (
        <Box key={`half:${key}`} flexGrow={1} minWidth={34} flexDirection="column">{card(key, content, accent)}</Box>
      )
      body = (
        <Box flexDirection="column" gap="lg">
          {heading('Code Quality', 'Scores your whole project and shows how much of your first version is built. Run it before a release, or once a week.')}
          <Box gap="xs" flexWrap="wrap">
            <Text size="footnote" weight="semibold" color={C.purple}>Whole project.</Text>
            <Text size="footnote" dimColor>Always looks at your entire codebase, not only recent changes.</Text>
          </Box>
          <Box gap="md" flexWrap="wrap">
            {half('mvp', [
              eyebrow('MVP progress'),
              mvp ? (
                <Box key="mvp" flexDirection="column" gap="sm">
                  <Text size="heading" weight="semibold">{`MVP progress: ${builtDone} of ${planned} planned features done (${pct}%)`}</Text>
                  {bar2('mvp', builtDone, planned, `${pct}%`)}
                  <Text size="footnote" dimColor>{planned - builtDone ? `${planned - builtDone} planned ${planned - builtDone === 1 ? 'feature' : 'features'} still to build.` : 'Every planned feature is built.'}</Text>
                  <Text size="footnote" dimColor>{`Updated ${ago(progressDoc!.mtimeMs)}`}</Text>
                </Box>
              ) : scope ? <Text key="mvp">Compares the features planned in your V1 scope with what your code does today.</Text>
                : <Text key="mvp">First decide what goes in version 1 (Plan, step 2). Then Blueprint can count what is built.</Text>,
              <Box key="mvp:actions" gap="sm" flexWrap="wrap" alignItems="center">
                {scope
                  ? (mvp ? secondary : primary)('mvp:check', mvp ? 'Check again' : 'Check MVP progress', () => run(MVP_PROGRESS_PROMPT, 'Check MVP progress'))
                  : secondary('mvp:plan', 'Go to Plan', () => go('plan'))}
                {progressDoc ? textLink('open:mvp-progress', 'See each feature ›', () => openDoc(progressDoc)) : null}
              </Box>,
            ], !mvp)}
            {half('quality', [
              eyebrow('Quality score'),
              score ? (
                <Box key="score" flexDirection="column" gap="sm">
                  <Text size="heading" weight="semibold">{`Quality score: ${score} out of 10 (${grade.name})`}</Text>
                  {bar2('score', Number(score), 10, `${score}/10`)}
                  <Text size="footnote" dimColor>{grade.note}</Text>
                  <Text size="footnote" dimColor>{`Updated ${ago(qualityDoc!.mtimeMs)}`}</Text>
                </Box>
              ) : <Text key="score" dimColor>No score yet.</Text>,
              <Text key="measures" size="footnote" dimColor>How easy your code is to read, change and test without breaking things, compared with similar projects.</Text>,
              <Box key="q:actions" gap="sm" flexWrap="wrap" alignItems="center">
                {(score ? secondary : primary)('run:code-quality', scoring ? 'Scoring…' : score ? 'Score again' : SKILLS['code-quality']!.label, () => runSkill('code-quality'))}
                {qualityDoc ? textLink('open:code-quality', 'Open full report ›', () => openDoc(qualityDoc)) : null}
              </Box>,
            ], !!mvp && !score)}
          </Box>
          {expander('quality-more', 'More reports', skillRow('productivity-metrics'))}
          {expander('quality-tech', 'Technical details', (
            <Text size="footnote" dimColor>The quality score comes from the codalio-blueprint code-quality skill, saved in docs/code-quality/. MVP progress: Claude compares the "Now (v1 scope)" list in docs/mvp/ with the code and saves the count in docs/mvp-progress/.</Text>
          ))}
        </Box>
      )
    } else if (u.view === 'docs') {
      const shown = new Set<string>()
      const planRows = PLAN_DOCS.map(pd => {
        const doc = latestIn(d, pd.folder)
        if (doc) { shown.add(doc.path); return docRow(doc, pd.name) }
        return (
          <Box key={`missing:${pd.folder}`} justifyContent="space-between" gap="md" paddingY="xs" flexWrap="wrap">
            <Text dimColor weight="semibold">{pd.name}</Text>
            <Text size="footnote" dimColor>{`Not created yet · Plan, step ${pd.step}`}</Text>
          </Box>
        )
      })
      const others = d.filter(x => !shown.has(x.path)).slice(0, 12)
      body = (
        <Box flexDirection="column" gap="lg">
          {heading('Documents', 'Every plan and report Blueprint wrote for this project, newest first. Open one to read it, or to get a plain-words summary.')}
          {card('plan-docs', [eyebrow('Your plan'), <Box key="rows" flexDirection="column" gap="xs">{planRows}</Box>])}
          {card('other-docs', [
            eyebrow('Reports and other documents'),
            <Box key="rows" flexDirection="column" gap="xs">
              {others.length ? others.map(doc => docRow(doc)) : <Text dimColor>None yet. Security audits and quality reports show up here.</Text>}
            </Box>,
          ])}
        </Box>
      )
    } else {
      const path = u.openDoc ?? ''
      const doc = d.find(x => x.path === path)
      const demo = doc?.text
      const text = demo ?? await $.fs.read(path).catch(() => '')
      body = (
        <Box flexDirection="column" gap="lg">
          {textLink('back', '‹ Back to Documents', () => go('docs'), 'b')}
          {doc ? card('doc-head', [
            <Box key="head" flexDirection="column" gap="xs">
              {eyebrow(doc.kind)}
              <Text size="title" weight="semibold">{docTitle(doc) || doc.kind}</Text>
              <Text size="footnote" dimColor>{`Updated ${ago(doc.mtimeMs)}`}</Text>
            </Box>,
            primary('explain', 'Explain this in plain words', () => run(demo
              ? `Explain this sample Blueprint document to me in plain words for someone who is not a developer: what it says, and what I should do next.\n\n${demo}`
              : `Read ${path} and explain it to me in plain words for someone who is not a developer: what it says, and what I should do next.`, 'Explain this in plain words')),
          ]) : null}
          {text ? <Box paddingX="md"><Markdown key={`md:${path}`} text={text} /></Box> : <Text color="warning">{`Couldn't open ${path}. It may have moved.`}</Text>}
        </Box>
      )
    }

    return (
      <Box flexDirection="column" gap="lg" paddingX={T ? 0 : 'sm'}>
        {nav}
        {body}
        <Box gap="md" flexWrap="wrap" justifyContent="space-between" alignItems="center">
          <Box gap="lg" alignItems="center">
            <Button key="close" plain hotkey={hk('x')} role="dismiss" onPress={() => $.ui.close({ id: PANE })}>Close</Button>
            <Button key="reset" plain hotkey={hk('0')} dimColor onPress={async () => {
              const fresh = await update($, progress, () => EMPTY)
              $.ui.status(statusLine(fresh))
            }}>Reset progress</Button>
          </Box>
          {T ? <Text dimColor>h p s q d tabs · n next step · Esc chat</Text> : null}
        </Box>
      </Box>
    )
    } catch (err) {
      // Show the failure in the pane, so a blank pane never hides it.
      return (
        <Box flexDirection="column" gap={1}>
          <Text bold color="red">The Blueprint pane hit an error</Text>
          <Text>{String(err instanceof Error ? `${err.message}\n${err.stack ?? ''}` : err)}</Text>
        </Box>
      )
    }
  }).catch(async ($, e, next) => {
    // An older Claude Code (the desktop app may run one) can refuse a newer
    // prop. Draw a plain pane instead, with the reason, so it is never blank.
    const { Box, Button, Text } = $.ui.resolve(e)
    const p = await read($, progress)
    const why = next.error.message ?? next.error.kind
    return (
      <Box flexDirection="column">
        <Text bold>Blueprint</Text>
        <Text>{statusLine(p)}</Text>
        <Button key="safe:plan" onPress={() => $.prompt.submit({ text: SKILLS['prd-builder']!.prompt, consent: 'Pressed "Write my PRD" in the Blueprint pane' })}>Write my PRD</Button>
        <Button key="safe:check" onPress={() => $.prompt.submit({ text: auditPrompt(HOME), consent: 'Pressed "Run security audit" in the Blueprint pane' })}>Run security audit</Button>
        <Text dimColor>{`Simple view: this Claude Code could not draw the full pane (${why}).`}</Text>
      </Box>
    )
  })
}
