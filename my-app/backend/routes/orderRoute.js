const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { protect } = require('../middleware/authMiddleware');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

router.use(protect);

// ─────────────────────────────────────────
// PLACE ORDER (COD)
// POST /api/orders
// ─────────────────────────────────────────
router.post('/', async (req, res) => {
  const {
    full_name, phone, address, city,
    delivery_method, payment_method, notes
  } = req.body;

  try {
    if (!full_name || !phone || !address || !city) {
      return res.status(400).json({ message: 'Full name, phone, address and city are required.' });
    }

    // Get cart items
    const cartResult = await pool.query(
      `SELECT c.*, p.price, p.name, p.stock, p.seller_id
       FROM cart c
       JOIN products p ON c.product_id = p.id
       WHERE c.user_id = $1`,
      [req.user.id]
    );

    if (cartResult.rows.length === 0) {
      return res.status(400).json({ message: 'Your cart is empty.' });
    }

    const cartItems = cartResult.rows;

    // Calculate total
    const total = cartItems.reduce((sum, item) => {
      return sum + (parseFloat(item.price) * item.quantity);
    }, 0);

    // Create order
    const orderResult = await pool.query(
      `INSERT INTO orders
        (user_id, full_name, phone, address, city, delivery_method, payment_method, total_amount, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        req.user.id, full_name, phone, address, city,
        delivery_method || 'delivery',
        payment_method || 'cod',
        total.toFixed(2),
        notes || null,
      ]
    );

    const order = orderResult.rows[0];

    // Insert order items
    for (const item of cartItems) {
      await pool.query(
        `INSERT INTO order_items (order_id, product_id, seller_id, quantity, price)
         VALUES ($1, $2, $3, $4, $5)`,
        [order.id, item.product_id, item.seller_id, item.quantity, item.price]
      );

      // Reduce stock
      await pool.query(
        'UPDATE products SET stock = stock - $1 WHERE id = $2',
        [item.quantity, item.product_id]
      );
    }

    // Clear cart
    await pool.query('DELETE FROM cart WHERE user_id = $1', [req.user.id]);

    res.status(201).json({
      message: 'Order placed successfully!',
      order,
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

// ─────────────────────────────────────────
// CREATE STRIPE PAYMENT INTENT
// POST /api/orders/create-payment-intent
// ─────────────────────────────────────────
router.post('/create-payment-intent', async (req, res) => {
  try {
    // Get cart items
    const cartResult = await pool.query(
      `SELECT c.*, p.price FROM cart c
       JOIN products p ON c.product_id = p.id
       WHERE c.user_id = $1`,
      [req.user.id]
    );

    if (cartResult.rows.length === 0) {
      return res.status(400).json({ message: 'Cart is empty.' });
    }

    const total = cartResult.rows.reduce((sum, item) => {
      return sum + (parseFloat(item.price) * item.quantity);
    }, 0);

    // Stripe expects amount in smallest currency unit (cents)
    // For LKR, multiply by 100
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(total * 100),
      currency: 'lkr',
      metadata: { user_id: req.user.id },
    });

    res.json({ clientSecret: paymentIntent.client_secret, total });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Payment error.' });
  }
});

// ─────────────────────────────────────────
// GET buyer's orders
// GET /api/orders/my-orders
// ─────────────────────────────────────────
router.get('/my-orders', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT o.*,
        json_agg(json_build_object(
          'name', p.name,
          'quantity', oi.quantity,
          'price', oi.price,
          'image_url', p.image_url
        )) as items
       FROM orders o
       JOIN order_items oi ON o.id = oi.order_id
       JOIN products p ON oi.product_id = p.id
       WHERE o.user_id = $1
       GROUP BY o.id
       ORDER BY o.created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;