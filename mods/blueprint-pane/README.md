# Blueprint pane

A pane beside the chat in Claude Code that lets you use the codalio-blueprint
skills with buttons instead of prompts. You can plan an idea, run a security
audit, check code quality and read the documents the skills wrote, without
knowing which skill does what.

It's a Claude Code *mod*: a plugin that adds to Claude Code's own interface. It
works in the Claude desktop app's **Code** tab, in VS Code and in the terminal.
It doesn't work on claude.ai or in the Claude chat apps. For those, see
[Use Blueprint in Claude or Gemini](../../docs/blueprint-web.md).

## What's in the pane

Every tab starts with one line that says what it's for. Technical detail sits
in sections you open with a press (▸), so the main view stays in plain words.

- **Home** shows the next step to take, with a button that starts it, and
  how far along you are in Plan, Security Audit and Code Quality.
- **Plan:** three numbered steps, each marked *Not started*, *Working on it*
  or *Done*. Step 1: describe your idea and press **Write my PRD**; Claude
  asks its questions as choices you click. Step 2: **Scope your V1**. Step 3:
  **Plan your launch**. Under **More planning tools**: turn the PRD into a
  task list, check your code against the PRD, or write a PRD from existing
  code.
- **Security Audit:** choose what to look at (**Latest commit**, **Choose a
  commit** from a list of recent ones, or **Entire codebase**) and press
  **Run security audit**. You get one report in plain words: what could
  break or be put at risk, how serious each problem is (High, Medium or Low),
  and what to fix first. **What to look for** lets you leave out data leaks,
  slowdowns, missing tests or what could break.
- **Code Quality:** always looks at the whole project. **MVP progress** shows
  "X of Y planned features done (Z%)": Claude compares the features in your
  V1 scope with your code and saves the count in `docs/mvp-progress/`. The
  **Quality score** is out of 10, with a line on what it measures. The team
  delivery report (from your git history) is under **More reports**.
- **Documents:** your PRD, V1 scope and launch & go-to-market plan first,
  each with when it was last updated, then every report Blueprint wrote in
  your project's `docs/` folder. Open one to read it, or press **Explain
  this in plain words** for a summary.

The pane uses Codalio's colors: purple buttons with white text, purple
outlines, and a dark "Next step" box, so they stand out in a light or a dark
theme.

Pressing a button sends the request for you, as if you had typed it.

### Your own Blueprint for Founders app

Home also has a **Blueprint for Founders** card. Press **Create my app** and
the pane publishes the planning flow as a web app in your own Claude account:
type or say an idea, answer a few questions by clicking, and get a PRD, a
version 1 scope and a launch plan you can copy or download. It runs on
claude.ai and in the Claude apps, including on your phone, so it also works
for people on your team who don't use Claude Code.

- The app is **private to you** until you share it from its page on
  claude.ai.
- After it's created, the card shows **Open my app**. The pane remembers your
  link, so you get the same app next time.
- When a newer version of the pane ships with changes to the app, the card
  also shows **Update my app**. Updating keeps the same link.
- The app follows the same instructions as the prd-builder, mvp-checklist and
  gtm-plan skills.
- Creating it needs Claude Code signed in with your Claude account. If the
  card says it can't reach Claude's artifacts service, see
  [Something wrong?](#something-wrong)

## Before you start

- **Use Claude Code.** The pane works in the Claude desktop app's **Code**
  tab (the `</>` icon at the top left), in VS Code and in the terminal. It
  doesn't show in the desktop app's **chat** tab or on claude.ai.
- **Use a recent Claude Code.** It was tested with Claude Code 2.1.335 and
  later. Update the desktop app, or run `claude update` in a terminal.
- **Install the codalio-blueprint skills too.** The pane runs them, so it does
  nothing useful without them. The steps below install both.

## Install

### In a terminal (Claude Code CLI)

At the Claude Code prompt:

```
/plugin marketplace add codalio/codalio-blueprint
/plugin install codalio-blueprint@codalio-blueprint
/plugin install blueprint-pane@codalio-blueprint
```

When it asks for a scope, keep **user** (the first choice), so the pane works
in every project and in the desktop app. If you added this marketplace before
the pane existed, run `/plugin marketplace update codalio-blueprint` first, or
the last line answers `Plugin "blueprint-pane" not found`.

The same from a shell, outside Claude Code:

```
claude plugin marketplace add codalio/codalio-blueprint
claude plugin install codalio-blueprint@codalio-blueprint
claude plugin install blueprint-pane@codalio-blueprint
```

A plugin installed this way, at the user scope, also loads in the desktop
app's Code tab. If you have Claude Code in a terminal, this is the most
reliable way to install for the desktop app too.

### In the Claude desktop app

1. Click **Plugins** in the left sidebar. (The **+** menu next to the prompt
   box lists your plugins but can't add a marketplace.)
2. Click **Add** at the top right, then **Add marketplace**.
3. Enter `codalio/codalio-blueprint` and confirm.
4. Add the **codalio-blueprint** and **blueprint-pane** plugins from that
   marketplace. Search the Plugins page for "blueprint" if you don't see them.
5. Quit the desktop app completely (from its icon in the taskbar or menu bar,
   not just the window) and open it again.

Install the pane from the marketplace, not with **Add > Upload plugin**. An
uploaded ZIP is a fixed copy that never gets updates. If the pane is also
installed another way, the uploaded copy can be the one that runs, so you'd be
on an old version without knowing it. If you uploaded one, remove it: open
**Plugins**, click **Blueprint pane**, then **...** and **Remove**.

The desktop app shows the pane as **Can run code without asking**. It says
that about every plugin that has code of its own. The section
[What it reads and sends](#what-it-reads-and-sends) lists what this code does.

## Use it

1. **In the desktop app,** go to the **Code** tab, choose your project under
   **Project or folder**, and click **New** to start a session. The
   Documents view lists the `docs/` folder of that project.
2. **Send any message first** in a new desktop session, for example `hi`. The
   `/blueprint` command is added when the session starts, which in the desktop
   app is after the first message.
3. **Type `/blueprint`, pick it from the menu and press Enter.** While the
   menu is open, Enter runs the highlighted entry, so check that `/blueprint`
   is the one highlighted and not a skill such as
   `codalio-blueprint:regression-analysis`.

The pane opens beside the chat. It also opens by itself whenever a Blueprint
skill starts, for example when you ask Claude to write a PRD.

- **Buttons:** click them in the desktop app and VS Code. In a terminal,
  clicking may do nothing, depending on how the terminal shows Claude Code.
  Use the keys instead.
- **Keys:** `h` `p` `s` `q` `d` switch between Home, Plan, Security Audit,
  Code Quality and Documents. `n` runs the next step, `r` runs the security
  audit. `Esc` goes back to the prompt.
- **The status line** under the prompt box shows your progress, for example
  `Blueprint · Plan 1/3 · Security Audit – · Code Quality –`.

### Try it with sample data

```
/blueprint demo
```

This fills the pane with a made-up project, PawPal (a dog-walking
marketplace): progress through each stage and seven sample documents, from a
PRD to a quality score and MVP progress. It's handy for a first look or for screenshots. Nothing is
written to your project. To clear the sample data:

```
/blueprint demo off
```

Your own documents stay in the list. Pressing a button other than **Explain
this** starts that skill for real, on your own project.

## What it reads and sends

The pane runs only on your computer, inside Claude Code. It has no server of
its own, sends nothing to Codalio and collects no usage data.

- It reads the file names in your project's `docs/` folder, and a document's
  text when you open it. Code Quality reads the latest quality report and MVP
  progress file to show their numbers.
- It runs `git log` to list your last 15 commits (hash, age and title) for
  the Security Audit's **Choose a commit**. They stay on your computer.
- A button press sends a request to Claude in your session, the same as
  typing it.
- **Create my app** and **Update my app** send the Blueprint for Founders
  page to Claude's artifacts service, which publishes it in your own Claude
  account, private to you. The page holds no data from your project. The
  pane remembers the app's link on this computer.
- When you use the app, it asks Claude through your own Claude account, the
  same as a chat would.
- It watches three kinds of Claude actions in your session: running a skill,
  editing a file and writing a file. From them it notes only the skill's name
  and the file's path, to know which step you finished and when a document
  appeared in `docs/`. It never blocks or changes these actions. That record
  lasts for the session only.
- It keeps the Blueprint for Founders app's link on this computer, so the
  same app opens next time. Nothing else is saved.

### What you're asked to approve

- **Installing the pane.** The desktop app shows **Can run code without
  asking**, as it does for every plugin with code of its own. The list above
  is everything that code does.
- **Each button press.** A button sends its request into the chat, labelled
  with the button you pressed, and Claude then works the same way as when you
  type. Claude Code asks before running a command or editing a file, as
  usual.
- **Blueprint for Founders.** The app declares three things it needs from
  Claude: answers from Claude, downloading your documents as files, and
  turning speech into text when you press the microphone. Claude may ask you
  to allow them when you first open it.

## Update or remove it

In a terminal, at the Claude Code prompt:

```
/plugin marketplace update codalio-blueprint
/plugin update blueprint-pane@codalio-blueprint
```

Then start a new session. To remove the pane:

```
/plugin uninstall blueprint-pane@codalio-blueprint
```

In the desktop app, open **Plugins**, click **Blueprint pane**, then **...**
and **Remove**. To update it there, remove it and add it again from the
marketplace. Then quit the app completely and open it again.

## Something wrong?

- **`/blueprint` isn't in the command menu.** Check that you're in the
  **Code** tab, not the chat tab. Send any message so the session starts, then
  type it again. If it's still missing after you installed the pane, quit the
  desktop app completely and reopen it, or start a new terminal session.
- **`Plugin "blueprint-pane" not found` when installing.** Your copy of the
  marketplace is older than the pane. Run
  `/plugin marketplace update codalio-blueprint`, then install again.
- **The pane says "Nothing to show yet".** Update Claude Code (the desktop
  app, or `claude update`), then start a new session.
- **The pane shows "The Blueprint pane hit an error" or "Simple view".** Your
  Claude Code can't draw part of the pane. Open an
  [issue](https://github.com/codalio/codalio-blueprint/issues) with the text it
  shows, your Claude Code version and where you ran it (desktop app, VS Code or
  terminal).
- **Changes or fixes don't show up, or you see two Blueprint panes.** Another
  copy of the pane is loaded: an uploaded ZIP, or a development copy started
  with `--plugin-dir` or `CLAUDE_CODE_PLUGIN_DIRS`. Remove the other copy and
  start a new session.
- **Create my app says it can't reach Claude's artifacts service.** Creating
  the app needs Claude Code signed in with a Claude account, where Claude can
  publish artifacts. Run `/login` to check how you're signed in. If it still
  isn't available in your setup, use the planning skills in the Claude or
  Gemini chat apps instead: see
  [Use Blueprint in Claude or Gemini](../../docs/blueprint-web.md).
- **A button starts a skill that isn't there.** Install the codalio-blueprint
  plugin as well, then start a new session.

## Working on the pane

The pane's code is `hooks/register.tsx`, with the sample data in
`hooks/demo.ts` and the types of the values it keeps in `types/index.d.ts`.

The Blueprint for Founders app is `app/template.html`.
`scripts/build-founders-app.mjs` bakes the prd-builder, mvp-checklist and
gtm-plan skill text into it and writes `hooks/founders-app.ts`, the page the
pane publishes. Don't edit that file by hand. After changing the template or
those skills, run:

```
node scripts/build-founders-app.mjs
```

`bash scripts/validate-manifests.sh` fails if you forget.

```
claude --plugin-dir mods/blueprint-pane      # run your copy in a session
claude plugin validate mods/blueprint-pane   # check the manifest and hooks
claude plugin test mods/blueprint-pane       # run tests/pane.test.tsx
```

Claude Code writes type files into `.claude-plugin/types/` while it loads the
pane. That folder is git-ignored. Its version follows the repo's release
version; `bash scripts/validate-manifests.sh` checks that.
