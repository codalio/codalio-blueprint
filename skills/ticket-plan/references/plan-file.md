# The plan file

One file per project holds every ticket:
`docs/plan/<project-slug>-plan.md` in the user's project (create
`docs/plan/` if it doesn't exist). The slug is the product name from the
PRD's title, or the repository's name when there is no PRD, in lowercase
with hyphens: `pawroute`, `tool-share`. The file isn't dated, because it is
updated for as long as the project runs. Both the ticket-plan and the
bug-ticket skill write to it with this format.

Plain markdown only, so that a person can read it and any coding agent or
development workflow can build from it.

## File template

```markdown
# <Project Name>: Plan

> Started by the <skill name> skill on <date> from `docs/prd/<source-prd-filename>`. Last updated <date>.
> This file is the source of truth for what gets built. Change tickets here, not in copies.

## Tickets

| ID | Title | Type | Status | Depends on | PRD |
|---|---|---|---|---|---|
| T-001 | <title> | Feature | To do | none | US-03 |

<tickets, newest last>
```

With no PRD, the first line says `with no PRD` instead of naming a file.
Update the `Last updated` date on every write.

## Ticket template

IDs run `T-001`, `T-002` and so on, and are never reused, even when a ticket
is dropped. A dropped ticket keeps its section, with status `Dropped` and
one line saying why.

```markdown
---

### T-001: <title, starting with a verb>

- **Type:** Feature | Bug | Chore
- **Status:** To do | Blocked | In progress | In review | Done | Dropped
- **PRD:** <the PRD's own ID or section, e.g. "US-03" or "MVP scope (Now), story 3">, or none
- **Depends on:** <ticket IDs>, or none
- **Tracker:** <link, if the ticket was copied to an issue tracker>, or none

**Why.** <one or two sentences: the user problem, in the owner's words>

**Done when**
- [ ] <a result someone can check, not a task>
- [ ] <...>

**Affected pathways**

| Pathway | Effect | Why |
|---|---|---|
| <route, link, dialog, email, job...> | affected / needs a decision | <reason> |

<n> other pathways checked and unaffected.

**Review findings**
- **Blocker:** <finding and the evidence for it>
- **Major:** <...>
- **Minor:** <...>
- **Solid:** <what to keep from the draft>

**Plan**
1. <step> (`path/to/file`)
2. <...>

**Tests**
- <the test, and what it proves>

**Rollout and rollback**
<how it ships, any setting it needs, and how to undo it>

**Before / after**
<Mermaid diagrams in code fences>

**Mock-up**
<text wireframe in a code fence, the copy table, the sources applied, and the path to the HTML file>

**Open questions**
- <what still needs a decision, who makes it, and your recommendation>
```

`Blocked` means a decision or a PRD change is waiting; the ticket's Open
questions say which. Don't build a `Blocked` ticket, or a ticket that
depends on one.

Types: **Feature** for anything users see or use, including a wording
change; **Bug** for behaviour that differs from what the PRD or the user
expects; **Chore** for work with no visible change (storage, tests,
upgrades).

Leave out a section that doesn't apply: no pathways for a new project with
no code, no review findings without a draft, no diagrams when no flow
changes, no mock-up when nothing people see or read changes. Keep Why, Done
when, Plan, Tests and Open questions on every ticket, and write "None" when
there are no open questions. A proposed change to the PRD goes under Open
questions, with the section and the suggested wording.

## Bug tickets

A bug ticket has `Type: Bug` and adds these after **Why**:

```markdown
**Reported by.** <where the report came from: a link to the message or ticket, and a first name at most>

**Steps to reproduce**
1. <step>

**Expected.** <what should happen, and the PRD section that says so>

**Actual.** <what happens>

**Cause.** <the root cause, with file paths and line numbers>
```

Its first test is the regression test: it fails before the fix and passes
after it. Its Rollout and rollback says who was already affected, and what,
if anything, to do for them.

## Updating a ticket

Edit a `To do` or `Blocked` ticket in place. Don't add a second copy.

Once a ticket is `In progress`, `In review`, `Done` or `Dropped`, only its
status and `Tracker` link change. It is the record of what was built or
decided. Put a later change in a new ticket that names the old one in its
Why. The new ticket depends on the old one, unless the old one is `Dropped`.

Keep the index table in step with each ticket's title, type, status,
dependencies and PRD section.
