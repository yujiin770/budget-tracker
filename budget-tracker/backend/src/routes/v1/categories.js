const express = require('express');
const router = express.Router();
const categoryController = require('../../controllers/categories');
const { authenticate } = require('../../middleware/auth');

router.get('/', authenticate, categoryController.getAllCategories);

module.exports = router;