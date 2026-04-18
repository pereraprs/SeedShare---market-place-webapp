const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { protect, authorize } = require('../middleware/authMiddleware');

// ─────────────────────────────────────────
// ADMIN LOGIN — checks admin table
// POST /api/admin/login
// ─────────────────────────────────────────
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    // Find admin in admin table
    const result = await pool.query(
      'SELECT * FROM admin WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const admin = result.rows[0];

    // Compare password with bcrypt
    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    // Generate JWT token with admin role
    const token = jwt.sign(
      { id: admin.id, email: admin.email, role: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    return res.status(200).json({
      message: 'Admin login successful!',
      token,
      user: {
        id: admin.id,
        email: admin.email,
        role: 'admin',
      },
    });
  } catch (error) {
    console.error('Admin login error:', error.message);
    return res.status(500).json({ message: 'Server error. Please try again.' });
  }
});

// ─────────────────────────────────────────
// All routes below require admin JWT
// ─────────────────────────────────────────
router.use(protect);
router.use(authorize('admin'));

// ─────────────────────────────────────────
// STATS
// ─────────────────────────────────────────
router.get('/stats', async (req, res) => {
  try {
    const users    = await pool.query("SELECT COUNT(*) FROM users");
    const sellers  = await pool.query("SELECT COUNT(*) FROM sellers");
    const pending  = await pool.query("SELECT COUNT(*) FROM sellers WHERE is_approved = FALSE");
    const approved = await pool.query("SELECT COUNT(*) FROM sellers WHERE is_approved = TRUE");

    res.json({
      totalUsers:      parseInt(users.rows[0].count),
      totalSellers:    parseInt(sellers.rows[0].count),
      pendingSellers:  parseInt(pending.rows[0].count),
      approvedSellers: parseInt(approved.rows[0].count),
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ─────────────────────────────────────────
// USERS
// ─────────────────────────────────────────
router.get('/users', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, full_name, email, phone, role, is_verified, created_at FROM users ORDER BY created_at DESC'
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

router.delete('/users/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM users WHERE id = $1', [req.params.id]);
    res.json({ message: 'User deleted.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ─────────────────────────────────────────
// SELLERS
// ─────────────────────────────────────────
router.get('/sellers', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT s.*, u.email, u.phone
      FROM sellers s
      JOIN users u ON s.user_id = u.id
      ORDER BY s.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

router.patch('/sellers/:id/approve', async (req, res) => {
  try {
    const result = await pool.query(
      'UPDATE sellers SET is_approved = TRUE WHERE id = $1 RETURNING *',
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Seller not found.' });
    res.json({ message: 'Seller approved.', seller: result.rows[0] });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

router.delete('/sellers/:id', async (req, res) => {
  try {
    const seller = await pool.query('SELECT user_id FROM sellers WHERE id = $1', [req.params.id]);
    if (seller.rows.length === 0) return res.status(404).json({ message: 'Seller not found.' });

    const userId = seller.rows[0].user_id;
    await pool.query('DELETE FROM sellers WHERE id = $1', [req.params.id]);
    await pool.query("UPDATE users SET role = $1 WHERE id = $2", ['buyer', userId]);

    res.json({ message: 'Seller removed.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;