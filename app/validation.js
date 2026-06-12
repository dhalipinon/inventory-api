/**
 * validation.js
 * -------------
 * Centralises validation of incoming product payloads so route handlers
 * stay thin. Returns the *exact* error messages the brief requires, in the
 * order fields are checked, so the first problem found is the one reported.
 */

/**
 * Validate a product body for create/update.
 * @returns {{ valid: boolean, error?: string, value?: object }}
 */
function validateProduct(body) {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'request body is required' };
  }

  const { name, category, price, stock, description } = body;

  // Name — required, non-empty string.
  if (name === undefined || name === null || String(name).trim() === '') {
    return { valid: false, error: 'name is required' };
  }

  // Category — required, non-empty string.
  if (
    category === undefined ||
    category === null ||
    String(category).trim() === ''
  ) {
    return { valid: false, error: 'category is required' };
  }

  // Price — required, must be a positive number (> 0).
  const priceNum = Number(price);
  if (price === undefined || price === null || price === '' || Number.isNaN(priceNum)) {
    return { valid: false, error: 'price must be positive' };
  }
  if (priceNum <= 0) {
    return { valid: false, error: 'price must be positive' };
  }

  // Stock — required, must be zero or above.
  const stockNum = Number(stock);
  if (stock === undefined || stock === null || stock === '' || Number.isNaN(stockNum)) {
    return { valid: false, error: 'stock cannot be negative' };
  }
  if (stockNum < 0) {
    return { valid: false, error: 'stock cannot be negative' };
  }
  if (!Number.isInteger(stockNum)) {
    return { valid: false, error: 'stock must be a whole number' };
  }

  // Description — optional. Coerce to string if present.
  const cleanDescription =
    description === undefined || description === null
      ? ''
      : String(description).trim();

  return {
    valid: true,
    value: {
      name: String(name).trim(),
      category: String(category).trim(),
      price: priceNum,
      stock: stockNum,
      description: cleanDescription,
    },
  };
}

module.exports = { validateProduct };
