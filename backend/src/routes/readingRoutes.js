const express = require('express');
const authenticate = require('../middleware/authenticate');
const readings = require('../controllers/readingController');

const router = express.Router();

router.use(authenticate);
router.post('/', readings.save);
router.get('/', readings.list);
router.get('/:id', readings.validateId, readings.get);
router.put('/:id', readings.validateId, readings.save);
router.delete('/:id', readings.validateId, readings.remove);

module.exports = router;
