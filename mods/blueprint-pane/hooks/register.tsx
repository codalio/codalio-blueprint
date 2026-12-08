import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Doc, FoundersApp, Progress, Ui, View } from '../types'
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

// The loop, in the order Blueprint presents it.
const REVIEW_SKILLS = ['secure-coding', 'efficient-coding', 'test-planning', 'regression-analysis']
const GROUPS: { name: string; skills: string[] }[] = [
  { name: 'Plan', skills: ['prd-builder', 'mvp-checklist', 'gtm-plan', 'arch-evaluation', 'doc-generation', 'code-to-prd'] },
  { name: 'Check', skills: REVIEW_SKILLS },
  { name: 'Measure', skills: ['code-quality', 'productivity-metrics'] },
]
const ALL = new Set(GROUPS.flatMap(g => g.skills))
const REVIEW = new Set(REVIEW_SKILLS)

/** Each skill in plain words, and the prompt that runs it without any typing. */
const SKILLS: Record<string, { label: string; what: string; prompt: string }> = {
  'prd-builder': { label: 'Write a PRD', what: 'turn an idea into a product plan', prompt: 'Use the codalio-blueprint prd-builder skill to write a PRD for this idea: ' },
  'mvp-checklist': { label: 'Scope version 1', what: 'what ships first, what waits, what is cut', prompt: 'Use the codalio-blueprint mvp-checklist skill on my PRD to decide what goes in version 1.' + CLICK },
  'gtm-plan': { label: 'Plan the launch', what: 'positioning, channels, pricing, launch steps', prompt: 'Use the codalio-blueprint gtm-plan skill on my PRD to plan the launch.' + CLICK },
  'arch-evaluation': { label: 'Is my code ready?', what: 'check the code against the PRD', prompt: "Use the codalio-blueprint arch-evaluation skill to check this codebase's architecture against the requirements in my PRD." + PLAIN },
  'doc-generation': { label: 'PRD to backlog', what: 'tasks and docs from the PRD', prompt: 'Use the codalio-blueprint doc-generation skill to turn my PRD into a backlog.' },
  'code-to-prd': { label: 'PRD from my code', what: 'describe what the app already does', prompt: 'Use the codalio-blueprint code-to-prd skill to write a PRD from this codebase.' },
  'secure-coding': { label: 'Safety', what: "can one user see another's data?", prompt: '' },
  'efficient-coding': { label: 'Speed', what: 'what will be slow under load', prompt: '' },
  'test-planning': { label: 'Tests', what: 'which tests must exist first', prompt: '' },
  'regression-analysis': { label: 'What could break', what: 'side effects of the change', prompt: '' },
  'code-quality': { label: 'Quality score', what: 'a score out of 10 against public benchmarks', prompt: 'Use the codalio-blueprint code-quality skill to score this codebase.' + PLAIN },
  'productivity-metrics': { label: 'Delivery report', what: 'how fast and steady work ships', prompt: 'Use the codalio-blueprint productivity-metrics skill: how is our delivery going?' + PLAIN },
}

/** Where the skills save their documents, and what to call each kind. */
const KINDS: Record<string, string> = {
  prd: 'PRD', mvp: 'MVP checklist', gtm: 'Launch plan', 'arch-eval': 'Architecture check', security: 'Safety review',
  performance: 'Speed review', 'test-plan': 'Test plan', regression: 'What could break', 'code-quality': 'Quality score', productivity: 'Delivery report',
  backlog: 'Backlog', api: 'API sketch', onboarding: 'Onboarding doc',
}

const EMPTY: Progress = { status: {}, editedSinceReview: false, hasEdited: false }
const HOME: Ui = { view: 'home', scope: 'changes', checks: [...REVIEW_SKILLS] }
// Change a tag when its value changes shape: it declines what an older version stored.
const progress = atom({ plugin: 'blueprint-pane', key: 'progress' } as const, EMPTY, { shape: 'progress-1' })
const ui = atom({ plugin: 'blueprint-pane', key: 'ui' } as const, HOME, { shape: 'ui-1' })
const docs = atom({ plugin: 'blueprint-pane', key: 'docs' } as const, [] as Doc[], { shape: 'docs-1' })
const app = atom({ plugin: 'blueprint-pane', key: 'app' } as const, NO_APP, { shape: 'app-1' })

/** "codalio-blueprint:prd-builder" -> "prd-builder"; undefined if it isn't a Blueprint skill. */
function blueprintSkill(name: string): string | undefined {
  const bare = name.includes(':') ? name.slice(name.indexOf(':') + 1) : name
  return ALL.has(bare) ? bare : undefined
}

const isDone = (p: Progress, s: string) => p.status[s] === 'done'
const isDocs = (path: string) => /(^|\/)docs\//.test(path)
const mark = (p: Progress, s: string) => (p.status[s] === 'done' ? '✓' : p.status[s] === 'running' ? '●' : '○')

/** A code edit: remembers it, and whether it came after a finished review. */
function markEdited(old: Progress): Progress {
  const reviewed = [...REVIEW].some(s => isDone(old, s))
  return { ...old, hasEdited: true, editedSinceReview: old.editedSinceReview || reviewed }
}

/** The prompt that runs the chosen checks, in plain words. */
function checkPrompt(u: Ui): string {
  const what = u.scope === 'changes' ? 'the changes I made since my last commit' : 'this whole project'
  const skills = REVIEW_SKILLS.filter(s => u.checks.includes(s))
  return `Check ${what} with these codalio-blueprint skills: ${skills.join(', ')}. Run each one as a separate subagent at the same time, then give me one short summary in plain words for someone who is not a developer: what is wrong, how serious it is, and what to fix first.`
}

/** One suggestion for what to do next, from what has run so far. */
function nextStep(p: Progress, d: Doc[]): { text: string; skill: string; view?: View } {
  const hasPrd = isDone(p, 'prd-builder') || d.some(x => x.kind === 'PRD')
  if (!hasPrd && !p.hasEdited) return { text: 'Start with your idea: Blueprint turns it into a product plan (PRD).', skill: 'prd-builder', view: 'plan' }
  if (hasPrd && !isDone(p, 'mvp-checklist') && !p.hasEdited) return { text: 'You have a PRD. Decide what goes in version 1.', skill: 'mvp-checklist' }
  if (p.hasEdited && !isDone(p, 'secure-coding')) return { text: 'Code changed. Check it before you share it.', skill: 'secure-coding', view: 'check' }
  if (p.editedSinceReview && !isDone(p, 'regression-analysis')) return { text: 'Code changed after a check. See what it could break.', skill: 'regression-analysis', view: 'check' }
  if (isDone(p, 'secure-coding') && !isDone(p, 'test-planning')) return { text: 'Decide which tests you need.', skill: 'test-planning', view: 'check' }
  if (p.hasEdited && !isDone(p, 'code-quality')) return { text: 'Score the result.', skill: 'code-quality' }
  if (hasPrd && !isDone(p, 'gtm-plan')) return { text: 'Plan how you will launch.', skill: 'gtm-plan' }
  return { text: 'Loop complete for now. Start the next feature with a PRD.', skill: 'prd-builder', view: 'plan' }
}

function statusLine(p: Progress): string {
  const part = (g: { name: string; skills: string[] }) => {
    const done = g.skills.filter(s => isDone(p, s)).length
    return `${g.name} ${done === 0 ? '–' : `${done}/${g.skills.length}`}`
  }
  return `Blueprint · ${GROUPS.map(part).join(' · ')}`
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'blueprint', description: 'Open Blueprint: plan an idea, check your code, see your documents', argumentHint: '[demo | demo off]' })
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
      $.ui.toast(`Blueprint: ${SKILLS[skill]?.label ?? skill} is running`)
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
    const { Box, Button, Input, Link, Markdown, Select, Text } = $.ui.resolve(e)
    try {
    const p = await read($, progress)
    const u = await read($, ui)
    const d = await read($, docs)
    const a = await read($, app)
    const go = (view: View, extra: Partial<Ui> = {}) => update($, ui, old => ({ ...old, ...extra, view }))
    // A press that runs a skill: sent as the person's own request, since they pressed it.
    const run = (text: string, label: string) => $.prompt.submit({ text, consent: `Pressed "${label}" in the Blueprint pane` })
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

    const nav = (
      <Box gap={1} flexWrap="wrap">
        {([['home', 'h', 'Home'], ['plan', 'p', 'Plan'], ['check', 'c', 'Check'], ['measure', 'm', 'Measure'], ['docs', 'd', `Documents ${d.length ? `(${d.length})` : ''}`]] as const).map(([v, k, label]) => (
          <Button key={`nav:${v}`} plain hotkey={k} dimColor={u.view !== v && !(v === 'docs' && u.view === 'doc')} onPress={() => go(v)}>
            {label.trim()}
          </Button>
        ))}
      </Box>
    )

    const skillRow = (s: string) => (
      <Button key={`run:${s}`} onPress={() => run(SKILLS[s]!.prompt, SKILLS[s]!.label)}>
        <Text color={isDone(p, s) ? 'green' : p.status[s] === 'running' ? 'yellow' : undefined}>{`${mark(p, s)} ${SKILLS[s]!.label}`}</Text>
        <Text dimColor>{`  ${SKILLS[s]!.what}`}</Text>
      </Button>
    )

    let body
    if (u.view === 'home') {
      const card = (v: View, title: string, line: string, group: number) => {
        const g = GROUPS[group]!, done = g.skills.filter(s => isDone(p, s)).length
        return (
          // A Button holds only text on older Claude Code, so the card is a Box around it.
          <Box key={`box:${v}`} flexDirection="column" borderStyle="round" paddingX={1}>
            <Button key={`card:${v}`} onPress={() => go(v)}>
              <Text bold>{title}</Text>
              <Text color="green">{`  ${'█'.repeat(done)}`}</Text>
              <Text dimColor>{'░'.repeat(g.skills.length - done)}</Text>
            </Button>
            <Text dimColor>{line}</Text>
          </Box>
        )
      }
      body = (
        <Box flexDirection="column" gap={1}>
          <Box flexDirection="column" borderStyle="round" borderColor="cyan" paddingX={1}>
            <Text bold color="cyan">Next step</Text>
            <Text>{step.text}</Text>
            <Box marginTop={1}>
              <Button key="next" variant="primary" hotkey="n" autoFocus onPress={async () => {
                if (step.view) return go(step.view)
                return run(SKILLS[step.skill]!.prompt, SKILLS[step.skill]!.label)
              }}>{step.view ? `Go to ${step.view === 'plan' ? 'Plan' : 'Check'}` : SKILLS[step.skill]!.label}</Button>
            </Box>
          </Box>
          {card('plan', 'Plan an idea', 'Idea to PRD, version 1 scope and a launch plan', 0)}
          {card('check', 'Check my code', 'Safety, speed, tests, and what a change could break', 1)}
          {card('measure', 'Measure progress', 'Code quality score and delivery report', 2)}
          <Box flexDirection="column" borderStyle="round" paddingX={1}>
            <Text bold>{APP_TITLE}</Text>
            <Text dimColor>The planning flow as a web app in your own Claude account: idea, questions, PRD, version 1 scope and launch plan. Use it on claude.ai or your phone, and share it if you like.</Text>
            {a.url ? (
              <Box gap={2} flexWrap="wrap" marginTop={1}>
                <Link href={a.url} label="Open my app" />
                {a.build !== APP_BUILD ? (
                  <Button key="app:update" onPress={publishApp}>{a.busy ? 'Updating…' : 'Update my copy'}</Button>
                ) : null}
              </Box>
            ) : (
              <Box marginTop={1}>
                <Button key="app:create" variant="primary" onPress={publishApp}>{a.busy ? 'Creating your app…' : 'Create my app'}</Button>
              </Box>
            )}
            {a.error ? <Text color="red">{a.error}</Text> : null}
          </Box>
          <Box gap={1} flexWrap="wrap">
            <Text dimColor>Not using Claude Code?</Text>
            <Link href={CHAT_GUIDE} label="Use Blueprint in the Claude or Gemini chat apps" />
          </Box>
        </Box>
      )
    } else if (u.view === 'plan') {
      body = (
        <Box flexDirection="column" gap={1}>
          <Text bold>Plan an idea</Text>
          <Input key="idea" label="Describe your idea: who it is for and what it does" placeholder="An app that…" rows={3} submitLabel="Write my PRD" autoFocus
            onSubmit={async value => {
              const idea = value.trim()
              if (idea.length < 12) return $.ui.toast('Tell Blueprint a little more about your idea first.')
              await run(SKILLS['prd-builder']!.prompt + idea + '.' + CLICK, 'Write my PRD')
            }} />
          <Text dimColor>Claude asks a few questions you answer by clicking, then writes the PRD to docs/prd/.</Text>
          <Box flexDirection="column">
            <Text bold>Then</Text>
            {['mvp-checklist', 'gtm-plan', 'doc-generation', 'arch-evaluation', 'code-to-prd'].map(skillRow)}
          </Box>
        </Box>
      )
    } else if (u.view === 'check') {
      const toggle = (s: string, k: string) => {
        const picked = u.checks.includes(s)
        return (
          <Button key={`chk:${s}`} plain hotkey={k} onPress={() => update($, ui, old => ({ ...old, checks: picked ? old.checks.filter(x => x !== s) : [...old.checks, s] }))}>
            <Text color={picked ? 'cyan' : undefined}>{`${picked ? '[x]' : '[ ]'} ${SKILLS[s]!.label}`}</Text>
            <Text dimColor>{`  ${SKILLS[s]!.what}  ${mark(p, s)}`}</Text>
          </Button>
        )
      }
      body = (
        <Box flexDirection="column" gap={1}>
          <Text bold>Check my code</Text>
          <Select key="scope" label="What should Blueprint look at?" value={u.scope}
            options={[{ value: 'changes', label: 'What I changed since my last save (commit)' }, { value: 'project', label: 'The whole project' }]}
            onSelect={v => update($, ui, (old): Ui => ({ ...old, scope: v === 'project' ? 'project' : 'changes' }))} />
          <Box flexDirection="column">{REVIEW_SKILLS.map((s, i) => toggle(s, String(i + 1)))}</Box>
          <Button key="runchecks" variant="primary" hotkey="r" onPress={async () => {
            if (!u.checks.length) return $.ui.toast('Pick at least one check.')
            await run(checkPrompt(u), 'Run checks')
          }}>{`Run ${u.checks.length} check${u.checks.length === 1 ? '' : 's'}`}</Button>
          <Text dimColor>The checks run side by side, then you get one short summary in plain words.</Text>
        </Box>
      )
    } else if (u.view === 'measure') {
      body = (
        <Box flexDirection="column" gap={1}>
          <Text bold>Measure progress</Text>
          <Box flexDirection="column">{['code-quality', 'productivity-metrics'].map(skillRow)}</Box>
          <Text dimColor>Delivery reports read this project's git history; nothing leaves your machine except what Claude reads.</Text>
        </Box>
      )
    } else if (u.view === 'docs') {
      body = (
        <Box flexDirection="column" gap={1}>
          <Text bold>My documents</Text>
          {d.length === 0 ? <Text dimColor>Nothing yet. Documents Blueprint writes (PRDs, reviews, reports) show up here.</Text> : (
            <Box flexDirection="column">
              {d.slice(0, 12).map(doc => (
                <Button key={`doc:${doc.path}`} onPress={() => go('doc', { openDoc: doc.path })}>
                  <Text>{doc.kind}</Text>
                  <Text dimColor>{`  ${doc.name}`}</Text>
                </Button>
              ))}
            </Box>
          )}
        </Box>
      )
    } else {
      const path = u.openDoc ?? ''
      const demo = d.find(x => x.path === path)?.text
      const text = demo ?? await $.fs.read(path).catch(() => '')
      body = (
        <Box flexDirection="column" gap={1}>
          <Box gap={2} flexWrap="wrap">
            <Button key="back" hotkey="b" onPress={() => go('docs')}>Back</Button>
            <Button key="explain" variant="primary" onPress={() => run(demo
              ? `Explain this sample Blueprint document to me in plain words for someone who is not a developer: what it says, and what I should do next.\n\n${demo}`
              : `Read ${path} and explain it to me in plain words for someone who is not a developer: what it says, and what I should do next.`, 'Explain this')}>Explain this</Button>
          </Box>
          {text ? <Markdown key={`md:${path}`} text={text} /> : <Text dimColor>{`Couldn't open ${path}. It may have moved.`}</Text>}
        </Box>
      )
    }

    return (
      <Box flexDirection="column" gap={1}>
        {nav}
        {body}
        <Box gap={2}>
          <Button key="reset" plain hotkey="0" dimColor onPress={async () => {
            const fresh = await update($, progress, () => EMPTY)
            $.ui.status(statusLine(fresh))
          }}>Reset progress</Button>
          <Button key="close" plain hotkey="x" role="dismiss" dimColor onPress={() => $.ui.close({ id: PANE })}>Close</Button>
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
        <Button key="safe:plan" onPress={() => $.prompt.submit({ text: SKILLS['prd-builder']!.prompt, consent: 'Pressed "Write a PRD" in the Blueprint pane' })}>Write a PRD</Button>
        <Button key="safe:check" onPress={() => $.prompt.submit({ text: SKILLS['secure-coding']!.prompt, consent: 'Pressed "Check my code" in the Blueprint pane' })}>Check my code</Button>
        <Text dimColor>{`Simple view: this Claude Code could not draw the full pane (${why}).`}</Text>
      </Box>
    )
  })
}
