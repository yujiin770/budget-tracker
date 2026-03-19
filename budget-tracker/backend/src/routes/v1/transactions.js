const express = require('express');
const router = express.Router();
const transactionController = require('../../controllers/transactions');

// GET /api/v1/transactions
router.get('/', transactionController.getAllTransactions);

// POST /api/v1/transactions
router.post('/', transactionController.createTransaction);

// PUT /api/v1/transactions/:id
router.put('/:id', transactionController.updateTransaction);

// DELETE /api/v1/transactions/:id
router.delete('/:id', transactionController.deleteTransaction);

module.exports = router;