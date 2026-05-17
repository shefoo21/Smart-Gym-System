// src/middleware/uploadMiddleware.js
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer = require('multer');

// إعداد بيانات الاتصال بـ Cloudinary من ملف .env
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// إعداد التخزين
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'smart_fitness_avatars', // اسم الفولدر اللي هيتعمل في Cloudinary
    allowed_formats: ['jpg', 'png', 'jpeg', 'webp'], // الصيغ المسموحة
    transformation: [{ width: 500, height: 500, crop: 'limit' }] // تقليل حجم الصورة عشان السرعة
  }
});

const upload = multer({ storage: storage });

module.exports = upload;
