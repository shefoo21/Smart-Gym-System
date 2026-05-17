const db = require('../config/db');

// @desc    Get user's recommendations
// @route   GET /api/recommendations/me
// @access  Private
exports.getMyRecommendations = async (req, res) => {
    try {
        const userId = req.user.id;

        const [recommendations] = await db.query(
            'SELECT * FROM recommendations WHERE user_id = ? ORDER BY created_at DESC LIMIT 10',
            [userId]
        );

        res.status(200).json({
            success: true,
            count: recommendations.length,
            data: { recommendations }
        });
    } catch (error) {
        console.error('Error fetching recommendations:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching recommendations',
            error: error.message
        });
    }
};

// @desc    Generate rule-based recommendations
// @route   POST /api/recommendations/generate
// @access  Private
exports.generateRecommendations = async (req, res) => {
    try {
        const userId = req.user.id;
        const newRecs = [];

        // Fetch User Info
        const [users] = await db.query('SELECT * FROM users WHERE id = ?', [userId]);
        const user = users[0];

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        // Fetch BMI History
        const [bmiRecords] = await db.query('SELECT * FROM bmi_records WHERE user_id = ? ORDER BY recorded_at DESC LIMIT 1', [userId]);

        // Fetch Today's Water
        const today = new Date().toISOString().split('T')[0];
        const [waterRecords] = await db.query('SELECT cups FROM water_tracker WHERE user_id = ? AND date = ?', [userId, today]);
        const waterCups = waterRecords.length > 0 ? waterRecords[0].cups : 0;

        // Fetch Today's Workouts
        const [todayWorkouts] = await db.query(
            'SELECT COUNT(*) as count, SUM(duration_actual) as totalMin FROM workout_logs WHERE user_id = ? AND DATE(completed_at) = CURDATE()',
            [userId]
        );
        const todayWorkoutCount = todayWorkouts[0].count || 0;
        const todayActiveMin = todayWorkouts[0].totalMin || 0;

        // Fetch Today's Meals
        const [todayMeals] = await db.query(
            'SELECT COUNT(*) as count FROM meal_logs WHERE user_id = ? AND DATE(consumed_at) = CURDATE()',
            [userId]
        );
        const todayMealCount = todayMeals[0].count || 0;

        // Total historical workouts (for streak/engagement analysis)
        const [totalWorkouts] = await db.query('SELECT COUNT(*) as count FROM workout_logs WHERE user_id = ?', [userId]);
        const allTimeWorkouts = totalWorkouts[0].count || 0;

        const addRec = async (type, title, message) => {
            await db.query(
                'INSERT INTO recommendations (user_id, type, title, message, is_read) VALUES (?, ?, ?, ?, false)',
                [userId, type, title, message]
            );
            newRecs.push({ type, title, message });
        };

        // ========================================
        // DYNAMIC RULE ENGINE - context-aware
        // ========================================

        // Rule 1: Water Intake - only recommend if actually low
        if (waterCups < 4) {
            await addRec('hydration', 'Stay Hydrated!', `You've only had ${waterCups} cup${waterCups !== 1 ? 's' : ''} today. Try to reach at least 8 cups to stay hydrated and boost your energy.`);
        } else if (waterCups >= 4 && waterCups < 8) {
            await addRec('hydration', 'Keep It Up!', `Good progress on hydration with ${waterCups} cups! Push for 8 to fully hydrate.`);
        }
        // If waterCups >= 8, skip hydration - user is doing great!

        // Rule 2: If user met water goal, suggest activity instead
        if (waterCups >= 8 && todayWorkoutCount === 0) {
            await addRec('workout', 'Time for a Workout!', 'You\'re well hydrated! Channel that energy into a workout session today.');
        }

        // Rule 3: If no meals logged today, nudge the user
        if (todayMealCount === 0) {
            await addRec('nutrition', 'Log Your Meals', 'You haven\'t logged any meals today. Tracking nutrition is key to reaching your fitness goals!');
        } else if (todayMealCount < 3) {
            await addRec('nutrition', 'Don\'t Skip Meals', `You've logged ${todayMealCount} meal${todayMealCount !== 1 ? 's' : ''} today. Aim for 3 balanced meals to fuel your body properly.`);
        }

        // Rule 4: If user has done a workout today, suggest stretching/recovery
        if (todayWorkoutCount > 0 && todayActiveMin >= 30) {
            await addRec('workout', 'Time for a Stretch', 'Great workout today! Do a 10-minute stretch or foam roll session to aid recovery and prevent soreness.');
        }

        // Rule 5: If user hasn't worked out and has no recent activity
        if (todayWorkoutCount === 0 && waterCups >= 8 && todayMealCount >= 1) {
            await addRec('workout', 'Go for a Walk', 'You\'re eating well and staying hydrated. A 20-minute walk can boost your mood and metabolism!');
        }

        // Rule 6: BMI Based Recommendations
        if (bmiRecords.length > 0) {
            const bmiCategory = bmiRecords[0].category;
            if (bmiCategory === 'Obesity' || bmiCategory === 'Overweight') {
                await addRec('nutrition', 'Calorie Deficit Advice', 'Focus on a slight calorie deficit and include more protein in your meals to support fat loss.');
                await addRec('workout', 'Cardio & Strength', 'Combine low-impact cardio with strength training 3-4 times a week for best results.');
            } else if (bmiCategory === 'Underweight') {
                await addRec('nutrition', 'Calorie Surplus Advice', 'Increase your daily caloric intake with nutrient-dense foods (nuts, avocados, lean meats) to build healthy mass.');
            }
        }

        // Rule 7: Goal Based (only if not already covered above)
        if (user.goal === 'muscle_gain' && todayWorkoutCount === 0) {
            await addRec('workout', 'Progressive Overload', 'Ensure you are progressively lifting heavier weights each week to stimulate muscle growth.');
        } else if (user.goal === 'weight_loss' && todayActiveMin < 30) {
            await addRec('workout', 'Stay Active', 'Try to hit 10,000 steps daily outside of your scheduled workouts to boost your metabolism.');
        }

        // Rule 8: Engagement - if user is new/inactive
        if (allTimeWorkouts < 3) {
            await addRec('workout', 'Build the Habit', 'Consistency is key! Try to complete at least 3 workouts this week to build a healthy habit.');
        }

        res.status(201).json({
            success: true,
            data: {
                message: 'Recommendations generated successfully',
                generated: newRecs
            }
        });

    } catch (error) {
        console.error('Error generating recommendations:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while generating recommendations',
            error: error.message
        });
    }
};
