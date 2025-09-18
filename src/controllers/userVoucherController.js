const UserVoucher = require('../models/userVouchers.models');
const Voucher = require('../models/vouchers.models');
const User = require('../models/users.models');

// Thu thập voucher
const collectVoucher = async (req, res) => {
    try {
        const { voucherCode } = req.body;
        const userId = req.user.userId || req.user.id || req.user._id;

        console.log('🔍 Thu thập voucher:', { voucherCode, userId });

        if (!voucherCode) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp mã voucher'
            });
        }

        if (!userId) {
            return res.status(400).json({
                success: false,
                message: 'Không tìm thấy thông tin user'
            });
        }

        // Kiểm tra voucher có tồn tại và còn hoạt động không
        const voucher = await Voucher.findOne({
            code: voucherCode,
            status: 'active',
            startDate: { $lte: new Date() },
            endDate: { $gte: new Date() }
        });

        console.log('🔍 Tìm voucher:', voucher ? 'Tìm thấy' : 'Không tìm thấy');

        if (!voucher) {
            return res.status(400).json({
                success: false,
                message: 'Voucher không tồn tại hoặc đã hết hạn'
            });
        }

        // Kiểm tra user đã thu thập voucher này chưa
        const existingUserVoucher = await UserVoucher.findOne({
            userId,
            voucherId: voucher._id
        });

        console.log('🔍 Kiểm tra user đã thu thập:', existingUserVoucher ? 'Đã thu thập' : 'Chưa thu thập');

        if (existingUserVoucher) {
            return res.status(400).json({
                success: false,
                message: 'Bạn đã thu thập voucher này rồi'
            });
        }

        // Kiểm tra voucher còn lượt sử dụng không
        if (voucher.usageLimit && voucher.usedCount >= voucher.usageLimit) {
            return res.status(400).json({
                success: false,
                message: 'Voucher đã hết lượt sử dụng'
            });
        }

        // Tạo user voucher mới
        const userVoucher = new UserVoucher({
            userId,
            voucherId: voucher._id,
            voucherCode: voucher.code,
            expiresAt: voucher.endDate
        });

        await userVoucher.save();

        console.log('✅ Thu thập voucher thành công:', userVoucher._id);

        res.json({
            success: true,
            message: 'Thu thập voucher thành công!',
            userVoucher: {
                _id: userVoucher._id,
                voucherCode: userVoucher.voucherCode,
                collectedAt: userVoucher.collectedAt,
                expiresAt: userVoucher.expiresAt
            }
        });

    } catch (error) {
        console.error('❌ Collect voucher error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Lấy danh sách voucher của user
const getUserVouchers = async (req, res) => {
    try {
        const userId = req.user.userId || req.user.id || req.user._id;

        const userVouchers = await UserVoucher.find({
            userId,
            isUsed: false,
            expiresAt: { $gte: new Date() }
        }).populate('voucherId');

        console.log('🔍 Raw user vouchers:', userVouchers.map(uv => ({
            _id: uv._id,
            voucherId: uv.voucherId?._id || 'null',
            hasVoucher: !!uv.voucherId
        })));

        // Format dữ liệu
        const formattedVouchers = userVouchers
            .filter(uv => uv.voucherId) // Lọc bỏ những voucher có voucherId null
            .map(uv => {
                const voucher = uv.voucherId;

                // Kiểm tra voucher có tồn tại không
                if (!voucher) {
                    console.log('⚠️ UserVoucher có voucherId null:', uv._id);
                    return null;
                }

                return {
                    _id: uv._id,
                    voucherId: voucher._id,
                    code: voucher.code,
                    title: voucher.name,
                    description: voucher.description,
                    discount: voucher.discountValue,
                    minOrder: voucher.minimumOrderAmount || 0,
                    maxDiscount: voucher.maximumDiscountAmount || 0,
                    expiryDate: voucher.endDate,
                    type: voucher.discountType === 'percentage' ? 'percentage' :
                        voucher.discountType === 'fixed_amount' ? 'fixed' : 'shipping',
                    isActive: voucher.status === 'active',
                    collectedAt: uv.collectedAt,
                    expiresAt: uv.expiresAt
                };
            })
            .filter(Boolean); // Lọc bỏ những item null

        res.json({
            success: true,
            vouchers: formattedVouchers
        });

    } catch (error) {
        console.error('❌ Get user vouchers error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi lấy danh sách voucher',
            error: error.message
        });
    }
};

// Sử dụng voucher (đánh dấu đã dùng)
const useVoucher = async (req, res) => {
    try {
        const { userVoucherId } = req.params;
        const userId = req.user.userId || req.user.id || req.user._id;

        const userVoucher = await UserVoucher.findOne({
            _id: userVoucherId,
            userId,
            isUsed: false
        });

        if (!userVoucher) {
            return res.status(400).json({
                success: false,
                message: 'Voucher không tồn tại hoặc đã được sử dụng'
            });
        }

        // Kiểm tra voucher còn hạn không
        if (userVoucher.expiresAt < new Date()) {
            return res.status(400).json({
                success: false,
                message: 'Voucher đã hết hạn'
            });
        }

        // Đánh dấu đã sử dụng
        userVoucher.isUsed = true;
        userVoucher.usedAt = new Date();
        await userVoucher.save();

        res.json({
            success: true,
            message: 'Voucher đã được sử dụng'
        });

    } catch (error) {
        console.error('Use voucher error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Xóa voucher của user (nếu muốn bỏ voucher)
const removeUserVoucher = async (req, res) => {
    try {
        const { userVoucherId } = req.params;
        const userId = req.user.userId || req.user.id || req.user._id;

        const userVoucher = await UserVoucher.findOneAndDelete({
            _id: userVoucherId,
            userId,
            isUsed: false
        });

        if (!userVoucher) {
            return res.status(400).json({
                success: false,
                message: 'Voucher không tồn tại hoặc đã được sử dụng'
            });
        }

        res.json({
            success: true,
            message: 'Đã bỏ voucher'
        });

    } catch (error) {
        console.error('Remove user voucher error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

module.exports = {
    collectVoucher,
    getUserVouchers,
    useVoucher,
    removeUserVoucher
};
