const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Account = require('../models/Account');
const Transaction = require('../models/Transaction');
const { protect } = require('../middleware/authMiddleware');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

const generateAccNum = () => Math.floor(10000000 + Math.random() * 90000000).toString();

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  try {
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const user = await User.create({ name, email, password });

    // Seed dummy accounts for the new user using 8-digit authentic algorithms
    const current = await Account.create({ user: user._id, type: 'Current Account', balance: 4821.50, accountNumber: generateAccNum() });
    const savings = await Account.create({ user: user._id, type: 'Savings Account', balance: 12340.00, accountNumber: generateAccNum() });
    const credit = await Account.create({ user: user._id, type: 'Credit Card', balance: 800.00, creditLimit: 4000.00, accountNumber: generateAccNum() });

    await Transaction.insertMany([
      { user: user._id, account: current._id, amount: 45.50, type: 'debit', category: 'Groceries', merchant: 'Tesco', date: new Date(Date.now() - 86400000) },
      { user: user._id, account: current._id, amount: 12.99, type: 'debit', category: 'Entertainment', merchant: 'Netflix', date: new Date(Date.now() - 86400000 * 2) },
      { user: user._id, account: current._id, amount: 1540.00, type: 'credit', category: 'Salary', merchant: 'NovaCorp Inc', date: new Date(Date.now() - 86400000 * 3) },
      { user: user._id, account: current._id, amount: 24.50, type: 'debit', category: 'Food', merchant: 'Uber Eats', date: new Date(Date.now() - 86400000 * 4) }
    ]);

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      token: generateToken(user._id)
    });
  } catch (error) {
    console.error('[REGISTRATION ERROR]:', error.message);
    res.status(500).json({ message: error.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (user && (await user.matchPassword(password))) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        token: generateToken(user._id)
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    console.error('[LOGIN ERROR]:', error.message);
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/auth/profile
router.put('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.name = req.body.name || user.name;
    const updatedUser = await user.save();
    res.json({ _id: updatedUser._id, name: updatedUser.name, email: updatedUser.email, token: generateToken(updatedUser._id) });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// PUT /api/auth/password
router.put('/password', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (await user.matchPassword(req.body.oldPassword)) {
      user.password = req.body.newPassword;
      await user.save();
      res.json({ message: 'Password updated successfully' });
    } else {
      res.status(401).json({ message: 'Incorrect old password' });
    }
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// PUT /api/auth/preferences
router.put('/preferences', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    user.preferences = { ...user.preferences, ...req.body };
    await user.save();
    res.json(user.preferences);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/auth/preferences
router.get('/preferences', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json(user.preferences);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// DELETE /api/auth/account
router.delete('/account', protect, async (req, res) => {
  try {
    await Account.deleteMany({ user: req.user._id });
    await Transaction.deleteMany({ user: req.user._id });
    await User.findByIdAndDelete(req.user._id);
    res.json({ message: 'Account permanently deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
