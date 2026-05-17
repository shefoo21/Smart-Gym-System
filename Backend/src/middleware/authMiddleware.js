// src/middleware/authMiddleware.js
const jwt = require('jsonwebtoken');

// ==========================================
// 🛡️ Protect Routes - حماية الـ routes
// ==========================================
exports.protect = (req, res, next) => {
    try {
        let token;

        // التحقق من وجود الـ token في الـ header
        if (
            req.headers.authorization &&
            req.headers.authorization.startsWith('Bearer')
        ) {
            token = req.headers.authorization.split(' ')[1];
        }

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Not authorized, no token provided'
            });
        }

        // التحقق من صحة الـ token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // إضافة بيانات المستخدم للـ request
        req.user = decoded;

        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: 'Not authorized, invalid token',
            error: error.message
        });
    }
};

// ==========================================
// 🛡️ Admin Only - للـ Admin بس
// ==========================================
exports.adminOnly = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        return res.status(403).json({
            success: false,
            message: 'Access denied. Admin only.'
        });
    }
};
