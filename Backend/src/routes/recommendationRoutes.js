const express = require('express');
const router = express.Router();
const {
    getMyRecommendations,
    generateRecommendations
} = require('../controllers/recommendationController');
const { protect } = require('../middleware/authMiddleware');

router.get('/me', protect, getMyRecommendations);
router.post('/generate', protect, generateRecommendations);

module.exports = router;
