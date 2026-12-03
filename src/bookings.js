'use strict';

/**
 * Booking rules for Sparkle Wash.
 *
 * Pure functions only: no Express, no file access, no clock reads unless the
 * caller passes `now`. That keeps every rule unit-testable in milliseconds.
 */

const OPEN_HOUR = 8; // 08:00
const CLOSE_HOUR = 17; // 17:00 (last wash must FINISH by this time)
const SLOT_MINUTES = 30;
const BAYS = ['bay-1', 'bay-2'];
const OPEN_DAYS = [1, 2, 3, 4, 5, 6]; // Mon..Sat (0 = Sunday, closed)

const SERVICES = [
  { id: 'express', name: 'Express Wash', durationMinutes: 30, priceRand: 60 },
  { id: 'standard', name: 'Standard Wash and Vacuum', durationMinutes: 60, priceRand: 120 },
  { id: 'valet', name: 'Full Valet', durationMinutes: 120, priceRand: 350 },
];

class BookingError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.name = 'BookingError';
    this.code = code;
    this.status = status;
  }
}

function findService(serviceId) {
  const service = SERVICES.find((s) => s.id === serviceId);
  if (!service) {
    throw new BookingError('UNKNOWN_SERVICE', `Unknown service "${serviceId}".`, 404);
  }
  return service;
}

/** Parse "2026-12-07T09:00" as a local wall-clock time. Rejects anything else. */
function parseStart(startsAt) {
  if (typeof startsAt !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(startsAt)) {
    throw new BookingError('INVALID_TIME', 'startsAt must look like 2026-12-07T09:00.');
  }
  const [datePart, timePart] = startsAt.split('T');
  const [y, mo, d] = datePart.split('-').map(Number);
  const [h, mi] = timePart.split(':').map(Number);
  const date = new Date(y, mo - 1, d, h, mi, 0, 0);
  // Reject rolled-over dates such as 2026-02-31 or 25:00.
  if (
    date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d ||
    date.getHours() !== h || date.getMinutes() !== mi
  ) {
    throw new BookingError('INVALID_TIME', `"${startsAt}" is not a real date and time.`);
  }
  return date;
}

function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * 60000);
}

function formatLocal(date) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}T${p(date.getHours())}:${p(date.getMinutes())}`;
}

/** Two half-open ranges [aStart, aEnd) and [bStart, bEnd) overlap. */
function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

/** Throws unless the wash starts on a slot boundary, in the future, inside opening hours. */
function assertBookable(start, end, now) {
  if (start.getMinutes() % SLOT_MINUTES !== 0) {
    throw new BookingError('OFF_SLOT', `Bookings start on the hour or half hour (every ${SLOT_MINUTES} minutes).`);
  }
  if (start <= now) {
    throw new BookingError('IN_THE_PAST', 'That time has already passed. Choose a future time.');
  }
  if (!OPEN_DAYS.includes(start.getDay())) {
    throw new BookingError('CLOSED_DAY', 'We are closed on Sundays.');
  }
  const opens = new Date(start); opens.setHours(OPEN_HOUR, 0, 0, 0);
  const closes = new Date(start); closes.setHours(CLOSE_HOUR, 0, 0, 0);
  if (start < opens || end > closes) {
    throw new BookingError(
      'OUTSIDE_HOURS',
      `We are open ${String(OPEN_HOUR).padStart(2, '0')}:00 to ${CLOSE_HOUR}:00 and the wash must finish by closing.`
    );
  }
}

/** Which bays are free for [start, end)? Optionally ignore one booking (for reschedule). */
function freeBays(bookings, start, end, ignoreId = null) {
  const busy = new Set(
    bookings
      .filter((b) => b.status === 'confirmed' && b.id !== ignoreId)
      .filter((b) => overlaps(start, end, new Date(b.startsAtDate || parseStart(b.startsAt)), new Date(b.endsAtDate || parseStart(b.endsAt))))
      .map((b) => b.bay)
  );
  return BAYS.filter((bay) => !busy.has(bay));
}

function validateCustomer(customer) {
  if (!customer || typeof customer !== 'object') {
    throw new BookingError('INVALID_CUSTOMER', 'customer with name and phone is required.');
  }
  const name = String(customer.name || '').trim();
  const phone = String(customer.phone || '').replace(/[\s-]/g, '');
  if (name.length < 2) throw new BookingError('INVALID_CUSTOMER', 'Customer name is required.');
  if (!/^(\+27|0)\d{9}$/.test(phone)) {
    throw new BookingError('INVALID_CUSTOMER', 'Phone must be a South African number, e.g. 0712345678 or +27712345678.');
  }
  return { name, phone };
}

function validateVehicle(vehicle) {
  const registration = String((vehicle && vehicle.registration) || '').trim().toUpperCase();
  if (registration.length < 3) {
    throw new BookingError('INVALID_VEHICLE', 'Vehicle registration is required.');
  }
  return { registration };
}

/**
 * Build a new confirmed booking, or throw BookingError.
 * `bookings` is the current list; `makeId` and `now` are injected for testability.
 */
function createBooking({ bookings, input, now = new Date(), makeId }) {
  const service = findService(input && input.serviceId);
  const customer = validateCustomer(input.customer);
  const vehicle = validateVehicle(input.vehicle);
  const start = parseStart(input.startsAt);
  const end = addMinutes(start, service.durationMinutes);

  assertBookable(start, end, now);

  const bays = freeBays(bookings, start, end);
  if (bays.length === 0) {
    throw new BookingError(
      'DOUBLE_BOOKING',
      'That time is fully booked. Every bay is taken for part of that wash. Please choose another time.',
      409
    );
  }
  return {
    id: makeId(),
    serviceId: service.id,
    serviceName: service.name,
    priceRand: service.priceRand,
    customer,
    vehicle,
    bay: bays[0],
    startsAt: formatLocal(start),
    endsAt: formatLocal(end),
    status: 'confirmed',
    createdAt: formatLocal(now),
  };
}

/** Move an existing booking to a new start time, keeping the same service. */
function rescheduleBooking({ bookings, id, startsAt, now = new Date() }) {
  const existing = bookings.find((b) => b.id === id);
  if (!existing) throw new BookingError('NOT_FOUND', `No booking with id "${id}".`, 404);
  if (existing.status !== 'confirmed') {
    throw new BookingError('NOT_CONFIRMED', 'Only confirmed bookings can be rescheduled.', 409);
  }
  const service = findService(existing.serviceId);
  const start = parseStart(startsAt);
  const end = addMinutes(start, service.durationMinutes);

  assertBookable(start, end, now);

  const bays = freeBays(bookings, start, end, id);
  if (bays.length === 0) {
    throw new BookingError('DOUBLE_BOOKING', 'That time is fully booked. Please choose another time.', 409);
  }
  return {
    ...existing,
    bay: bays.includes(existing.bay) ? existing.bay : bays[0],
    startsAt: formatLocal(start),
    endsAt: formatLocal(end),
    rescheduledAt: formatLocal(now),
  };
}

/** Mark a booking cancelled. Cancelling twice is an error, not a silent success. */
function cancelBooking({ bookings, id, now = new Date() }) {
  const existing = bookings.find((b) => b.id === id);
  if (!existing) throw new BookingError('NOT_FOUND', `No booking with id "${id}".`, 404);
  if (existing.status === 'cancelled') {
    throw new BookingError('ALREADY_CANCELLED', 'This booking is already cancelled.', 409);
  }
  return { ...existing, status: 'cancelled', cancelledAt: formatLocal(now) };
}

/** Free start times on a date for a given service. */
function availabilityFor({ bookings, date, serviceId, now = new Date() }) {
  const service = findService(serviceId);
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new BookingError('INVALID_DATE', 'date must look like 2026-12-07.');
  }
  const slots = [];
  for (let minutes = OPEN_HOUR * 60; minutes < CLOSE_HOUR * 60; minutes += SLOT_MINUTES) {
    const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
    const mm = String(minutes % 60).padStart(2, '0');
    const startsAt = `${date}T${hh}:${mm}`;
    let start;
    try { start = parseStart(startsAt); } catch { return []; }
    const end = addMinutes(start, service.durationMinutes);
    try { assertBookable(start, end, now); } catch { continue; }
    const bays = freeBays(bookings, start, end);
    if (bays.length > 0) slots.push({ startsAt, endsAt: formatLocal(end), baysFree: bays.length });
  }
  return slots;
}

module.exports = {
  SERVICES, BAYS, OPEN_HOUR, CLOSE_HOUR, SLOT_MINUTES, BookingError,
  parseStart, overlaps, createBooking, rescheduleBooking, cancelBooking, availabilityFor, findService,
};
