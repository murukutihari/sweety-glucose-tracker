const express = require('express');
const authenticate = require('../middleware/authenticate');
const reportHandler = require('../controllers/reportController');

const router = express.Router();

router.use(authenticate);
router.get('/daily', reportHandler('daily'));
router.get('/mtd', reportHandler('mtd'));
router.get('/monthly', reportHandler('monthly'));

module.exports = router;
