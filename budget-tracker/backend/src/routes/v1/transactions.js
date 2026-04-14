const express = require('express');
const router = express.Router();
const transactionController = require('../../controllers/transactions');
const { authenticate } = require('../../middleware/auth');

// GET /api/v1/transactions
router.get('/', authenticate, transactionController.getAllTransactions);

// POST /api/v1/transactions
router.post('/', authenticate, transactionController.createTransaction);

// PUT /api/v1/transactions/:id
router.put('/:id', authenticate, transactionController.updateTransaction);

// DELETE /api/v1/transactions/:id
router.delete('/:id', authenticate, transactionController.deleteTransaction);

module.exports = router;