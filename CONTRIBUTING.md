# Contributing

Thanks for considering a contribution to codalio-blueprint.

## Ground rules

- **Keep lens/skill content generic and original.** Don't lift field names, terminology, or prompt text from any proprietary product — write it yourself, from first principles. This applies to any contributor's source of inspiration, not just Codalio's own tools.
- **One skill per PR.** Don't bundle unrelated skill changes together.
- **Design-discuss before adding a lens or a new skill.** Open an issue describing the proposed lens/skill and why it earns a place here before writing the PR — see the Roadmap section in [README.md](README.md) for skills already agreed as future work.
- **Re-read the whole flow before editing part of it.** Before changing any part of a skill's `SKILL.md` or its `references/` files, read all of them end to end — a change to one step, lens, or template can quietly break an assumption made elsewhere in the flow.

## Making a change

1. Fork or branch, make your change.
2. Run `bash scripts/validate-manifests.sh` locally — it checks every plugin manifest and `SKILL.md` frontmatter.
3. Open a PR with a conventional-commit-style title (`feat: ...`, `fix: ...`, `docs: ...`) — this repo uses [release-please](https://github.com/googleapis/release-please) to cut releases from commit history.

## The plugin folders

`plugins/codalio-blueprint/` is the folder submitted to Claude's plugin
directory, and `plugins/blueprint-review/` (secure-coding and code-quality
only) is the one submitted to github/awesome-copilot. Both are built from `skills/`, `.claude-plugin/plugin.json`, the icon
and `LICENSE`, so after changing any skill run
`node scripts/build-directory-plugin.mjs` and commit the result in the same
PR. Only each folder's `README.md` is written by hand. The directory refuses scripts
and other code from organizations that aren't Verified, so skills hold
Markdown only; `bash scripts/validate-manifests.sh` fails if a skill gains
any other file. Skills also don't add links, promotion or tracking to their
answers: both listings refused a version that did.

## Changing the Blueprint pane

The Blueprint pane in `mods/blueprint-pane/` is a Claude Code mod. Its
[README](mods/blueprint-pane/README.md) covers how to run your copy. Before
opening a PR, run `claude plugin validate mods/blueprint-pane` and
`claude plugin test mods/blueprint-pane`, and try `/blueprint demo` in a
session. A change to the pane goes in its own PR, like a skill change.

The pane also publishes the **Blueprint for Founders** web app, which bakes in
the text of the prd-builder, mvp-checklist and gtm-plan skills. If you change
one of those skills, run `node scripts/build-founders-app.mjs` and commit the
updated `mods/blueprint-pane/hooks/founders-app.ts` in the same PR.
`bash scripts/validate-manifests.sh` tells you when it's needed.

## Reporting issues

Open a GitHub issue with what you expected vs. what happened. For skill-behavior issues, include which host (Claude Code, Cursor, Codex, Antigravity, Gemini) you ran it in. For the Blueprint pane, include your Claude Code version (`claude --version`) and whether you used the terminal, the desktop app or VS Code.
