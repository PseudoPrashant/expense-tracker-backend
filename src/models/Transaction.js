const mongoose = require('mongoose');

const CATEGORY_ENUM = [
  'Food',
  'Travel',
  'Rent',
  'Shopping',
  'Entertainment',
  'Misc',
  'Income',
];

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['income', 'expense'], required: true },
    amount: { type: Number, required: true, min: 0 },
    category: { type: String, enum: CATEGORY_ENUM, required: true },
    date: { type: Date, required: true },
    description: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Transaction', transactionSchema);


