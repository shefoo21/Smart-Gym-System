const db = require('../config/db');

// @desc    Add new progress record
// @route   POST /api/progress
// @access  Private
exports.addProgressRecord = async (req, res) => {
    try {
        const userId = req.user.id;
        const { weight } = req.body;

        if (!weight) {
            return res.status(400).json({
                success: false,
                message: 'Weight is required'
            });
        }

        // Use today's date formatted as YYYY-MM-DD
        const date = new Date().toISOString().split('T')[0];

        const [result] = await db.query(
            'INSERT INTO progress_records (user_id, weight, recorded_at) VALUES (?, ?, ?)',
            [userId, weight, date]
        );

        res.status(201).json({
            success: true,
            data: {
                id: result.insertId,
                user_id: userId,
                weight,
                recorded_at: date
            }
        });
    } catch (error) {
        console.error('Error adding progress record:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while adding progress record',
            error: error.message
        });
    }
};

// @desc    Get user's progress records
// @route   GET /api/progress/me
// @access  Private
exports.getMyProgress = async (req, res) => {
    try {
        const userId = req.user.id;

        const [records] = await db.query(
            'SELECT * FROM progress_records WHERE user_id = ? ORDER BY recorded_at DESC',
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
        console.error('Error fetching progress records:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching progress records',
            error: error.message
        });
    }
};

// @desc    Get latest progress record
// @route   GET /api/progress/latest
// @access  Private
exports.getLatestProgress = async (req, res) => {
    try {
        const userId = req.user.id;

        const [records] = await db.query(
            'SELECT * FROM progress_records WHERE user_id = ? ORDER BY recorded_at DESC LIMIT 1',
            [userId]
        );

        if (records.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'No progress records found'
            });
        }

        res.status(200).json({
            success: true,
            data: {
                record: records[0]
            }
        });
    } catch (error) {
        console.error('Error fetching latest progress:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching latest progress',
            error: error.message
        });
    }
};

// @desc    Delete progress record
// @route   DELETE /api/progress/:id
// @access  Private
exports.deleteProgressRecord = async (req, res) => {
    try {
        const userId = req.user.id;
        const recordId = req.params.id;

        const [result] = await db.query(
            'DELETE FROM progress_records WHERE id = ? AND user_id = ?',
            [recordId, userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Progress record not found or you do not have permission to delete it'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Progress record deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting progress record:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while deleting progress record',
            error: error.message
        });
    }
};
