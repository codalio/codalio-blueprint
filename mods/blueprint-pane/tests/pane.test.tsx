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
function engine(on: OnT, files: Record<string, string> = {}) {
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
  expect((await ui.find({ type: 'Button', key: 'next' }))?.text).toMatch(/Scope version 1/)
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

test('Check runs only the ticked checks, on the chosen scope', async ($, on) => {
  const sent = engine(on)
  await start($)
  const ui = await mount($)
  await ui.press({ key: 'nav:check' })
  await ui.press({ key: 'chk:efficient-coding' })
  await ui.select({ key: 'scope', value: 'project' })
  await ui.press({ key: 'runchecks' })
  expect(sent[0]?.text).toMatch(/this whole project/)
  expect(sent[0]?.text).toMatch(/secure-coding, test-planning, regression-analysis\./)
  expect(sent[0]?.text).not.toMatch(/efficient-coding/)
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
  expect((await ui.find({ type: 'Button', key: 'nav:docs' }))?.text).toMatch(/Documents \(6\)/)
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
