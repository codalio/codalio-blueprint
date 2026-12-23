# codalio-blueprint — contributor guide

This repo ships 14 skills for coding agents as one plugin, built around a
plan-then-review loop. Planning skills decide what to build. Review skills
check what the agent produced. Measurement skills track code quality and
delivery. It installs in Claude Code, Codex, Cursor, Antigravity and Gemini
CLI. Full details in [CONTRIBUTING.md](CONTRIBUTING.md). The rules below
apply to any edit made here.

## Layout

- **Plan:** `prd-builder`, `mvp-checklist`, `gtm-plan`, `arch-evaluation`,
  `doc-generation`, `code-to-prd`, `ticket-plan`,
  `bug-ticket`
- **Review:** `secure-coding`, `efficient-coding`, `regression-analysis`,
  `test-planning`
- **Measure:** `code-quality`, `productivity-metrics`
- Each skill lives in `skills/<name>/SKILL.md`, with optional `references/`.
  Skills hold Markdown only: no scripts (see the directory folder below).
- `ticket-plan` and `bug-ticket` write the same plan file, so their
  `references/plan-file.md` and `references/ui-mockups.md` are identical
  copies. Change both; the validator fails if they differ or one is missing.
- **Mods:** `mods/blueprint-pane/` is a Claude Code mod (a plugin that adds a
  pane to Claude Code's interface) listed as a second plugin in
  `.claude-plugin/marketplace.json`. It runs the skills; it holds no skill
  content. Its version follows the release version, and
  `scripts/validate-manifests.sh` checks that.
- **Blueprint for Founders app:** the pane publishes a web app built from
  `mods/blueprint-pane/app/template.html` with the prd-builder, mvp-checklist
  and gtm-plan skill text baked in. `scripts/build-founders-app.mjs` writes it
  to `mods/blueprint-pane/hooks/founders-app.ts`; never edit that file by hand.
- **Directory folder:** `plugins/codalio-blueprint/` is what is submitted to
  Claude's plugin directory, which takes only Markdown, JSON and images from
  organizations that aren't Verified. `scripts/build-directory-plugin.mjs`
  copies `skills/`, `.claude-plugin/plugin.json`, the icon and `LICENSE` into
  it; never edit those copies by hand. Its `README.md` is written by hand:
  keep its "What it runs and sends" in step with the root README.
- **Focused review plugin:** `plugins/blueprint-review/` holds only
  secure-coding and code-quality, for github/awesome-copilot. The same script
  builds it, with a `plugin.json` made from the root one; only its
  `README.md` is written by hand.
- **No advertising in skill output.** Skills don't add links, promotion or
  tracking to their answers or documents. The plugin directory and
  awesome-copilot both refused a version that did.
- The plugin manifests are listed in `scripts/validate-manifests.sh`. They
  must share one version, description and keyword list. The script fails if
  they drift.
- This file (`AGENTS.md`) is the guide for every coding agent. Claude Code
  loads it through `.claude/CLAUDE.md`, which only contains `@../AGENTS.md`.
  Edit this file, not that one.

## Rules

- **Keep lens/skill content generic and original.** Don't lift field names,
  terminology, or prompt text from any proprietary product — write it
  yourself, from first principles. Applies to every contributor, not just
  Codalio staff.
- **One skill per PR.** Don't bundle unrelated skill changes together.
- **Design-discuss before adding a lens or a new skill.** Open an issue first
  — see the Roadmap section in [README.md](README.md).
- **Re-read the whole flow before editing part of it.** Before changing any
  part of a skill's `SKILL.md` or its `references/` files, read all of them
  end to end.
- **Run `bash scripts/validate-manifests.sh`** before opening a PR.
- **After changing prd-builder, mvp-checklist, gtm-plan, the README's
  "Before" example, `examples/2026-08-06-toolshare-prd.md` or the app
  template,** run `node scripts/build-founders-app.mjs` and commit the result.
  The validator fails otherwise.
- **After changing any skill,** run `node scripts/build-directory-plugin.mjs`
  and commit the result. The validator fails otherwise.
- **After changing a mod,** run `claude plugin validate mods/<name>` and
  `claude plugin test mods/<name>`. The pane draws each button as a card (a
  `Button` holding the `Box` that carries its color), so a desktop shows
  Codalio's purple, not its own grey button. Older Claude Code draws only text
  in a `Button`: keep the pane's simple fallback view working for it.
- **Use conventional-commit PR titles** (`feat: ...`, `fix: ...`, `docs: ...`)
  — this repo uses [release-please](https://github.com/googleapis/release-please)
  to cut releases from commit history.
