const mongoose = require('mongoose');

const accountSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['Current Account', 'Savings Account', 'Credit Card'], required: true },
  balance: { type: Number, default: 0 },
  accountNumber: { type: String, required: true, unique: true },
  creditLimit: { type: Number, default: null }, // Only applicable for Credit Card
  isFrozen: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Account', accountSchema);
