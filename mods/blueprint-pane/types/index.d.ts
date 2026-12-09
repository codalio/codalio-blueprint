export type SkillStatus = 'running' | 'done'

export type Progress = {
  /** Status of each Blueprint skill that has run this session, by skill name. */
  status: Record<string, SkillStatus>
  /** True once Claude edits code after the last review skill finished. */
  editedSinceReview: boolean
  /** True once Claude has edited or written any file this session. */
  hasEdited: boolean
}

export type View = 'home' | 'plan' | 'check' | 'measure' | 'docs' | 'doc'

export type Ui = {
  view: View
  /** What the Security Audit looks at: the latest commit (and anything not committed since), one chosen commit, or the whole project. */
  scope: 'latest' | 'commit' | 'project'
  /** The commit to audit when `scope` is `commit`: its short hash. */
  commit?: string
  /** Which review skills the Security Audit runs. */
  checks: string[]
  /** The ids of the expandable sections the person has opened. */
  open: string[]
  /** The document open in the doc view, relative to the project folder. */
  openDoc?: string
}

/** One recent commit, for the Security Audit's "Choose a commit". */
export type Commit = {
  hash: string
  /** When it was made, as git says it: "2 days ago". */
  when: string
  subject: string
}

export type Doc = {
  path: string
  /** Friendly name of the kind of document, from its folder: "PRD", "Security review". */
  kind: string
  name: string
  mtimeMs: number
  /** Demo documents carry their text; real ones are read from disk. */
  text?: string
}

/** The person's own copy of the Blueprint for Founders web app. */
export type FoundersApp = {
  /** Its claude.ai link, once published. */
  url?: string
  slug?: string
  /** Fingerprint of the page it was published from; a different one means an update is available. */
  build?: string
  busy: boolean
  /** Why the last publish failed, in plain words. */
  error?: string
}

declare module 'claude-code' {
  interface PluginState {
    'blueprint-pane': {
      progress: Shaped<Progress>
      ui: Shaped<Ui>
      docs: Shaped<Doc[]>
      app: Shaped<FoundersApp>
      commits: Shaped<Commit[]>
    }
  }
}
