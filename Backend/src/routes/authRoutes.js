// src/routes/authRoutes.js
const express = require('express');
const router = express.Router();
// 🧪 مسار اختبار عشان نتأكد إن الملف ده شغال
router.get('/test-route', (req, res) => {
    res.json({ message: "Hello! The new authRoutes is working 100%!" });
});
const { register, login, getMe, updateProfile } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const { generateFutureAvatar } = require('../controllers/aiController');

// Public routes
router.post('/register', register);
router.post('/login', login);

// Protected routes
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

// 📸 مسار رفع الصورة
router.post('/upload-photo', protect, upload.single('photo'), async (req, res) => {
    console.log("📸 --- Upload route hit! ---"); 
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'No file uploaded' });
        }
        
        const photoUrl = req.file.path;
        const userId = req.user.id;
        const db = require('../config/db');
        
        // Save the currentPhotoUrl in the database and clear the targetAvatarUrl
        await db.query(`UPDATE users SET currentPhotoUrl = ?, targetAvatarUrl = '' WHERE id = ?`, [photoUrl, userId]);

        res.status(200).json({
            success: true,
            message: 'Image uploaded successfully',
            url: photoUrl
        });
    } catch (error) {
        console.error('Upload Error:', error);
        res.status(500).json({ success: false, message: 'Error uploading image' });
    }
});

// 🤖 مسار توليد الآفاتار المستقبلي
router.post('/generate-avatar', protect, generateFutureAvatar);

module.exports = router;
