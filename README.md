# Stockroom — Product Inventory REST API

A REST API for a small retail business to manage its product catalogue — add new
products, view stock, update details, search, and remove discontinued items.
Ships with a responsive management dashboard (the **Stockroom** UI) that consumes
the API, so the project is usable end-to-end straight after install.

Built as a side project to practise REST design, validation, and clean Git
history.

---

## Tech stack & why

| Layer        | Choice                          | Why |
|--------------|---------------------------------|-----|
| Runtime      | **Node.js**                     | One language across API and frontend; runs anywhere with no compile step. |
| API framework| **Express**                     | Minimal, explicit routing that makes REST semantics and status codes easy to read. |
| Storage      | **File-backed JSON store**      | Real persistence (survives restarts) with **zero native dependencies**, so `npm install` never needs a build toolchain. All I/O is isolated in `app/database.js` behind a small DB-like interface. |
| Frontend     | **Vanilla JS + modern CSS**     | No framework or bundler, so the dashboard loads fast on any device and the repo stays simple to review. |

**On the storage choice:** I originally planned SQLite (`better-sqlite3`), but it
compiles a native binary that needs Node headers at install time, which isn't
guaranteed in every environment. To keep the project clone-and-run for anyone, I
swapped to a JSON file store with the same access pattern. Because every read and
write lives in `database.js`, moving to SQLite or Postgres later means rewriting
only that one file — nothing in the routes changes.

---

## Project structure

```
inventory-api/
├── README.md
├── package.json
├── .gitignore
├── data/                 # auto-created JSON store (git-ignored)
└── app/
    ├── server.js         # Express app: middleware, route mounting, static frontend
    ├── routes.js         # all 7 product endpoints
    ├── validation.js     # field validation + exact error messages
    ├── database.js       # data-access layer (file-backed JSON store)
    ├── seed.js           # populates a sample catalogue
    └── public/           # the Stockroom dashboard
        ├── index.html
        ├── styles.css
        └── app.js
```

---

## Run it locally

**Requirements:** Node.js 18 or newer.

```bash
# 1. Clone and enter the project
git clone https://github.com/dhalipinon/inventory-api.git
cd inventory-api

# 2. Install dependencies (Express only)
npm install

# 3. (Optional) Seed a sample catalogue of 10 products
npm run seed

# 4. Start the server
npm start
```

Then open:

- **Dashboard:** http://localhost:3000
- **API base:** http://localhost:3000/api/products

The server runs on port `3000` by default, or set `PORT` (e.g. `PORT=4000 npm start`).

---

## API reference

Base URL: `/api/products`

All responses are JSON. A product looks like:

```json
{
  "id": 1,
  "name": "Wireless Keyboard",
  "category": "Electronics",
  "price": 49.99,
  "stock": 120,
  "description": "Compact Bluetooth keyboard with backlight",
  "created_at": "2026-06-14T09:00:00.000Z"
}
```

### 1. List all products
`GET /api/products` → `200 OK`

```bash
curl http://localhost:3000/api/products
```
Returns an array of all products.

### 2. Get one product
`GET /api/products/:id` → `200 OK` | `404 Not Found`

```bash
curl http://localhost:3000/api/products/1
```
```json
{ "id": 1, "name": "Wireless Keyboard", "category": "Electronics",
  "price": 49.99, "stock": 120, "description": "...", "created_at": "..." }
```
Not found:
```json
{ "error": "product not found" }
```

### 3. Create a product
`POST /api/products` → `201 Created` | `400 Bad Request`

```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -d '{"name":"Desk Lamp","category":"Homeware","price":29.99,"stock":40,"description":"LED, dimmable"}'
```
Returns the created product (with generated `id` and `created_at`).

### 4. Update a product
`PUT /api/products/:id` → `200 OK` | `404 Not Found` | `400 Bad Request`

```bash
curl -X PUT http://localhost:3000/api/products/1 \
  -H "Content-Type: application/json" \
  -d '{"name":"Wireless Keyboard","category":"Electronics","price":54.99,"stock":90,"description":"Updated"}'
```
PUT replaces the product's fields, so send the full object. Returns the updated product.

### 5. Delete a product
`DELETE /api/products/:id` → `200 OK` | `404 Not Found`

```bash
curl -X DELETE http://localhost:3000/api/products/1
```
```json
{ "message": "product deleted successfully" }
```

### 6. Search products
`GET /api/products/search?query=<term>` → `200 OK` | `400 Bad Request`

Case-insensitive match on **name or category**.
```bash
curl "http://localhost:3000/api/products/search?query=phone"
curl "http://localhost:3000/api/products/search?query=electronics"
```
Returns a (possibly empty) array. Missing `query`:
```json
{ "error": "query parameter is required" }
```

### 7. Low-stock products
`GET /api/products/low-stock` → `200 OK`

Returns all products with **stock below 10**. `GET /api/products/lowstock` works too.
```bash
curl http://localhost:3000/api/products/low-stock
```

---

## Validation & error handling

| Condition                         | Response                                  | Status |
|-----------------------------------|-------------------------------------------|--------|
| `name` missing / empty            | `{ "error": "name is required" }`         | 400 |
| `category` missing / empty        | `{ "error": "category is required" }`     | 400 |
| `price` ≤ 0 or not a number       | `{ "error": "price must be positive" }`   | 400 |
| `stock` < 0 or not a number       | `{ "error": "stock cannot be negative" }` | 400 |
| `stock` not a whole number        | `{ "error": "stock must be a whole number" }` | 400 |
| Product id not found              | `{ "error": "product not found" }`        | 404 |
| Malformed JSON body               | `{ "error": "invalid JSON in request body" }` | 400 |
| Product created                   | the created product object                | 201 |
| Product updated                   | the updated product object                | 200 |
| Product deleted                   | `{ "message": "product deleted successfully" }` | 200 |

Fields are checked in order, so the first problem found is the one returned.

---

## The dashboard

Open `http://localhost:3000` after starting the server. It's a thin client over
the API and supports everything the endpoints do:

- Product grid with category, price, and a **stock signal** (healthy / low / out).
- **Low-stock products are highlighted** with an amber edge and a pulsing dot —
  the threshold is the same `< 10` rule as the API.
- Filter by category or low stock; search by name or category.
- Add / edit via a slide-in form with inline validation that mirrors the server.
- Delete with confirmation.
- Summary stats: catalogue value, units in stock, items needing restock.
- Responsive down to mobile; keyboard focus styles and reduced-motion respected.

---

## Assumptions

- **Currency** is treated as AUD for display in the dashboard; the API stores a
  plain number and is currency-agnostic.
- **`PUT` is a full replace** (standard REST), so all required fields must be sent.
  A partial update (`PATCH`) wasn't in the brief, so it isn't implemented.
- **Low-stock threshold is fixed at 10** per the brief (stock *below* 10, so a
  product with exactly 10 in stock is considered healthy).
- **IDs are integers** assigned sequentially and never reused, even after deletes.
- **`created_at`** is stored in ISO 8601 (UTC).
- Search matches a substring of name **or** category; it doesn't search the
  description.

---

## Known limitations

- The JSON file store is single-process and uses last-write-wins; it's fine for a
  single retail till but isn't built for high-concurrency writes. SQLite/Postgres
  behind the same `database.js` interface would be the next step.
- No authentication — any client can modify the catalogue. Out of scope for the
  brief, but it's where I'd go next (API keys or JWT).
- No automated test file is committed; endpoints were verified with a curl-based
  test pass during development (all 7 endpoints and every validation rule).

---

## License

MIT
