
const express = require('express');
const validate = require('../middleware/validate.middleware');
const { signupValidation, loginValidation } = require('../validations/auth.validation');
const authController = require('../controllers/auth.controller');

const router = express.Router();

router.post('/signup', signupValidation, validate, authController.signup);
router.post('/login', loginValidation, validate, authController.login);

module.exports = router;
