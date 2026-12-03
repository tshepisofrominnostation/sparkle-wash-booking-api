'use strict';

const express = require('express');
const crypto = require('node:crypto');
const path = require('node:path');
const bookings = require('./bookings');

/**
 * Build the Express app. Store and clock are injected so tests can run the whole
 * API in memory with a fixed "now".
 */
function createApp({ store, now = () => new Date() }) {
  const app = express();
  app.use(express.json());
  app.use(express.static(path.join(__dirname, '..', 'public')));

  const makeId = () => crypto.randomUUID();

  app.get('/health', (req, res) => res.json({ status: 'ok' }));

  app.get('/api/services', (req, res) => res.json(bookings.SERVICES));

  app.get('/api/availability', (req, res, next) => {
    try {
      const slots = bookings.availabilityFor({
        bookings: store.readAll(),
        date: req.query.date,
        serviceId: req.query.serviceId,
        now: now(),
      });
      res.json({ date: req.query.date, serviceId: req.query.serviceId, slots });
    } catch (err) { next(err); }
  });

  app.get('/api/bookings', (req, res, next) => {
    try {
      const { date } = req.query;
      if (date !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
        throw new bookings.BookingError('INVALID_DATE', 'date must look like 2026-12-07.');
      }
      let list = store.readAll();
      if (date) list = list.filter((b) => b.startsAt.startsWith(date));
      list.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
      res.json(list);
    } catch (err) { next(err); }
  });

  app.get('/api/bookings/:id', (req, res, next) => {
    try {
      const found = store.readAll().find((b) => b.id === req.params.id);
      if (!found) throw new bookings.BookingError('NOT_FOUND', `No booking with id "${req.params.id}".`, 404);
      res.json(found);
    } catch (err) { next(err); }
  });

  app.post('/api/bookings', (req, res, next) => {
    try {
      const list = store.readAll();
      const created = bookings.createBooking({ bookings: list, input: req.body, now: now(), makeId });
      store.writeAll([...list, created]);
      res.status(201).json(created);
    } catch (err) { next(err); }
  });

  app.patch('/api/bookings/:id', (req, res, next) => {
    try {
      const list = store.readAll();
      const updated = bookings.rescheduleBooking({
        bookings: list, id: req.params.id, startsAt: req.body && req.body.startsAt, now: now(),
      });
      store.writeAll(list.map((b) => (b.id === updated.id ? updated : b)));
      res.json(updated);
    } catch (err) { next(err); }
  });

  app.delete('/api/bookings/:id', (req, res, next) => {
    try {
      const list = store.readAll();
      const cancelled = bookings.cancelBooking({ bookings: list, id: req.params.id, now: now() });
      store.writeAll(list.map((b) => (b.id === cancelled.id ? cancelled : b)));
      res.json(cancelled);
    } catch (err) { next(err); }
  });

  app.use((req, res) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: `No route for ${req.method} ${req.path}.` } });
  });

  // Central error handler: BookingError -> clean JSON, anything else -> 500 without leaking internals.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof bookings.BookingError) {
      return res.status(err.status).json({ error: { code: err.code, message: err.message } });
    }
    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Request body is not valid JSON.' } });
    }
    console.error(err);
    return res.status(500).json({ error: { code: 'SERVER_ERROR', message: 'Something went wrong on our side.' } });
  });

  return app;
}

module.exports = { createApp };
