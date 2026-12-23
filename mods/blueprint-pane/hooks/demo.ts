// Sample data for screenshots and demos: /blueprint demo loads it, /blueprint demo off clears it.
// A made-up project (PawPal, a dog-walking marketplace). Nothing here is written to disk.
import type { Doc, Progress } from '../types'

export const DEMO_PREFIX = 'demo:'

export const DEMO_PROGRESS: Progress = {
  status: {
    'prd-builder': 'done', 'mvp-checklist': 'done', 'gtm-plan': 'done',
    'secure-coding': 'done', 'test-planning': 'done', 'efficient-coding': 'running',
    'code-quality': 'done',
  },
  editedSinceReview: true,
  hasEdited: true,
}

const day = 86_400_000
const at = (daysAgo: number) => Date.UTC(2026, 11, 8, 15) - daysAgo * day

export const DEMO_DOCS: Doc[] = [
  {
    path: `${DEMO_PREFIX}docs/code-quality/2026-12-08-pawpal-quality.md`, kind: 'Code quality report', name: '2026-12-08-pawpal-quality', mtimeMs: at(0),
    text: `# PawPal: code quality score

**Overall: 7.4 / 10** (graded against public open-source benchmarks for apps of this size)

| Area | Score | In plain words |
| --- | --- | --- |
| Readability | 8.1 | Files are short and named clearly. |
| Duplication | 6.2 | The booking and rebooking screens repeat the same pricing logic. |
| Test coverage of risky code | 6.8 | Payments are tested; walker payouts are not. |
| Dependency health | 8.5 | Two packages are a year out of date, none has a known security issue. |

## What to do next
1. Move the pricing logic into one place, so a price change is made once.
2. Add tests for walker payouts before the first real payout.
`,
  },
  {
    path: `${DEMO_PREFIX}docs/mvp-progress/2026-12-08-mvp-progress.md`, kind: 'MVP progress', name: '2026-12-08-mvp-progress', mtimeMs: at(0) - 3_600_000,
    text: `# PawPal: MVP progress

MVP progress: 3 of 4 planned features done (75%)

| Feature in version 1 | Status | What is left |
| --- | --- | --- |
| Owners find walkers nearby and book a walk | Done | |
| Walkers accept or decline, and mark a walk started and finished | Done | |
| Owners pay in the app; walkers are paid weekly | Partly done | Owners can pay. Weekly walker payouts are not built yet. |
| A live map of the walk | Done | |
`,
  },
  {
    path: `${DEMO_PREFIX}docs/test-plan/2026-12-07-pawpal-test-plan.md`, kind: 'Test plan', name: '2026-12-07-pawpal-test-plan', mtimeMs: at(1),
    text: `# PawPal: what to test before launch

Ordered by what would fail quietly and cost the most.

1. **A walker is paid twice for one walk.** Test the payout job running twice on the same day. *Integration test.*
2. **An owner is charged for a cancelled walk.** Test cancelling inside and outside the 2-hour window. *Integration test.*
3. **Two owners book the same walker for the same slot.** Test two bookings arriving together. *Integration test.*
4. **The booking button does nothing on a slow connection.** *One end-to-end test on a throttled network.*

Skipped on purpose: pixel checks of the profile page, and unit tests for code that only formats dates.
`,
  },
  {
    path: `${DEMO_PREFIX}docs/security/2026-12-07-pawpal-safety.md`, kind: 'Security audit', name: '2026-12-07-pawpal-safety', mtimeMs: at(1),
    text: `# PawPal: security audit

**2 problems found: 1 High, 1 Medium.** Fix the High one before any real users sign up.

## High: any signed-in owner can see any walker's home address
**What's at risk:** a stranger could find where a walker lives.
**Why:** \`GET /api/walkers/:id\` returns the full walker record, including \`homeAddress\`, to every signed-in user.
**Fix first:** return only the public profile, and show private fields only to the walker themselves.

## Medium: password reset links never expire
**What's at risk:** an old reset email in someone's inbox can still take over the account.
**Fix:** make reset links expire after one hour and work only once.

## Checked and fine
- Owners can only cancel their own bookings.
- Payment details never reach PawPal's servers; the payment provider holds them.
`,
  },
  {
    path: `${DEMO_PREFIX}docs/gtm/2026-12-06-pawpal-launch.md`, kind: 'Launch & go-to-market plan', name: '2026-12-06-pawpal-launch', mtimeMs: at(2),
    text: `# PawPal: launch plan

**Positioning:** Book a vetted local dog walker in two taps, and see every walk on a map.

## Channels, best first
1. **Partner with 3 dog daycares in one neighbourhood.** They have the owners and turn away overflow walks.
2. **Walker referrals.** Each walker brings their existing clients; pay a bonus after 5 walks.
3. **Local Facebook and Nextdoor groups.** Free, and where owners already ask for walkers.

## Pricing
Owners pay per walk. PawPal keeps 15%. No subscription in version 1.

## Launch steps
- Weeks 1 to 2: sign up 20 walkers in one neighbourhood.
- Weeks 3 to 4: open to owners through the daycare partners.
- Week 6: decide on a second neighbourhood from repeat-booking rate.
`,
  },
  {
    path: `${DEMO_PREFIX}docs/mvp/2026-12-06-pawpal-mvp.md`, kind: 'V1 scope', name: '2026-12-06-pawpal-mvp', mtimeMs: at(2),
    text: `# PawPal: version 1 scope

## In version 1
- Owners find walkers nearby and book a walk.
- Walkers accept or decline, and mark a walk started and finished.
- Owners pay in the app; walkers are paid weekly.
- A live map of the walk.

## Waits for version 2
- Reviews and ratings: needs enough walks to be useful.
- Recurring weekly bookings.

## Cut
- In-app chat. Phone and text already work; adds moderation work.
- Group walks. Insurance questions first.

## Version 1 is done when
20 owners have each booked at least 3 walks, with no payment errors.
`,
  },
  {
    path: `${DEMO_PREFIX}docs/prd/2026-12-05-pawpal-prd.md`, kind: 'PRD', name: '2026-12-05-pawpal-prd', mtimeMs: at(3),
    text: `# PawPal: product requirements

**Elevator pitch:** PawPal helps busy dog owners book a trusted local walker in two taps and see every walk on a map.

## Who it is for
- **Owners** who work long days and need a midday walk.
- **Independent walkers** who want more clients without running their own website.

## The problem
Owners find walkers through word of mouth and group chats. They can't tell who is reliable, and they never know whether the walk happened.

## User stories
- As an owner, I can see walkers near me with their price and availability.
- As an owner, I can book and pay for a walk in under a minute.
- As an owner, I can see the walk route when it is done.
- As a walker, I can set the hours and areas I work in.

## Data
Owners, dogs, walkers, bookings, walks (with a route), payments, payouts.

## Go to market
Start in one neighbourhood through dog daycares. Owners pay per walk; PawPal keeps 15%.

## Open questions
- Do walkers need background checks before the first walk, or before the fifth?
`,
  },
]
