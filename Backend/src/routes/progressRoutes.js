const express = require('express');
const router = express.Router();
const {
    addProgressRecord,
    getMyProgress,
    getLatestProgress,
    deleteProgressRecord
} = require('../controllers/progressController');
const { protect } = require('../middleware/authMiddleware');

// Get latest progress must be before /:id to avoid confusing "latest" with an ID
router.get('/latest', protect, getLatestProgress);
router.get('/me', protect, getMyProgress);

router.route('/')
    .post(protect, addProgressRecord);

router.route('/:id')
    .delete(protect, deleteProgressRecord);

module.exports = router;
