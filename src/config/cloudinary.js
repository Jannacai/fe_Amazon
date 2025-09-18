const cloudinary = require('cloudinary').v2;
require('dotenv').config();

// Cấu hình Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'db15lvbrw',
    api_key: process.env.CLOUDINARY_API_KEY || '685414381137448',
    api_secret: process.env.CLOUDINARY_API_SECRET || '6CNRrgEZQNt4GFggzkt0G5A8ePY'
});

// Hàm upload ảnh lên Cloudinary
const uploadImage = async (file, folder = 'amazon_products') => {
    try {
        // Upload ảnh lên Cloudinary
        const result = await cloudinary.uploader.upload(file.path, {
            folder: folder,
            resource_type: 'auto',
            transformation: [
                { width: 800, height: 800, crop: 'limit' },
                { quality: 'auto:good' }
            ]
        });

        return {
            url: result.secure_url,
            public_id: result.public_id,
            width: result.width,
            height: result.height,
            format: result.format,
            size: result.bytes
        };
    } catch (error) {
        console.error('Cloudinary upload error:', error);
        throw new Error(`Không thể upload ảnh: ${error.message}`);
    }
};

// Hàm xóa ảnh từ Cloudinary
const deleteImage = async (publicId) => {
    try {
        const result = await cloudinary.uploader.destroy(publicId);
        return result;
    } catch (error) {
        console.error('Cloudinary delete error:', error);
        throw new Error(`Không thể xóa ảnh: ${error.message}`);
    }
};

// Hàm upload nhiều ảnh
const uploadMultipleImages = async (files, folder = 'amazon_products') => {
    try {
        const uploadPromises = files.map(file => uploadImage(file, folder));
        const results = await Promise.all(uploadPromises);
        return results;
    } catch (error) {
        console.error('Multiple images upload error:', error);
        throw error;
    }
};

module.exports = {
    cloudinary,
    uploadImage,
    deleteImage,
    uploadMultipleImages
};
