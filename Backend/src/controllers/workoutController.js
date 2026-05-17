// src/controllers/workoutController.js
const db = require('../config/db');

// ==========================================
// 💪 GET ALL WORKOUTS - جلب كل التمارين
// ==========================================
exports.getAllWorkouts = async (req, res) => {
    try {
        const { goal, difficulty } = req.query;

        let query = 'SELECT * FROM workouts WHERE 1=1';
        const params = [];

        // فلترة حسب الهدف
        if (goal) {
            query += ' AND target_goal = ?';
            params.push(goal);
        }

        // فلترة حسب الصعوبة
        if (difficulty) {
            query += ' AND difficulty = ?';
            params.push(difficulty);
        }

        query += ' ORDER BY id ASC';

        const [workouts] = await db.query(query, params);

        res.status(200).json({
            success: true,
            count: workouts.length,
            data: { workouts }
        });

    } catch (error) {
        console.error('Get Workouts Error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

// ==========================================
// 🔍 GET ONE WORKOUT - جلب تمرين واحد
// ==========================================
exports.getWorkoutById = async (req, res) => {
    try {
        const { id } = req.params;

        const [workouts] = await db.query(
            'SELECT * FROM workouts WHERE id = ?',
            [id]
        );

        if (workouts.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Workout not found'
            });
        }

        res.status(200).json({
            success: true,
            data: { workout: workouts[0] }
        });

    } catch (error) {
        console.error('Get Workout Error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

// ==========================================
// ✅ LOG WORKOUT - تسجيل إن المستخدم خلص تمرين
// ==========================================
exports.logWorkout = async (req, res) => {
    try {
        const userId = req.user.id;
        const { id: workoutId } = req.params;
        const { duration_actual, calories_burned } = req.body;

        // 1️⃣ التأكد إن التمرين موجود
        const [workouts] = await db.query(
            'SELECT * FROM workouts WHERE id = ?',
            [workoutId]
        );

        if (workouts.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Workout not found'
            });
        }

        const workout = workouts[0];

        // 2️⃣ تسجيل الـ log
        const [result] = await db.query(
            `INSERT INTO workout_logs
            (user_id, workout_id, duration_actual, calories_burned)
            VALUES (?, ?, ?, ?)`,
            [
                userId,
                workoutId,
                duration_actual || workout.duration,
                calories_burned || workout.calories
            ]
        );

        res.status(201).json({
            success: true,
            message: '🎉 Workout completed successfully!',
            data: {
                log_id: result.insertId,
                workout_name: workout.name,
                duration: duration_actual || workout.duration,
                calories_burned: calories_burned || workout.calories
            }
        });

    } catch (error) {
        console.error('Log Workout Error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

// ==========================================
// 📋 GET MY WORKOUT LOGS - تماريني اللي عملتها
// ==========================================
exports.getMyLogs = async (req, res) => {
    try {
        const userId = req.user.id;

        const [logs] = await db.query(
            `SELECT
                wl.id,
                wl.duration_actual,
                wl.calories_burned,
                wl.completed_at,
                w.id AS workout_id,
                w.name AS workout_name,
                w.difficulty,
                w.target_goal,
                w.image_url
             FROM workout_logs wl
             INNER JOIN workouts w ON wl.workout_id = w.id
             WHERE wl.user_id = ?
             ORDER BY wl.completed_at DESC`,
            [userId]
        );

        // حساب الإحصائيات
        const totalWorkouts = logs.length;
        const totalCalories = logs.reduce((sum, log) => sum + (log.calories_burned || 0), 0);
        const totalDuration = logs.reduce((sum, log) => sum + (log.duration_actual || 0), 0);

        res.status(200).json({
            success: true,
            data: {
                stats: {
                    total_workouts: totalWorkouts,
                    total_calories: totalCalories,
                    total_duration: totalDuration
                },
                logs
            }
        });

    } catch (error) {
        console.error('Get Logs Error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

// ==========================================
// 📊 GET TODAY'S WORKOUTS - تماريني اليوم
// ==========================================
exports.getTodayLogs = async (req, res) => {
    try {
        const userId = req.user.id;

        const [logs] = await db.query(
            `SELECT
                wl.*,
                w.name AS workout_name,
                w.difficulty
             FROM workout_logs wl
             INNER JOIN workouts w ON wl.workout_id = w.id
             WHERE wl.user_id = ?
             AND DATE(wl.completed_at) = CURDATE()
             ORDER BY wl.completed_at DESC`,
            [userId]
        );

        const totalCalories = logs.reduce((sum, log) => sum + (log.calories_burned || 0), 0);
        const totalDuration = logs.reduce((sum, log) => sum + (log.duration_actual || 0), 0);

        res.status(200).json({
            success: true,
            data: {
                today_stats: {
                    workouts_completed: logs.length,
                    calories_burned: totalCalories,
                    minutes_active: totalDuration
                },
                logs
            }
        });

    } catch (error) {
        console.error('Get Today Logs Error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};
