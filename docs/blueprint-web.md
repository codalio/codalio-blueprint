# Use Blueprint in Claude, Gemini or ChatGPT

You don't need a terminal or a code editor. Three Blueprint skills work in the
chat apps you already use:

- **prd-builder** turns your product idea into a product requirements document
  (PRD).
- **mvp-checklist** decides what goes in your first version, what gets cut and
  why, and when v1 counts as done.
- **gtm-plan** plans your launch: positioning, channels, pricing and launch
  steps.

Each skill asks you a few short questions, one at a time. Then it writes the
document in the chat. You can copy it into Google Docs, Notion or Word.

## Try this first

After you install, start a new chat and type:

> I want to build an app for dog walkers. Help me write a PRD.

Answer the questions with your own idea. When the PRD is ready, ask for an MVP
checklist or a launch plan in the same chat. Both skills reuse the PRD, so you
won't have to explain your idea again.

## Claude

You need code execution turned on. Go to **Settings > Capabilities** and turn
on **Code execution and file creation** (called **Create and edit files** in
the newer settings layout). On Team plans it is on by default. On Enterprise
plans an owner turns it on.

1. Download the skills you want:
   [prd-builder](https://github.com/codalio/codalio-blueprint/releases/latest/download/prd-builder-claude.zip),
   [mvp-checklist](https://github.com/codalio/codalio-blueprint/releases/latest/download/mvp-checklist-claude.zip),
   [gtm-plan](https://github.com/codalio/codalio-blueprint/releases/latest/download/gtm-plan-claude.zip).
   Don't unzip them.
2. In Claude, click **Plugins** in the left sidebar. In older layouts, it's
   **Customize > Skills** instead.
3. Click **Add**, then choose to upload. In older layouts, click **+**, then
   **+ Create skill**, then **Upload a skill**.
4. Pick the ZIP files. You can add several at once; older layouts take one at
   a time.
5. Click **Upload**, then check that each skill is turned on.

On individual plans, each person uploads the skills themselves. On Team and
Enterprise plans, skills can be shared inside your organization.

## Gemini

You need to be 18 or over and signed in. Install the skills on a computer, at
gemini.google.com. Once installed, they also work in the Gemini app on Mac and
the Gemini mobile app.

Gemini doesn't take ZIP files. It takes the skill's folder, or its files one
by one, so you unzip first.

1. Download the skills you want:
   [prd-builder](https://github.com/codalio/codalio-blueprint/releases/latest/download/prd-builder-gemini.zip),
   [mvp-checklist](https://github.com/codalio/codalio-blueprint/releases/latest/download/mvp-checklist-gemini.zip),
   [gtm-plan](https://github.com/codalio/codalio-blueprint/releases/latest/download/gtm-plan-gemini.zip).
2. Unzip each one. On Windows, right-click the file and choose **Extract
   All**. On a Mac, double-click it. You get a folder, such as
   `prd-builder-gemini`, with `SKILL.md` inside.
3. Go to [gemini.google.com](https://gemini.google.com) and click
   **Customize** in the sidebar. If you don't see it, click **More** first.
4. At the top, click **Skills**.
5. Click **Create**, then **Upload**.
6. In **Upload skill**, click **folder** and pick the unzipped folder. If your
   browser won't let you pick a folder, click **files** and pick `SKILL.md`,
   then add the files from its `references` folder, if it has one, in the next
   step.
7. Click **Continue**, check the details and click **Create**. Upload each
   skill separately.

The Claude and Gemini files are packed differently, so use the Gemini links
here.

## ChatGPT

You can upload Blueprint to ChatGPT yourself. One file holds all three skills.

1. Download
   [codalio-blueprint-founders.zip](https://github.com/codalio/codalio-blueprint/releases/latest/download/codalio-blueprint-founders.zip).
   Don't unzip it.
2. In ChatGPT, click **Plugins** in the left sidebar.
3. Click **Add**, then choose to upload a plugin.
4. Drag the ZIP file into the **New Plugin** box, or click **click to
   upload** and pick it.
5. Click **Add plugin**.

To use it: start a new chat, type **@** and pick **Codalio Blueprint for
Founders**. If ChatGPT shows **Chat** and **Work** tabs on the home page,
switch to **Work** first.

Blueprint will also be listed in ChatGPT's plugin directory once OpenAI has
reviewed it. Then you can add it from there without downloading anything.

## Or let your AI set it up

In any of these apps, or in a coding agent such as Claude Code, Codex or
Cursor, you can paste the link to this repo and ask the AI to set Blueprint up
for you:

> Set up the skills and plugins from https://github.com/codalio/codalio-blueprint
> for my project.

A coding agent can install them for your project. A chat app reads the repo
and walks you through the steps for that app, or uses the skill text in the
chat itself.

## Good to know

- **Your documents stay in the chat.** The skills don't save files anywhere.
  Copy what you want to keep.
- **Something wrong or unclear?** Open an issue at
  [github.com/codalio/codalio-blueprint/issues](https://github.com/codalio/codalio-blueprint/issues).
