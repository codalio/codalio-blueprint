# codalio-blueprint

Plan-then-review skills for coding agents. Plan what to build before you prompt, then check what came back for security holes, regressions and drift from what you asked for, including in apps you vibe-coded.

Built by [Codalio](https://codalio.com). Codalio is the spec-first AI software factory: it turns an idea into a PRD, technical spec and production-grade code you own.

![codalio-blueprint demo](assets/demo.gif)

## Install

```
# Claude Code
/plugin marketplace add codalio/codalio-blueprint
/plugin install codalio-blueprint@codalio-blueprint

# Antigravity CLI
agy plugin install https://github.com/codalio/codalio-blueprint

# Gemini CLI
gemini extensions install https://github.com/codalio/codalio-blueprint

# Cursor, Codex, GitHub Copilot, Windsurf, Cline and other agents, via the skills CLI
npx skills add codalio/codalio-blueprint
```

## No terminal? Use it in Claude, Gemini or ChatGPT

The three planning skills (prd-builder, mvp-checklist and gtm-plan) also work
in chat apps. Upload them to Claude, Gemini or ChatGPT and get your PRD, MVP checklist
and launch plan right in the chat. See the
[install guide](docs/blueprint-web.md).

## Prefer buttons? Add the Blueprint pane

In Claude Code (the desktop app's **Code** tab, VS Code or the terminal, not
the chat tab or claude.ai), the **Blueprint pane** puts the skills behind
buttons: type an idea and press **Write my PRD**, pick what to look at and
press **Run security audit**, see your quality score and MVP progress, and
read every PRD and report the skills wrote. After
installing the skills as above:

```
/plugin marketplace update codalio-blueprint
/plugin install blueprint-pane@codalio-blueprint
```

Type `/blueprint` to open it, or `/blueprint demo` to see it filled with
sample data. Its **Create my app** button also publishes **Blueprint for
Founders**, the planning flow as a web app, in your own Claude account, so you
can use it on claude.ai and your phone and share it with your team. The [Blueprint pane guide](mods/blueprint-pane/README.md) has the
desktop app steps and fixes for common problems.

## What's inside

- **Plan (8):** write a PRD, scope an MVP, plan go-to-market, check an existing architecture against requirements, turn a PRD into a backlog and other docs, plan tickets an agent can build from, turn a bug report into a fix ticket, or rebuild a PRD from existing code.
- **Review (4):** check a change for security, performance, regression risk and missing tests before it ships.
- **Measure (2):** score code quality against public benchmarks, and measure delivery from your git and GitHub history.

See the [full list of skills](#skills).

## Questions it answers

- **How do I write a PRD with AI before I start coding?** [prd-builder](skills/prd-builder/SKILL.md)
- **Is my vibe-coded app secure?** [secure-coding](skills/secure-coding/SKILL.md)
- **How do I fix an AI-built app I can't trust?** [code-to-prd](skills/code-to-prd/SKILL.md), then [arch-evaluation](skills/arch-evaluation/SKILL.md)
- **How do I keep AI-written code aligned with my requirements?** [code-to-prd](skills/code-to-prd/SKILL.md) checks an existing PRD against the code and marks each difference as an improvement, drift or conflict
- **What should I cut from my MVP?** [mvp-checklist](skills/mvp-checklist/SKILL.md)

## Who it's for

- **Founders building from zero.** Go from an idea to a PRD, an MVP scope and a go-to-market plan before you write code.
- **Founders with a vibe-coded app they can't trust.** Rebuild the missing spec from the code with code-to-prd, check the app against it with arch-evaluation, and find who can see whose data with secure-coding.
- **Engineering leaders checking AI-written code.** Review it for security, regressions and test gaps, and measure its quality and your delivery.

If these skills help you, please star the repo so other people can find it.

## Before / after

**Before:** "I want to build an app for neighbors to lend and borrow tools instead of everyone buying their own."

**After:** a full PRD — summary, target user, user stories with acceptance criteria, MVP scope (Now/Next/Later), what the product will not do, a lite architecture overview, a lite GTM plan, and open questions — written to `docs/prd/`. See a complete sample run: [`examples/2026-08-06-toolshare-prd.md`](examples/2026-08-06-toolshare-prd.md).

![prd-builder writing the ToolShare PRD](assets/demo-plan.gif)

**Review:** ask "Is this secure?" in a small notes API. secure-coding finds that any signed-in user can read anyone's notes, points to the line, and shows the fix the delete route already uses.

![secure-coding finding a missing ownership check](assets/demo-review.gif)

## Updating

New skills and skill updates land on `main` via normal PRs — nothing auto-pulls them into an install.

**Claude Code:**

```
/plugin marketplace update codalio-blueprint
```

If you installed the Blueprint pane, also run `/plugin update blueprint-pane@codalio-blueprint`.

Then run `/reload-plugins` to load the changes into your current session, or just start a new session — either picks up the latest `main`. Auto-update is off by default for custom marketplaces like this one; toggle it on per-plugin via `/plugin` → Marketplaces → select this marketplace → Enable auto-update, if you'd rather not run the update command yourself.

**Antigravity CLI:** there's no update command yet. Run `agy plugin uninstall codalio-blueprint`, then the install command above.

**Gemini CLI:**

```
gemini extensions update codalio-blueprint
```

Then restart Gemini CLI to load the changes.

**Installed with the skills CLI:**

```
npx skills update
```

Add `--discover` to also install skills that were added to this repo since you installed it.

## How it works

The **prd-builder** skill gathers your idea, asks a few clarifying questions, then runs three lenses over the idea — Product & Scope, Architecture & Data (lite), GTM (lite). If your environment can dispatch isolated sub-tasks, the three lenses run concurrently; otherwise the agent runs them one after another in the same conversation. Either way, the three write-ups get synthesized into a single, consistent PRD — see [`skills/prd-builder/SKILL.md`](skills/prd-builder/SKILL.md) for the full process.

## Skills

- **[prd-builder](skills/prd-builder/SKILL.md)** — turn a product idea into a written PRD (see above)
- **[mvp-checklist](skills/mvp-checklist/SKILL.md)** — standalone, deeper MVP scoping than the lite version bundled into prd-builder
- **[gtm-plan](skills/gtm-plan/SKILL.md)** — full go-to-market plan (channels, pricing, launch sequence)
- **[arch-evaluation](skills/arch-evaluation/SKILL.md)** — evaluate an existing codebase's architecture/tech debt against stated requirements
- **[doc-generation](skills/doc-generation/SKILL.md)** — turn an approved PRD into supporting docs (backlog, API contract sketch, onboarding doc)
- **[code-to-prd](skills/code-to-prd/SKILL.md)** — reverse direction: reconstruct a PRD-style doc from an existing codebase
- **[ticket-plan](skills/ticket-plan/SKILL.md)** — turn a PRD or one request into reviewed tickets (acceptance criteria, plan, before/after diagrams, mock-ups) in one markdown plan file a coding agent builds from
- **[bug-ticket](skills/bug-ticket/SKILL.md)** — find a bug's cause and write a fix ticket (steps, cause with file and line, reviewed fix plan, regression test) into the same plan file
- **[secure-coding](skills/secure-coding/SKILL.md)** — review a change or data-access layer for authorization and data-exposure defects before it ships (see above)
- **[efficient-coding](skills/efficient-coding/SKILL.md)** — review a change for performance cost, worked in order of impact from data access down to code volume
- **[regression-analysis](skills/regression-analysis/SKILL.md)** — trace what a change could break through its consumers, ranked by how silently each failure would happen
- **[test-planning](skills/test-planning/SKILL.md)** — decide which tests must exist before a change ships, at which tier, and which are not worth writing
- **[code-quality](skills/code-quality/SKILL.md)** — measure a codebase or a change on normalized, reproducible quality metrics, graded against named public benchmarks, plus a code-read engineering review scored out of 10
- **[productivity-metrics](skills/productivity-metrics/SKILL.md)** — measure delivery from the repo's real git/GitHub history across team, blueprint-impact, and individual lenses

## Measuring delivery with productivity-metrics

The **productivity-metrics** skill answers "how are we actually shipping?" from your repository's real history — merged pull requests, reviews, releases, and reverts — instead of from recollection or a survey. It computes the numbers with a bundled script, reads them through three lenses, and writes one report you can review and share.

### How to use it

Open a coding agent in the repository you want measured and ask in plain language. For example:

- "How productive has our team been on this repo over the last 60 days?"
- "What's our PR cycle time and review turnaround? Are we getting slower?"
- "Give me DORA-style numbers for this repo."
- "Have the codalio-blueprint skills actually made us ship faster?"
- "Break down my own work this quarter: what I shipped and how fast my PRs merged."

The agent confirms the repository and time window (the default is the last 90 days), collects the data, runs the lenses, and writes the report. It then asks you to review the report before you treat it as final.

**Requirements:**
- `git`. Nothing else needs installing.
- The GitHub CLI (`gh`), authenticated, is optional but recommended. Without it, the skill falls back to local git history. PR open times and reviews are not available in that mode, so cycle time and review latency are reported as unavailable rather than estimated.

### What it looks at

The agent gathers the data with read-only `git` and `gh` commands, following the rules in [`references/collecting.md`](skills/productivity-metrics/references/collecting.md). Every figure in the report traces back to that data, and the report's appendix shows the control-chart values so you can check them.

| Lens | What it measures |
|---|---|
| **Team delivery** | Merged PRs per week. Cycle time (PR opened to merged): median, plus p90 when there are enough data points. Time to first review by someone other than the author, and how many PRs got no review. PR size. Release frequency. A change-failure proxy: reverts, and `fix` PRs that touch files a recent `feat` PR changed. Work mix by conventional-commit type. |
| **Blueprint impact** | Which codalio-blueprint skills left committed output in the repo, found through the `Generated by the <skill> skill on <date>` header every skill writes. When each first appeared, before-and-after delivery figures around that date, and which PRs trace back to that output. |
| **Individual** | The person asking, by default: PRs shipped by type, their own cycle time and PR size against the team, other people's PRs they reviewed, PRs merged without a second reviewer, and active days. It covers someone else only on explicit request. |

**Data handling:**
- **Bots and release automation** (for example release-please or Dependabot PRs) are excluded from every figure, and automated reviewers such as Copilot don't count toward review speed. The report says how many were excluded.
- **One person with several accounts.** The skill merges accounts whose commits share a git author name or email, after applying `.mailmap`. The report states every merge and the evidence behind it, shows how the figures change, and prints the exact `.mailmap` lines to confirm the merge. Tell it a merge is wrong and it reports the accounts separately.
- **Committed evidence only.** The skill reads git and GitHub history. It never reads local agent session history, editor data, or other private files.

### Guardrails

The hard part of measuring productivity is keeping the numbers honest, so the skill follows these rules:

- **No leaderboards.** It never ranks or compares named people, and it describes a review wait as a property of the process, not as one person being the bottleneck.
- **Activity is not productivity.** PR counts and lines changed always appear next to a flow or quality figure, never as a verdict on their own.
- **Correlation is not causation.** The impact lens compares two periods and says plainly that it cannot prove a skill caused a change.
- **Small samples are called out.** With fewer than about 10 PRs, the report gives raw values and skips percentiles and trend claims. "Not enough data" is a valid finding.

### What the report looks like

The report is written to `docs/productivity/YYYY-MM-DD-<repo>-productivity-report.md` in your project:

```markdown
# <Repo> — Productivity Report

> Generated by the productivity-metrics skill on <date>. Review and edit before treating this as final.

## 1. Scope & Data Window        — repo, window, data source, PRs counted, bots excluded
## 2. Team Delivery              — throughput, cycle time, review latency, size, releases, change-failure proxy, work mix
## 3. Blueprint Impact           — adoption, before/after comparison, traceability, and an honest read
## 4. Individual — <login>       — shipped, flow, collaboration, rhythm, and one suggestion worth acting on
## 5. Caveats & Data Gaps        — every small-sample warning, missing metric, and assumption in one place
## 6. Suggested Next Measurements — what would make the next report more reliable
```

An excerpt from a real run on this repository, from the team delivery section:

> **Cycle time (PR opened → merged).** Median 15.7 h, p90 140.4 h (≈ 5.8 days), n=21. The distribution is three separate groups, not a spread: 9 PRs self-merged within minutes, 7 merged overnight, and 5 waited about 5.8 days for review.
>
> **Biggest constraint:** review. Every PR that merged without review did so within 16 hours, and most within minutes. The only PRs that waited were the ones that went to review.

See [`skills/productivity-metrics/SKILL.md`](skills/productivity-metrics/SKILL.md) for the full process and [`references/lenses.md`](skills/productivity-metrics/references/lenses.md) for the lens definitions.

## What it runs and sends

The skills are instructions written in Markdown. The codalio-blueprint plugin
has no hooks, no MCP servers and no code that runs in the background, and it
sends nothing to Codalio.

- **Your agent does the work, with its usual permissions.** A skill tells
  the agent what to read and write. The agent asks you before running a
  command or changing a file, the same as for any other request.
- **Reports stay in your project.** Every skill writes one Markdown file to
  `docs/` (for example `docs/prd/` or `docs/security/`). In a chat app, the
  document appears in the chat instead.
- **No scripts.** productivity-metrics has the agent run read-only `git`
  commands and, if the GitHub CLI is signed in, read your pull requests,
  reviews and releases through your own GitHub login. The agent asks before
  running them, as usual, and the data goes nowhere but the report.
- **Nothing is added without asking.** code-quality and test-planning can
  suggest a tool or a test setup, but they ask before adding any tool or
  dependency, adding configuration or changing CI.
- **No advertising.** No skill adds links, promotion or tracking to its
  answers or to the documents it writes.

The [Blueprint pane](mods/blueprint-pane/README.md#what-it-reads-and-sends) is
a separate plugin with code of its own. Its README lists what it reads and
sends, and what it asks you to approve.

## Roadmap

Nothing queued right now — see [CONTRIBUTING.md](CONTRIBUTING.md) for how to propose a new skill.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
