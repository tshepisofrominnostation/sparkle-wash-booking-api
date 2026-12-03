# Test plan and test log

## Test plan

| Area | What is proven | Tooling |
|---|---|---|
| Booking rules (unit) | Overlap maths, bay assignment, validation, reschedule, cancel, availability | `node:test`, no server |
| HTTP behaviour (integration) | Status codes, error shape, full create to cancel flow over real HTTP | `node:test` and `fetch` against a real Express server on a random port |
| Double booking | Third car rejected, mid-wash overlap rejected, back-to-back allowed, slot freed after cancel or reschedule | Both layers |

Rules for writing the tests:

- A fixed clock (`NOW` = Thu 3 Dec 2026 09:00) so "in the past" never depends on the day the tests run.
- Every test builds its own data. No test relies on another test's leftovers.
- The memory store replaces the JSON file, so tests never touch the disk.

## Test log

Run with `npm test`.

| Date | Environment | Result | Notes |
|---|---|---|---|
| 2026-12-03 | Node 24, local | **20 passed, 0 failed** | First full run, 14 unit and 6 integration tests |

### Test quality check: do the tests actually fail when the code is wrong?

On 2026-12-03 the booking rules were deliberately broken, three ways, to confirm the suite catches real bugs. The source was restored byte for byte afterwards and the suite returned to 20 of 20.

| Deliberate bug | Tests that failed | Caught? |
|---|---|---|
| `overlaps()` always returns false (double booking switched off) | 7 | Yes |
| `<=` instead of `<` (back-to-back wrongly treated as a clash) | 3 | Yes |
| Past-date check removed | 2 | Yes |

### Defect log

| # | Found | Defect | Cause | Fix |
|---|---|---|---|---|
| 1 | 2026-12-03 | `npm test` crashed with `Cannot find module .../tests` | `node --test tests/` treats the folder as a file on newer Node versions | Use the glob `node --test "tests/*.test.js"` |
| 2 | 2026-12-03 | A manual check appeared to show a reschedule onto a busy slot succeeding | **Not a code bug.** The throwaway script reused a list it had already modified, so the scenario was not what it claimed | Re-ran the exact scenario against the real function (correctly threw `DOUBLE_BOOKING`); every automated test builds fresh data |
