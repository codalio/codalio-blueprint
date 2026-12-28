# Mopsy: checking and fixing a vibe-coded app with Blueprint

A small home-cleaning booking app, built with AI, before and after a review with [Codalio Blueprint](https://github.com/codalio/codalio-blueprint). Everything here comes from one run on December 28, 2026, so you can check the numbers yourself.

> **Demo only. Don't put either version online.** The app contains known security holes and demo passwords on purpose. The people, addresses and door codes are made up. Run it on your own computer, on a network you trust.

## What's here

| Folder | What it is |
|---|---|
| [`before/`](before) | The app as it was first reviewed, holes included |
| [`after/`](after) | The app after the fixes, with 19 tests |
| [`reports/`](reports) | What Claude wrote using the Blueprint skills |

The reports, in the order they were made:

1. [Security review](reports/2026-12-28-whole-app-security-review.md): five holes, with steps to reproduce each one
2. [First code quality score](reports/2026-12-28-whole-app-code-quality-assessment.md): 3 out of 10, gate fails
3. [PRD written from the code](reports/2026-12-28-mopsy-booking-app-prd.md), updated with the owner's rules
4. [Code quality score after the fixes](reports/2026-12-28-whole-app-after-fixes-code-quality-assessment.md): 5.5 out of 10, gate passes

A short status note was added to the top of reports 1 and 2 after the fixes. The rest of each is as it was written.

## Before and after

| | Before | After |
|---|---|---|
| Security holes confirmed | 5 | 1 still open |
| Score | 3 / 10 | 5.5 / 10 |
| Quality gate | Fail | Pass |
| Tests | None | 19 of 19 pass |

**The open hole:** the demo owner's password is still in `after/server/db.js`. The demo logins were kept so the app can be tried. The quality gate can't see it, so a pass doesn't mean the app is safe to launch.

The score is Claude's judgment of code that Claude fixed. Another reviewer could score it differently.

## Try it

You need Node 22.13 or newer.

```
cd before
npm install
npm start
```

Open http://localhost:3000 and log in as `dana@example.com` with the password `demo-dana`. Open booking 1042, then change the number in the address to 1043. In `before/` you see Marcus's door code. Stop the app, do the same in `after/`, and you get "Booking not found."

To run the tests:

```
cd after
npm install
npm test
```
