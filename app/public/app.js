/* =================================================================
   Stockroom dashboard — talks to the Product Inventory REST API.
   Plain ES modules-free JS so it runs from a static file with no build.
   ================================================================= */

const API = '/api/products';
const LOW_STOCK = 10;

// ---- State ----
let products = [];
let activeFilter = 'all';
let searchTerm = '';
let editingId = null;

// ---- Element refs ----
const $ = (sel) => document.querySelector(sel);
const grid = $('#grid');
const emptyState = $('#emptyState');
const drawer = $('#drawer');
const form = $('#productForm');
const toast = $('#toast');

// ---- Boot ----
document.addEventListener('DOMContentLoaded', () => {
  bindEvents();
  loadProducts();
});

function bindEvents() {
  $('#addProductBtn').addEventListener('click', () => openDrawer());

  document.querySelectorAll('.rail__link').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.rail__link').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      activeFilter = btn.dataset.filter;
      render();
    });
  });

  $('#searchInput').addEventListener('input', (e) => {
    searchTerm = e.target.value.trim().toLowerCase();
    render();
  });

  // Close drawer via scrim / cancel / x
  drawer.querySelectorAll('[data-close]').forEach((el) =>
    el.addEventListener('click', closeDrawer)
  );
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !drawer.hidden) closeDrawer();
  });

  form.addEventListener('submit', onSubmit);
}

// ---- Data ----
async function loadProducts() {
  try {
    const res = await fetch(API);
    if (!res.ok) throw new Error('Failed to load');
    products = await res.json();
    render();
  } catch (err) {
    grid.innerHTML = '';
    showToast('Could not reach the inventory service.', true);
  }
}

// ---- Rendering ----
function render() {
  updateCounts();
  updateStats();

  let list = products.slice();

  // Filter
  if (activeFilter === 'low') {
    list = list.filter((p) => p.stock < LOW_STOCK);
  } else if (activeFilter !== 'all') {
    list = list.filter((p) => p.category === activeFilter);
  }

  // Search (name or category)
  if (searchTerm) {
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(searchTerm) ||
        p.category.toLowerCase().includes(searchTerm)
    );
  }

  // View header
  const labels = { all: 'All products', low: 'Low stock' };
  $('#viewLabel').textContent = labels[activeFilter] || activeFilter;
  const noun = list.length === 1 ? 'product' : 'products';
  $('#viewCount').textContent = searchTerm
    ? `${list.length} ${noun} matching "${searchTerm}"`
    : `${list.length} ${noun}`;

  // Grid or empty
  if (list.length === 0) {
    grid.innerHTML = '';
    emptyState.hidden = false;
    if (searchTerm) {
      $('#emptyTitle').textContent = 'Nothing matches that search';
      $('#emptyBody').textContent = 'Try a different product name or category.';
    } else if (activeFilter === 'low') {
      $('#emptyTitle').textContent = 'Stock levels are healthy';
      $('#emptyBody').textContent = 'No products are below the restock threshold.';
    } else {
      $('#emptyTitle').textContent = 'No products yet';
      $('#emptyBody').textContent = 'Add your first product to start tracking stock.';
    }
    return;
  }

  emptyState.hidden = true;
  grid.innerHTML = list.map(cardHTML).join('');

  // Stagger the entrance
  grid.querySelectorAll('.card').forEach((card, i) => {
    card.style.animationDelay = `${Math.min(i * 28, 280)}ms`;
    card.querySelector('[data-edit]').addEventListener('click', () =>
      openDrawer(Number(card.dataset.id))
    );
    card.querySelector('[data-del]').addEventListener('click', () =>
      onDelete(Number(card.dataset.id), card.dataset.name)
    );
  });
}

function cardHTML(p) {
  const low = p.stock < LOW_STOCK;
  const out = p.stock === 0;
  let stockClass = 'stock--ok';
  let stockText = `${p.stock} in stock`;
  if (out) { stockClass = 'stock--out'; stockText = 'Out of stock'; }
  else if (low) { stockClass = 'stock--low'; stockText = `${p.stock} left`; }

  const price = Number(p.price).toLocaleString('en-AU', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });

  return `
    <article class="card ${low ? 'is-low' : ''}" data-id="${p.id}" data-name="${escapeAttr(p.name)}">
      <div class="card__top">
        <span class="card__cat">${escapeHTML(p.category)}</span>
        <span class="stock ${stockClass}"><span class="stock__dot"></span>${stockText}</span>
      </div>
      <div>
        <h3 class="card__name">${escapeHTML(p.name)}</h3>
        <p class="card__desc">${escapeHTML(p.description || '')}</p>
      </div>
      <div class="card__meta">
        <span class="card__price"><span>$</span>${price}</span>
      </div>
      <div class="card__actions">
        <button class="card__btn" data-edit>Edit</button>
        <button class="card__btn card__btn--del" data-del>Delete</button>
      </div>
    </article>`;
}

function updateCounts() {
  const counts = { all: products.length, low: 0 };
  products.forEach((p) => {
    if (p.stock < LOW_STOCK) counts.low++;
    counts[p.category] = (counts[p.category] || 0) + 1;
  });
  document.querySelectorAll('[data-count]').forEach((el) => {
    const key = el.dataset.count;
    el.textContent = counts[key] || 0;
  });
}

function updateStats() {
  const value = products.reduce((sum, p) => sum + p.price * p.stock, 0);
  const units = products.reduce((sum, p) => sum + p.stock, 0);
  const low = products.filter((p) => p.stock < LOW_STOCK).length;

  $('#statValue').textContent = '$' + value.toLocaleString('en-AU', {
    minimumFractionDigits: 0, maximumFractionDigits: 0,
  });
  $('#statUnits').textContent = units.toLocaleString('en-AU');
  $('#statLow').textContent = low;

  const wrap = $('#statLowWrap');
  wrap.classList.toggle('is-clear', low === 0);
}

// ---- Drawer (add / edit) ----
function openDrawer(id = null) {
  editingId = id;
  clearErrors();
  form.reset();

  if (id !== null) {
    const p = products.find((x) => x.id === id);
    if (!p) return;
    $('#drawerTitle').textContent = 'Edit product';
    $('#saveBtn').textContent = 'Save changes';
    form.name.value = p.name;
    form.category.value = p.category;
    form.price.value = p.price;
    form.stock.value = p.stock;
    form.description.value = p.description || '';
  } else {
    $('#drawerTitle').textContent = 'New product';
    $('#saveBtn').textContent = 'Save product';
  }

  drawer.hidden = false;
  setTimeout(() => form.name.focus(), 60);
}

function closeDrawer() {
  drawer.hidden = true;
  editingId = null;
}

// ---- Submit (create or update) ----
async function onSubmit(e) {
  e.preventDefault();
  clearErrors();

  const payload = {
    name: form.name.value.trim(),
    category: form.category.value.trim(),
    price: form.price.value === '' ? '' : Number(form.price.value),
    stock: form.stock.value === '' ? '' : Number(form.stock.value),
    description: form.description.value.trim(),
  };

  // Client-side checks mirror the server so users get instant feedback.
  const localError = quickValidate(payload);
  if (localError) {
    showFieldError(localError.field, localError.message);
    return;
  }

  const isEdit = editingId !== null;
  const url = isEdit ? `${API}/${editingId}` : API;
  const method = isEdit ? 'PUT' : 'POST';

  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();

    if (!res.ok) {
      // Map a server error message back onto its field if we can.
      mapServerError(data.error);
      return;
    }

    await loadProducts();
    closeDrawer();
    showToast(isEdit ? 'Product updated.' : 'Product added.');
  } catch (err) {
    showToast('Something went wrong saving the product.', true);
  }
}

async function onDelete(id, name) {
  if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
  try {
    const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error();
    await loadProducts();
    showToast('Product deleted.');
  } catch (err) {
    showToast('Could not delete that product.', true);
  }
}

// ---- Validation helpers ----
function quickValidate(p) {
  if (!p.name) return { field: 'name', message: 'name is required' };
  if (!p.category) return { field: 'category', message: 'category is required' };
  if (p.price === '' || Number.isNaN(p.price) || p.price <= 0)
    return { field: 'price', message: 'price must be positive' };
  if (p.stock === '' || Number.isNaN(p.stock) || p.stock < 0)
    return { field: 'stock', message: 'stock cannot be negative' };
  if (!Number.isInteger(p.stock))
    return { field: 'stock', message: 'stock must be a whole number' };
  return null;
}

function mapServerError(msg) {
  const map = {
    'name is required': 'name',
    'category is required': 'category',
    'price must be positive': 'price',
    'stock cannot be negative': 'stock',
    'stock must be a whole number': 'stock',
  };
  if (map[msg]) showFieldError(map[msg], msg);
  else showToast(msg || 'Validation failed.', true);
}

function showFieldError(field, message) {
  const input = form[field];
  if (input) input.classList.add('is-invalid');
  const slot = form.querySelector(`[data-err="${field}"]`);
  if (slot) slot.textContent = message;
}

function clearErrors() {
  form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
  form.querySelectorAll('.field__err').forEach((el) => (el.textContent = ''));
}

// ---- Toast ----
let toastTimer;
function showToast(message, isError = false) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.toggle('is-error', isError);
  toast.hidden = false;
  toastTimer = setTimeout(() => (toast.hidden = true), 2800);
}

// ---- Escaping ----
function escapeHTML(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}
function escapeAttr(str) { return escapeHTML(str); }
