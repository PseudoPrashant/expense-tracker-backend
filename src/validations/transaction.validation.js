
const { body, query } = require('express-validator');
exports.createTxValidation = [
  body('type').isIn(['income', 'expense']),
  body('amount').isFloat({ min: 0 }),
  body('category').isString().notEmpty(),
  body('date').isISO8601(),
  body('description').optional().isString(),
];
exports.getTxsValidation = [
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('category').optional().isString(),
  query('type').optional().isIn(['income', 'expense']),
  query('search').optional().isString(),
];
exports.updateTxValidation = [
  body('type').optional().isIn(['income', 'expense']),
  body('amount').optional().isFloat({ min: 0 }),
  body('category').optional().isString().notEmpty(),
  body('date').optional().isISO8601(),
  body('description').optional().isString(),
];
