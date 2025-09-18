const Voucher = require('../models/vouchers.models');

// Lấy danh sách tất cả voucher
const getAllVouchers = async (req, res) => {
    try {
        const { page = 1, limit = 20, status, search, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

        // Xây dựng filter
        const filter = {};
        if (status) filter.status = status;
        if (search) {
            filter.$or = [
                { code: { $regex: search, $options: 'i' } },
                { name: { $regex: search, $options: 'i' } }
            ];
        }

        // Xây dựng sort
        const sort = {};
        sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

        // Thực hiện query với pagination
        const vouchers = await Voucher.find(filter)
            .sort(sort)
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .populate('createdBy', 'fullName email')
            .populate('updatedBy', 'fullName email');

        // Đếm tổng số documents
        const total = await Voucher.countDocuments(filter);

        res.status(200).json({
            vouchers,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            total
        });
    } catch (error) {
        console.error('Get all vouchers error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Lấy danh sách voucher đang hoạt động (public - không cần đăng nhập)
const getAllActiveVouchers = async (req, res) => {
    try {
        const { limit = 10, sortBy = 'expiryDate', sortOrder = 'asc' } = req.query;

        // Chỉ lấy voucher đang hoạt động và chưa hết hạn
        const filter = {
            status: 'active',
            endDate: { $gte: new Date() } // Chỉ lấy voucher chưa hết hạn
        };

        // Xây dựng sort
        const sort = {};
        sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

        // Thực hiện query
        const vouchers = await Voucher.find(filter)
            .sort(sort)
            .limit(parseInt(limit))
            .select('code name description discountType discountValue minimumOrderAmount maximumDiscountAmount endDate status order')
            .lean(); // Sử dụng lean() để tăng performance

        res.status(200).json({
            vouchers,
            total: vouchers.length
        });
    } catch (error) {
        console.error('Get active vouchers error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Lấy thông tin một voucher theo ID
const getVoucherById = async (req, res) => {
    try {
        const { id } = req.params;

        const voucher = await Voucher.findById(id)
            .populate('createdBy', 'fullName email')
            .populate('updatedBy', 'fullName email');

        if (!voucher) {
            return res.status(404).json({ message: 'Không tìm thấy voucher' });
        }

        res.status(200).json({ voucher });
    } catch (error) {
        console.error('Get voucher by ID error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Lấy voucher theo code
const getVoucherByCode = async (req, res) => {
    try {
        const { code } = req.params;

        const voucher = await Voucher.findOne({ code: code.toUpperCase() });

        if (!voucher) {
            return res.status(404).json({ message: 'Không tìm thấy voucher' });
        }

        // Kiểm tra voucher có còn hiệu lực không
        if (!voucher.isValid()) {
            return res.status(400).json({ message: 'Voucher đã hết hạn hoặc không còn hiệu lực' });
        }

        res.status(200).json({ voucher });
    } catch (error) {
        console.error('Get voucher by code error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Tạo mới voucher
const createVoucher = async (req, res) => {
    try {
        const voucherData = {
            ...req.body,
            createdBy: req.user.userId
        };

        // Kiểm tra code voucher có bị trùng không
        const existingVoucher = await Voucher.findOne({ code: voucherData.code.toUpperCase() });
        if (existingVoucher) {
            return res.status(400).json({ message: 'Mã voucher đã tồn tại' });
        }

        // Chuyển code thành uppercase
        voucherData.code = voucherData.code.toUpperCase();

        const voucher = new Voucher(voucherData);
        await voucher.save();

        console.log('Voucher created successfully:', voucher.code);

        res.status(201).json({
            message: 'Tạo voucher thành công',
            voucher
        });
    } catch (error) {
        console.error('Create voucher error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Cập nhật voucher
const updateVoucher = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = {
            ...req.body,
            updatedBy: req.user.userId
        };

        // Nếu có cập nhật code, kiểm tra trùng lặp
        if (updateData.code) {
            const existingVoucher = await Voucher.findOne({
                code: updateData.code.toUpperCase(),
                _id: { $ne: id }
            });
            if (existingVoucher) {
                return res.status(400).json({ message: 'Mã voucher đã tồn tại' });
            }
            updateData.code = updateData.code.toUpperCase();
        }

        const voucher = await Voucher.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        ).populate('createdBy', 'fullName email')
            .populate('updatedBy', 'fullName email');

        if (!voucher) {
            return res.status(404).json({ message: 'Không tìm thấy voucher' });
        }

        console.log('Voucher updated successfully:', voucher.code);

        res.status(200).json({
            message: 'Cập nhật voucher thành công',
            voucher
        });
    } catch (error) {
        console.error('Update voucher error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Xóa voucher
const deleteVoucher = async (req, res) => {
    try {
        const { id } = req.params;

        // Validation ID
        if (!id || !id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({
                message: 'ID voucher không hợp lệ',
                error: 'Invalid voucher ID format'
            });
        }

        console.log('🗑️ Đang xóa voucher với ID:', id);

        const voucher = await Voucher.findByIdAndDelete(id);

        if (!voucher) {
            console.log('❌ Không tìm thấy voucher với ID:', id);
            return res.status(404).json({
                message: 'Không tìm thấy voucher',
                error: 'Voucher not found'
            });
        }

        console.log('✅ Xóa voucher thành công:', voucher.code);

        res.status(200).json({
            success: true,
            message: 'Xóa voucher thành công',
            voucher: {
                id: voucher._id,
                code: voucher.code,
                name: voucher.name
            }
        });
    } catch (error) {
        console.error('❌ Lỗi xóa voucher:', error.message);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi xóa voucher',
            error: error.message
        });
    }
};

// Cập nhật trạng thái voucher
const updateVoucherStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const voucher = await Voucher.findByIdAndUpdate(
            id,
            {
                status,
                updatedBy: req.user.userId
            },
            { new: true, runValidators: true }
        );

        if (!voucher) {
            return res.status(404).json({ message: 'Không tìm thấy voucher' });
        }

        console.log('Voucher status updated:', voucher.code, 'New status:', status);

        res.status(200).json({
            message: 'Cập nhật trạng thái voucher thành công',
            voucher
        });
    } catch (error) {
        console.error('Update voucher status error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Validate voucher (kiểm tra voucher có thể sử dụng không)
const validateVoucher = async (req, res) => {
    try {
        const { code, orderAmount, productCategories } = req.body;

        const voucher = await Voucher.findOne({ code: code.toUpperCase() });

        if (!voucher) {
            return res.status(404).json({ message: 'Không tìm thấy voucher' });
        }

        // Kiểm tra voucher có còn hiệu lực không
        if (!voucher.isValid()) {
            return res.status(400).json({
                message: 'Voucher đã hết hạn hoặc không còn hiệu lực',
                isValid: false
            });
        }

        // Kiểm tra điều kiện áp dụng
        if (orderAmount < voucher.minimumOrderAmount) {
            return res.status(400).json({
                message: `Đơn hàng phải có giá trị tối thiểu ${voucher.minimumOrderAmount.toLocaleString('vi-VN')} VNĐ`,
                isValid: false,
                minimumOrderAmount: voucher.minimumOrderAmount
            });
        }

        // Kiểm tra áp dụng cho loại sản phẩm
        if (voucher.applicableProducts === 'specific_categories' && productCategories) {
            const hasValidCategory = productCategories.some(category =>
                voucher.productCategories.includes(category)
            );
            if (!hasValidCategory) {
                return res.status(400).json({
                    message: 'Voucher không áp dụng cho loại sản phẩm này',
                    isValid: false
                });
            }
        }

        // Tính toán giá giảm
        const discountAmount = voucher.calculateDiscount(orderAmount);

        res.status(200).json({
            message: 'Voucher hợp lệ',
            isValid: true,
            voucher: {
                id: voucher._id,
                code: voucher.code,
                name: voucher.name,
                discountType: voucher.discountType,
                discountValue: voucher.discountValue,
                discountAmount,
                maximumDiscountAmount: voucher.maximumDiscountAmount
            }
        });
    } catch (error) {
        console.error('Validate voucher error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

module.exports = {
    getAllVouchers,
    getAllActiveVouchers,
    getVoucherById,
    getVoucherByCode,
    createVoucher,
    updateVoucher,
    deleteVoucher,
    updateVoucherStatus,
    validateVoucher
};
