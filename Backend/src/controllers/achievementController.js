const db = require('../config/db');

// @desc    Get all available achievements
// @route   GET /api/achievements
// @access  Private
exports.getAllAchievements = async (req, res) => {
    try {
        const [achievements] = await db.query('SELECT * FROM achievements');

        res.status(200).json({
            success: true,
            count: achievements.length,
            data: { achievements }
        });
    } catch (error) {
        console.error('Error fetching achievements:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching achievements',
            error: error.message
        });
    }
};

// @desc    Get user's unlocked achievements
// @route   GET /api/achievements/me
// @access  Private
exports.getMyAchievements = async (req, res) => {
    try {
        const userId = req.user.id;

        const query = `
            SELECT a.*, ua.earned_at
            FROM achievements a
            JOIN user_achievements ua ON a.id = ua.achievement_id
            WHERE ua.user_id = ?
            ORDER BY ua.earned_at DESC
        `;

        const [achievements] = await db.query(query, [userId]);

        res.status(200).json({
            success: true,
            count: achievements.length,
            data: { achievements }
        });
    } catch (error) {
        console.error('Error fetching user achievements:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching user achievements',
            error: error.message
        });
    }
};

// @desc    Check and award new achievements based on user activity
// @route   POST /api/achievements/check
// @access  Private
exports.checkAchievements = async (req, res) => {
    try {
        const userId = req.user.id;
        let newAchievements = [];

        // 1. Get all available achievements
        const [allAchievements] = await db.query('SELECT * FROM achievements');

        // 2. Get user's current achievements
        const [userAchievements] = await db.query('SELECT achievement_id FROM user_achievements WHERE user_id = ?', [userId]);
        const earnedIds = userAchievements.map(ua => ua.achievement_id);

        // 3. User Stats Needed for Checks
        const [workoutLogs] = await db.query('SELECT COUNT(*) as count FROM workout_logs WHERE user_id = ?', [userId]);
        const [mealLogs] = await db.query('SELECT COUNT(*) as count FROM meal_logs WHERE user_id = ?', [userId]);
        const [waterLogs] = await db.query('SELECT SUM(cups) as totalCups FROM water_tracker WHERE user_id = ?', [userId]);

        const workoutsCount = workoutLogs[0].count;
        const mealsCount = mealLogs[0].count;
        const totalWater = waterLogs[0].totalCups || 0;

        // 4. Check each unearned achievement
        for (let ach of allAchievements) {
            if (earnedIds.includes(ach.id)) continue;

            let earned = false;

            if (ach.requirement_type === 'workouts' && workoutsCount >= ach.requirement_value) {
                earned = true;
            } else if (ach.requirement_type === 'meals' && mealsCount >= ach.requirement_value) {
                earned = true;
            } else if (ach.requirement_type === 'water' && totalWater >= ach.requirement_value) {
                earned = true;
            }

            if (earned) {
                await db.query('INSERT INTO user_achievements (user_id, achievement_id) VALUES (?, ?)', [userId, ach.id]);
                newAchievements.push(ach);
            }
        }

        res.status(200).json({
            success: true,
            data: {
                new_achievements: newAchievements,
                count: newAchievements.length
            }
        });
    } catch (error) {
        console.error('Error checking achievements:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while checking achievements',
            error: error.message
        });
    }
};
