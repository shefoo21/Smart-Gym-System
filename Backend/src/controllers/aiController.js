const db = require('../config/db');
const fs = require('fs');
const path = require('path');

exports.generateFutureAvatar = async (req, res) => {
    try {
        const userId = req.user?.id || req.user?.userId;
        const { fitnessGoal, gender } = req.body;

        if (!userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const bodyType = (fitnessGoal === 'gain-muscle' || fitnessGoal === 'muscle')
            ? 'muscular bodybuilder physique'
            : 'lean athletic toned fit body';

        const promptText = `Professional fitness photography, ${gender || 'person'} with ${bodyType}, gym background, photorealistic`;
        const prompt = encodeURIComponent(promptText);
        const randomSeed = Math.floor(Math.random() * 100000);

        const aiUrl = `https://image.pollinations.ai/prompt/${prompt}?width=1024&height=1024&nologo=true&seed=${randomSeed}`;

        // اسم مسار الصورة الجديدة في سيرفرك
        const fileName = `future-avatar-${userId}-${Date.now()}.jpg`;
        const uploadsDir = path.join(__dirname, '../../uploads');
        if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir, { recursive: true });
        }
        const filePath = path.join(uploadsDir, fileName);

        // قيام الباك اند بتحميل الصورة كأنه متصفح
        const response = await fetch(aiUrl, {
            headers: { 'User-Agent': 'Mozilla/5.0' }
        });

        if (!response.ok) {
            throw new Error('Failed to fetch image from AI provider');
        }

        const arrayBuffer = await response.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        // حفظ الصورة في مجلد uploads
        fs.writeFileSync(filePath, buffer);

        // الرابط المحلي الجديد الذي سيتم إرساله للفرونت اند
        const targetAvatarUrl = `uploads/${fileName}`;

        // حفظ الرابط المحلي في قاعدة البيانات
        await db.query(`UPDATE users SET targetAvatarUrl = ? WHERE id = ?`, [targetAvatarUrl, userId]);

        res.status(200).json({
            success: true,
            data: { targetAvatarUrl }
        });

    } catch (error) {
        console.error('❌ AI ERROR:', error.message);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
};
