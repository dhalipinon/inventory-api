/**
 * server.js
 * ---------
 * Application entry point. Wires up middleware and mounts product routes.
 */

const express = require('express');
const productRoutes = require('./routes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use('/api/products', productRoutes);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Inventory API running at http://localhost:${PORT}`);
  });
}

module.exports = app;
