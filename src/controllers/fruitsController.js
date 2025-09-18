const Fruit = require('../models/fruits.models');
const { uploadMultipleImages, deleteImage } = require('../config/cloudinary');
const fs = require('fs');
const path = require('path');

// Lấy danh sách tất cả trái cây
const getAllFruits = async (req, res) => {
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
        const fruits = await Fruit.find(filter)
            .sort(sort)
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .populate('createdBy', 'fullName email')
            .populate('updatedBy', 'fullName email');

        // Đếm tổng số documents
        const total = await Fruit.countDocuments(filter);

        res.status(200).json({
            fruits,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            total
        });
    } catch (error) {
        console.error('Get all fruits error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Lấy thông tin một trái cây theo ID
const getFruitById = async (req, res) => {
    try {
        const { id } = req.params;

        const fruit = await Fruit.findById(id)
            .populate('createdBy', 'fullName email')
            .populate('updatedBy', 'fullName email');

        if (!fruit) {
            return res.status(404).json({ message: 'Không tìm thấy sản phẩm trái cây' });
        }

        res.status(200).json({ fruit });
    } catch (error) {
        console.error('Get fruit by ID error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Tạo mới trái cây
const createFruit = async (req, res) => {
    try {
        let fruitData = { ...req.body };

        // Xử lý dữ liệu từ FormData
        if (req.body.data) {
            try {
                fruitData = JSON.parse(req.body.data);
                console.log('📋 Dữ liệu trái cây đã parse:', fruitData);
            } catch (parseError) {
                console.error('❌ Lỗi parse JSON:', parseError);
                return res.status(400).json({
                    success: false,
                    message: 'Dữ liệu sản phẩm không hợp lệ'
                });
            }
        } else {
            console.log('📋 Dữ liệu trái cây từ req.body:', req.body);
        }

        // Xử lý upload ảnh nếu có
        if (req.files && req.files.length > 0) {
            try {
                console.log('🔄 Bắt đầu upload ảnh trái cây lên Cloudinary...');
                const uploadedImages = await uploadMultipleImages(req.files, 'amazon_fruits');

                // Thêm thông tin ảnh vào dữ liệu sản phẩm
                fruitData.images = uploadedImages.map((img, index) => ({
                    ...img,
                    alt: req.files[index].originalname,
                    isPrimary: index === 0 // Ảnh đầu tiên làm primary
                }));

                console.log(`✅ Upload thành công ${uploadedImages.length} ảnh trái cây`);

                // Xóa file tạm sau khi upload
                req.files.forEach(file => {
                    if (fs.existsSync(file.path)) {
                        fs.unlinkSync(file.path);
                    }
                });
            } catch (uploadError) {
                console.error('❌ Lỗi upload ảnh trái cây:', uploadError);
                return res.status(500).json({
                    success: false,
                    message: `Lỗi upload ảnh: ${uploadError.message}`
                });
            }
        }

        // Thêm thông tin người tạo
        fruitData.createdBy = req.user.userId;

        // Log dữ liệu cuối cùng trước khi save
        console.log('🎯 Dữ liệu trái cây cuối cùng trước khi save:', fruitData);

        // Kiểm tra xem có ít nhất một hình ảnh primary không
        if (fruitData.images && fruitData.images.length > 0) {
            const hasPrimary = fruitData.images.some(img => img.isPrimary);
            if (!hasPrimary) {
                fruitData.images[0].isPrimary = true;
            }
        }

        const fruit = new Fruit(fruitData);
        await fruit.save();

        console.log('Fruit created successfully:', fruit.name);

        res.status(201).json({
            success: true,
            message: 'Tạo sản phẩm trái cây thành công',
            data: { fruit }
        });
    } catch (error) {
        console.error('Create fruit error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Cập nhật trái cây
const updateFruit = async (req, res) => {
    try {
        const { id } = req.params;
        let updateData = { ...req.body };

        // Xử lý dữ liệu từ FormData
        if (req.body.data) {
            try {
                updateData = JSON.parse(req.body.data);
                console.log('📋 Dữ liệu cập nhật trái cây đã parse:', updateData);
            } catch (parseError) {
                console.error('❌ Lỗi parse JSON:', parseError);
                return res.status(400).json({
                    success: false,
                    message: 'Dữ liệu cập nhật không hợp lệ'
                });
            }
        }

        // Lấy ảnh cũ từ database trước khi update
        const existingProduct = await Fruit.findById(id);
        if (!existingProduct) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy sản phẩm trái cây'
            });
        }

        console.log('📸 Ảnh cũ trong database:', existingProduct.images?.length || 0);
        console.log('📸 Ảnh cũ chi tiết:', existingProduct.images);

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
                const uploadedImages = await uploadMultipleImages(req.files, 'amazon_fruits');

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
        console.log('🎯 Dữ liệu cập nhật trái cây cuối cùng:', updateData);

        // Kiểm tra xem có ít nhất một hình ảnh primary không
        if (updateData.images && updateData.images.length > 0) {
            const hasPrimary = updateData.images.some(img => img.isPrimary);
            if (!hasPrimary) {
                updateData.images[0].isPrimary = true;
            }
        }

        const fruit = await Fruit.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        ).populate('createdBy', 'fullName email')
            .populate('updatedBy', 'fullName email');

        if (!fruit) {
            return res.status(404).json({ message: 'Không tìm thấy sản phẩm trái cây' });
        }

        console.log('Fruit updated successfully:', fruit.name);

        res.status(200).json({
            success: true,
            message: 'Cập nhật sản phẩm trái cây thành công',
            data: { fruit }
        });
    } catch (error) {
        console.error('Update fruit error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Xóa trái cây
const deleteFruit = async (req, res) => {
    try {
        const { id } = req.params;

        const fruit = await Fruit.findByIdAndDelete(id);

        if (!fruit) {
            return res.status(404).json({ message: 'Không tìm thấy sản phẩm trái cây' });
        }

        console.log('Fruit deleted successfully:', fruit.name);

        res.status(200).json({
            message: 'Xóa sản phẩm trái cây thành công',
            fruit
        });
    } catch (error) {
        console.error('Delete fruit error:', error.message);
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

        const fruit = await Fruit.findByIdAndUpdate(
            id,
            {
                stock,
                status: stock === 0 ? 'out_of_stock' : 'active',
                updatedBy: req.user.userId
            },
            { new: true, runValidators: true }
        );

        if (!fruit) {
            return res.status(404).json({ message: 'Không tìm thấy sản phẩm trái cây' });
        }

        console.log('Stock updated for fruit:', fruit.name, 'New stock:', stock);

        res.status(200).json({
            message: 'Cập nhật kho thành công',
            fruit
        });
    } catch (error) {
        console.error('Update stock error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Lấy danh sách categories
const getCategories = async (req, res) => {
    try {
        const categories = await Fruit.distinct('category');
        res.status(200).json({ categories });
    } catch (error) {
        console.error('Get categories error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

module.exports = {
    getAllFruits,
    getFruitById,
    createFruit,
    updateFruit,
    deleteFruit,
    updateStock,
    getCategories
};
