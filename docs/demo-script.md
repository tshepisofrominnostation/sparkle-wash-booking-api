# 5-minute demo script

## Before you start

- Terminal in the project folder, `npm start` already running.
- Browser tab on http://localhost:3000, one tab on the repo Pull requests page.
- Second terminal ready for `npm test`.
- Close Slack, email and anything that pops up.

## The five minutes

**0:00 to 0:40 — What it is.** "Small businesses in Johannesburg take bookings on WhatsApp and double-book. I built the API behind a car wash booking app: customers see free times, book, reschedule and cancel. It is Node and Express, and it has eight endpoints."

**0:40 to 1:30 — The one interesting decision.** "A car wash is not a salon chair. Each service has a duration, and there are two bays, so a clash is an overlap of time ranges, not two identical times. A wash ending at 10:00 and one starting at 10:00 do not clash. Only when both bays are busy is the booking refused."

**1:30 to 2:30 — Book a wash live.** Fill the form, pick a slot, book. "That is a booking, stored and routed to bay 1. Notice the slot list refreshed and that time is gone."

**2:30 to 3:15 — Show the refusal.** Book the same time twice more, so both bays fill, then a third attempt. "This is the case that matters. It returns 409 with a message a customer can read, not a crash. A booking system that only works when nothing clashes is not a booking system."

**3:15 to 4:00 — Tests.** Run `npm test`. "Twenty tests, including back-to-back allowed, mid-wash overlap refused, Sundays refused, and a wash that would run past closing refused. I also broke the code three ways to prove the tests fail when they should."

**4:00 to 4:40 — Delivery.** Show the Pull requests tab. "Eight branches, eight reviewed pull requests, tagged v1.0.0. It runs from the README on a fresh machine, and there is a Dockerfile."

**4:40 to 5:00 — Close.** "Next I am adding a React front end and staff login in January."

## Questions they will ask

**Why two bays instead of one slot?** Because a real car wash washes two cars at once. One slot per time would have been simpler but wrong, and the rules would not survive a second bay.

**How do you stop two people booking at the same instant?** The check and the write happen in the same request, and storage writes are atomic. At this scale that is enough. With more traffic I would add a unique constraint on bay plus start time, or a transaction.

**What happens if the server restarts?** Bookings are saved to a JSON file written to a temporary file first, then renamed, so a crash mid-write cannot leave a half-written file. Swapping that file for a database means replacing one module, `src/store.js`.

**What would you do differently?** The timezone handling. Times are treated as plain local times, which is fine for one branch in one city but would break across provinces.

**Why not a framework for the front end?** Time. The page is plain JavaScript calling the API, which keeps the demo about the API. React comes in January.
