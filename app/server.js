/**
 * server.js
 * ---------
 * Application entry point. Wires up middleware, mounts the product routes
 * under /api/products, serves the static dashboard, and adds JSON-friendly
 * fallbacks for unknown routes and malformed JSON bodies.
 */

const path = require('path');
const express = require('express');
const productRoutes = require('./routes');

const app = express();
const PORT = process.env.PORT || 3000;

// Parse JSON request bodies.
app.use(express.json());

// Catch malformed JSON before it reaches a route handler.
app.use((err, _req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'invalid JSON in request body' });
  }
  return next(err);
});

// Serve the dashboard (static frontend) from app/public.
app.use(express.static(path.join(__dirname, 'public')));

// All product endpoints live under /api/products.
app.use('/api/products', productRoutes);

// Unknown /api routes -> JSON 404 (so the frontend always gets JSON back).
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'endpoint not found' });
});

// Start the server (skipped when imported by tests).
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Inventory API running at http://localhost:${PORT}`);
    console.log(`Dashboard:  http://localhost:${PORT}`);
    console.log(`API base:   http://localhost:${PORT}/api/products`);
  });
}

module.exports = app;
