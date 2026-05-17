// server.js
const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// استدعاء اتصال الـ Database
const db = require('./src/config/db');

// استدعاء الـ Routes
const authRoutes = require('./src/routes/authRoutes');
const workoutRoutes = require('./src/routes/workoutRoutes');
const mealRoutes = require('./src/routes/mealRoutes');
const progressRoutes = require('./src/routes/progressRoutes');
const waterRoutes = require('./src/routes/waterRoutes');
const bmiRoutes = require('./src/routes/bmiRoutes');
const achievementRoutes = require('./src/routes/achievementRoutes');
const recommendationRoutes = require('./src/routes/recommendationRoutes');

// إنشاء تطبيق Express
const app = express();
const PORT = process.env.PORT || 5000;

// ===== Middleware =====
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 🌟 التعديل الوحيد هنا: السماح للمتصفح برؤية مجلد الصور 🌟
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ===== Test Route =====
app.get('/api', (req, res) => {
    res.json({
        success: true,
        message: '🚀 Smart Fitness Hub API is running!',
        version: '1.0.0',
        timestamp: new Date().toISOString()
    });
});

// ===== Health Check Route =====
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: 'Smart Fitness Hub API is running',
        timestamp: new Date().toISOString()
    });
});

// ===== Database Test Route =====
app.get('/api/test-db', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT COUNT(*) AS total FROM users');
        res.json({
            success: true,
            message: '✅ Database connected successfully!',
            data: { total_users: rows[0].total }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: '❌ Database error',
            error: error.message
        });
    }
});

// ===== API Routes =====
app.use('/api/auth', authRoutes);
app.use('/api/workouts', workoutRoutes);
app.use('/api/meals', mealRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/water', waterRoutes);
app.use('/api/bmi', bmiRoutes);
app.use('/api/achievements', achievementRoutes);
app.use('/api/recommendations', recommendationRoutes);

// ===== Serve Frontend Built Files =====
const frontendDistPath = path.join(__dirname, '../fronted/dist');
app.use(express.static(frontendDistPath));

// ===== SPA Fallback: Serve index.html for React Router =====
app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
        return res.sendFile(path.join(frontendDistPath, 'index.html'));
    }
    next();
});

// ===== 404 Handler =====
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});

// ===== Error Handler =====
app.use((err, req, res, next) => {
    console.error('Error:', err.stack);
    res.status(500).json({
        success: false,
        message: 'Something went wrong!',
        error: err.message
    });
});

// ===== Start Server =====
app.listen(PORT, () => {
    console.log('═══════════════════════════════════════');
    console.log(`🚀 Server running on: http://localhost:${PORT}`);
    console.log(`📅 Started at: ${new Date().toLocaleString()}`);
    console.log('═══════════════════════════════════════');
    console.log('📍 Available Routes:');
    console.log('   🔐 Auth:');
    console.log('      POST /api/auth/register');
    console.log('      POST /api/auth/login');
    console.log('      GET  /api/auth/me (protected)');
    console.log('   💪 Workouts:');
    console.log('      GET  /api/workouts');
    console.log('      GET  /api/workouts/:id');
    console.log('      POST /api/workouts/:id/log (protected)');
    console.log('      GET  /api/workouts/logs/me (protected)');
    console.log('      GET  /api/workouts/logs/today (protected)');
    console.log('═══════════════════════════════════════');
    console.log('🍽️  Meals:');
    console.log('   GET  /api/meals');
    console.log('   GET  /api/meals/:id');
    console.log('   POST /api/meals/:id/log (protected)');
    console.log('   GET  /api/meals/logs/me (protected)');
    console.log('   GET  /api/meals/logs/today (protected)');
    console.log('   DELETE /api/meals/logs/:logId (protected)');
});
