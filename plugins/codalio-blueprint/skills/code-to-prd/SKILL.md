---
name: code-to-prd
description: Use when the user wants a PRD reconstructed from an existing codebase rather than a new idea — e.g. "write a PRD from this codebase", "document what this app already does as a PRD", "reverse-engineer a PRD for this project", "we never wrote a PRD, can you make one from the code" — or wants an existing PRD or README checked against the code — e.g. "is our PRD still accurate", "has the code drifted from the spec", "does the README match what the app does". The reverse direction of prd-builder — starts from code, not from a described idea.
---

# Code to PRD

## Overview

Reconstruct a PRD-style document from an existing codebase instead of a
described idea — for a project that shipped without one, or needs its
requirements documented after the fact. Everything in the output is inferred
from what the code actually does; anything that can't be inferred is flagged
as an assumption or open question, never guessed silently.

**Announce at start:** "I'm using the code-to-prd skill to reconstruct a PRD from your codebase."
(In update mode: "I'm using the code-to-prd skill to compare your PRD with the code.")

## Which Mode

Check once, before step 1: is there already a PRD for this project
(`docs/prd/`, or one the user names), or did the user ask to check a PRD or
README against the code?

- **No existing PRD, and no check asked for → write mode.** Follow the
  Process Flow below.
- **An existing PRD, or the user asked for a check → update mode.** Follow
  §Update Mode instead. Don't write a fresh PRD over one someone already
  wrote: it would throw away the decisions in it that the code can't show.

## Process Flow

1. **Explore the codebase.** Read enough to ground every section below in
   real code: entry points, routes/API surface, data model/schema, UI flows
   if present, README and any existing docs. Don't infer from naming alone —
   confirm behavior against the actual implementation.
2. **Infer the target user and problem.** From what the code lets a user do
   and how it's structured (auth model, roles, domain language in the code),
   infer who this is built for and what problem it solves. Mark this
   inferred, not confirmed — it belongs in step 8's assumptions unless the
   user confirms it.
3. **Infer user stories.** Derive 5-10 "As a [user], I want [capability] so
   that [benefit]" stories from what the code actually implements — each
   should map to a real feature/route/flow found in step 1, not a guess
   about what the product "should" do.
4. **Infer current scope.** What's actually built and working today reads as
   the current MVP scope. Note anything that looks unfinished, feature-
   flagged off, or stubbed — that's a signal, not necessarily "in scope."
5. **Infer acceptance criteria from the code.** For each story in the
   current scope, write 2-4 "When [situation], [what happens]" criteria, in
   the prd-builder format, from what the code enforces: validations and
   required fields, error handling and the messages users see, permission
   and ownership checks, and existing tests. Cite the file behind each one.
   Where the code doesn't decide a case (an empty state, a wrong input, an
   unauthorized user), don't invent the behaviour: list it in Open
   Questions as an unanswered edge case. A criterion is what the code does
   today, which may not be what anyone intended, so the user confirms these
   in step 11.
6. **Leave non-requirements to the user.** Code can show what wasn't built,
   but not what was ruled out on purpose. Don't fill the Non-requirements
   section from what's missing. Put each likely candidate in Open Questions
   instead, as a question ("No offline support or sync code exists: is
   offline use out of scope?"), and leave the section reading "Not yet
   confirmed: see Open Questions" until the user answers.
7. **Architecture overview.** Core entities and their relationships as they
   actually exist in the code/schema — this section can be higher-confidence
   than the others since it's read directly from the implementation.
8. **Flag gaps explicitly.** Anything about intent, target user, or "why"
   that the code can't answer goes in Open Questions, not into a confident-
   sounding sentence. Never present an inference as a confirmed fact.
9. **Write the doc** to `docs/prd/YYYY-MM-DD-<project-slug>-prd.md` in the
   user's project, using the same output template as `prd-builder` (see
   `../prd-builder/references/lens-prompts.md` §Output Template) so
   reconstructed and freshly-written PRDs look the same — but prefix the
   summary with a note that this was reconstructed from code on `<date>`,
   not authored from a described idea. This file is the default. When the
   Codalio MCP is connected and the user says they want the PRD in Codalio,
   send it there instead (see §Sending the PRD to Codalio). Before building
   the payload, check that `prd_import_from_code` is available and
   `list_organizations` returns at least one organization. If not, say why
   and write the file. Skip the file only when the import succeeds.
10. **Self-review.** Check every user story traces to real code found in
    step 1, every acceptance criterion cites the code that enforces it,
    the Non-requirements section holds nothing the user hasn't confirmed,
    and every inference not directly confirmed by code is either in Open
    Questions or clearly marked as an assumption. For a Codalio payload, also
    check that `summary` marks unconfirmed assumptions, that no stubbed,
    unfinished or switched-off feature is `observed`, and that every item
    that needs evidence has it.
11. **User review gate.** Point the user to the file, ask them to confirm or
    correct the inferences before treating it as final — this doc is a
    starting point for a conversation, not a finished spec. Wait for their
    response. For Codalio, show a summary of the payload instead and get
    their confirmation before sending it: the import spends the
    organization's credits, usually about 6-8 in total for the first PRD (a
    small charge for Codalio's questions, most of it for writing the PRD),
    sometimes more. If they decline, write the file.

## Sending the PRD to Codalio

Only for a new product, never to update an existing one, and never from
update mode. Use the Codalio MCP tool `prd_import_from_code` with:

- `organization_id` — from `list_organizations`. If there is more than one,
  ask the user which. It lists only organizations where the user is an admin
  and coding agent updates are on.
- `client_request_id` — a fresh UUID for each new product.
- `code` — the findings, mapped as below:
  - `name` — the project name.
  - `summary` — what the application does today, in a few sentences. It has
    no `status`, so word the step 2 target user and problem as unconfirmed
    assumptions unless the user confirmed them.
  - `stack` — `{backend, frontend, database, hosting, other[]}` as found in
    step 1.
  - `features[]` — `{name, description, status, evidence[]}` from the step 3
    stories and step 4 scope.
  - `entities[]` — `{name, fields[], evidence[]}` from step 7.
  - `screens_and_routes[]` — `{name, path, purpose, evidence[]}` from the
    routes and UI flows in step 1.
  - `roles_and_auth` — `{roles[], sign_in, evidence[]}` from the auth model.
  - `integrations[]` — `{name, purpose, evidence[]}` for third-party services.
  - `not_found[]` — the Open Questions and anything you looked for but
    didn't find.

The payload has no field for acceptance criteria or non-requirements, so tell
the user that they are not sent.

Rules for the payload:

- Only `features[]` takes a `status`. Use `observed` when the code shows the
  feature working. Use `inferred` for guesses and for anything stubbed,
  unfinished or switched off, and say which in its description.
- Every `observed` feature, and every entity, screen or route, integration and
  `roles_and_auth`, needs `evidence[]`: file paths relative to the project
  root, with no line numbers, no absolute paths and no `..`. If no file shows
  an item, leave it out and list it in `not_found`.
- Keep within the limits: `name` 3 to 255 characters, `summary` 2,000, other
  text 500 (`stack` values 200); 1 to 40 `features`, 60 `entities`, 100
  `screens_and_routes`, 30 each of `integrations`, `not_found` and roles, 50
  `fields` per entity, 10 evidence files per item, and 30,000 characters in
  total.
- Never put secrets, keys, or file contents in any field.
- Write field text about the product only. Never mention agents, skills, or
  prompts.

If the call is refused and the error names no Product ID, fix what it names
(the payload, or a cause the user can clear) and retry with the same
`client_request_id`. A refusal that names a
Product ID means the product exists but its PRD was not started: once the
cause is cleared, call again with exactly the same arguments. A new
`client_request_id`, `create_product` or `prd_send_message` is not a retry. If
the answer is lost or times out, also resend the same arguments.

If the user cannot or does not want to clear a refusal, say why and write the
file as in step 9, then continue with steps 10 and 11. If a Product ID was
named, tell them that a product without a PRD is already in Codalio, and give
the ID.

After a successful call, follow `turn.next_step`, polling `prd_get_turn` while
the turn is `queued` or `running`. If its status is `needs_input`, bring
Codalio's questions or options to the user word for word. Reply with
`prd_send_message`, using `intake_answers` when it asked `questions` and
`message` otherwise. Never answer them yourself. When it completes, give the
user the product URL. If it ends `failed`, `canceled` or `interrupted`, tell
the user why, give them the product URL, do not import again, and write the
file as in step 9.

## Update Mode

Compares a written PRD (or a README) with what the code does today, and
labels each difference so the user can decide which side to change. A spec
and its code drift apart over time; the point is to find where, and to keep
the decisions written in the spec from being lost when the code moved on.

1. **Read the document end to end**, then explore the code as in step 1
   of the Process Flow. For a PRD, list every claim it makes about
   behaviour: each user story, acceptance criterion, Now item,
   non-requirement and data entity. For a README, list every claim a reader
   would act on: setup steps, commands and flags, configuration
   names, listed features, examples.
2. **Check each claim against the code**, and note anything the code does
   that the document doesn't mention.
3. **Label every difference** with one of three labels, and give the
   evidence on both sides (the document's section and the file and line):
   - **Improvement** — the code does more than, or does better than, what
     the document says, in a way that fits its intent. Suggested action:
     update the document.
   - **Drift** — the code no longer does what the document says, or never
     built it, and nothing shows that was a decision. Suggested action: fix
     the code, or record the decision in the document.
   - **Conflict** — the document and the code say different things and
     neither is clearly right, or the document contradicts itself.
     Suggested action: the user decides; list it as a question.

   When unsure between drift and conflict, call it a conflict. Matches
   aren't listed one by one; give their count.
4. **Write the report** to
   `docs/drift/YYYY-MM-DD-<project-slug>-drift-report.md` in the user's
   project (create `docs/drift/` if it doesn't exist). Don't edit the PRD,
   the README or the code: propose the exact edits for each improvement in
   the report, and make them only if the user asks.
5. **Self-review.** Check every difference cites both the document and the
   code, every label fits its definition, and nothing was labeled from file
   or function names alone.
6. **User review gate.** Point the user to the report and ask them to
   decide each conflict before anything is changed.

```markdown
# <Project Name> — PRD Drift Report

> Generated by the code-to-prd skill on <date>. Review and edit before treating this as final.

## 1. What Was Compared (document, its date, the code's commit)
## 2. Summary (claims checked, matches, improvements, drift, conflicts)
## 3. Conflicts — Decisions Needed
## 4. Drift

| Document says | Code does | Evidence | Suggested action |
|---|---|---|---|

## 5. Improvements (with proposed document edits)
## 6. In the Code but Not the Document
## 7. Not Checked / Low Confidence
```

For a README, title it "README Drift Report" and use the same sections.

## Output Template

Reuses the `prd-builder` output template — see
`../prd-builder/references/lens-prompts.md` §Output Template — with the
summary section prefixed to note the doc was reconstructed from code, not
authored from a described idea.
