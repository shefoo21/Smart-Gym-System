// src/routes/workoutRoutes.js
const express = require('express');
const router = express.Router();
const {
    getAllWorkouts,
    getWorkoutById,
    logWorkout,
    getMyLogs,
    getTodayLogs
} = require('../controllers/workoutController');
const { protect } = require('../middleware/authMiddleware');

// 📋 Public: جلب التمارين (متاح للجميع)
router.get('/', getAllWorkouts);

// 🔒 Protected: لازم تكون مسجل دخول
router.get('/logs/me', protect, getMyLogs);
router.get('/logs/today', protect, getTodayLogs);
router.post('/:id/log', protect, logWorkout);

// 📋 Public: تمرين واحد بالتفصيل
router.get('/:id', getWorkoutById);

module.exports = router;
