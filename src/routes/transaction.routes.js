const express = require('express');
const { body, query, validationResult } = require('express-validator');
const Transaction = require('../models/Transaction');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth);

router.post(
  '/',
  [
    body('type').isIn(['income', 'expense']),
    body('amount').isFloat({ min: 0 }),
    body('category').isString().notEmpty(),
    body('date').isISO8601(),
    body('description').optional().isString(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { type, amount, category, date, description } = req.body;
    try {
      const tx = await Transaction.create({
        user: req.user.id,
        type,
        amount,
        category,
        date,
        description: description || '',
      });
      res.status(201).json(tx);
    } catch (err) {
      res.status(500).json({ message: 'Server error' });
    }
  }
);

router.get(
  '/',
  [
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
    query('category').optional().isString(),
    query('type').optional().isIn(['income', 'expense']),
    query('search').optional().isString(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { startDate, endDate, category, type, search } = req.query;
    const filter = { user: req.user.id };
    if (category) filter.category = category;
    if (type) filter.type = type;
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }
    if (search) filter.description = { $regex: search, $options: 'i' };
    try {
      const txs = await Transaction.find(filter).sort({ date: -1 });
      res.json(txs);
    } catch (err) {
      res.status(500).json({ message: 'Server error' });
    }
  }
);

router.put(
  '/:id',
  [
    body('type').optional().isIn(['income', 'expense']),
    body('amount').optional().isFloat({ min: 0 }),
    body('category').optional().isString().notEmpty(),
    body('date').optional().isISO8601(),
    body('description').optional().isString(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    try {
      const updated = await Transaction.findOneAndUpdate(
        { _id: req.params.id, user: req.user.id },
        req.body,
        { new: true }
      );
      if (!updated) return res.status(404).json({ message: 'Not found' });
      res.json(updated);
    } catch (err) {
      res.status(500).json({ message: 'Server error' });
    }
  }
);

router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!deleted) return res.status(404).json({ message: 'Not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/analytics/summary', async (req, res) => {
  const { year, month } = req.query;
  const userId = req.user.id;
  const match = { user: new (require('mongoose').Types.ObjectId)(userId) };
  if (year) {
    match.date = match.date || {};
    match.date.$gte = new Date(Number(year), month ? Number(month) - 1 : 0, 1);
    match.date.$lt = new Date(Number(year), month ? Number(month) : 12, 1);
  }
  try {
    const agg = await Transaction.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
        },
      },
    ]);
    const totals = agg.reduce(
      (acc, cur) => {
        acc[cur._id] = cur.total;
        return acc;
      },
      { income: 0, expense: 0 }
    );
    res.json({
      totalIncome: totals.income || 0,
      totalExpense: totals.expense || 0,
      savings: (totals.income || 0) - (totals.expense || 0),
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/analytics/by-category', async (req, res) => {
  const { year, month } = req.query;
  const userId = req.user.id;
  const match = { user: new (require('mongoose').Types.ObjectId)(userId), type: 'expense' };
  if (year) {
    match.date = match.date || {};
    match.date.$gte = new Date(Number(year), month ? Number(month) - 1 : 0, 1);
    match.date.$lt = new Date(Number(year), month ? Number(month) : 12, 1);
  }
  try {
    const agg = await Transaction.aggregate([
      { $match: match },
      { $group: { _id: '$category', total: { $sum: '$amount' } } },
      { $sort: { total: -1 } },
    ]);
    res.json(agg.map((a) => ({ category: a._id, total: a.total })));
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/analytics/monthly-trend', async (req, res) => {
  const { year } = req.query;
  const userId = req.user.id;
  const targetYear = Number(year) || new Date().getFullYear();
  const start = new Date(targetYear, 0, 1);
  const end = new Date(targetYear + 1, 0, 1);
  try {
    const agg = await Transaction.aggregate([
      { $match: { user: new (require('mongoose').Types.ObjectId)(userId), date: { $gte: start, $lt: end } } },
      {
        $group: {
          _id: { month: { $month: '$date' }, type: '$type' },
          total: { $sum: '$amount' },
        },
      },
    ]);
    const result = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, income: 0, expense: 0 }));
    for (const row of agg) {
      const idx = row._id.month - 1;
      result[idx][row._id.type] = row.total;
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/export/csv', async (req, res) => {
  try {
    const txs = await Transaction.find({ user: req.user.id }).sort({ date: -1 });
    const header = 'date,type,category,amount,description\n';
    const rows = txs
      .map((t) => [
        new Date(t.date).toISOString(),
        t.type,
        t.category,
        t.amount,
        (t.description || '').replaceAll('"', '""'),
      ].map((f) => (typeof f === 'string' ? `"${f}"` : f)).join(','))
      .join('\n');
    const csv = header + rows + '\n';
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="transactions.csv"');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;


