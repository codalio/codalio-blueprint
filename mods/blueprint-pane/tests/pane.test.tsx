import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'blueprint-pane',
  component: 'Pane',
  requestId: 'blueprint-pane',
  props: {
    title: 'Blueprint',
    isFocused: false,
    bodyColumns: 60,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 60 },
    view: {},
  },
} as const

// The test body's ($, on): test() also takes an options object, so pick the function form.
type Body = Extract<Parameters<typeof test>[1], (...args: never[]) => unknown>
type $T = Parameters<Body>[0]
type OnT = Parameters<Body>[1]

const DONE = { answer: 'ok', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' } as const

/** Stands in for the engine beneath the mod; returns the prompts the pane sent. */
function engine(on: OnT, files: Record<string, string> = {}, gitLog = '') {
  const sent: { text: string; consent?: string }[] = []
  on('command.register', () => ({ value: { command: 'blueprint' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.close', () => ({ value: undefined }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  on('ui.status', () => ({ value: undefined }))
  on('ui.toast', () => ({ value: undefined }))
  on('prompt.submit', (_, e) => { sent.push({ text: e.text, consent: (e as { consent?: string }).consent }); return { text: e.text } })
  // The test kit resolves relative paths against the mod's folder; keep the part from docs/ on.
  const norm = (e: unknown) => { const path = (e as { path: string }).path; return (path.match(/(?:^|\/)(docs(?:\/.*)?)$/) || [])[1] ?? path }
  on('fs.exists', (_, e) => ({ value: Object.keys(files).some(f => f.startsWith(norm(e))) }))
  on('fs.list', (_, e) => {
    const dir = norm(e) + '/'
    const names = new Map<string, 'file' | 'dir'>()
    for (const f of Object.keys(files)) if (f.startsWith(dir)) { const rest = f.slice(dir.length); names.set(rest.split('/')[0]!, rest.includes('/') ? 'dir' : 'file') }
    return { value: [...names].map(([name, kind]) => ({ name, kind, size: 1, mtimeMs: 1, isLink: false })) }
  })
  on('fs.read', (_, e) => ({ value: files[norm(e)] ?? '' }))
  on('process.run', () => ({ value: { exitCode: gitLog ? 0 : 128, stdout: gitLog, stderr: '' } }) as never)
  return sent
}
const start = ($: $T) => $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
const mount = ($: $T, surface: 'terminal' | 'desktop' | 'vscode' | 'mobile' = 'terminal') => $.ui.mount({ ...PANE, surface })

test('home suggests a PRD first, then version 1 scope once the PRD skill has run', async ($, on) => {
  engine(on)
  await start($)
  let ui = await mount($)
  expect((await ui.find({ type: 'Button', key: 'next' }))?.text).toMatch(/Go to Plan/)
  await ui.unmount()

  await $.tool.call({ tool: 'Skill', skill: 'codalio-blueprint:prd-builder' })
  await $.turn.complete(DONE)
  ui = await mount($)
  expect((await ui.find({ type: 'Button', key: 'next' }))?.text).toMatch(/Scope your V1/)
  await ui.unmount()
})

test('typing an idea in Plan runs prd-builder as the person\'s own request', async ($, on) => {
  const sent = engine(on)
  await start($)
  const ui = await mount($)
  await ui.press({ key: 'nav:plan' })
  await ui.input({ key: 'idea', text: 'A booking app for dog groomers', kind: 'submit' })
  expect(sent[0]?.text).toMatch(/prd-builder skill to write a PRD for this idea: A booking app for dog groomers/)
  expect(sent[0]?.text).toMatch(/AskUserQuestion/)
  await ui.unmount()
})

test('Security Audit runs only the ticked checks, on the chosen scope', async ($, on) => {
  const sent = engine(on)
  await start($)
  const ui = await mount($)
  await ui.press({ key: 'nav:check' })
  expect((await ui.find({ type: 'Button', key: 'runchecks' }))?.text).toBe('Run security audit')
  await ui.press({ key: 'toggle:checks' })
  await ui.press({ key: 'chk:efficient-coding' })
  await ui.select({ key: 'scope', value: 'project' })
  await ui.press({ key: 'runchecks' })
  expect(sent[0]?.text).toMatch(/this whole project/)
  expect(sent[0]?.text).toMatch(/secure-coding, test-planning, regression-analysis\./)
  expect(sent[0]?.text).not.toMatch(/efficient-coding/)
  expect(sent[0]?.text).toMatch(/High, Medium or Low/)
  await ui.unmount()
})

test('the audit scope offers latest commit, a chosen commit, or the entire codebase', async ($, on) => {
  const sent = engine(on, {}, 'abc1234\x1f2 hours ago\x1fAdd booking page\nbef5678\x1f3 days ago\x1fFirst commit\n')
  await start($)
  const ui = await mount($)
  await ui.press({ key: 'nav:check' })
  const scope = await ui.find({ type: 'Select', key: 'scope' }) as { props?: { options?: { label: string }[] } } | undefined
  expect(scope?.props?.options?.map(o => o.label)).toEqual(['Latest commit', 'Choose a commit', 'Entire codebase'])
  await ui.press({ key: 'runchecks' })
  expect(sent[0]?.text).toMatch(/latest commit, plus any changes since it/)
  await ui.select({ key: 'scope', value: 'commit' })
  await ui.select({ key: 'commit', value: 'bef5678' })
  await ui.press({ key: 'runchecks' })
  expect(sent[1]?.text).toMatch(/commit bef5678 \("First commit"\)/)
  await ui.unmount()
})

test('Plan numbers its three steps and shows which are done', async ($, on) => {
  engine(on, { 'docs/prd/2026-12-08-pawbook-prd.md': '# PawBook PRD' })
  await start($)
  const ui = await mount($)
  await ui.press({ key: 'nav:plan' })
  for (const n of [1, 2, 3]) expect(await ui.find({ type: 'Text', text: `Step ${n}` })).toBeDefined()
  expect((await ui.findAll({ type: 'Text', text: /✓ Done/ })).length).toBe(1)
  expect((await ui.findAll({ type: 'Text', text: /Not started/ })).length).toBe(2)
  expect((await ui.find({ type: 'Button', key: 'run:mvp-checklist' }))?.text).toBe('Scope your V1')
  expect((await ui.find({ type: 'Button', key: 'run:gtm-plan' }))?.text).toBe('Plan your launch')
  await ui.unmount()
})

test('Code Quality shows MVP progress and the quality score from the saved reports', async ($, on) => {
  engine(on, {
    'docs/mvp/2026-12-08-pawbook-mvp-checklist.md': '# MVP',
    'docs/mvp-progress/2026-12-09-mvp-progress.md': '# Progress\n\nMVP progress: 2 of 5 planned features done (40%)',
    'docs/code-quality/2026-12-09-pawbook-code-quality-assessment.md': '# Quality\n\nOverall: 6.5/10 — fine',
  })
  await start($)
  const ui = await mount($)
  await ui.press({ key: 'nav:measure' })
  expect(await ui.find({ type: 'Text', text: 'MVP progress: 2 of 5 planned features done (40%)' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: 'Quality score: 6.5 out of 10 (fair)' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /entire codebase/ })).toBeDefined()
  await ui.unmount()
})

test('the shelf lists documents in docs/ and opens one', async ($, on) => {
  engine(on, { 'docs/prd/2026-12-08-pawbook-prd.md': '# PawBook PRD\n\nHello', 'docs/security/review.md': '# Review' })
  await start($)
  const ui = await mount($)
  expect((await ui.find({ type: 'Button', key: 'nav:docs' }))?.text).toMatch(/Documents \(2\)/)
  await ui.press({ key: 'nav:docs' })
  expect((await ui.find({ type: 'Button', key: 'doc:docs/prd/2026-12-08-pawbook-prd.md' }))?.text).toMatch(/PRD/)
  await ui.press({ key: 'doc:docs/prd/2026-12-08-pawbook-prd.md' })
  expect(await ui.find({ type: 'Markdown' })).toBeDefined()
  await ui.unmount()
})

test('a code edit after a check points at what it could break', async ($, on) => {
  engine(on)
  await start($)
  await $.tool.call({ tool: 'Edit', file_path: '/app/server.js', old_string: 'a', new_string: 'b' })
  await $.tool.call({ tool: 'Skill', skill: 'codalio-blueprint:secure-coding' })
  await $.turn.complete(DONE)
  await $.tool.call({ tool: 'Edit', file_path: '/app/server.js', old_string: 'b', new_string: 'c' })
  const ui = await mount($)
  expect((await ui.find({ type: 'Text', text: /what it could break/ }))?.text).toBeDefined()
  await ui.unmount()
})

test('every view draws on every surface', async ($, on) => {
  engine(on, { 'docs/prd/a.md': '# A' })
  await start($)
  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await mount($, surface)
    for (const v of ['home', 'plan', 'check', 'measure', 'docs'] as const) {
      await ui.press({ key: `nav:${v}` })
      expect(await ui.find({ type: 'Button', key: 'close' })).toBeDefined()
    }
    await ui.press({ key: 'nav:home' })
    await ui.unmount()
  }
})

test('/blueprint demo fills the pane with sample data, and demo off clears it', async ($, on) => {
  engine(on)
  await start($)
  const r = await $.command.run({ command: 'blueprint', args: 'demo' } as never)
  expect(JSON.stringify(r)).toMatch(/demo data loaded/)
  let ui = await mount($)
  expect((await ui.find({ type: 'Button', key: 'nav:docs' }))?.text).toMatch(/Documents \(7\)/)
  expect((await ui.find({ type: 'Text', text: /what it could break/ }))?.text).toBeDefined()
  await ui.press({ key: 'nav:docs' })
  await ui.press({ key: 'doc:demo:docs/prd/2026-12-05-pawpal-prd.md' })
  expect(await ui.find({ type: 'Markdown' })).toBeDefined()
  await ui.unmount()

  await $.command.run({ command: 'blueprint', args: 'demo off' } as never)
  ui = await mount($)
  expect((await ui.find({ type: 'Button', key: 'nav:docs' }))?.text).toBe('Documents')
  await ui.unmount()
})

/** Stands in for Claude's artifacts service; returns the calls the pane made. */
function artifacts(on: OnT, opts: { connected?: boolean; existing?: boolean } = {}) {
  const calls: { tool: string; args: Record<string, unknown> }[] = []
  const reply = (o: object) => ({ value: { content: [{ type: 'text', text: JSON.stringify(o) }], isError: false } })
  on('mcp.connect', (_, e) => (opts.connected === false
    ? { value: { isConnected: false, reason: 'not-found', message: 'no such server' } }
    : { value: { isConnected: true, server: e.server } }) as never)
  on('mcp.call', (_, e) => {
    calls.push({ tool: e.tool, args: e.args })
    if (e.tool === 'get_artifact') return (opts.existing ? reply({ slug: 'app-1', version: 'v1', read: 'owner', title: 'Blueprint for Founders' }) : { value: { content: [{ type: 'text', text: 'not found' }], isError: true } }) as never
    if (e.tool === 'publish_version') return reply({ slug: 'app-1', version: 'v2', url: 'https://claude.ai/artifact/APP1', read: 'owner' }) as never
    if (e.tool === 'declare_capabilities') return reply({ slug: 'app-1', version: 'v3' }) as never
    return { value: { content: [], isError: true } } as never
  })
  return calls
}

test('Create my app publishes a private copy with what the page needs, then offers Open my app', async ($, on) => {
  engine(on)
  const calls = artifacts(on)
  await start($)
  const ui = await mount($, 'desktop')
  await ui.press({ key: 'app:create' })
  const pub = calls.find(c => c.tool === 'publish_version')!
  expect(pub.args.title).toBe('Blueprint for Founders')
  expect(String(pub.args.content)).toMatch(/<!DOCTYPE html>/i)
  expect(pub.args.slug).toBeUndefined()
  const dec = calls.find(c => c.tool === 'declare_capabilities')!
  expect(dec.args).toMatchObject({ slug: 'app-1', base_version: 'v2', capabilities: { sample: {}, downloads: {}, dictation: {} } })
  expect(await ui.find({ type: 'Text', text: /didn't work|couldn't/ })).toBeUndefined()
  expect((await ui.find({ type: 'Link', key: undefined, text: /Open my app/ }) as { props?: { href?: string } } | undefined)?.props?.href).toBe('https://claude.ai/artifact/APP1')
  expect(await ui.find({ type: 'Button', key: 'app:create' })).toBeUndefined()
  await ui.unmount()
})

test('without the artifacts service the pane says why, and keeps the button', async ($, on) => {
  engine(on)
  const calls = artifacts(on, { connected: false })
  await start($)
  const ui = await mount($, 'desktop')
  await ui.press({ key: 'app:create' })
  expect(calls.length).toBe(0)
  expect((await ui.find({ type: 'Text', text: /artifacts service/ }))?.text).toBeDefined()
  expect(await ui.find({ type: 'Button', key: 'app:create' })).toBeDefined()
  await ui.unmount()
})
