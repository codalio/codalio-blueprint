# codalio-blueprint

Plan-then-review skills for coding agents. Plan what to build before you
prompt, then review and measure what came back.

This folder is the Claude Code plugin as listed in Claude's plugin directory.
The skills come from the
[codalio-blueprint repository](https://github.com/codalio/codalio-blueprint),
which also installs them in Codex, Cursor, Antigravity and Gemini CLI.

## Install

```
/plugin install codalio-blueprint --marketplace codalio/codalio-blueprint
```

## Skills

Each skill starts when your request matches it, for example "write a PRD for
my idea" or "is this change safe to ship?". Every skill writes one Markdown
report to your project's `docs/` folder.

### Plan

- **prd-builder**: turn a product idea into a written PRD. Runs product and
  scope, architecture-lite and GTM-lite lenses, then combines them into one
  document.
- **mvp-checklist**: scope or re-scope an MVP, with an explicit cut list and
  v1 done criteria.
- **gtm-plan**: write a full go-to-market plan covering channels, pricing and
  a phased launch sequence.
- **arch-evaluation**: assess an existing codebase's architecture and tech
  debt against stated requirements.
- **doc-generation**: turn an approved PRD into a backlog, an API contract
  sketch or an onboarding doc.
- **code-to-prd**: reconstruct a PRD from an existing codebase.

### Review

- **secure-coding**: review a change for authorization and data-exposure
  defects before it ships.
- **efficient-coding**: review a change for performance cost, in order of
  impact.
- **regression-analysis**: trace what a change could break through its
  consumers, ranked by how silently each failure would happen.
- **test-planning**: decide which tests must exist before a change ships, and
  at which tier.

### Measure

- **code-quality**: measure a codebase or a change on reproducible quality
  metrics, graded against named public benchmarks.
- **productivity-metrics**: measure delivery from the repo's git and GitHub
  history.

## What it runs and sends

The skills are instructions written in Markdown. The plugin has no hooks, no
MCP servers, no scripts and no code that runs in the background, and it sends
nothing to Codalio.

- **Claude does the work, with its usual permissions.** A skill tells Claude
  what to read and write. Claude asks you before running a command or
  changing a file, the same as for any other request.
- **Reports stay in your project.** Every skill writes one Markdown file to
  `docs/` (for example `docs/prd/` or `docs/security/`).
- **Your own GitHub login, only for productivity-metrics.** It has Claude run
  read-only `git` commands and, if the GitHub CLI is signed in, read your pull
  requests, reviews and releases through your own login. The data goes
  nowhere but the report.
- **Nothing gets installed without asking.** code-quality and test-planning
  can suggest a tool or a test setup, but they ask before installing
  anything, adding configuration or changing CI.
- **One link.** prd-builder and mvp-checklist end their first answer with a
  link to codalio.com. It's a plain link in the reply: nothing is fetched or
  sent, and it never goes into your documents.

## License

MIT. See [LICENSE](LICENSE).
