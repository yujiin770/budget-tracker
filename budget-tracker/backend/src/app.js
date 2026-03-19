const express = require('express');
const cors = require('cors');
const path = require('path');
const routes = require('./routes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ✅ IMPORTANT: Serve static files from the ENTIRE frontend folder
// This makes files accessible at /src/css/styles.css, /src/js/main.js, etc.
app.use(express.static(path.join(__dirname, '../../frontend')));

// Also serve from public folder specifically
app.use(express.static(path.join(__dirname, '../../frontend/public')));

// Routes
app.use('/api', routes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// For any other route, serve the index.html
app.use((req, res) => {
  res.sendFile(path.join(__dirname, '../../frontend/public/index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

module.exports = app;