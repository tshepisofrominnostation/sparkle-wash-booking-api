# Sparkle Wash Booking API

[![CI](https://github.com/tshepisofrominnostation/sparkle-wash-booking-api/actions/workflows/ci.yml/badge.svg)](https://github.com/tshepisofrominnostation/sparkle-wash-booking-api/actions/workflows/ci.yml)

A REST API (and a small booking page) for a Johannesburg car wash. Customers see free times, book, reschedule and cancel. The API refuses any booking that cannot be honoured: double bookings, bookings in the past, Sundays, and washes that would run past closing.

Built for CAPACITI Demand 2, Software Engineering, **Project 1: Appointment Booking API**.

## Why this is more than "one slot, one booking"

A car wash is not a salon chair. Each service has a **duration** (Express 30 min, Standard 60 min, Full Valet 120 min) and the site has **two bays**. So a double booking is an *overlap of time ranges*, and a conflict only exists when *every* bay is busy for part of the requested time. A wash ending at 10:00 and one starting at 10:00 do not collide.

## Run it

You need Node.js 20 or newer.

```bash
git clone https://github.com/tshepisofrominnostation/sparkle-wash-booking-api.git
cd sparkle-wash-booking-api
npm install
npm start
```

Open http://localhost:3000 for the booking page. The API is at http://localhost:3000/api.

Run the tests:

```bash
npm test
```

### Run it with Docker

```bash
docker build -t sparkle-wash .
docker run -d --name sparkle-wash -p 3000:3000 -v sparkle-data:/app/data sparkle-wash
curl http://localhost:3000/health
```

The named volume keeps bookings when the container restarts. Stop it with `docker stop sparkle-wash`, read logs with `docker logs sparkle-wash`.

### Settings

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `3000` | Port to listen on |
| `DATA_FILE` | `data/bookings.json` | Where bookings are stored |

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Liveness check |
| GET | `/api/services` | Services, durations, prices |
| GET | `/api/availability?date=2027-01-11&serviceId=valet` | Free start times for a day |
| GET | `/api/bookings?date=2027-01-11` | Bookings, optionally for one date |
| GET | `/api/bookings/:id` | One booking |
| POST | `/api/bookings` | Create a booking |
| PATCH | `/api/bookings/:id` | Reschedule |
| DELETE | `/api/bookings/:id` | Cancel |

Full detail, data model and the booking-flow diagram are in [docs/design.md](docs/design.md).

### Example

```bash
curl -X POST http://localhost:3000/api/bookings \
  -H "Content-Type: application/json" \
  -d '{
    "serviceId": "standard",
    "customer": { "name": "Thabo Mokoena", "phone": "0712345678" },
    "vehicle": { "registration": "CA 123 456" },
    "startsAt": "2027-01-11T09:00"
  }'
```

A double booking returns `409`:

```json
{ "error": { "code": "DOUBLE_BOOKING", "message": "That time is fully booked. Every bay is taken for part of that wash. Please choose another time." } }
```

Every error has the same shape, a machine-readable `code` and a human `message`. Unexpected failures return a generic 500 and never leak internals.

## Project layout

```
src/bookings.js    Pure booking rules (no Express, no files, no hidden clock)
src/app.js         HTTP routes and error mapping
src/store.js       JSON-file storage (atomic writes) and an in-memory twin for tests
src/server.js      Starts the server
public/index.html  Booking page that calls the API
tests/             Unit and integration tests
docs/              design.md and test-log.md
```

## Quality

- 20 automated tests (14 unit, 6 integration), recorded in [docs/test-log.md](docs/test-log.md).
- The tests were proven to fail when the rules are deliberately broken (see the test log).
- CI runs on every push and pull request, on Node 20 and 22, and also builds the Docker image and checks `/health`.

## Known limits

No login yet (Project 2). JSON storage suits one server process; Project 2 moves to SQL.

## SFIA evidence

| Skill | Evidence |
|---|---|
| PROG | `src/`, this README |
| DESN | [docs/design.md](docs/design.md) |
| CFMG | Branches, pull requests, tag `v1.0.0`, [CHANGELOG.md](CHANGELOG.md) |
| TEST | `tests/`, [docs/test-log.md](docs/test-log.md) |
| SINT | [.github/workflows/ci.yml](.github/workflows/ci.yml) |
| SYSP | [Dockerfile](Dockerfile), the "Run it" section above |
