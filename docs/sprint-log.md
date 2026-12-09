# Sprint log

Two one-week sprints across the December sprint (30 Nov to 11 Dec 2026). Work is
tracked in Issues, grouped by milestone, sized in story points.

## Sprint 1: build the API (30 Nov to 4 Dec)

**Goal:** a working booking API, tested, documented and released.

| Points committed | Points delivered |
|---|---|
| 22 | 22 |

Shipped: booking rules with two bays and clash detection (#11), eight REST endpoints
(#12), the booking page (#13), the Docker image (#14), the design document and test log
(#15), README and v1.0.0 release (#16), the Postman collection (#17).

## Sprint 2: submission week (7 to 11 Dec)

**Goal:** every marked deliverable present, with evidence a marker can check.

| Points committed | Points delivered | Remaining |
|---|---|---|
| 12 | 6 | 6 |

Shipped: plain-language README (#18), SFIA evidence sheet (#19), demo script (#20).

Still open: the CI pipeline (#21, blocked on workflow scope), refreshing the SINT
evidence after the first green run (#22), and the timed rehearsal plus early submission
(#23).

## Velocity

22 points in Sprint 1, the first sprint, so treat it as a baseline rather than a
forecast. Sprint 2 was deliberately lighter because most of the engineering was already
done and the remaining work is evidence and presentation.

## Retro

**Went well:** the API was test-first enough that the mutation checks caught real gaps,
and the pull-request habit kept main clean.

**Change next sprint:** check the deliverable checklist against the brief before
building features, not after. The SFIA evidence sheet and demo script were both worth
more marks than any extra endpoint, and both were nearly missed.
