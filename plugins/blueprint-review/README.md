# blueprint-review

Two review skills for code a coding agent wrote. Ask a question like "is this
change safe to ship?" or "is this PR up to our quality bar?" and the matching
skill starts.

- **secure-coding**: reviews a change for authorization and data-exposure
  defects in the actual code: who can read or change what, and whether one
  user can reach another user's data. Each exploitable finding comes with the
  file and line, the requests that exploit it and the smallest fix, not a
  generic vulnerability checklist.
- **code-quality**: measures a codebase or a pull request with reproducible
  numbers (duplication, complexity, test results and similar), graded
  against named public benchmarks, and names the top issues.

Each skill writes one Markdown report to your project's `docs/` folder.

This folder is a focused copy of two skills from the
[codalio-blueprint repository](https://github.com/codalio/codalio-blueprint),
built by `scripts/build-directory-plugin.mjs`. Change the skills in the
repository's `skills/` folder, not here.

## What it runs and sends

The skills are instructions written in Markdown. The plugin has no hooks, no
MCP servers and no scripts, and it sends nothing anywhere.

- **Your agent does the work, with its usual permissions.** It asks you
  before running a command or changing a file, the same as for any other
  request.
- **Reports stay in your project,** in `docs/security/` and `docs/code-quality/`.
- **Nothing is added without asking.** code-quality can suggest a measuring
  tool, but asks before adding any tool or dependency or changing CI.
- **No advertising.** Neither skill adds links, promotion or tracking to its
  answers or reports.

## License

MIT. See [LICENSE](LICENSE).
