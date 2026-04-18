const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pool = require('../config/db');
const { protect, authorize } = require('../middleware/authMiddleware');

// ─────────────────────────────────────────
// Multer config — save images to /uploads
// ─────────────────────────────────────────
const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|webp/;
  const ext = allowed.test(path.extname(file.originalname).toLowerCase());
  const mime = allowed.test(file.mimetype);
  if (ext && mime) cb(null, true);
  else cb(new Error('Only images are allowed (jpeg, jpg, png, webp)'));
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } }); // 5MB

// ─────────────────────────────────────────
// GET all products (public)
// ─────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { category } = req.query;
    let query = `
      SELECT p.*, s.shop_name, s.location
      FROM products p
      JOIN sellers s ON p.seller_id = s.id
      WHERE p.is_active = TRUE
    `;
    const params = [];
    if (category) {
      params.push(category);
      query += ` AND p.category = $${params.length}`;
    }
    query += ' ORDER BY p.created_at DESC';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

// ─────────────────────────────────────────
// GET seller's own products (private)
// ─────────────────────────────────────────
router.get('/my-products', protect, authorize('seller'), async (req, res) => {
  try {
    // Get seller id from user id
    const sellerResult = await pool.query(
      'SELECT id FROM sellers WHERE user_id = $1',
      [req.user.id]
    );
    if (sellerResult.rows.length === 0) {
      return res.status(404).json({ message: 'Seller not found.' });
    }
    const sellerId = sellerResult.rows[0].id;

    const result = await pool.query(
      'SELECT * FROM products WHERE seller_id = $1 ORDER BY created_at DESC',
      [sellerId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

// ─────────────────────────────────────────
// ADD product (seller only)
// POST /api/products
// ─────────────────────────────────────────
router.post('/', protect, authorize('seller'), upload.single('image'), async (req, res) => {
  try {
    const { name, price, category, description, stock } = req.body;

    // Validate
    if (!name || !price || !category) {
      return res.status(400).json({ message: 'Name, price, and category are required.' });
    }

    const validCategories = ['Vegetable seeds', 'Herb seeds', 'Fruit seeds', 'Baby plants'];
    if (!validCategories.includes(category)) {
      return res.status(400).json({ message: 'Invalid category.' });
    }

    // Check seller is approved
    const sellerResult = await pool.query(
      'SELECT id, is_approved FROM sellers WHERE user_id = $1',
      [req.user.id]
    );
    if (sellerResult.rows.length === 0) {
      return res.status(404).json({ message: 'Seller profile not found.' });
    }
    if (!sellerResult.rows[0].is_approved) {
      return res.status(403).json({ message: 'Your seller account is pending approval.' });
    }

    const sellerId = sellerResult.rows[0].id;
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const result = await pool.query(
      `INSERT INTO products (seller_id, name, price, category, description, image_url, stock)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [sellerId, name, parseFloat(price), category, description || null, imageUrl, parseInt(stock) || 0]
    );

    res.status(201).json({
      message: 'Product added successfully!',
      product: result.rows[0],
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

// ─────────────────────────────────────────
// DELETE product (seller only)
// ─────────────────────────────────────────
router.delete('/:id', protect, authorize('seller'), async (req, res) => {
  try {
    const sellerResult = await pool.query(
      'SELECT id FROM sellers WHERE user_id = $1',
      [req.user.id]
    );
    if (sellerResult.rows.length === 0) {
      return res.status(404).json({ message: 'Seller not found.' });
    }
    const sellerId = sellerResult.rows[0].id;

    // Make sure seller owns this product
    const product = await pool.query(
      'SELECT * FROM products WHERE id = $1 AND seller_id = $2',
      [req.params.id, sellerId]
    );
    if (product.rows.length === 0) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    // Delete image file if exists
    if (product.rows[0].image_url) {
      const filePath = path.join(__dirname, '..', product.rows[0].image_url);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }

    await pool.query('DELETE FROM products WHERE id = $1', [req.params.id]);
    res.json({ message: 'Product deleted.' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;