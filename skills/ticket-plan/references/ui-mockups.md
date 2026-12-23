# Mock-ups and copy

Read this before drawing any mock-up or writing any text people see or
read: screens, and also emails, notifications and other messages.

## Who it's for

Before drawing anything, confirm who will use this screen. Take the default
from the PRD's target user. If the PRD names none, the default is people who
aren't developers. Confirm it with the user, with the default as the
recommended option, unless the request already names the audience. Ask it
in the skill's one round of questions, which comes before the mock-ups. The
answer sets the vocabulary, how much technical detail sits behind an info
icon, and how dense the screen can be.

## Design source

Use the project's own design source before every mock-up: a design document
(`DESIGN.md` or similar), design tokens, a theme file or a style guide. Take
every color, font, radius and shadow from it, and use its token names in the
notes. If the project has none, read the existing components and match them
(next section). Don't invent a palette. If the mock-up needs something the
design source doesn't cover, put it under Open questions.

If the app has no styling at all (browser defaults), draw Current that way
too. Proposed keeps the plain look unless the ticket is about styling, and
the notes say there are no tokens to use.

## Match the existing components

A mock-up that doesn't look like the real app gets rejected. For any
component that exists today, or any new one that sits next to existing
ones:

1. **Find it.** Search the code for the component's name, its visible text
   and its route. Open the file, not only the search hit. Check the shared
   components folder first, then the feature folder.
2. **Read how it looks.** Note the UI library components it uses and their
   options, the styling approach (utility classes, CSS modules, theme
   tokens), the heading level, the icons, the empty, loading and error
   states, and the wording.
3. **Look at the real screen when it is cheap**: a dev server that is
   already running, a screenshot from the user, or one start command that
   comes up in under a minute without databases or outside services. Don't
   start more than that only to see one screen.
4. **Draw Current first** for a changed component, from the code, and check
   it against the real screen. If an earlier ticket in the plan changes the
   same component, Current is what that ticket leaves; say so. Proposed changes only what the ticket needs,
   and everything else stays identical.
5. **Say what you matched.** In each frame's notes, give the source file of
   the component you copied, or say it is new and name the nearest existing
   component and why it didn't fit. If you couldn't find a component, put
   that under Open questions.

If the design can't be built with the project's existing components and
styling approach, simplify it until it can.

## Research

If you can search the web, look up current UI and UX practice for this kind
of component (forms, empty states, error messages, settings, tooltips)
before drawing. A few searches are enough. Prefer primary sources: W3C, MDN, Nielsen Norman Group,
Baymard, and published design systems. In the notes, name each practice you
applied and link its source.

## Words on screen

- **Plain words first, the technical term one click away.** Show the words
  users use, and put the technical name behind an info icon.
- **One name per thing.** Pick the plain word and use it everywhere: in
  headings, tabs, buttons, tooltips, tables, empty and error states, the
  narrow frame and the copy table.
- **No raw field names.** Show "Suggested category", never
  `suggested_category`.
- **Say what the user gets or does**, not how it works: "Publish your
  site", not "Deploy build artifacts".
- **Short.** Buttons 1 to 3 words, starting with a verb. Headings under 6
  words. Helper lines under 12 words. A message that has to carry details
  (a confirmation naming the day and the dog) can be longer, but keep each
  sentence short.
- **Errors** say what happened and what to do next, with no blame and no
  codes: "Couldn't save. Try again."
- **Empty states** say what goes here and offer the one action that fills
  it.
- Sentence case. No exclamation marks. No emoji.
- **The PRD wins.** When the PRD prescribes wording or behaviour that breaks
  a rule here, follow the PRD in Proposed and put the suggested change under
  Open questions. When the user asks to change wording the PRD prescribes,
  draw the user's new words, mark the ticket `Blocked` and put the PRD
  change under Open questions.
- **Emails and other messages** follow the same rules. When their wording
  changes, show them as a text frame with the subject line, and add them to
  the copy table.

### Info icons

Only for a technical term the user has to see. A screen with none needs no
info icon.

- A small "i" button right next to the term. A real button with an
  accessible name ("About <term>") that says whether it is open.
- Opens on hover, keyboard focus, and click or tap, because hover alone
  doesn't work on touch screens.
- Stays open while the pointer is over it, and closes with Escape, a second
  click or a click elsewhere (WCAG 1.4.13).
- Never the only place for something the user needs to finish the task.

## UX checks

For each mock-up, check and state the answer for:

- One primary action, and it is clearly the primary one.
- States: default, empty, loading, error, success and disabled. Draw the
  ones that change and list the rest as unchanged.
- Narrow screens: what stacks, and what drops first.
- Accessibility: contrast, focus order, labels on inputs, and no status shown
  by color alone.
- Costly or destructive actions (paying, deleting, publishing) ask for
  confirmation and say the consequence in plain words.
- Advanced options sit behind one link, not in the default view.

## The HTML file

Make one HTML file for any new or changed screen. A change only to an email
or message needs just the text frame.

- Self-contained: all CSS in one `<style>` block, and no external fonts,
  scripts, images or requests, so it opens offline.
- Save it as `docs/plan/mockups/<ticket-id>-<short-slug>.html`, and give
  that path in the ticket's Mock-up section.
- Put the design source's colors, type sizes, radii and shadows in CSS
  variables at the top, and build every frame from them. Add a light and
  dark toggle if the app has both themes.
- One section per component. For a changed component, Current and Proposed
  side by side, one frame per state that changes, plus a narrow frame if the
  layout changes.
- Under each frame, a short list: what changed and why, the design tokens
  used, and the source file of the component it copies.
- The HTML is a picture, not the implementation. The real code follows the
  project's own styling rules.

## The text version in the ticket

The plan file must make sense without opening the HTML. For each component,
add a text wireframe in a code fence, and one copy table for the ticket:

```
+--------------------------------+
| Publish your site              |
| Version  [ Latest v ]          |
|                                |
| [ Publish ]                    |
| Not published yet              |
+--------------------------------+
```

| Where | Current | Proposed | Why |
|---|---|---|---|
| Button | Initiate deployment | Publish | Plain verb, one word |

## Sources

Start from these, and look for newer guidance when you can search the web.

- [WCAG 2.2, Content on Hover or Focus (1.4.13)](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus)
- [MDN, ARIA tooltip role](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Roles/tooltip_role)
- [Nielsen Norman Group, technical jargon](https://www.nngroup.com/articles/technical-jargon/)
- [Baymard, inline form validation](https://baymard.com/blog/inline-form-validation)
- [Nielsen Norman Group, error message guidelines](https://www.nngroup.com/articles/errors-forms-design-guidelines/)
