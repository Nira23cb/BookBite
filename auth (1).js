const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config');
const { wrap, HttpError } = require('../middleware/errors');
const { authenticate } = require('../middleware/auth');
const { isEmail, isPhone, requireText } = require('../utils/validate');

const router = express.Router();

const publicUser = (u) => ({ user_id: u.user_id, name: u.name, email: u.email, phone: u.phone, role: u.role });
const signToken = (u) =>
  jwt.sign({ user_id: u.user_id, name: u.name, role: u.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

// POST /api/auth/register
router.post(
  '/register',
  wrap(async (req, res) => {
    const name = requireText(req.body.name, 'Name', 100);
    const email = requireText(req.body.email, 'Email', 100).toLowerCase();
    const password = req.body.password || '';
    const phone = req.body.phone ? String(req.body.phone).trim() : null;
    const role = req.body.role === 'owner' ? 'owner' : 'customer';

    if (!isEmail(email)) throw new HttpError(400, 'Enter a valid email address.');
    if (password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters.');
    if (phone && !isPhone(phone)) throw new HttpError(400, 'Enter a valid phone number.');

    const [existing] = await pool.query('SELECT user_id FROM users WHERE email = ?', [email]);
    if (existing.length) throw new HttpError(409, 'An account with this email already exists. Try logging in.');

    const password_hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      [name, email, phone, password_hash, role]
    );
    const user = { user_id: result.insertId, name, email, phone, role };
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  })
);

// POST /api/auth/login
router.post(
  '/login',
  wrap(async (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';
    if (!email || !password) throw new HttpError(400, 'Enter your email and password.');

    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    const user = rows[0];
    const ok = user && (await bcrypt.compare(password, user.password_hash));
    if (!ok) throw new HttpError(401, 'Email or password is incorrect.');

    res.json({ token: signToken(user), user: publicUser(user) });
  })
);

// GET /api/auth/me
router.get(
  '/me',
  authenticate,
  wrap(async (req, res) => {
    const [rows] = await pool.query('SELECT * FROM users WHERE user_id = ?', [req.user.user_id]);
    if (!rows.length) throw new HttpError(404, 'Account not found.');
    res.json({ user: publicUser(rows[0]) });
  })
);

module.exports = router;
