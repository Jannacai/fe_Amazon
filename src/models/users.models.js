const mongoose = require('mongoose');

// Schema cho địa chỉ giao hàng
const shippingAddressSchema = new mongoose.Schema({
    fullName: {
        type: String,
        required: true,
        trim: true,
    },
    phone: {
        type: String,
        required: true,
        trim: true,
        validate: {
            validator: function (v) {
                // Validate số điện thoại Việt Nam (10-11 số)
                return /^[0-9]{10,11}$/.test(v);
            },
            message: 'Số điện thoại phải có 10-11 chữ số'
        }
    },
    address: {
        type: String,
        required: true,
        trim: true,
    },
    city: {
        type: String,
        required: true,
        default: 'Hồ Chí Minh',
    },
    district: {
        type: String,
        required: true,
        enum: [
            'Quận 1', 'Quận 2', 'Quận 3', 'Quận 4', 'Quận 5', 'Quận 6', 'Quận 7', 'Quận 8', 'Quận 9', 'Quận 10',
            'Quận 11', 'Quận 12', 'Quận Bình Tân', 'Quận Bình Thạnh', 'Quận Gò Vấp', 'Quận Phú Nhuận', 'Quận Tân Bình', 'Quận Tân Phú',
            'Huyện Bình Chánh', 'Huyện Cần Giờ', 'Huyện Củ Chi', 'Huyện Hóc Môn', 'Huyện Nhà Bè'
        ],
    },
    ward: {
        type: String,
        required: true,
        trim: true,
    },
    note: {
        type: String,
        trim: true,
        default: '',
    },
    isDefault: {
        type: Boolean,
        default: false,
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
    updatedAt: {
        type: Date,
        default: Date.now,
    },
});

const userSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
    },
    password: {
        type: String,
        required: true,
    },
    fullName: {
        type: String,
        required: true,
        trim: true,
    },
    phone: {
        type: String,
        required: true,
        trim: true,
    },
    address: {
        type: String,
        required: true,
        trim: true,
    },
    city: {
        type: String,
        required: true,
        default: 'Hồ Chí Minh',
    },
    district: {
        type: String,
        required: true,
        enum: [
            'Quận 1', 'Quận 2', 'Quận 3', 'Quận 4', 'Quận 5', 'Quận 6', 'Quận 7', 'Quận 8', 'Quận 9', 'Quận 10',
            'Quận 11', 'Quận 12', 'Quận Bình Tân', 'Quận Bình Thạnh', 'Quận Gò Vấp', 'Quận Phú Nhuận', 'Quận Tân Bình', 'Quận Tân Phú',
            'Huyện Bình Chánh', 'Huyện Cần Giờ', 'Huyện Củ Chi', 'Huyện Hóc Môn', 'Huyện Nhà Bè'
        ],
    },
    ward: {
        type: String,
        required: true,
        trim: true,
    },
    role: {
        type: String,
        enum: ['customer', 'employee', 'manager', 'admin'],
        default: 'customer',
    },
    customerLevel: {
        type: String,
        enum: ['bronze', 'silver', 'gold', 'platinum', 'diamond', null],
        default: null, // Null cho nhân viên/quản lý
    },
    points: {
        type: Number,
        default: 0, // Điểm tích lũy, dùng để xác định cấp độ khách hàng
    },
    refreshToken: {
        type: String,
        default: null, // Lưu refresh token
    },
    // Thêm mảng địa chỉ giao hàng
    shippingAddresses: [shippingAddressSchema],
    createdAt: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model('User', userSchema);