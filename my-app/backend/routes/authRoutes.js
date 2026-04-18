const express = require('express');
const router = express.Router();
const { register, login, registerSeller, getMe, getSeller } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

// Public routes
router.post('/register', register);
router.post('/login', login);

// Protected routes (must be logged in)
router.post('/register-seller', protect, registerSeller);
router.get('/me', protect, getMe);
router.get('/seller', protect, getSeller);

module.exports = router;