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
  /** What the Check view reviews: the changes since the last commit, or the whole project. */
  scope: 'changes' | 'project'
  /** Which review skills the Check view runs. */
  checks: string[]
  /** The document open in the doc view, relative to the project folder. */
  openDoc?: string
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

declare module 'claude-code' {
  interface PluginState {
    'blueprint-pane': {
      progress: Shaped<Progress>
      ui: Shaped<Ui>
      docs: Shaped<Doc[]>
    }
  }
}
