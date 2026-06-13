/**
 * seed.js
 * -------
 * Populates the data store with a realistic starter catalogue so the
 * dashboard and endpoints have something to show. Run with: npm run seed
 * Safe to re-run — it resets the catalogue to this known set.
 */

const db = require('./database');

const sample = [
  { name: 'Wireless Keyboard',     category: 'Electronics', price: 49.99,  stock: 120, description: 'Compact Bluetooth keyboard with backlight' },
  { name: 'USB-C Charging Cable',  category: 'Electronics', price: 12.5,   stock: 8,   description: 'Braided 2m cable, 100W power delivery' },
  { name: 'Mechanical Mouse',      category: 'Electronics', price: 34.0,   stock: 4,   description: '6-button ergonomic mouse' },
  { name: 'Cotton T-Shirt',        category: 'Clothing',    price: 19.95,  stock: 60,  description: 'Unisex crew neck, sizes S-XL' },
  { name: 'Denim Jacket',          category: 'Clothing',    price: 89.0,   stock: 3,   description: 'Classic fit, mid-wash blue' },
  { name: 'Wool Beanie',           category: 'Clothing',    price: 24.5,   stock: 45,  description: 'Merino wool, one size' },
  { name: 'Olive Oil 1L',          category: 'Food',        price: 15.75,  stock: 200, description: 'Extra virgin, cold pressed' },
  { name: 'Sea Salt Flakes',       category: 'Food',        price: 6.2,    stock: 9,   description: 'Flaky finishing salt, 250g' },
  { name: 'Dark Roast Coffee',     category: 'Food',        price: 22.0,   stock: 75,  description: 'Whole bean, 1kg bag' },
  { name: 'Stainless Water Bottle',category: 'Homeware',    price: 28.99,  stock: 2,   description: 'Vacuum insulated, 750ml' },
];

db._reset([], 1);
sample.forEach((p) => db.insert(p));

console.log(`Seeded ${sample.length} products.`);
