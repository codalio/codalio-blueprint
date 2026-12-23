# codalio-blueprint

This extension adds 14 skills built around a plan-then-review loop. Plan what
to build before you prompt, then review and measure what the agent produced.

Each skill lives in `skills/<name>/SKILL.md`. When a request matches one of
the skills below, read that file and follow its process.

## Plan

- **prd-builder**: turn a product idea into a written PRD. Runs product and
  scope, architecture-lite and GTM-lite lenses, then combines them into one
  document.
- **mvp-checklist**: scope or re-scope an MVP, with an explicit cut list and
  v1 done criteria.
- **gtm-plan**: write a full go-to-market plan covering channels, pricing and
  a phased launch sequence.
- **arch-evaluation**: assess an existing codebase's architecture and tech
  debt against stated requirements.
- **doc-generation**: turn an approved PRD into a backlog, an API contract
  sketch or an onboarding doc.
- **code-to-prd**: reconstruct a PRD from an existing codebase.
- **ticket-plan**: turn a PRD or one request into reviewed tickets in a
  markdown plan file that a coding agent builds from.
- **bug-ticket**: find a bug's cause and write it into the plan file as a
  ticket with a reviewed fix plan.

## Review

- **secure-coding**: review a change for authorization and data-exposure
  defects before it ships.
- **efficient-coding**: review a change for performance cost, in order of
  impact.
- **regression-analysis**: trace what a change could break through its
  consumers, ranked by how silently each failure would happen.
- **test-planning**: decide which tests must exist before a change ships, and
  at which tier.

## Measure

- **code-quality**: measure a codebase or a change on reproducible quality
  metrics, graded against named public benchmarks.
- **productivity-metrics**: measure delivery from the repo's git and GitHub
  history.
