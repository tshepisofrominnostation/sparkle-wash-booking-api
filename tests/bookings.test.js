'use strict';

// Unit tests for the pure booking rules. Every test builds its own data, so no test can
// depend on another one's leftovers.

const test = require('node:test');
const assert = require('node:assert/strict');
const rules = require('../src/bookings');

// Thursday 3 Dec 2026, 09:00 local. All tests use this fixed "now".
const NOW = new Date(2026, 11, 3, 9, 0);

function ids() {
  let n = 0;
  return () => `b${++n}`;
}

function input(startsAt, serviceId = 'standard') {
  return {
    serviceId,
    customer: { name: 'Thabo Mokoena', phone: '0712345678' },
    vehicle: { registration: 'CA 123 456' },
    startsAt,
  };
}

function book(list, startsAt, serviceId, makeId) {
  const b = rules.createBooking({ bookings: list, input: input(startsAt, serviceId), now: NOW, makeId });
  return [...list, b];
}

test('creates a confirmed booking with the right end time and price', () => {
  const [b] = book([], '2026-12-07T09:00', 'standard', ids());
  assert.equal(b.status, 'confirmed');
  assert.equal(b.startsAt, '2026-12-07T09:00');
  assert.equal(b.endsAt, '2026-12-07T10:00');
  assert.equal(b.priceRand, 120);
  assert.equal(b.bay, 'bay-1');
});

test('the second car at the same time goes to the other bay', () => {
  const makeId = ids();
  let list = book([], '2026-12-07T09:00', 'standard', makeId);
  list = book(list, '2026-12-07T09:00', 'standard', makeId);
  assert.deepEqual(list.map((b) => b.bay), ['bay-1', 'bay-2']);
});

test('double booking: rejects a third car when both bays are taken', () => {
  const makeId = ids();
  let list = book([], '2026-12-07T09:00', 'standard', makeId);
  list = book(list, '2026-12-07T09:00', 'standard', makeId);
  assert.throws(
    () => book(list, '2026-12-07T09:00', 'standard', makeId),
    (err) => err.code === 'DOUBLE_BOOKING' && err.status === 409
  );
});

test('double booking: rejects a start time that overlaps the middle of a wash', () => {
  const makeId = ids();
  let list = book([], '2026-12-07T09:00', 'standard', makeId);
  list = book(list, '2026-12-07T09:00', 'standard', makeId);
  assert.throws(() => book(list, '2026-12-07T09:30', 'express', makeId), { code: 'DOUBLE_BOOKING' });
});

test('back-to-back bookings are allowed: one ends exactly when the next starts', () => {
  const makeId = ids();
  let list = book([], '2026-12-07T09:00', 'standard', makeId);
  list = book(list, '2026-12-07T09:00', 'standard', makeId);
  assert.doesNotThrow(() => book(list, '2026-12-07T10:00', 'standard', makeId));
});

test('rejects a booking in the past', () => {
  assert.throws(() => book([], '2026-12-02T09:00', 'standard', ids()), { code: 'IN_THE_PAST' });
});

test('rejects Sundays, times outside opening hours, and washes that run past closing', () => {
  const makeId = ids();
  assert.throws(() => book([], '2026-12-06T09:00', 'standard', makeId), { code: 'CLOSED_DAY' });
  assert.throws(() => book([], '2026-12-07T07:30', 'express', makeId), { code: 'OUTSIDE_HOURS' });
  assert.throws(() => book([], '2026-12-07T16:00', 'valet', makeId), { code: 'OUTSIDE_HOURS' });
});

test('rejects impossible dates and off-slot times instead of rolling them over', () => {
  const makeId = ids();
  assert.throws(() => book([], '2027-02-31T09:00', 'standard', makeId), { code: 'INVALID_TIME' });
  assert.throws(() => book([], 'tomorrow morning', 'standard', makeId), { code: 'INVALID_TIME' });
  assert.throws(() => book([], '2026-12-07T09:15', 'standard', makeId), { code: 'OFF_SLOT' });
});

test('validates customer phone, name, vehicle and service', () => {
  const makeId = ids();
  const bad = (patch) => () =>
    rules.createBooking({ bookings: [], input: { ...input('2026-12-07T09:00'), ...patch }, now: NOW, makeId });
  assert.throws(bad({ customer: { name: 'Thabo', phone: '123' } }), { code: 'INVALID_CUSTOMER' });
  assert.throws(bad({ customer: { name: '', phone: '0712345678' } }), { code: 'INVALID_CUSTOMER' });
  assert.throws(bad({ vehicle: { registration: '' } }), { code: 'INVALID_VEHICLE' });
  assert.throws(bad({ serviceId: 'gold-plated' }), { code: 'UNKNOWN_SERVICE', status: 404 });
});

test('reschedule moves the booking and frees the old slot', () => {
  const makeId = ids();
  const list = book([], '2026-12-07T09:00', 'standard', makeId);
  const moved = rules.rescheduleBooking({ bookings: list, id: 'b1', startsAt: '2026-12-08T11:00', now: NOW });
  assert.equal(moved.startsAt, '2026-12-08T11:00');
  assert.equal(moved.endsAt, '2026-12-08T12:00');
  const after = list.map((b) => (b.id === moved.id ? moved : b));
  assert.doesNotThrow(() => book(after, '2026-12-07T09:00', 'standard', makeId));
});

test('reschedule is rejected when the new time collides with another booking', () => {
  const makeId = ids();
  let list = book([], '2026-12-07T09:00', 'standard', makeId); // b1
  list = book(list, '2026-12-07T09:00', 'standard', makeId); //   b2 (other bay)
  list = book(list, '2026-12-07T11:00', 'standard', makeId); //   b3
  assert.throws(
    () => rules.rescheduleBooking({ bookings: list, id: 'b3', startsAt: '2026-12-07T09:30', now: NOW }),
    { code: 'DOUBLE_BOOKING' }
  );
});

test('cancelling frees the slot, and cancelling twice is an error', () => {
  const makeId = ids();
  let list = book([], '2026-12-07T09:00', 'standard', makeId);
  list = book(list, '2026-12-07T09:00', 'standard', makeId);
  const cancelled = rules.cancelBooking({ bookings: list, id: 'b1', now: NOW });
  const after = list.map((b) => (b.id === 'b1' ? cancelled : b));
  assert.equal(cancelled.status, 'cancelled');
  assert.doesNotThrow(() => book(after, '2026-12-07T09:00', 'standard', makeId));
  assert.throws(() => rules.cancelBooking({ bookings: after, id: 'b1', now: NOW }), { code: 'ALREADY_CANCELLED' });
});

test('unknown booking ids return NOT_FOUND', () => {
  assert.throws(() => rules.cancelBooking({ bookings: [], id: 'nope', now: NOW }), { code: 'NOT_FOUND', status: 404 });
  assert.throws(
    () => rules.rescheduleBooking({ bookings: [], id: 'nope', startsAt: '2026-12-07T09:00', now: NOW }),
    { code: 'NOT_FOUND' }
  );
});

test('availability hides slots that are taken and slots that would run past closing', () => {
  const makeId = ids();
  let list = book([], '2026-12-07T09:00', 'valet', makeId);
  list = book(list, '2026-12-07T09:00', 'valet', makeId);
  const slots = rules.availabilityFor({ bookings: list, date: '2026-12-07', serviceId: 'valet', now: NOW });
  const times = slots.map((s) => s.startsAt.slice(11));
  assert.ok(!times.includes('09:00'), '09:00 is full');
  assert.ok(!times.includes('10:30'), '10:30 still overlaps the 09:00 to 11:00 valets');
  assert.ok(times.includes('11:00'), '11:00 is free again');
  assert.ok(!times.includes('15:30'), 'a valet at 15:30 would end after closing');
  assert.ok(times.includes('15:00'), 'a valet at 15:00 ends exactly at closing');
});
