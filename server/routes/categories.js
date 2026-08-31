// ============================================================
// routes/categories.js — справочник категорий для формы заявки.
// ============================================================
const router = require('express').Router();
const { all } = require('../db');
const { authenticate } = require('../middleware/auth');

// GET /api/categories
router.get('/', authenticate, async (req, res, next) => {
  try {
    const categories = await all('SELECT * FROM categories ORDER BY name');
    res.json(categories);
  } catch (err) {
    next(err);
  }
});

module.exports = router;