# Sparkle Wash Booking API

[![CI](https://github.com/tshepisofrominnostation/sparkle-wash-booking-api/actions/workflows/ci.yml/badge.svg)](https://github.com/tshepisofrominnostation/sparkle-wash-booking-api/actions/workflows/ci.yml)

A booking API for a car wash in Johannesburg, with a small page to book from. Customers pick a service, see the times that are actually free, then book, reschedule or cancel. The API says no when a booking can't be honoured.

Built for Project 1 of the CAPACITI Demand 2 software engineering course.

## Quick start

You need Node.js 20 or newer.

```bash
git clone https://github.com/tshepisofrominnostation/sparkle-wash-booking-api.git
cd sparkle-wash-booking-api
npm install
npm start
```

Then open http://localhost:3000 to book a wash, or http://localhost:3000/api for the API.

Run the tests:

```bash
npm test
```

Twenty tests, no database and no setup needed.

## How it works

There are three services: Express wash (30 minutes), Standard wash and vacuum (60), Full valet (120). The site has two bays, so two cars can be washed at the same time.

A booking is refused when both bays are busy for part of that time, when the time has already passed, on a Sunday, or when the wash would run past 17:00. A wash that ends at 10:00 and the next one starting at 10:00 do not clash.

## Endpoints

| Method | Path | What it does |
|---|---|---|
| GET | `/health` | Says whether the service is up |
| GET | `/api/services` | Services, how long they take, prices |
| GET | `/api/availability?date=2027-01-11&serviceId=valet` | Times you can actually book |
| GET | `/api/bookings?date=2027-01-11` | All bookings, or one day's |
| GET | `/api/bookings/:id` | A single booking |
| POST | `/api/bookings` | Create a booking |
| PATCH | `/api/bookings/:id` | Move it to another time |
| DELETE | `/api/bookings/:id` | Cancel it |

Booking a wash:

```bash
curl -X POST http://localhost:3000/api/bookings \
  -H "Content-Type: application/json" \
  -d '{"serviceId":"standard","customer":{"name":"Thabo Mokoena","phone":"0712345678"},"vehicle":{"registration":"CA 123 456"},"startsAt":"2027-01-11T09:00"}'
```

On Windows, use `curl.exe` there. Plain `curl` in PowerShell is a different program and will not send the JSON.

If both bays are taken you get a 409 with a plain message, not a crash:

```json
{"error":{"code":"DOUBLE_BOOKING","message":"That time is fully booked. Every bay is taken for part of that wash. Please choose another time."}}
```

## Docker

```bash
docker build -t sparkle-wash .
docker run -d -p 3000:3000 -v sparkle-data:/app/data sparkle-wash
```

The volume keeps your bookings when the container restarts.

## Settings

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `3000` | Port to listen on |
| `DATA_FILE` | `data/bookings.json` | Where bookings are saved |

## Project layout

```
src/bookings.js   booking rules: services, bays, clashes, validation
src/app.js        the eight routes
src/server.js     starts the server
src/store.js      saves bookings to a JSON file
public/           the booking page
tests/            20 tests (node:test, no extra libraries)
docs/             design notes and the test log
```

## Notes

- Bookings live in `data/bookings.json`, so there is nothing to install. Swapping in a database means replacing `src/store.js`.
- Times are treated as plain local times, which is fine for one branch in one city.
- There is no login yet. This covers the booking flow only.

## Docs

- `docs/design.md` covers the data model, the routes, and why clashes are checked as overlapping ranges.
- `docs/test-log.md` has the test output, including where I broke the code on purpose to check the tests would catch it.

---

Tshepiso Freddy Thosago · tshepisothosago@gmail.com · [github.com/tshepisofrominnostation](https://github.com/tshepisofrominnostation)
