const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

const generateToken = (user) => {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

// @route   POST /api/auth/register-admin
// @desc    Register the very first admin account (one-time setup).
//          Blocked once any admin already exists, to prevent abuse.
// @access  Public (only works if no admin exists yet)
router.post('/register-admin', async (req, res) => {
  try {
    const existingAdmin = await User.findOne({ role: 'admin' });
    if (existingAdmin) {
      return res.status(400).json({
        message: 'An admin already exists. Ask an existing admin to create further accounts.',
      });
    }

    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }

    const user = await User.create({ name, email, password, role: 'admin' });
    const token = generateToken(user);
    res.status(201).json({ user, token });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: 'Email already in use' });
    }
    res.status(500).json({ message: err.message });
  }
});

// @route   POST /api/auth/register-intern
// @desc    Admin creates a new intern account (onboarding)
// @access  Private/Admin
router.post('/register-intern', protect, adminOnly, async (req, res) => {
  try {
    const { name, email, password, department, joiningDate } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }

    const intern = await User.create({
      name,
      email,
      password,
      department,
      joiningDate,
      role: 'intern',
    });
    res.status(201).json(intern);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: 'Email already in use' });
    }
    res.status(500).json({ message: err.message });
  }
});

// @route   POST /api/auth/login
// @desc    Login for both admin and intern
// @access  Public
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    if (!user.isActive) {
      return res.status(403).json({ message: 'Account has been deactivated' });
    }

    const token = generateToken(user);
    res.json({ user, token });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   GET /api/auth/me
// @desc    Get currently logged-in user's profile
// @access  Private
router.get('/me', protect, async (req, res) => {
  res.json(req.user);
});

module.exports = router;
