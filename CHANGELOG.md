# Changelog

All notable changes to this project are recorded here. Format follows [Keep a Changelog](https://keepachangelog.com/), versions follow [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-03

First release: Appointment Booking API for a Johannesburg car wash.

### Added
- Booking rules with service durations and two bays; double bookings are detected as time-range overlaps.
- REST API: health, services, availability, list and fetch bookings, create, reschedule, cancel.
- Validation with clear errors for past times, Sundays, outside opening hours, impossible dates, off-slot times, and invalid South African phone numbers.
- JSON-file storage with atomic writes.
- Booking web page served by the API.
- 20 automated tests (unit and integration) and a recorded test log.
- GitHub Actions CI on Node 20 and 22, including a Docker build and health check.
- Dockerfile with a non-root user and a health check.
- Design document with endpoint table, data model and booking-flow diagram.

### Fixed
- `npm test` failed on newer Node versions because the test folder was passed as a path; it now uses a glob.
