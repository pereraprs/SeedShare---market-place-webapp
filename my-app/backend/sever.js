const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes  = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoute');
const productRoutes = require('./routes/productRoute');

const cartRoutes  = require('./routes/cartRoute');
const orderRoutes = require('./routes/orderRoute');




const app = express();

// ── Middleware FIRST ──
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002'],
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Routes AFTER ──
app.use('/api/auth',  authRoutes);
app.use('/api/admin', adminRoutes);


app.use('/uploads', express.static('uploads')); // serve images
app.use('/api/products', productRoutes);


app.use('/api/cart',   cartRoutes);
app.use('/api/orders', orderRoutes);
// Health check
app.get('/', (req, res) => {
  res.json({ message: 'SeedShare API is running!' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ message: 'Internal server error.' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`SeedShare server running on http://localhost:${PORT}`);
});