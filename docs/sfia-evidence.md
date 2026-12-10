# SFIA Level 3 evidence — Project 1

**Candidate:** Tshepiso Freddy Thosago
**Project:** Appointment Booking API (Sparkle Wash, car wash in Daveyton)
**Repository:** https://github.com/tshepisofrominnostation/sparkle-wash-booking-api
**Release:** v1.0.0
**Submitted:** 10 December 2026

## Summary

| Skill | What the brief asks for | Where the evidence is | Status |
|---|---|---|---|
| PROG | Working API, at least 6 endpoints, clean code | `src/`, README | Done |
| DESN | One-page design: endpoint table, data model, flow diagram | `docs/design.md` | Done |
| CFMG | Branches, 3 or more pull requests, meaningful commits, tag v1.0.0, CHANGELOG | PRs #1 to #8, `CHANGELOG.md`, tag v1.0.0 | Done |
| TEST | Test plan, 8 or more automated tests including double booking, results recorded | `tests/`, `docs/test-log.md` | Done, 20 tests |
| SINT | GitHub Actions workflow that installs, runs tests and fails on errors | `.github/workflows/ci.yml` | See action below |
| SYSP | Runs from the README on a fresh machine | `Dockerfile`, README quick start | Done, verified on a clean clone |

## PROG — Programming and build

I built a REST API in Node.js and Express that lets a customer see free slots, book a wash, reschedule it and cancel it. It has eight endpoints, two more than the six required. Services carry real durations, and the site has two bays, so a booking is only refused when every bay is busy for part of that time. All booking rules live in `src/bookings.js`, separate from the HTTP layer, so the rules can be tested without starting a server.

- Endpoints and routes: `src/app.js`
- Booking rules: `src/bookings.js`
- How to run it: `README.md`

## DESN — Systems design

The design document records the endpoint table with the status code each route can return, the booking and customer data model, a booking-flow diagram, the three decisions that shaped the build, and the known limits. It matches what was built, including the 409 refusal for a double booking.

- Design document: `docs/design.md`

## CFMG — Change management and feature development

The work went through eight feature branches and eight pull requests, each merged into `main` with a merge commit, so the history shows the work in reviewable steps rather than one large commit. Version 1.0.0 is tagged and released, and the CHANGELOG records the release.

- [PR #1](https://github.com/tshepisofrominnostation/sparkle-wash-booking-api/pull/1) booking rules and conflict detection
- [PR #2](https://github.com/tshepisofrominnostation/sparkle-wash-booking-api/pull/2) REST API
- [PR #3](https://github.com/tshepisofrominnostation/sparkle-wash-booking-api/pull/3) booking page
- [PR #4](https://github.com/tshepisofrominnostation/sparkle-wash-booking-api/pull/4) Dockerfile
- [PR #5](https://github.com/tshepisofrominnostation/sparkle-wash-booking-api/pull/5) design document and test log
- [PR #6](https://github.com/tshepisofrominnostation/sparkle-wash-booking-api/pull/6) README and changelog
- [PR #7](https://github.com/tshepisofrominnostation/sparkle-wash-booking-api/pull/7) Postman collection
- [PR #8](https://github.com/tshepisofrominnostation/sparkle-wash-booking-api/pull/8) plainer README
- Tag: https://github.com/tshepisofrominnostation/sparkle-wash-booking-api/releases/tag/v1.0.0

## TEST — Testing

There are 20 automated tests, against the eight required, run with the built-in Node test runner so there is nothing extra to install. They cover the cases that break booking systems: a third car at a busy time is refused, a start time in the middle of a wash is refused, back-to-back bookings are allowed, a Sunday is refused, a wash that would run past closing is refused, an impossible date like 31 February is rejected rather than rolled over, and bad input never produces a 500.

I also checked the tests can fail. I broke the code three ways on purpose: disabling overlap detection failed seven tests, an off-by-one on the boundary failed three, and allowing past bookings failed two. The results are recorded with dates.

- Tests: `tests/bookings.test.js` and `tests/api.test.js`
- Recorded results, including the three deliberate failures: `docs/test-log.md`

## SINT — Systems integration

The pipeline installs with `npm ci`, runs the full suite on Node 20 and Node 22 in parallel, then builds the Docker image and starts the container to confirm it answers `/health`. A failing test fails the build, which is what makes it useful rather than decorative.

It has caught a real defect. The first run passed on Node 22 and failed on Node 20, because the test script relied on glob expansion that only newer Node versions perform. The fix was to let the test runner discover the files itself. Both versions have been green since.

- Workflow: [.github/workflows/ci.yml](../.github/workflows/ci.yml)
- Green run, Node 20, Node 22 and Docker: [Actions](../../actions/workflows/ci.yml)
- Badge: shown at the top of the README

## SYSP — Systems installation and deployment

The project runs from the README on a fresh machine: clone, `npm install`, `npm start`. I verified this by cloning the repository into an empty directory, installing, running all 20 tests and starting the server, where the booking page loaded and a booking was created. A Dockerfile is included for a one-command run, with a non-root user and a health check.

- Dockerfile: `Dockerfile`
- Fresh-machine steps: `README.md`, Quick start

## How to check any of this in two minutes

1. Open the repository and read the README.
2. `npm install` then `npm test` gives 20 passing tests.
3. `npm start`, then open http://localhost:3000 and book a wash.
4. Open `docs/design.md` for the design, `docs/test-log.md` for the test evidence, and the Pull requests tab for the eight reviews.
