const express = require('express');
const router = express.Router();
const {
    addWater,
    getTodayWater,
    getWaterHistory
} = require('../controllers/waterController');
const { protect } = require('../middleware/authMiddleware');

router.get('/today', protect, getTodayWater);
router.get('/history', protect, getWaterHistory);
router.post('/', protect, addWater);

module.exports = router;
