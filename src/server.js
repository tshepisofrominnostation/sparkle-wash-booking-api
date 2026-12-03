'use strict';

const path = require('node:path');
const { createApp } = require('./app');
const { createStore } = require('./store');

const PORT = Number(process.env.PORT) || 3000;
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, '..', 'data', 'bookings.json');

const app = createApp({ store: createStore(DATA_FILE) });

app.listen(PORT, () => {
  console.log(`Sparkle Wash booking API listening on http://localhost:${PORT}`);
});
