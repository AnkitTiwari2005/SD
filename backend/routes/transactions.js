const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const Account = require('../models/Account');
const { protect } = require('../middleware/authMiddleware');

// Utility to enforce freeze logic
const checkFreeze = (account) => {
  if (account.isFrozen) {
    throw new Error('Transaction declined: This account is currently frozen.');
  }
};

// GET /api/transactions
router.get('/', protect, async (req, res) => {
  try {
    const transactions = await Transaction.find({ user: req.user._id }).sort({ date: -1 });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/transactions/freeze
router.put('/freeze', protect, async (req, res) => {
  const { accountId, freeze } = req.body;
  try {
    const account = await Account.findOne({ _id: accountId, user: req.user._id });
    if (!account) return res.status(404).json({ message: 'Account not found' });
    
    account.isFrozen = freeze;
    await account.save();
    res.json({ message: `Account has been ${freeze ? 'frozen' : 'unfrozen'} successfully.`, account });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/transactions/top-up
router.post('/top-up', protect, async (req, res) => {
  const { amount } = req.body;
  try {
    const account = await Account.findOne({ user: req.user._id, type: 'Current Account' });
    if (!account) return res.status(404).json({ message: 'No current account found' });
    checkFreeze(account);
    
    account.balance += Number(amount);
    await account.save();
    
    const tx = await Transaction.create({
      user: req.user._id, account: account._id, amount: Number(amount),
      type: 'credit', category: 'Funding', merchant: 'Card Top Up', status: 'Completed'
    });
    res.status(201).json(tx);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// POST /api/transactions/pay-bill
router.post('/pay-bill', protect, async (req, res) => {
  const { amount, merchant } = req.body;
  try {
    const account = await Account.findOne({ user: req.user._id, type: 'Current Account' });
    if (!account) return res.status(404).json({ message: 'No current account found' });
    checkFreeze(account);
    
    // Enforcement of realistic -£500 Overdraft logic
    if (account.balance - Number(amount) < -500) {
      return res.status(400).json({ message: 'Transaction declined: Exceeds maximum authorized overdraft (-£500).' });
    }
    
    account.balance -= Number(amount);
    await account.save();
    
    const tx = await Transaction.create({
      user: req.user._id, account: account._id, amount: Number(amount),
      type: 'debit', category: 'Bills', merchant: merchant, status: 'Completed'
    });
    res.status(201).json(tx);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// POST /api/transactions/transfer
router.post('/transfer', protect, async (req, res) => {
  const { accountId, transferType, recipientAccountNumber, destinationAccountId, amount, reference } = req.body;
  try {
    const sourceAccount = await Account.findOne({ _id: accountId, user: req.user._id });
    if (!sourceAccount) return res.status(404).json({ message: 'Source account not found.' });
    checkFreeze(sourceAccount);
    
    // Check overdraft limits based on account type
    const limit = sourceAccount.type === 'Current Account' ? -500 : 0;
    if (sourceAccount.balance - Number(amount) < limit) {
      return res.status(400).json({ message: `Insufficient funds. Overdraft limit reached for ${sourceAccount.type}.` });
    }

    let merchantName = 'Internal Operations';

    // 1. Internal Transfer Routing
    if (transferType === 'internal') {
      const destAccount = await Account.findOne({ _id: destinationAccountId, user: req.user._id });
      if (!destAccount) return res.status(404).json({ message: 'Destination internal account not found.' });
      checkFreeze(destAccount);
      
      destAccount.balance += Number(amount);
      await destAccount.save();
      merchantName = `Transfer to ${destAccount.type}`;
    } 
    // 2. External P2P Transfer Logic
    else if (transferType === 'external') {
      const externalDbAccount = await Account.findOne({ accountNumber: recipientAccountNumber });
      if (!externalDbAccount) {
        return res.status(404).json({ message: `Invalid Routing Number: ${recipientAccountNumber} does not exist in the NovaPay registry.` });
      }
      checkFreeze(externalDbAccount);

      externalDbAccount.balance += Number(amount);
      await externalDbAccount.save();
      merchantName = `External Ledger #${recipientAccountNumber}`;

      // Write a reciprocal credit transaction for the receiving user simultaneously (Double entry)
      await Transaction.create({
        user: externalDbAccount.user, account: externalDbAccount._id, amount: Number(amount),
        type: 'credit', category: 'Transfer', merchant: `Ledger Transfer`, reference: reference || 'Money Received', status: 'Completed'
      });
    }

    // Execute origin debit
    sourceAccount.balance -= Number(amount);
    await sourceAccount.save();

    // Log the transaction
    const tx = await Transaction.create({
      user: req.user._id, account: sourceAccount._id, amount: Number(amount),
      type: 'debit', category: 'Transfer', merchant: merchantName,
      reference: reference || 'Money Transfer', status: 'Completed'
    });

    res.status(201).json(tx);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Seed API for dummy data (for dashboard testing)
router.post('/seed', protect, async (req, res) => {
    try {
        const defaultAccount = await Account.findOne({ user: req.user._id, type: 'Current Account' });
        if(!defaultAccount) return res.status(404).json({message: 'No current account found'});
        const dummies = [
            { user: req.user._id, account: defaultAccount._id, amount: 45.50, type: 'debit', category: 'Groceries', merchant: 'Tesco', status: 'Completed', date: new Date(Date.now() - 86400000) },
            { user: req.user._id, account: defaultAccount._id, amount: 1540.00, type: 'credit', category: 'Salary', merchant: 'NovaCorp Inc', status: 'Completed', date: new Date(Date.now() - 86400000 * 3) },
            { user: req.user._id, account: defaultAccount._id, amount: 24.50, type: 'debit', category: 'Food', merchant: 'Uber Eats', status: 'Completed', date: new Date(Date.now() - 86400000 * 4) }
        ];
        await Transaction.insertMany(dummies);
        res.json({ message: 'Transactions seeded' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
