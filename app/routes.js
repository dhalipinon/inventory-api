/**
 * routes.js
 * ---------
 * Defines all REST endpoints for the product inventory.
 *
 * Route ORDER matters in Express: the static paths /search and /low-stock
 * are declared BEFORE the dynamic /:id route, otherwise "search" would be
 * captured as an id. This is a deliberate, commented choice.
 */

const express = require('express');
const db = require('./database');
const { validateProduct } = require('./validation');

const router = express.Router();

// Helper: parse an :id param into a number, or null if not a valid integer.
function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/* ------------------------------------------------------------------ *
 * GET /api/products/search?query=phone
 * Search by name or category. Declared before /:id on purpose.
 * ------------------------------------------------------------------ */
router.get('/search', (req, res) => {
  const query = (req.query.query || '').trim();
  if (query === '') {
    return res.status(400).json({ error: 'query parameter is required' });
  }
  return res.status(200).json(db.search(query));
});

/* ------------------------------------------------------------------ *
 * GET /api/products/low-stock
 * Products with stock below the threshold (10).
 * ------------------------------------------------------------------ */
router.get('/low-stock', (_req, res) => {
  return res.status(200).json(db.lowStock(db.LOW_STOCK_THRESHOLD));
});
// Alias without the hyphen, so /api/products/lowstock also works.
router.get('/lowstock', (_req, res) => {
  return res.status(200).json(db.lowStock(db.LOW_STOCK_THRESHOLD));
});

/* ------------------------------------------------------------------ *
 * GET /api/products
 * List every product.
 * ------------------------------------------------------------------ */
router.get('/', (_req, res) => {
  return res.status(200).json(db.all());
});

/* ------------------------------------------------------------------ *
 * GET /api/products/:id
 * One product by id, or 404.
 * ------------------------------------------------------------------ */
router.get('/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: 'invalid product id' });
  }
  const product = db.findById(id);
  if (!product) {
    return res.status(404).json({ error: 'product not found' });
  }
  return res.status(200).json(product);
});

/* ------------------------------------------------------------------ *
 * POST /api/products
 * Create a product after validating all required fields.
 * ------------------------------------------------------------------ */
router.post('/', (req, res) => {
  const result = validateProduct(req.body);
  if (!result.valid) {
    return res.status(400).json({ error: result.error });
  }
  const product = db.insert(result.value);
  return res.status(201).json(product);
});

/* ------------------------------------------------------------------ *
 * PUT /api/products/:id
 * Update an existing product, or 404.
 * ------------------------------------------------------------------ */
router.put('/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: 'invalid product id' });
  }
  if (!db.findById(id)) {
    return res.status(404).json({ error: 'product not found' });
  }
  const result = validateProduct(req.body);
  if (!result.valid) {
    return res.status(400).json({ error: result.error });
  }
  const updated = db.update(id, result.value);
  return res.status(200).json(updated);
});

/* ------------------------------------------------------------------ *
 * DELETE /api/products/:id
 * Delete a product, or 404.
 * ------------------------------------------------------------------ */
router.delete('/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: 'invalid product id' });
  }
  const deleted = db.remove(id);
  if (!deleted) {
    return res.status(404).json({ error: 'product not found' });
  }
  return res.status(200).json({ message: 'product deleted successfully' });
});

module.exports = router;
