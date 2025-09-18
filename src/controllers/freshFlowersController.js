const FreshFlower = require('../models/freshFlowers.models');
const { uploadMultipleImages, deleteImage } = require('../config/cloudinary');
const fs = require('fs');
const path = require('path');

// Lấy danh sách tất cả hoa tươi
const getAllFreshFlowers = async (req, res) => {
    try {
        const { page = 1, limit = 20, category, status, search, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

        // Xây dựng filter
        const filter = {};
        if (category) filter.category = category;
        if (status) filter.status = status;
        if (search) {
            filter.$text = { $search: search };
        }

        // Xây dựng sort
        const sort = {};
        sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

        // Thực hiện query với pagination
        const freshFlowers = await FreshFlower.find(filter)
            .sort(sort)
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .populate('createdBy', 'fullName email')
            .populate('updatedBy', 'fullName email');

        // Đếm tổng số documents
        const total = await FreshFlower.countDocuments(filter);

        res.status(200).json({
            freshFlowers,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            total
        });
    } catch (error) {
        console.error('Get all fresh flowers error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Lấy thông tin một hoa tươi theo ID
const getFreshFlowerById = async (req, res) => {
    try {
        const { id } = req.params;

        const freshFlower = await FreshFlower.findById(id)
            .populate('createdBy', 'fullName email')
            .populate('updatedBy', 'fullName email');

        if (!freshFlower) {
            return res.status(404).json({ message: 'Không tìm thấy sản phẩm hoa tươi' });
        }

        res.status(200).json({ freshFlower });
    } catch (error) {
        console.error('Get fresh flower by ID error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Tạo mới hoa tươi
const createFreshFlower = async (req, res) => {
    try {
        let freshFlowerData = { ...req.body };

        // Xử lý dữ liệu từ FormData
        if (req.body.data) {
            try {
                freshFlowerData = JSON.parse(req.body.data);
                console.log('📋 Dữ liệu sản phẩm đã parse:', freshFlowerData);
            } catch (parseError) {
                console.error('❌ Lỗi parse JSON:', parseError);
                return res.status(400).json({
                    success: false,
                    message: 'Dữ liệu sản phẩm không hợp lệ'
                });
            }
        } else {
            console.log('📋 Dữ liệu sản phẩm từ req.body:', req.body);
        }

        // Xử lý upload ảnh nếu có
        if (req.files && req.files.length > 0) {
            try {
                console.log('🔄 Bắt đầu upload ảnh lên Cloudinary...');
                const uploadedImages = await uploadMultipleImages(req.files);

                // Thêm thông tin ảnh vào dữ liệu sản phẩm
                freshFlowerData.images = uploadedImages.map((img, index) => ({
                    ...img,
                    alt: req.files[index].originalname,
                    isPrimary: index === 0 // Ảnh đầu tiên làm primary
                }));

                console.log(`✅ Upload thành công ${uploadedImages.length} ảnh`);

                // Xóa file tạm sau khi upload
                req.files.forEach(file => {
                    if (fs.existsSync(file.path)) {
                        fs.unlinkSync(file.path);
                    }
                });
            } catch (uploadError) {
                console.error('❌ Lỗi upload ảnh:', uploadError);
                return res.status(500).json({
                    success: false,
                    message: `Lỗi upload ảnh: ${uploadError.message}`
                });
            }
        }

        // Thêm thông tin người tạo
        freshFlowerData.createdBy = req.user.userId;

        // Log dữ liệu cuối cùng trước khi save
        console.log('🎯 Dữ liệu cuối cùng trước khi save:', freshFlowerData);

        // Kiểm tra xem có ít nhất một hình ảnh primary không
        if (freshFlowerData.images && freshFlowerData.images.length > 0) {
            const hasPrimary = freshFlowerData.images.some(img => img.isPrimary);
            if (!hasPrimary) {
                freshFlowerData.images[0].isPrimary = true;
            }
        }

        const freshFlower = new FreshFlower(freshFlowerData);
        await freshFlower.save();

        console.log('Fresh flower created successfully:', freshFlower.name);

        res.status(201).json({
            success: true,
            message: 'Tạo sản phẩm hoa tươi thành công',
            data: { freshFlower }
        });
    } catch (error) {
        console.error('Create fresh flower error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Cập nhật hoa tươi
const updateFreshFlower = async (req, res) => {
    try {
        const { id } = req.params;
        let updateData = { ...req.body };

        // Xử lý dữ liệu từ FormData
        if (req.body.data) {
            try {
                updateData = JSON.parse(req.body.data);
                console.log('📋 Dữ liệu cập nhật hoa tươi đã parse:', updateData);
            } catch (parseError) {
                console.error('❌ Lỗi parse JSON:', parseError);
                return res.status(400).json({
                    success: false,
                    message: 'Dữ liệu cập nhật không hợp lệ'
                });
            }
        }

        // Lấy ảnh cũ từ database trước khi update
        const existingProduct = await FreshFlower.findById(id);
        if (!existingProduct) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy sản phẩm hoa tươi'
            });
        }

        console.log('📸 Ảnh cũ trong database:', existingProduct.images?.length || 0);
        console.log('📸 Ảnh cũ chi tiết:', existingProduct.images);
        console.log('📸 Ảnh từ frontend (đã xử lý):', updateData.images?.length || 0);
        console.log('📸 Ảnh từ frontend chi tiết:', updateData.images);

        // Xử lý ảnh: SỬ DỤNG ẢNH TỪ FRONTEND (đã được xử lý) + ẢNH MỚI
        let finalImages = [];

        // 1. SỬ DỤNG ẢNH TỪ FRONTEND (đã được xóa ảnh không mong muốn, đã cập nhật primary)
        if (updateData.images && updateData.images.length > 0) {
            finalImages = [...updateData.images];
            console.log('📸 Sử dụng ảnh từ frontend (đã xử lý):', finalImages.length);
            console.log('📸 Ảnh từ frontend:', finalImages.map(img => ({ alt: img.alt, isPrimary: img.isPrimary })));
        }

        // 2. Xử lý upload ảnh mới nếu có
        if (req.files && req.files.length > 0) {
            try {
                console.log('🔄 Bắt đầu upload ảnh mới lên Cloudinary...');
                const uploadedImages = await uploadMultipleImages(req.files, 'amazon_products');

                // Thêm thông tin ảnh mới
                const newImages = uploadedImages.map((img, index) => ({
                    ...img,
                    alt: req.files[index].originalname,
                    isPrimary: false // Ảnh mới không phải primary
                }));

                // Kết hợp ảnh từ frontend + ảnh mới
                finalImages = [...finalImages, ...newImages];

                console.log(`✅ Upload thành công ${uploadedImages.length} ảnh mới`);
                console.log(`📸 Tổng số ảnh sau khi kết hợp: ${finalImages.length}`);

                // Xóa file tạm sau khi upload
                req.files.forEach(file => {
                    if (fs.existsSync(file.path)) {
                        fs.unlinkSync(file.path);
                    }
                });
            } catch (uploadError) {
                console.error('❌ Lỗi upload ảnh mới:', uploadError);
                return res.status(500).json({
                    success: false,
                    message: `Lỗi upload ảnh: ${uploadError.message}`
                });
            }
        }

        // 3. Cập nhật ảnh vào dữ liệu update
        updateData.images = finalImages;
        console.log('📸 Ảnh cuối cùng sẽ được lưu:', updateData.images.length);
        console.log('📸 Ảnh chi tiết cuối cùng:', finalImages.map(img => ({ alt: img.alt, isPrimary: img.isPrimary })));

        // Thêm thông tin người cập nhật
        updateData.updatedBy = req.user.userId;

        // Log dữ liệu cuối cùng trước khi update
        console.log('🎯 Dữ liệu cập nhật hoa tươi cuối cùng:', updateData);
        console.log('📊 SO SÁNH ẢNH:');
        console.log('- Ảnh cũ trong DB:', existingProduct.images?.length || 0);
        console.log('- Ảnh từ frontend:', updateData.images?.length || 0);
        console.log('- Ảnh cuối cùng sẽ lưu:', finalImages.length);
        console.log('- Thay đổi:', existingProduct.images?.length - finalImages.length, 'ảnh');

        // Kiểm tra xem có ít nhất một hình ảnh primary không
        if (updateData.images && updateData.images.length > 0) {
            const hasPrimary = updateData.images.some(img => img.isPrimary);
            if (!hasPrimary) {
                updateData.images[0].isPrimary = true;
            }
        }

        const freshFlower = await FreshFlower.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        ).populate('createdBy', 'fullName email')
            .populate('updatedBy', 'fullName email');

        if (!freshFlower) {
            return res.status(404).json({ message: 'Không tìm thấy sản phẩm hoa tươi' });
        }

        console.log('Fresh flower updated successfully:', freshFlower.name);

        res.status(200).json({
            success: true,
            message: 'Cập nhật sản phẩm hoa tươi thành công',
            data: { freshFlower }
        });
    } catch (error) {
        console.error('Update fresh flower error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Xóa hoa tươi
const deleteFreshFlower = async (req, res) => {
    try {
        const { id } = req.params;

        const freshFlower = await FreshFlower.findByIdAndDelete(id);

        if (!freshFlower) {
            return res.status(404).json({ message: 'Không tìm thấy sản phẩm hoa tươi' });
        }

        console.log('Fresh flower deleted successfully:', freshFlower.name);

        res.status(200).json({
            message: 'Xóa sản phẩm hoa tươi thành công',
            freshFlower
        });
    } catch (error) {
        console.error('Delete fresh flower error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Cập nhật trạng thái kho
const updateStock = async (req, res) => {
    try {
        const { id } = req.params;
        const { stock } = req.body;

        if (stock < 0) {
            return res.status(400).json({ message: 'Số lượng kho không thể âm' });
        }

        const freshFlower = await FreshFlower.findByIdAndUpdate(
            id,
            {
                stock,
                status: stock === 0 ? 'out_of_stock' : 'active',
                updatedBy: req.user.userId
            },
            { new: true, runValidators: true }
        );

        if (!freshFlower) {
            return res.status(404).json({ message: 'Không tìm thấy sản phẩm hoa tươi' });
        }

        console.log('Stock updated for fresh flower:', freshFlower.name, 'New stock:', stock);

        res.status(200).json({
            message: 'Cập nhật kho thành công',
            freshFlower
        });
    } catch (error) {
        console.error('Update stock error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Lấy danh sách categories
const getCategories = async (req, res) => {
    try {
        const categories = await FreshFlower.distinct('category');
        res.status(200).json({ categories });
    } catch (error) {
        console.error('Get categories error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

module.exports = {
    getAllFreshFlowers,
    getFreshFlowerById,
    createFreshFlower,
    updateFreshFlower,
    deleteFreshFlower,
    updateStock,
    getCategories
};
