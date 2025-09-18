const MobileSlider = require('../models/mobileSlider.models');
const { uploadMultipleImages, deleteImage } = require('../config/cloudinary');
const fs = require('fs');
const path = require('path');

// Lấy danh sách tất cả ảnh slider mobile
const getAllMobileSliders = async (req, res) => {
    try {
        const { page = 1, limit = 20, status, sortBy = 'order', sortOrder = 'asc' } = req.query;

        // Xây dựng filter
        const filter = {};
        if (status !== undefined) filter.isActive = status === 'true';

        // Xây dựng sort
        const sort = {};
        sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

        // Thực hiện query với pagination
        const mobileSliders = await MobileSlider.find(filter)
            .sort(sort)
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .populate('createdBy', 'fullName email')
            .populate('updatedBy', 'fullName email');

        // Đếm tổng số documents
        const total = await MobileSlider.countDocuments(filter);

        res.status(200).json({
            mobileSliders,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            total
        });
    } catch (error) {
        console.error('Get all mobile sliders error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Lấy thông tin một ảnh slider theo ID
const getMobileSliderById = async (req, res) => {
    try {
        const { id } = req.params;

        const mobileSlider = await MobileSlider.findById(id)
            .populate('createdBy', 'fullName email')
            .populate('updatedBy', 'fullName email');

        if (!mobileSlider) {
            return res.status(404).json({ message: 'Không tìm thấy ảnh slider' });
        }

        res.status(200).json({ mobileSlider });
    } catch (error) {
        console.error('Get mobile slider by ID error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Tạo mới ảnh slider
const createMobileSlider = async (req, res) => {
    try {
        let sliderData = { ...req.body };

        // Xử lý dữ liệu từ FormData
        if (req.body.data) {
            try {
                sliderData = JSON.parse(req.body.data);
                console.log('📋 Dữ liệu ảnh slider đã parse:', sliderData);
            } catch (parseError) {
                console.error('❌ Lỗi parse JSON:', parseError);
                return res.status(400).json({
                    success: false,
                    message: 'Dữ liệu ảnh slider không hợp lệ'
                });
            }
        } else {
            console.log('📋 Dữ liệu ảnh slider từ req.body:', req.body);
        }

        // Xử lý upload ảnh nếu có
        if (req.files && req.files.length > 0) {
            try {
                console.log('🔄 Bắt đầu upload ảnh slider lên Cloudinary...');
                const uploadedImages = await uploadMultipleImages(req.files, 'amazon_mobile_slider');

                // Thêm thông tin ảnh vào dữ liệu
                sliderData.imageUrl = uploadedImages[0].url; // Lấy ảnh đầu tiên
                sliderData.publicId = uploadedImages[0].public_id;

                console.log(`✅ Upload thành công ảnh slider`);
            } catch (uploadError) {
                console.error('❌ Lỗi upload ảnh:', uploadError);
                return res.status(500).json({
                    success: false,
                    message: 'Không thể upload ảnh lên Cloudinary'
                });
            }
        }

        // Thêm thông tin người tạo
        if (req.user) {
            sliderData.createdBy = req.user._id;
            sliderData.updatedBy = req.user._id;
        }

        // Tạo ảnh slider mới
        const newSlider = new MobileSlider(sliderData);
        await newSlider.save();

        console.log('✅ Tạo ảnh slider thành công:', newSlider._id);

        res.status(201).json({
            success: true,
            message: 'Tạo ảnh slider thành công',
            mobileSlider: newSlider
        });
    } catch (error) {
        console.error('❌ Lỗi tạo ảnh slider:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi tạo ảnh slider',
            error: error.message
        });
    }
};

// Cập nhật ảnh slider
const updateMobileSlider = async (req, res) => {
    try {
        const { id } = req.params;
        let updateData = { ...req.body };

        // Xử lý dữ liệu từ FormData
        if (req.body.data) {
            try {
                updateData = JSON.parse(req.body.data);
                console.log('📋 Dữ liệu cập nhật slider đã parse:', updateData);
            } catch (parseError) {
                console.error('❌ Lỗi parse JSON:', parseError);
                return res.status(400).json({
                    success: false,
                    message: 'Dữ liệu cập nhật không hợp lệ'
                });
            }
        }

        // Tìm ảnh slider cần cập nhật
        const existingSlider = await MobileSlider.findById(id);
        if (!existingSlider) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy ảnh slider'
            });
        }

        // Xử lý upload ảnh mới nếu có
        if (req.files && req.files.length > 0) {
            try {
                console.log('🔄 Bắt đầu upload ảnh slider mới lên Cloudinary...');
                const uploadedImages = await uploadMultipleImages(req.files, 'amazon_mobile_slider');

                // Xóa ảnh cũ trên Cloudinary
                if (existingSlider.publicId) {
                    try {
                        await deleteImage(existingSlider.publicId);
                        console.log('✅ Đã xóa ảnh cũ trên Cloudinary');
                    } catch (deleteError) {
                        console.error('⚠️ Không thể xóa ảnh cũ:', deleteError);
                    }
                }

                // Cập nhật thông tin ảnh mới
                updateData.imageUrl = uploadedImages[0].url;
                updateData.publicId = uploadedImages[0].public_id;

                console.log('✅ Upload ảnh mới thành công');
            } catch (uploadError) {
                console.error('❌ Lỗi upload ảnh mới:', uploadError);
                return res.status(500).json({
                    success: false,
                    message: 'Không thể upload ảnh mới lên Cloudinary'
                });
            }
        }

        // Cập nhật thông tin người sửa
        if (req.user) {
            updateData.updatedBy = req.user._id;
        }

        // Cập nhật ảnh slider
        const updatedSlider = await MobileSlider.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        );

        console.log('✅ Cập nhật ảnh slider thành công:', id);

        res.status(200).json({
            success: true,
            message: 'Cập nhật ảnh slider thành công',
            mobileSlider: updatedSlider
        });
    } catch (error) {
        console.error('❌ Lỗi cập nhật ảnh slider:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi cập nhật ảnh slider',
            error: error.message
        });
    }
};

// Xóa ảnh slider
const deleteMobileSlider = async (req, res) => {
    try {
        const { id } = req.params;

        // Tìm ảnh slider cần xóa
        const slider = await MobileSlider.findById(id);
        if (!slider) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy ảnh slider'
            });
        }

        // Xóa ảnh trên Cloudinary
        if (slider.publicId) {
            try {
                await deleteImage(slider.publicId);
                console.log('✅ Đã xóa ảnh trên Cloudinary');
            } catch (deleteError) {
                console.error('⚠️ Không thể xóa ảnh trên Cloudinary:', deleteError);
            }
        }

        // Xóa ảnh slider khỏi database
        await MobileSlider.findByIdAndDelete(id);

        console.log('✅ Xóa ảnh slider thành công:', id);

        res.status(200).json({
            success: true,
            message: 'Xóa ảnh slider thành công'
        });
    } catch (error) {
        console.error('❌ Lỗi xóa ảnh slider:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi xóa ảnh slider',
            error: error.message
        });
    }
};

// Cập nhật trạng thái ảnh slider
const updateMobileSliderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { isActive } = req.body;

        if (typeof isActive !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'Trạng thái phải là boolean'
            });
        }

        const updatedSlider = await MobileSlider.findByIdAndUpdate(
            id,
            {
                isActive,
                updatedBy: req.user?._id,
                ...(isActive && { startDate: new Date() })
            },
            { new: true, runValidators: true }
        );

        if (!updatedSlider) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy ảnh slider'
            });
        }

        console.log('✅ Cập nhật trạng thái slider thành công:', id);

        res.status(200).json({
            success: true,
            message: 'Cập nhật trạng thái thành công',
            mobileSlider: updatedSlider
        });
    } catch (error) {
        console.error('❌ Lỗi cập nhật trạng thái slider:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi cập nhật trạng thái',
            error: error.message
        });
    }
};

// Cập nhật thứ tự ảnh slider
const reorderMobileSliders = async (req, res) => {
    try {
        const { ads } = req.body;

        if (!Array.isArray(ads)) {
            return res.status(400).json({
                success: false,
                message: 'Dữ liệu thứ tự không hợp lệ'
            });
        }

        // Cập nhật thứ tự từng ảnh
        const updatePromises = ads.map(({ id, order }) =>
            MobileSlider.findByIdAndUpdate(id, { order })
        );

        await Promise.all(updatePromises);

        console.log('✅ Cập nhật thứ tự slider thành công');

        res.status(200).json({
            success: true,
            message: 'Cập nhật thứ tự thành công'
        });
    } catch (error) {
        console.error('❌ Lỗi cập nhật thứ tự slider:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi cập nhật thứ tự',
            error: error.message
        });
    }
};

// Lấy ảnh slider đang hoạt động (cho frontend)
const getActiveMobileSliders = async (req, res) => {
    try {
        const activeSliders = await MobileSlider.getActiveSliders();

        res.status(200).json({
            success: true,
            mobileSliders: activeSliders
        });
    } catch (error) {
        console.error('❌ Lỗi lấy ảnh slider đang hoạt động:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi lấy ảnh slider',
            error: error.message
        });
    }
};

// Tăng số lượt xem
const incrementSliderViews = async (req, res) => {
    try {
        const { id } = req.params;
        const slider = await MobileSlider.findById(id);

        if (!slider) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy ảnh slider'
            });
        }

        await slider.incrementViews();

        res.status(200).json({
            success: true,
            message: 'Tăng lượt xem thành công'
        });
    } catch (error) {
        console.error('❌ Lỗi tăng lượt xem slider:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi tăng lượt xem',
            error: error.message
        });
    }
};

// Tăng số lượt click
const incrementSliderClicks = async (req, res) => {
    try {
        const { id } = req.params;
        const slider = await MobileSlider.findById(id);

        if (!slider) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy ảnh slider'
            });
        }

        await slider.incrementClicks();

        res.status(200).json({
            success: true,
            message: 'Tăng lượt click thành công'
        });
    } catch (error) {
        console.error('❌ Lỗi tăng lượt click slider:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi tăng lượt click',
            error: error.message
        });
    }
};

module.exports = {
    getAllMobileSliders,
    getMobileSliderById,
    createMobileSlider,
    updateMobileSlider,
    deleteMobileSlider,
    updateMobileSliderStatus,
    reorderMobileSliders,
    getActiveMobileSliders,
    incrementSliderViews,
    incrementSliderClicks
};















