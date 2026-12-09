---
name: code-to-prd
description: Use when the user wants a PRD reconstructed from an existing codebase rather than a new idea — e.g. "write a PRD from this codebase", "document what this app already does as a PRD", "reverse-engineer a PRD for this project", "we never wrote a PRD, can you make one from the code". The reverse direction of prd-builder — starts from code, not from a described idea.
---

# Code to PRD

## Overview

Reconstruct a PRD-style document from an existing codebase instead of a
described idea — for a project that shipped without one, or needs its
requirements documented after the fact. Everything in the output is inferred
from what the code actually does; anything that can't be inferred is flagged
as an assumption or open question, never guessed silently.

**Announce at start:** "I'm using the code-to-prd skill to reconstruct a PRD from your codebase."

## Process Flow

1. **Explore the codebase.** Read enough to ground every section below in
   real code: entry points, routes/API surface, data model/schema, UI flows
   if present, README and any existing docs. Don't infer from naming alone —
   confirm behavior against the actual implementation.
2. **Infer the target user and problem.** From what the code lets a user do
   and how it's structured (auth model, roles, domain language in the code),
   infer who this is built for and what problem it solves. Mark this
   inferred, not confirmed — it belongs in step 6's assumptions unless the
   user confirms it.
3. **Infer user stories.** Derive 5-10 "As a [user], I want [capability] so
   that [benefit]" stories from what the code actually implements — each
   should map to a real feature/route/flow found in step 1, not a guess
   about what the product "should" do.
4. **Infer current scope.** What's actually built and working today reads as
   the current MVP scope. Note anything that looks unfinished, feature-
   flagged off, or stubbed — that's a signal, not necessarily "in scope."
5. **Architecture overview.** Core entities and their relationships as they
   actually exist in the code/schema — this section can be higher-confidence
   than the others since it's read directly from the implementation.
6. **Flag gaps explicitly.** Anything about intent, target user, or "why"
   that the code can't answer goes in Open Questions, not into a confident-
   sounding sentence. Never present an inference as a confirmed fact.
7. **Write the doc** to `docs/prd/YYYY-MM-DD-<project-slug>-prd.md` in the
   user's project, using the same output template as `prd-builder` (see
   `../prd-builder/references/lens-prompts.md` §Output Template) so
   reconstructed and freshly-written PRDs look the same — but prefix the
   summary with a note that this was reconstructed from code on `<date>`,
   not authored from a described idea. This file is the default. Only when
   the Codalio MCP is connected and the user says they want the PRD in
   Codalio, build the import payload instead (see §Sending the PRD to
   Codalio) and write no file.
8. **Self-review.** Check every user story traces to real code found in step
   1, and every inference not directly confirmed by code is either in Open
   Questions or clearly marked as an assumption. For a Codalio payload, also
   check every `observed` item has evidence paths.
9. **User review gate.** Point the user to the file, ask them to confirm or
   correct the inferences before treating it as final — this doc is a
   starting point for a conversation, not a finished spec. Wait for their
   response. For Codalio, show a summary of the payload instead and get
   their confirmation before sending it: the import spends credits (about
   6-8 per turn).

## Sending the PRD to Codalio

Only for a new product, never to update an existing one. Use the Codalio MCP
tool `prd_import_from_code` with:

- `organization_id` — from `list_organizations`. If there is more than one,
  ask the user which.
- `client_request_id` — a fresh UUID. Reuse the same one when you retry after
  a refusal.
- `code` — the findings, mapped as below:
  - `name`, `summary` — the project name and the step 2 problem statement.
  - `stack` — `{backend, frontend, database, hosting, other[]}` as found in
    step 1.
  - `features[]` — `{name, description, status, evidence[]}` from the step 3
    stories and step 4 scope.
  - `entities[]` — `{name, fields[], evidence}` from step 5.
  - `screens_and_routes[]` — `{name, path, purpose, evidence}` from the
    routes and UI flows in step 1.
  - `roles_and_auth` — `{roles[], sign_in, evidence}` from the auth model.
  - `integrations[]` — `{name, purpose, evidence}` for third-party services.
  - `not_found[]` — the Open Questions and anything you looked for but
    didn't find.

Rules for the payload:

- `status` is `observed` when the code confirms it and `inferred` for
  anything this skill marks as inferred.
- Every observed item needs evidence: file paths relative to the project
  root. No absolute paths, no `..`.
- Never put secrets, keys, or file contents in any field.
- Write field text about the product only. Never mention agents, skills, or
  prompts.

After the call, poll `prd_get_turn` with the returned turn id until it
completes. If its status is `needs_input`, bring Codalio's questions to the
user word for word and send their answers through `prd_send_message` with
`intake_answers`. Never answer them yourself. When it completes, give the
user the product URL.

## Output Template

Reuses the `prd-builder` output template — see
`../prd-builder/references/lens-prompts.md` §Output Template — with the
summary section prefixed to note the doc was reconstructed from code, not
authored from a described idea.
