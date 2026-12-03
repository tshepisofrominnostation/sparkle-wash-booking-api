'use strict';

// Integration tests: real Express app, real HTTP requests, in-memory store, fixed clock.

const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');
const { createMemoryStore } = require('../src/store');

const NOW = new Date(2026, 11, 3, 9, 0);

async function withServer(fn) {
  const store = createMemoryStore();
  const app = createApp({ store, now: () => NOW });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn({ base, store });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

async function call(base, method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

const payload = (startsAt, serviceId = 'standard') => ({
  serviceId,
  customer: { name: 'Lerato Dlamini', phone: '0821234567' },
  vehicle: { registration: 'GP 99 AB' },
  startsAt,
});

test('API: lists the services', async () => {
  await withServer(async ({ base }) => {
    const r = await call(base, 'GET', '/api/services');
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.map((s) => s.id), ['express', 'standard', 'valet']);
  });
});

test('API: a booking can be created, fetched, listed by date, rescheduled and cancelled', async () => {
  await withServer(async ({ base }) => {
    const created = await call(base, 'POST', '/api/bookings', payload('2026-12-07T09:00'));
    assert.equal(created.status, 201);
    const id = created.body.id;

    assert.equal((await call(base, 'GET', `/api/bookings/${id}`)).status, 200);

    const day = await call(base, 'GET', '/api/bookings?date=2026-12-07');
    assert.equal(day.body.length, 1);

    const moved = await call(base, 'PATCH', `/api/bookings/${id}`, { startsAt: '2026-12-08T10:00' });
    assert.equal(moved.status, 200);
    assert.equal(moved.body.startsAt, '2026-12-08T10:00');

    const cancelled = await call(base, 'DELETE', `/api/bookings/${id}`);
    assert.equal(cancelled.body.status, 'cancelled');
  });
});

test('API: double booking returns 409 with a clear message', async () => {
  await withServer(async ({ base }) => {
    await call(base, 'POST', '/api/bookings', payload('2026-12-07T09:00'));
    await call(base, 'POST', '/api/bookings', payload('2026-12-07T09:00'));
    const third = await call(base, 'POST', '/api/bookings', payload('2026-12-07T09:30', 'express'));
    assert.equal(third.status, 409);
    assert.equal(third.body.error.code, 'DOUBLE_BOOKING');
    assert.match(third.body.error.message, /fully booked/i);
  });
});

test('API: past bookings return 400 IN_THE_PAST', async () => {
  await withServer(async ({ base }) => {
    const r = await call(base, 'POST', '/api/bookings', payload('2026-11-30T09:00'));
    assert.equal(r.status, 400);
    assert.equal(r.body.error.code, 'IN_THE_PAST');
  });
});

test('API: bad input never produces a stack trace or a 500', async () => {
  await withServer(async ({ base }) => {
    const badJson = await fetch(`${base}/api/bookings`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{oops',
    });
    assert.equal(badJson.status, 400);
    assert.equal((await badJson.json()).error.code, 'INVALID_JSON');

    const empty = await call(base, 'POST', '/api/bookings', {});
    assert.equal(empty.status, 404); // unknown service
    assert.equal((await call(base, 'GET', '/api/bookings?date=soon')).status, 400);
    assert.equal((await call(base, 'GET', '/api/bookings/missing')).status, 404);
    assert.equal((await call(base, 'GET', '/api/nope')).status, 404);
  });
});

test('API: availability only offers slots that can actually be booked', async () => {
  await withServer(async ({ base }) => {
    await call(base, 'POST', '/api/bookings', payload('2026-12-07T09:00', 'valet'));
    await call(base, 'POST', '/api/bookings', payload('2026-12-07T09:00', 'valet'));
    const r = await call(base, 'GET', '/api/availability?date=2026-12-07&serviceId=valet');
    const times = r.body.slots.map((s) => s.startsAt.slice(11));
    assert.ok(!times.includes('09:00'));
    assert.ok(times.includes('11:00'));
    // and every offered slot really is bookable
    const offered = await call(base, 'POST', '/api/bookings', payload(`2026-12-07T${times[0]}`, 'valet'));
    assert.equal(offered.status, 201);
  });
});
