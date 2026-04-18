const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { protect } = require('../middleware/authMiddleware');

// All cart routes require login
router.use(protect);

// ─────────────────────────────────────────
// GET cart items
// GET /api/cart
// ─────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.id, c.quantity, c.product_id,
              p.name, p.price, p.image_url, p.category, p.stock,
              s.shop_name, s.location
       FROM cart c
       JOIN products p ON c.product_id = p.id
       JOIN sellers s ON p.seller_id = s.id
       WHERE c.user_id = $1
       ORDER BY c.created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

// ─────────────────────────────────────────
// ADD to cart
// POST /api/cart
// ─────────────────────────────────────────
router.post('/', async (req, res) => {
  const { product_id, quantity = 1 } = req.body;

  try {
    if (!product_id) return res.status(400).json({ message: 'Product ID is required.' });

    // Check product exists and is active
    const product = await pool.query(
      'SELECT * FROM products WHERE id = $1 AND is_active = TRUE',
      [product_id]
    );
    if (product.rows.length === 0) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    // Check stock
    if (product.rows[0].stock < quantity) {
      return res.status(400).json({ message: 'Not enough stock available.' });
    }

    // Upsert cart item
    const result = await pool.query(
      `INSERT INTO cart (user_id, product_id, quantity)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, product_id)
       DO UPDATE SET quantity = cart.quantity + $3
       RETURNING *`,
      [req.user.id, product_id, quantity]
    );

    res.status(201).json({ message: 'Added to cart!', item: result.rows[0] });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

// ─────────────────────────────────────────
// UPDATE quantity
// PATCH /api/cart/:id
// ─────────────────────────────────────────
router.patch('/:id', async (req, res) => {
  const { quantity } = req.body;

  try {
    if (!quantity || quantity < 1) {
      return res.status(400).json({ message: 'Quantity must be at least 1.' });
    }

    const result = await pool.query(
      `UPDATE cart SET quantity = $1
       WHERE id = $2 AND user_id = $3
       RETURNING *`,
      [quantity, req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Cart item not found.' });
    }

    res.json({ message: 'Cart updated.', item: result.rows[0] });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

// ─────────────────────────────────────────
// REMOVE from cart
// DELETE /api/cart/:id
// ─────────────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    await pool.query(
      'DELETE FROM cart WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Item removed from cart.' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

// ─────────────────────────────────────────
// CLEAR cart
// DELETE /api/cart
// ─────────────────────────────────────────
router.delete('/', async (req, res) => {
  try {
    await pool.query('DELETE FROM cart WHERE user_id = $1', [req.user.id]);
    res.json({ message: 'Cart cleared.' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;