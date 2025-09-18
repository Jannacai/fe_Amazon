const MobileAd = require('../models/mobileAds.models');
const { uploadMultipleImages, deleteImage } = require('../config/cloudinary');
const fs = require('fs');
const path = require('path');

// Lấy danh sách tất cả ảnh quảng cáo mobile
const getAllMobileAds = async (req, res) => {
    try {
        console.log('🔍 API getAllMobileAds được gọi');
        console.log('📋 Query params:', req.query);

        const { page = 1, limit = 20, status, sortBy = 'order', sortOrder = 'asc' } = req.query;

        // Xây dựng filter
        const filter = {};
        if (status !== undefined) filter.isActive = status === 'true';
        console.log('🎯 Filter:', filter);

        // Xây dựng sort
        const sort = {};
        sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
        console.log('🔄 Sort:', sort);

        // Thực hiện query với pagination
        const mobileAds = await MobileAd.find(filter)
            .sort(sort)
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .populate('createdBy', 'fullName email')
            .populate('updatedBy', 'fullName email');

        // Đếm tổng số documents
        const total = await MobileAd.countDocuments(filter);

        console.log(`📦 Tìm thấy ${mobileAds.length} mobile ads (tổng: ${total})`);

        res.status(200).json({
            mobileAds,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            total
        });
    } catch (error) {
        console.error('❌ Get all mobile ads error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Lấy thông tin một ảnh quảng cáo theo ID
const getMobileAdById = async (req, res) => {
    try {
        const { id } = req.params;

        const mobileAd = await MobileAd.findById(id)
            .populate('createdBy', 'fullName email')
            .populate('updatedBy', 'fullName email');

        if (!mobileAd) {
            return res.status(404).json({ message: 'Không tìm thấy ảnh quảng cáo' });
        }

        res.status(200).json({ mobileAd });
    } catch (error) {
        console.error('Get mobile ad by ID error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Tạo mới ảnh quảng cáo
const createMobileAd = async (req, res) => {
    try {
        let adData = { ...req.body };

        // Xử lý dữ liệu từ FormData
        console.log('📋 Dữ liệu ảnh quảng cáo từ req.body:', req.body);

        // Lấy dữ liệu từ FormData
        if (req.body.title) {
            adData.title = req.body.title.trim();
        }

        // Validation cơ bản
        if (!adData.title || adData.title.length === 0) {
            adData.title = 'Ảnh quảng cáo'; // Title mặc định
        }

        // Xử lý upload ảnh nếu có
        if (req.file) {
            try {
                console.log('🔄 Bắt đầu upload ảnh quảng cáo lên Cloudinary...');
                // Upload ảnh lên Cloudinary
                const uploadedImage = await uploadMultipleImages([req.file], 'amazon_mobile_ads');

                // Thêm thông tin ảnh vào dữ liệu
                adData.imageUrl = uploadedImage[0].url;
                adData.publicId = uploadedImage[0].public_id;

                console.log(`✅ Upload thành công ảnh quảng cáo`);
            } catch (uploadError) {
                console.error('❌ Lỗi upload ảnh:', uploadError);
                return res.status(500).json({
                    success: false,
                    message: 'Không thể upload ảnh lên Cloudinary'
                });
            }
        } else {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng chọn ảnh để upload'
            });
        }

        // Lấy thứ tự cuối cùng
        const lastAd = await MobileAd.findOne().sort({ order: -1 });
        adData.order = lastAd ? lastAd.order + 1 : 0;

        // Thêm thông tin người tạo
        if (req.user) {
            adData.createdBy = req.user._id;
        }

        // Tạo ảnh quảng cáo mới
        const newMobileAd = new MobileAd(adData);
        const savedMobileAd = await newMobileAd.save();

        // Populate thông tin người tạo
        await savedMobileAd.populate('createdBy', 'fullName email');

        console.log('✅ Tạo ảnh quảng cáo thành công:', savedMobileAd._id);

        res.status(201).json({
            success: true,
            message: 'Tạo ảnh quảng cáo thành công',
            mobileAd: savedMobileAd
        });

    } catch (error) {
        console.error('❌ Lỗi tạo ảnh quảng cáo:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi tạo ảnh quảng cáo',
            error: error.message
        });
    }
};

// Cập nhật ảnh quảng cáo
const updateMobileAd = async (req, res) => {
    try {
        const { id } = req.params;
        let updateData = { ...req.body };

        // Xử lý dữ liệu từ FormData
        console.log('📋 Dữ liệu cập nhật từ req.body:', req.body);

        // Lấy dữ liệu từ FormData
        if (req.body.title) {
            updateData.title = req.body.title.trim();
        }

        // Validation cơ bản
        if (updateData.title && updateData.title.length === 0) {
            updateData.title = 'Ảnh quảng cáo'; // Title mặc định
        }

        // Tìm ảnh quảng cáo hiện tại
        const existingAd = await MobileAd.findById(id);
        if (!existingAd) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy ảnh quảng cáo'
            });
        }

        // Xử lý upload ảnh mới nếu có
        if (req.file) {
            try {
                console.log('🔄 Bắt đầu upload ảnh mới lên Cloudinary...');
                const uploadedImage = await uploadMultipleImages([req.file], 'amazon_mobile_ads');

                // Cập nhật thông tin ảnh
                updateData.imageUrl = uploadedImage[0].url;
                updateData.publicId = uploadedImage[0].public_id;

                // Xóa ảnh cũ từ Cloudinary nếu có
                if (existingAd.publicId) {
                    try {
                        await deleteImage(existingAd.publicId);
                        console.log('🗑️ Đã xóa ảnh cũ từ Cloudinary');
                    } catch (deleteError) {
                        console.error('⚠️ Không thể xóa ảnh cũ:', deleteError);
                    }
                }

                console.log('✅ Upload ảnh mới thành công');
            } catch (uploadError) {
                console.error('❌ Lỗi upload ảnh mới:', uploadError);
                return res.status(500).json({
                    success: false,
                    message: 'Không thể upload ảnh mới lên Cloudinary'
                });
            }
        }

        // Thêm thông tin người cập nhật
        if (req.user) {
            updateData.updatedBy = req.user._id;
        }

        // Cập nhật ảnh quảng cáo
        const updatedMobileAd = await MobileAd.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        ).populate('createdBy', 'fullName email')
            .populate('updatedBy', 'fullName email');

        console.log('✅ Cập nhật ảnh quảng cáo thành công:', id);

        res.status(200).json({
            success: true,
            message: 'Cập nhật ảnh quảng cáo thành công',
            mobileAd: updatedMobileAd
        });

    } catch (error) {
        console.error('❌ Lỗi cập nhật ảnh quảng cáo:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi cập nhật ảnh quảng cáo',
            error: error.message
        });
    }
};

// Xóa ảnh quảng cáo
const deleteMobileAd = async (req, res) => {
    try {
        const { id } = req.params;

        const mobileAd = await MobileAd.findById(id);
        if (!mobileAd) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy ảnh quảng cáo'
            });
        }

        // Xóa ảnh từ Cloudinary nếu có
        if (mobileAd.publicId) {
            try {
                await deleteImage(mobileAd.publicId);
                console.log('🗑️ Đã xóa ảnh từ Cloudinary');
            } catch (deleteError) {
                console.error('⚠️ Không thể xóa ảnh từ Cloudinary:', deleteError);
            }
        }

        // Xóa ảnh quảng cáo khỏi database
        await MobileAd.findByIdAndDelete(id);

        // Cập nhật thứ tự cho các ảnh còn lại
        await MobileAd.updateMany(
            { order: { $gt: mobileAd.order } },
            { $inc: { order: -1 } }
        );

        console.log('✅ Xóa ảnh quảng cáo thành công:', id);

        res.status(200).json({
            success: true,
            message: 'Xóa ảnh quảng cáo thành công'
        });

    } catch (error) {
        console.error('❌ Lỗi xóa ảnh quảng cáo:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi xóa ảnh quảng cáo',
            error: error.message
        });
    }
};

// Cập nhật thứ tự ảnh quảng cáo
const reorderMobileAds = async (req, res) => {
    try {
        const { ads } = req.body;

        if (!ads || !Array.isArray(ads)) {
            return res.status(400).json({
                success: false,
                message: 'Dữ liệu thứ tự không hợp lệ'
            });
        }

        // Cập nhật thứ tự cho từng ảnh
        const updatePromises = ads.map(({ id, order }) =>
            MobileAd.findByIdAndUpdate(id, { order }, { new: true })
        );

        await Promise.all(updatePromises);

        console.log('✅ Cập nhật thứ tự ảnh quảng cáo thành công');

        res.status(200).json({
            success: true,
            message: 'Cập nhật thứ tự thành công'
        });

    } catch (error) {
        console.error('❌ Lỗi cập nhật thứ tự:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi cập nhật thứ tự',
            error: error.message
        });
    }
};

// Cập nhật trạng thái ảnh quảng cáo
const toggleMobileAdStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { isActive } = req.body;

        const mobileAd = await MobileAd.findByIdAndUpdate(
            id,
            { isActive },
            { new: true, runValidators: true }
        ).populate('createdBy', 'fullName email')
            .populate('updatedBy', 'fullName email');

        if (!mobileAd) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy ảnh quảng cáo'
            });
        }

        console.log('✅ Cập nhật trạng thái ảnh quảng cáo thành công:', id);

        res.status(200).json({
            success: true,
            message: 'Cập nhật trạng thái thành công',
            mobileAd
        });

    } catch (error) {
        console.error('❌ Lỗi cập nhật trạng thái:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi cập nhật trạng thái',
            error: error.message
        });
    }
};

module.exports = {
    getAllMobileAds,
    getMobileAdById,
    createMobileAd,
    updateMobileAd,
    deleteMobileAd,
    reorderMobileAds,
    toggleMobileAdStatus
};
