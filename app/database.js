/**
 * database.js
 * -----------
 * Data-access layer for the inventory.
 *
 * To keep the project dependency-free and instantly runnable (no native
 * build step, no DB server to install), products are persisted to a single
 * JSON file on disk. All file I/O is isolated here so the rest of the app
 * talks to a small, DB-like interface. Swapping this for SQLite/Postgres
 * later would only mean rewriting this one file.
 */

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'products.json');

// Shape of the on-disk file: { products: [...], nextId: <number> }
function load() {
  if (!fs.existsSync(DATA_FILE)) {
    return { products: [], nextId: 1 };
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      products: Array.isArray(parsed.products) ? parsed.products : [],
      nextId: typeof parsed.nextId === 'number' ? parsed.nextId : 1,
    };
  } catch (err) {
    // If the file is corrupt, fail loudly rather than silently losing data.
    throw new Error(`Could not read data file: ${err.message}`);
  }
}

function persist(state) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), 'utf-8');
}

// In-memory cache of the current state, hydrated once at startup.
let state = load();

const db = {
  /** Return every product. */
  all() {
    return state.products;
  },

  /** Find one product by numeric id, or undefined. */
  findById(id) {
    return state.products.find((p) => p.id === id);
  },

  /** Insert a product. Caller passes validated fields; id/created_at added here. */
  insert(fields) {
    const product = {
      id: state.nextId,
      name: fields.name,
      category: fields.category,
      price: fields.price,
      stock: fields.stock,
      description: fields.description ?? '',
      created_at: new Date().toISOString(),
    };
    state.products.push(product);
    state.nextId += 1;
    persist(state);
    return product;
  },

  /** Update an existing product in place. Returns the updated product or undefined. */
  update(id, fields) {
    const product = this.findById(id);
    if (!product) return undefined;
    product.name = fields.name;
    product.category = fields.category;
    product.price = fields.price;
    product.stock = fields.stock;
    product.description = fields.description ?? '';
    persist(state);
    return product;
  },

  /** Remove a product by id. Returns true if something was deleted. */
  remove(id) {
    const before = state.products.length;
    state.products = state.products.filter((p) => p.id !== id);
    const deleted = state.products.length < before;
    if (deleted) persist(state);
    return deleted;
  },

  /** Case-insensitive search across name and category. */
  search(query) {
    const q = query.toLowerCase();
    return state.products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  },

  /** Products below a stock threshold (default 10). */
  lowStock(threshold = 10) {
    return state.products.filter((p) => p.stock < threshold);
  },

  /** Test/seed helper: replace all data. */
  _reset(products = [], nextId = 1) {
    state = { products, nextId };
    persist(state);
  },
};

module.exports = db;
module.exports.LOW_STOCK_THRESHOLD = 10;
