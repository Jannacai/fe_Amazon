const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const User = require('../models/users.models');

// Lấy danh sách địa chỉ giao hàng của user
router.get('/shipping-addresses', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId || req.user.id || req.user._id;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Người dùng không tồn tại'
            });
        }

        res.json({
            success: true,
            addresses: user.shippingAddresses || []
        });
    } catch (error) {
        console.error('Error getting shipping addresses:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi lấy danh sách địa chỉ giao hàng',
            error: error.message
        });
    }
});

// Thêm địa chỉ giao hàng mới
router.post('/shipping-addresses', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId || req.user.id || req.user._id;
        const {
            fullName,
            phone,
            address,
            city,
            district,
            ward,
            note,
            isDefault
        } = req.body;

        // Validate required fields
        if (!fullName || !phone || !address || !city || !district || !ward) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng điền đầy đủ thông tin bắt buộc'
            });
        }

        // Validate số điện thoại
        const phoneRegex = /^[0-9]{10,11}$/;
        if (!phoneRegex.test(phone)) {
            return res.status(400).json({
                success: false,
                message: 'Số điện thoại không hợp lệ (phải có 10-11 chữ số)'
            });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Người dùng không tồn tại'
            });
        }

        // Nếu đặt làm mặc định, bỏ mặc định của các địa chỉ khác
        if (isDefault) {
            if (user.shippingAddresses) {
                user.shippingAddresses.forEach(addr => {
                    addr.isDefault = false;
                });
            }
        }

        const newAddress = {
            fullName,
            phone,
            address,
            city,
            district,
            ward,
            note: note || '',
            isDefault: isDefault || false,
            createdAt: new Date()
        };

        if (!user.shippingAddresses) {
            user.shippingAddresses = [];
        }

        // Nếu đây là địa chỉ đầu tiên, tự động đặt làm mặc định
        if (user.shippingAddresses.length === 0) {
            newAddress.isDefault = true;
        }

        user.shippingAddresses.push(newAddress);
        await user.save();

        res.json({
            success: true,
            message: 'Thêm địa chỉ giao hàng thành công',
            address: newAddress
        });
    } catch (error) {
        console.error('Error adding shipping address:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi thêm địa chỉ giao hàng',
            error: error.message
        });
    }
});

// Cập nhật địa chỉ giao hàng
router.put('/shipping-addresses/:addressId', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId || req.user.id || req.user._id;
        const { addressId } = req.params;
        const {
            fullName,
            phone,
            address,
            city,
            district,
            ward,
            note,
            isDefault
        } = req.body;

        // Validate required fields
        if (!fullName || !phone || !address || !city || !district || !ward) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng điền đầy đủ thông tin bắt buộc'
            });
        }

        // Validate số điện thoại
        const phoneRegex = /^[0-9]{10,11}$/;
        if (!phoneRegex.test(phone)) {
            return res.status(400).json({
                success: false,
                message: 'Số điện thoại không hợp lệ (phải có 10-11 chữ số)'
            });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Người dùng không tồn tại'
            });
        }

        const addressIndex = user.shippingAddresses.findIndex(
            addr => addr._id.toString() === addressId
        );

        if (addressIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Địa chỉ giao hàng không tồn tại'
            });
        }

        // Nếu đặt làm mặc định, bỏ mặc định của các địa chỉ khác
        if (isDefault) {
            user.shippingAddresses.forEach(addr => {
                addr.isDefault = false;
            });
        }

        // Cập nhật địa chỉ
        user.shippingAddresses[addressIndex] = {
            ...user.shippingAddresses[addressIndex],
            fullName,
            phone,
            address,
            city,
            district,
            ward,
            note: note || '',
            isDefault: isDefault || false,
            updatedAt: new Date()
        };

        await user.save();

        res.json({
            success: true,
            message: 'Cập nhật địa chỉ giao hàng thành công',
            address: user.shippingAddresses[addressIndex]
        });
    } catch (error) {
        console.error('Error updating shipping address:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi cập nhật địa chỉ giao hàng',
            error: error.message
        });
    }
});

// Xóa địa chỉ giao hàng
router.delete('/shipping-addresses/:addressId', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId || req.user.id || req.user._id;
        const { addressId } = req.params;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Người dùng không tồn tại'
            });
        }

        const addressIndex = user.shippingAddresses.findIndex(
            addr => addr._id.toString() === addressId
        );

        if (addressIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Địa chỉ giao hàng không tồn tại'
            });
        }

        const deletedAddress = user.shippingAddresses[addressIndex];
        const wasDefault = deletedAddress.isDefault;

        // Xóa địa chỉ
        user.shippingAddresses.splice(addressIndex, 1);

        // Nếu xóa địa chỉ mặc định và còn địa chỉ khác, đặt địa chỉ đầu tiên làm mặc định
        if (wasDefault && user.shippingAddresses.length > 0) {
            user.shippingAddresses[0].isDefault = true;
        }

        await user.save();

        res.json({
            success: true,
            message: 'Xóa địa chỉ giao hàng thành công'
        });
    } catch (error) {
        console.error('Error deleting shipping address:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi xóa địa chỉ giao hàng',
            error: error.message
        });
    }
});

// Đặt địa chỉ làm mặc định
router.patch('/shipping-addresses/:addressId/default', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId || req.user.id || req.user._id;
        const { addressId } = req.params;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Người dùng không tồn tại'
            });
        }

        const addressIndex = user.shippingAddresses.findIndex(
            addr => addr._id.toString() === addressId
        );

        if (addressIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Địa chỉ giao hàng không tồn tại'
            });
        }

        // Bỏ mặc định của tất cả địa chỉ
        user.shippingAddresses.forEach(addr => {
            addr.isDefault = false;
        });

        // Đặt địa chỉ được chọn làm mặc định
        user.shippingAddresses[addressIndex].isDefault = true;
        await user.save();

        res.json({
            success: true,
            message: 'Đã đặt địa chỉ làm mặc định'
        });
    } catch (error) {
        console.error('Error setting default address:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi đặt địa chỉ làm mặc định',
            error: error.message
        });
    }
});

module.exports = router;
