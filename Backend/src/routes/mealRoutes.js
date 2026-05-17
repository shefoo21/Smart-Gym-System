// src/routes/mealRoutes.js
const express = require('express');
const router = express.Router();
const mealController = require('../controllers/mealController');
const { protect } = require('../middleware/authMiddleware');

// ==========================================
// 🌐 PUBLIC ROUTES - مفتوحة للكل
// ==========================================

// GET /api/meals - جلب كل الوجبات
router.get('/', mealController.getAllMeals);

// ==========================================
// 🔒 PROTECTED ROUTES - محتاجة تسجيل دخول
// ⚠️ Logs routes لازم تيجي قبل /:id
// ==========================================

// GET /api/meals/logs/me - وجباتي اللي سجلتها
router.get('/logs/me', protect, mealController.getMyLogs);

// GET /api/meals/logs/today - وجبات اليوم
router.get('/logs/today', protect, mealController.getTodayLogs);

// DELETE /api/meals/logs/:logId - حذف لوج وجبة
router.delete('/logs/:logId', protect, mealController.deleteLog);

// POST /api/meals/:id/log - تسجيل وجبة
router.post('/:id/log', protect, mealController.logMeal);

// GET /api/meals/:id - جلب وجبة واحدة (لازم تيجي بعد routes الـ logs)
router.get('/:id', mealController.getMealById);

module.exports = router;
