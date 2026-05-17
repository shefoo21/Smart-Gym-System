// src/controllers/authController.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

// ==========================================
// 📝 REGISTER - تسجيل مستخدم جديد
// ==========================================
exports.register = async (req, res) => {
    try {
        const {
            full_name, email, password, age, gender, height, weight, goal, level
        } = req.body;

        if (!full_name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Full name, email, and password are required'
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 6 characters'
            });
        }

        const [existingUsers] = await db.query(
            'SELECT id FROM users WHERE email = ?',
            [email]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Email already registered'
            });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const [result] = await db.query(
            `INSERT INTO users
            (full_name, email, password, age, gender, height, weight, goal, level)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                full_name, email, hashedPassword, age || null, gender || null,
                height || null, weight || null, goal || null, level || 'beginner'
            ]
        );

        const token = jwt.sign(
            { id: result.insertId, email: email, role: 'user' },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        );

        res.status(201).json({
            success: true,
            message: '✅ User registered successfully',
            data: {
                user: {
                    id: result.insertId, full_name, email, age, gender, height, weight, goal, level: level || 'beginner', role: 'user'
                },
                token
            }
        });

    } catch (error) {
        console.error('Register Error:', error);
        res.status(500).json({ success: false, message: 'Server error during registration', error: error.message });
    }
};

// ==========================================
// 🔐 LOGIN - تسجيل الدخول
// ==========================================
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ success: false, message: 'Email and password are required' });
        }

        const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);

        if (users.length === 0) {
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        const user = users[0];
        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        );

        const { password: _, ...userWithoutPassword } = user;

        res.status(200).json({
            success: true,
            message: '✅ Login successful',
            data: { user: userWithoutPassword, token }
        });

    } catch (error) {
        console.error('Login Error:', error);
        res.status(500).json({ success: false, message: 'Server error during login', error: error.message });
    }
};

// ==========================================
// 👤 GET ME - جلب بيانات المستخدم الحالي
// ==========================================
exports.getMe = async (req, res) => {
    try {
        const userId = req.user.id;

        // تم إضافة الحقول الجديدة هنا لجلبها من الداتابيز
        const [users] = await db.query(
            `SELECT id, full_name, email, age, gender, height, weight,
                    goal, fitnessGoal, currentPhotoUrl, targetAvatarUrl, level, role, created_at
             FROM users WHERE id = ?`,
            [userId]
        );

        if (users.length === 0) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        res.status(200).json({ success: true, data: { user: users[0] } });

    } catch (error) {
        console.error('GetMe Error:', error);
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};

// ==========================================
// 🔄 UPDATE PROFILE - تحديث بيانات المستخدم
// ==========================================
exports.updateProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        // تم استقبال الحقول الجديدة من الـ Frontend
        const { full_name, age, gender, height, weight, goal, level, fitnessGoal, currentPhotoUrl, targetAvatarUrl } = req.body;

        const [result] = await db.query(
            `UPDATE users
             SET full_name = COALESCE(?, full_name),
                 age = COALESCE(?, age),
                 gender = COALESCE(?, gender),
                 height = COALESCE(?, height),
                 weight = COALESCE(?, weight),
                 goal = COALESCE(?, goal),
                 level = COALESCE(?, level),
                 fitnessGoal = COALESCE(?, fitnessGoal),
                 currentPhotoUrl = COALESCE(?, currentPhotoUrl),
                 targetAvatarUrl = COALESCE(?, targetAvatarUrl)
             WHERE id = ?`,
            [full_name, age, gender, height, weight, goal, level, fitnessGoal, currentPhotoUrl, targetAvatarUrl, userId]
        );

        if (result.affectedRows === 0) {
             return res.status(404).json({ success: false, message: 'User not found or no changes made' });
        }

        const [users] = await db.query(
            `SELECT id, full_name, email, age, gender, height, weight,
                    goal, fitnessGoal, currentPhotoUrl, targetAvatarUrl, level, role, created_at
             FROM users WHERE id = ?`,
            [userId]
        );

        res.status(200).json({
            success: true,
            message: '✅ Profile updated successfully',
            data: { user: users[0] }
        });

    } catch (error) {
        console.error('Update Profile Error:', error);
        res.status(500).json({ success: false, message: 'Server error while updating profile', error: error.message });
    }
};
