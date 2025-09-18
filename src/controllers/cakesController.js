const Cake = require('../models/cakes.models');
const { uploadMultipleImages, deleteImage } = require('../config/cloudinary');
const fs = require('fs');
const path = require('path');

// Lấy danh sách tất cả bánh ngọt
const getAllCakes = async (req, res) => {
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
        const cakes = await Cake.find(filter)
            .sort(sort)
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .populate('createdBy', 'fullName email')
            .populate('updatedBy', 'fullName email');

        // Đếm tổng số documents
        const total = await Cake.countDocuments(filter);

        res.status(200).json({
            cakes,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            total
        });
    } catch (error) {
        console.error('Get all cakes error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Lấy thông tin một bánh ngọt theo ID
const getCakeById = async (req, res) => {
    try {
        const { id } = req.params;

        const cake = await Cake.findById(id)
            .populate('createdBy', 'fullName email')
            .populate('updatedBy', 'fullName email');

        if (!cake) {
            return res.status(404).json({ message: 'Không tìm thấy sản phẩm bánh ngọt' });
        }

        res.status(200).json({ cake });
    } catch (error) {
        console.error('Get cake by ID error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Tạo mới bánh ngọt
const createCake = async (req, res) => {
    try {
        let cakeData = { ...req.body };

        // Xử lý dữ liệu từ FormData
        if (req.body.data) {
            try {
                cakeData = JSON.parse(req.body.data);
                console.log('📋 Dữ liệu bánh ngọt đã parse:', cakeData);
            } catch (parseError) {
                console.error('❌ Lỗi parse JSON:', parseError);
                return res.status(400).json({
                    success: false,
                    message: 'Dữ liệu sản phẩm không hợp lệ'
                });
            }
        } else {
            console.log('📋 Dữ liệu bánh ngọt từ req.body:', req.body);
        }

        // Xử lý upload ảnh nếu có
        if (req.files && req.files.length > 0) {
            try {
                console.log('🔄 Bắt đầu upload ảnh bánh ngọt lên Cloudinary...');
                const uploadedImages = await uploadMultipleImages(req.files, 'amazon_cakes');

                // Thêm thông tin ảnh vào dữ liệu sản phẩm
                cakeData.images = uploadedImages.map((img, index) => ({
                    ...img,
                    alt: req.files[index].originalname,
                    isPrimary: index === 0 // Ảnh đầu tiên làm primary
                }));

                console.log(`✅ Upload thành công ${uploadedImages.length} ảnh bánh ngọt`);

                // Xóa file tạm sau khi upload
                req.files.forEach(file => {
                    if (fs.existsSync(file.path)) {
                        fs.unlinkSync(file.path);
                    }
                });
            } catch (uploadError) {
                console.error('❌ Lỗi upload ảnh bánh ngọt:', uploadError);
                return res.status(500).json({
                    success: false,
                    message: `Lỗi upload ảnh: ${uploadError.message}`
                });
            }
        }

        // Thêm thông tin người tạo
        cakeData.createdBy = req.user.userId;

        // Log dữ liệu cuối cùng trước khi save
        console.log('🎯 Dữ liệu bánh ngọt cuối cùng trước khi save:', cakeData);

        // Kiểm tra xem có ít nhất một hình ảnh primary không
        if (cakeData.images && cakeData.images.length > 0) {
            const hasPrimary = cakeData.images.some(img => img.isPrimary);
            if (!hasPrimary) {
                cakeData.images[0].isPrimary = true;
            }
        }

        const cake = new Cake(cakeData);
        await cake.save();

        console.log('Cake created successfully:', cake.name);

        res.status(201).json({
            success: true,
            message: 'Tạo sản phẩm bánh ngọt thành công',
            data: { cake }
        });
    } catch (error) {
        console.error('Create cake error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Cập nhật bánh ngọt
const updateCake = async (req, res) => {
    try {
        const { id } = req.params;
        let updateData = { ...req.body };

        // Xử lý dữ liệu từ FormData
        if (req.body.data) {
            try {
                updateData = JSON.parse(req.body.data);
                console.log('📋 Dữ liệu cập nhật bánh ngọt đã parse:', updateData);
            } catch (parseError) {
                console.error('❌ Lỗi parse JSON:', parseError);
                return res.status(400).json({
                    success: false,
                    message: 'Dữ liệu cập nhật không hợp lệ'
                });
            }
        }

        // Lấy ảnh cũ từ database trước khi update
        const existingProduct = await Cake.findById(id);
        if (!existingProduct) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy sản phẩm bánh ngọt'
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
                const uploadedImages = await uploadMultipleImages(req.files, 'amazon_cakes');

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
        console.log('🎯 Dữ liệu cập nhật bánh ngọt cuối cùng:', updateData);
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

        const cake = await Cake.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        ).populate('createdBy', 'fullName email')
            .populate('updatedBy', 'fullName email');

        if (!cake) {
            return res.status(404).json({ message: 'Không tìm thấy sản phẩm bánh ngọt' });
        }

        console.log('Cake updated successfully:', cake.name);

        res.status(200).json({
            success: true,
            message: 'Cập nhật sản phẩm bánh ngọt thành công',
            data: { cake }
        });
    } catch (error) {
        console.error('Update cake error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Xóa bánh ngọt
const deleteCake = async (req, res) => {
    try {
        const { id } = req.params;

        const cake = await Cake.findByIdAndDelete(id);

        if (!cake) {
            return res.status(404).json({ message: 'Không tìm thấy sản phẩm bánh ngọt' });
        }

        console.log('Cake deleted successfully:', cake.name);

        res.status(200).json({
            message: 'Xóa sản phẩm bánh ngọt thành công',
            cake
        });
    } catch (error) {
        console.error('Delete cake error:', error.message);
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

        const cake = await Cake.findByIdAndUpdate(
            id,
            {
                stock,
                status: stock === 0 ? 'out_of_stock' : 'active',
                updatedBy: req.user.userId
            },
            { new: true, runValidators: true }
        );

        if (!cake) {
            return res.status(404).json({ message: 'Không tìm thấy sản phẩm bánh ngọt' });
        }

        console.log('Stock updated for cake:', cake.name, 'New stock:', stock);

        res.status(200).json({
            message: 'Cập nhật kho thành công',
            cake
        });
    } catch (error) {
        console.error('Update stock error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Lấy danh sách categories
const getCategories = async (req, res) => {
    try {
        const categories = await Cake.distinct('category');
        res.status(200).json({ categories });
    } catch (error) {
        console.error('Get categories error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

module.exports = {
    getAllCakes,
    getCakeById,
    createCake,
    updateCake,
    deleteCake,
    updateStock,
    getCategories
};
