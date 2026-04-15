const express = require('express');
const router = express.Router();
const Account = require('../models/Account');
const { protect } = require('../middleware/authMiddleware');

// GET /api/accounts
router.get('/', protect, async (req, res) => {
  try {
    const accounts = await Account.find({ user: req.user._id });
    res.json(accounts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/accounts/validate/:accountNumber
router.get('/validate/:accountNumber', protect, async (req, res) => {
  try {
    const rawNum = req.params.accountNumber;
    console.log(`[LEDGER DEBUG] Validating Routing Number: ${rawNum}`);
    
    // Case-insensitive exact match
    const acc = await Account.findOne({ 
      accountNumber: { $regex: new RegExp(`^${rawNum}$`, 'i') } 
    });

    if (!acc) {
      console.log(`[LEDGER DEBUG] Validation FAILED for: ${rawNum}`);
      return res.status(404).json({ message: `Routing Number ${rawNum} does not exist in NovaPay Registry.` });
    }

    console.log(`[LEDGER DEBUG] Validation SUCCESS for: ${rawNum} (Owner: ${acc.user})`);
    res.json({ message: 'Valid routing number', type: acc.type });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
