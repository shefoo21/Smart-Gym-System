const db = require('../config/db');

// @desc    Calculate and save BMI
// @route   POST /api/bmi/calculate
// @access  Private
exports.calculateBMI = async (req, res) => {
    try {
        const userId = req.user.id;
        const { height, weight } = req.body;

        if (!height || !weight || height <= 0 || weight <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Valid height (cm) and weight (kg) are required'
            });
        }

        // Calculate BMI
        const heightInMeters = height / 100;
        const bmiValue = weight / (heightInMeters * heightInMeters);

        let category = 'Normal weight';
        if (bmiValue < 18.5) category = 'Underweight';
        else if (bmiValue >= 25 && bmiValue < 30) category = 'Overweight';
        else if (bmiValue >= 30) category = 'Obesity';

        // Insert into bmi_records
        const [result] = await db.query(
            'INSERT INTO bmi_records (user_id, height, weight, bmi_value, category) VALUES (?, ?, ?, ?, ?)',
            [userId, height, weight, bmiValue, category]
        );

        res.status(201).json({
            success: true,
            data: {
                id: result.insertId,
                user_id: userId,
                height,
                weight,
                bmi_value: bmiValue,
                category,
                recorded_at: new Date()
            }
        });
    } catch (error) {
        console.error('Error calculating BMI:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while calculating BMI',
            error: error.message
        });
    }
};

// @desc    Get latest BMI
// @route   GET /api/bmi/latest
// @access  Private
exports.getLatestBMI = async (req, res) => {
    try {
        const userId = req.user.id;

        const [records] = await db.query(
            'SELECT * FROM bmi_records WHERE user_id = ? ORDER BY recorded_at DESC LIMIT 1',
            [userId]
        );

        if (records.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'No BMI records found'
            });
        }

        res.status(200).json({
            success: true,
            data: {
                record: records[0]
            }
        });
    } catch (error) {
        console.error('Error fetching latest BMI:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching latest BMI',
            error: error.message
        });
    }
};

// @desc    Get BMI history
// @route   GET /api/bmi/history
// @access  Private
exports.getBMIHistory = async (req, res) => {
    try {
        const userId = req.user.id;

        const [records] = await db.query(
            'SELECT * FROM bmi_records WHERE user_id = ? ORDER BY recorded_at DESC LIMIT 30',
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
        console.error('Error fetching BMI history:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching BMI history',
            error: error.message
        });
    }
};
