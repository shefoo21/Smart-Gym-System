const express = require('express');
const router = express.Router();
const {
    getAllAchievements,
    getMyAchievements,
    checkAchievements
} = require('../controllers/achievementController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, getAllAchievements);
router.get('/me', protect, getMyAchievements);
router.post('/check', protect, checkAchievements);

module.exports = router;
