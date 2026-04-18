const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

// Generate JWT token
const generateToken = (user) => {
    return jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
    );
};

// @route  POST /api/auth/register
// @desc   Register a new buyer
// @access Public
const register = async (req, res) => {
    const { full_name, email, password, phone } = req.body;
    try {
        // Validate required fields
        if (!full_name || !email || !password) {
            return res.status(400).json({ message: 'Please provide all required fields' });
        }

        // Check if user already exists
        const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
        if (existing.rows.length > 0) {
            return res.status(409).json({ message: 'User already exists' });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Insert user — 'buyer' passed as $5 parameter (not inline)
        const result = await pool.query(
            `INSERT INTO users (full_name, email, password, phone, role)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, full_name, email, phone, role, created_at`,
            [full_name, email, hashedPassword, phone || null, 'buyer']
        );

        const user = result.rows[0];
        const token = generateToken(user);

        return res.status(201).json({
            message: 'Account created successfully!',
            token,
            user,
        });
    } catch (error) {
        console.error('Register error:', error.message);
        return res.status(500).json({ message: 'Server error. Please try again.' });
    }
};

// @route  POST /api/auth/login
// @desc   Login user (buyer or seller)
// @access Public
const login = async (req, res) => {
    const { email, password } = req.body;
    try {
        // Validate fields
        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required.' });
        }

        // Find user
        const result = await pool.query(
            'SELECT * FROM users WHERE email = $1',
            [email]
        );

        if (result.rows.length === 0) {  // ✅ fixed: was result.row
            return res.status(401).json({ message: 'Invalid email or password.' });
        }

        const user = result.rows[0];

        // Compare password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid email or password.' });
        }

        // If seller, attach seller info
        let sellerInfo = null;
        if (user.role === 'seller') {
            const sellerResult = await pool.query(  // ✅ fixed: was selleResult
                'SELECT * FROM sellers WHERE user_id = $1',  // ✅ fixed: was selllers
                [user.id]
            );
            sellerInfo = sellerResult.rows[0] || null;  // ✅ fixed: was .row
        }

        const token = generateToken(user);  // ✅ fixed: was tocken

        return res.status(200).json({
            message: 'Login successful!',
            token,
            user: {
                id: user.id,
                full_name: user.full_name,  // ✅ fixed: was userfull_name
                email: user.email,
                phone: user.phone,
                role: user.role,
                created_at: user.created_at,  // ✅ fixed: was create_at
            },
            seller: sellerInfo,
        });
    } catch (error) {
        console.error('Login error:', error.message);
        return res.status(500).json({ message: 'Server error. Please try again.' });
    }
};

// @route  POST /api/auth/register-seller
// @desc   Register current user as a seller
// @access Private (must be logged in)
const registerSeller = async (req, res) => {
    const {
        nic_number,
        full_name,
        permanent_address,  // ✅ fixed: was permanant_address
        shop_name,
        shop_description,
        location,
        business_type,
    } = req.body;

    const userId = req.user.id;

    try {
        // Validate required fields
        if (!nic_number || !full_name || !permanent_address || !shop_name) {
            return res.status(400).json({
                message: 'NIC number, full name, permanent address, and shop name are required.'
            });
        }

        // Validate NIC format (Sri Lanka: 9 digits + V/X, or 12 digits)
        const nicRegex = /^(\d{9}[VvXx]|\d{12})$/;
        if (!nicRegex.test(nic_number)) {
            return res.status(400).json({
                message: 'Invalid NIC number. Use old format (e.g. 123456789V) or new format (12 digits).',
            });
        }

        // Check if already a seller
        const existing = await pool.query(
            'SELECT id FROM sellers WHERE user_id = $1',
            [userId]
        );
        if (existing.rows.length > 0) {
            return res.status(409).json({ message: 'You have already registered as a seller.' });
        }

        // Check if NIC is already used by another seller
        const nicCheck = await pool.query(
            'SELECT id FROM sellers WHERE nic_number = $1',
            [nic_number.toUpperCase()]
        );
        if (nicCheck.rows.length > 0) {
            return res.status(409).json({ message: 'This NIC number is already registered.' });
        }

        // Insert seller record
        const sellerResult = await pool.query(
            `INSERT INTO sellers
             (user_id, nic_number, full_name, permanent_address, shop_name, shop_description, location, business_type)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING *`,
            [
                userId,
                nic_number.toUpperCase(),
                full_name,
                permanent_address,
                shop_name,
                shop_description || null,
                location || null,
                business_type || null,
            ]
        );

        // Update user role to seller
        await pool.query(
            "UPDATE users SET role = $1 WHERE id = $2",
            ['seller', userId]
        );

        const seller = sellerResult.rows[0];  // ✅ fixed: was .row

        // Generate new token with updated role
        const newToken = generateToken({ ...req.user, role: 'seller' });

        return res.status(201).json({  // ✅ fixed: return was missing
            message: 'Seller registration submitted! Pending approval.',
            token: newToken,
            seller,
        });

    } catch (error) {
        console.error('Seller registration error:', error.message);
        return res.status(500).json({ message: 'Server error. Please try again.' });
    }
};

// @route  GET /api/auth/me
// @desc   Get current logged-in user
// @access Private
const getMe = async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, full_name, email, phone, role, created_at FROM users WHERE id = $1',
            [req.user.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'User not found.' });
        }
        return res.status(200).json({ user: result.rows[0] });
    } catch (error) {
        console.error('GetMe error:', error.message);
        return res.status(500).json({ message: 'Server error. Please try again.' });
    }
};

// @route  GET /api/auth/seller
// @desc   Get current seller info for logged-in user (including approval status)
// @access Private
const getSeller = async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM sellers WHERE user_id = $1',
            [req.user.id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Seller information not found.' });
        }
        
        return res.status(200).json({ seller: result.rows[0] });
    } catch (error) {
        console.error('GetSeller error:', error.message);
        return res.status(500).json({ message: 'Server error. Please try again.' });
    }
};

module.exports = { register, login, registerSeller, getMe, getSeller };