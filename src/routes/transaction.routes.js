
const express = require('express');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate.middleware');
const { createTxValidation, getTxsValidation, updateTxValidation } = require('../validations/transaction.validation');
const txController = require('../controllers/transaction.controller');

const router = express.Router();

router.use(auth);

router.post('/', createTxValidation, validate, txController.createTransaction);
router.get('/', getTxsValidation, validate, txController.getTransactions);
router.put('/:id', updateTxValidation, validate, txController.updateTransaction);
router.delete('/:id', txController.deleteTransaction);

router.get('/analytics/summary', txController.getSummary);
router.get('/analytics/by-category', txController.getByCategory);
router.get('/analytics/monthly-trend', txController.getMonthlyTrend);
router.get('/export/csv', txController.exportCsv);

module.exports = router;
