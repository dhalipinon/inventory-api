/**
 * routes.js
 * ---------
 * Defines REST endpoints for the product inventory.
 */

const express = require('express');
const db = require('./database');
const { validateProduct } = require('./validation');

const router = express.Router();

function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// GET /api/products — list all
router.get('/', (_req, res) => {
  return res.status(200).json(db.all());
});

// GET /api/products/:id — one product or 404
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

// POST /api/products — create after validation
router.post('/', (req, res) => {
  const result = validateProduct(req.body);
  if (!result.valid) {
    return res.status(400).json({ error: result.error });
  }
  const product = db.insert(result.value);
  return res.status(201).json(product);
});

// PUT /api/products/:id — update or 404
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

// DELETE /api/products/:id — delete or 404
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
