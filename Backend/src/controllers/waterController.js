const db = require('../config/db');

// @desc    Add water cups
// @route   POST /api/water
// @access  Private
exports.addWater = async (req, res) => {
    try {
        const userId = req.user.id;
        const { cups } = req.body;

        if (!cups) {
            return res.status(400).json({
                success: false,
                message: 'Number of cups is required'
            });
        }

        const date = new Date().toISOString().split('T')[0];

        // Check if there is an entry for today
        const [existing] = await db.query(
            'SELECT * FROM water_tracker WHERE user_id = ? AND date = ?',
            [userId, date]
        );

        if (existing.length > 0) {
            // Update
            const newTotal = existing[0].cups + cups;
            await db.query(
                'UPDATE water_tracker SET cups = ? WHERE id = ?',
                [newTotal, existing[0].id]
            );

            res.status(200).json({
                success: true,
                data: {
                    id: existing[0].id,
                    user_id: userId,
                    cups: newTotal,
                    date
                }
            });
        } else {
            // Insert
            const [result] = await db.query(
                'INSERT INTO water_tracker (user_id, cups, date) VALUES (?, ?, ?)',
                [userId, cups, date]
            );

            res.status(201).json({
                success: true,
                data: {
                    id: result.insertId,
                    user_id: userId,
                    cups,
                    date
                }
            });
        }
    } catch (error) {
        console.error('Error adding water:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while adding water',
            error: error.message
        });
    }
};

// @desc    Get today's water intake
// @route   GET /api/water/today
// @access  Private
exports.getTodayWater = async (req, res) => {
    try {
        const userId = req.user.id;
        const date = new Date().toISOString().split('T')[0];

        const [records] = await db.query(
            'SELECT * FROM water_tracker WHERE user_id = ? AND date = ?',
            [userId, date]
        );

        const totalCups = records.length > 0 ? records[0].cups : 0;

        res.status(200).json({
            success: true,
            data: {
                cups: totalCups,
                date
            }
        });
    } catch (error) {
        console.error('Error fetching today water:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching today water',
            error: error.message
        });
    }
};

// @desc    Get water history
// @route   GET /api/water/history
// @access  Private
exports.getWaterHistory = async (req, res) => {
    try {
        const userId = req.user.id;

        const [records] = await db.query(
            'SELECT * FROM water_tracker WHERE user_id = ? ORDER BY date DESC LIMIT 30',
            [userId]
        );

        res.status(200).json({
            success: true,
            count: records.length,
            data: {
                records
            }
        });
    } catch (error) {
        console.error('Error fetching water history:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching water history',
            error: error.message
        });
    }
};
