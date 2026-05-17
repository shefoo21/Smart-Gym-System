const express = require('express');
const router = express.Router();
const {
    calculateBMI,
    getLatestBMI,
    getBMIHistory
} = require('../controllers/bmiController');
const { protect } = require('../middleware/authMiddleware');

router.get('/latest', protect, getLatestBMI);
router.get('/history', protect, getBMIHistory);
router.post('/calculate', protect, calculateBMI);

module.exports = router;
