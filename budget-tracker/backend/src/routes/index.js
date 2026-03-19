const express = require('express');
const router = express.Router();

// Import versioned routes
const v1Transactions = require('./v1/transactions');
const v1Categories = require('./v1/categories');

// Mount routes
router.use('/v1/transactions', v1Transactions);
router.use('/v1/categories', v1Categories);

module.exports = router;