'use strict';

const fs = require('node:fs');
const path = require('node:path');

/**
 * JSON-file storage. Writes go to a temp file then rename, so a crash mid-write
 * cannot leave a half-written bookings file.
 */
function createStore(filePath) {
  function readAll() {
    try {
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      if (err.code === 'ENOENT') return [];
      throw err;
    }
  }

  function writeAll(bookings) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(bookings, null, 2));
    fs.renameSync(tmp, filePath);
  }

  return { readAll, writeAll };
}

/** In-memory store with the same interface, used by tests. */
function createMemoryStore(initial = []) {
  let data = initial.map((b) => ({ ...b }));
  return {
    readAll: () => data.map((b) => ({ ...b })),
    writeAll: (next) => { data = next.map((b) => ({ ...b })); },
  };
}

module.exports = { createStore, createMemoryStore };
