// src/controllers/mealController.js
const db = require('../config/db');

// ==========================================
// 🍽️ GET ALL MEALS - جلب كل الوجبات
// ==========================================
exports.getAllMeals = async (req, res) => {
    try {
        const { meal_type, goal } = req.query;

        let query = 'SELECT * FROM meals WHERE 1=1';
        const params = [];

        // فلترة حسب نوع الوجبة (breakfast, lunch, dinner, snack)
        if (meal_type) {
            query += ' AND meal_type = ?';
            params.push(meal_type);
        }

        // فلترة حسب الهدف
        if (goal) {
            query += ' AND target_goal = ?';
            params.push(goal);
        }

        query += ' ORDER BY meal_type ASC, id ASC';

        const [meals] = await db.query(query, params);

        res.status(200).json({
            success: true,
            count: meals.length,
            data: { meals }
        });

    } catch (error) {
        console.error('Get Meals Error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

// ==========================================
// 🔍 GET ONE MEAL - جلب وجبة واحدة
// ==========================================
exports.getMealById = async (req, res) => {
    try {
        const { id } = req.params;

        const [meals] = await db.query(
            'SELECT * FROM meals WHERE id = ?',
            [id]
        );

        if (meals.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Meal not found'
            });
        }

        res.status(200).json({
            success: true,
            data: { meal: meals[0] }
        });

    } catch (error) {
        console.error('Get Meal Error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

// ==========================================
// ✅ LOG MEAL - تسجيل إن المستخدم أكل وجبة
// ==========================================
exports.logMeal = async (req, res) => {
    try {
        const userId = req.user.id;
        const { id: mealId } = req.params;

        // 1️⃣ التأكد إن الوجبة موجودة
        const [meals] = await db.query(
            'SELECT * FROM meals WHERE id = ?',
            [mealId]
        );

        if (meals.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Meal not found'
            });
        }

        const meal = meals[0];

        // 2️⃣ تسجيل الـ log
        const [result] = await db.query(
            `INSERT INTO meal_logs (user_id, meal_id) VALUES (?, ?)`,
            [userId, mealId]
        );

        res.status(201).json({
            success: true,
            message: '🍽️ Meal logged successfully!',
            data: {
                log_id: result.insertId,
                meal_name: meal.name,
                calories: meal.calories,
                protein: meal.protein,
                carbs: meal.carbs,
                fats: meal.fats
            }
        });

    } catch (error) {
        console.error('Log Meal Error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

// ==========================================
// 📋 GET MY MEAL LOGS - وجباتي اللي سجلتها
// ==========================================
exports.getMyLogs = async (req, res) => {
    try {
        const userId = req.user.id;

        const [logs] = await db.query(
            `SELECT
                ml.id,
                ml.consumed_at,
                m.id AS meal_id,
                m.name AS meal_name,
                m.meal_type,
                m.calories,
                m.protein,
                m.carbs,
                m.fats,
                m.image_url
             FROM meal_logs ml
             INNER JOIN meals m ON ml.meal_id = m.id
             WHERE ml.user_id = ?
             ORDER BY ml.consumed_at DESC`,
            [userId]
        );

        // حساب الإحصائيات الإجمالية
        const totalCalories = logs.reduce((sum, log) => sum + (log.calories || 0), 0);
        const totalProtein = logs.reduce((sum, log) => sum + (log.protein || 0), 0);
        const totalCarbs = logs.reduce((sum, log) => sum + (log.carbs || 0), 0);
        const totalFats = logs.reduce((sum, log) => sum + (log.fats || 0), 0);

        res.status(200).json({
            success: true,
            data: {
                stats: {
                    total_meals: logs.length,
                    total_calories: totalCalories,
                    total_protein: totalProtein,
                    total_carbs: totalCarbs,
                    total_fats: totalFats
                },
                logs
            }
        });

    } catch (error) {
        console.error('Get Meal Logs Error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

// ==========================================
// 📊 GET TODAY'S MEALS - وجباتي اليوم
// ==========================================
exports.getTodayLogs = async (req, res) => {
    try {
        const userId = req.user.id;

        const [logs] = await db.query(
            `SELECT
                ml.id,
                ml.consumed_at,
                m.id AS meal_id,
                m.name AS meal_name,
                m.meal_type,
                m.calories,
                m.protein,
                m.carbs,
                m.fats,
                m.image_url
             FROM meal_logs ml
             INNER JOIN meals m ON ml.meal_id = m.id
             WHERE ml.user_id = ?
             AND DATE(ml.consumed_at) = CURDATE()
             ORDER BY ml.consumed_at ASC`,
            [userId]
        );

        // حساب إجماليات اليوم
        const todayCalories = logs.reduce((sum, log) => sum + (log.calories || 0), 0);
        const todayProtein = logs.reduce((sum, log) => sum + (log.protein || 0), 0);
        const todayCarbs = logs.reduce((sum, log) => sum + (log.carbs || 0), 0);
        const todayFats = logs.reduce((sum, log) => sum + (log.fats || 0), 0);

        // تجميع الوجبات حسب النوع
        const groupedByType = {
            breakfast: logs.filter(l => l.meal_type === 'breakfast'),
            lunch: logs.filter(l => l.meal_type === 'lunch'),
            dinner: logs.filter(l => l.meal_type === 'dinner'),
            snack: logs.filter(l => l.meal_type === 'snack')
        };

        res.status(200).json({
            success: true,
            data: {
                today_stats: {
                    meals_count: logs.length,
                    total_calories: todayCalories,
                    total_protein: todayProtein,
                    total_carbs: todayCarbs,
                    total_fats: todayFats
                },
                grouped: groupedByType,
                logs
            }
        });

    } catch (error) {
        console.error('Get Today Meals Error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

// ==========================================
// 🗑️ DELETE MEAL LOG - حذف وجبة سجلتها
// ==========================================
exports.deleteLog = async (req, res) => {
    try {
        const userId = req.user.id;
        const { logId } = req.params;

        // التأكد إن اللوج موجود وإنه للمستخدم نفسه
        const [logs] = await db.query(
            'SELECT * FROM meal_logs WHERE id = ? AND user_id = ?',
            [logId, userId]
        );

        if (logs.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Meal log not found'
            });
        }

        // حذف اللوج
        await db.query('DELETE FROM meal_logs WHERE id = ?', [logId]);

        res.status(200).json({
            success: true,
            message: 'Meal log deleted successfully'
        });

    } catch (error) {
        console.error('Delete Meal Log Error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};
