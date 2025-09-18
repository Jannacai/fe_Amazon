const mongoose = require('mongoose');

const freshFlowerSchema = new mongoose.Schema({
    // Thông tin cơ bản
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },
    category: {
        type: String,
        required: true,
        enum: ['Hoa hồng', 'Hoa cúc', 'Hoa lan', 'Hoa hướng dương', 'Hoa tulip', 'Hoa cẩm chướng', 'Hoa khác'],
        default: 'Hoa khác'
    },
    subCategory: {
        type: String,
        trim: true,
        maxlength: 50
    },

    // Hình ảnh
    images: [{
        url: {
            type: String,
            required: true
        },
        alt: {
            type: String,
            default: ''
        },
        isPrimary: {
            type: Boolean,
            default: false
        }
    }],

    // Thông tin kho
    stock: {
        type: Number,
        required: true,
        min: 0,
        default: 0
    },
    unit: {
        type: String,
        required: true,
        enum: ['Bó', 'Cành', 'Chậu', 'Giỏ', 'Lọ'],
        default: 'Bó'
    },

    // Giá cả
    price: {
        type: Number,
        required: true,
        min: 0
    },
    originalPrice: {
        type: Number,
        min: 0
    },
    discountPercentage: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
    },

    // Đặc điểm hoa tươi
    flowerType: {
        type: String,
        required: true,
        enum: ['Hoa tươi', 'Hoa khô', 'Hoa giả'],
        default: 'Hoa tươi'
    },
    color: {
        type: String,
        required: true,
        trim: true
    },
    size: {
        type: String,
        enum: ['Nhỏ', 'Vừa', 'Lớn', 'Rất lớn'],
        default: 'Vừa'
    },
    freshness: {
        type: String,
        enum: ['Mới hái', 'Tươi', 'Bình thường'],
        default: 'Tươi'
    },

    // Thông tin bảo quản
    shelfLife: {
        type: Number, // Số ngày bảo quản được
        min: 1,
        default: 7
    },
    storageConditions: {
        type: String,
        default: 'Bảo quản nơi khô ráo, thoáng mát'
    },

    // Mô tả và thông tin bổ sung
    description: {
        type: String,
        trim: true,
        maxlength: 1000
    },
    careInstructions: {
        type: String,
        trim: true,
        maxlength: 500
    },

    // Trạng thái và quản lý
    status: {
        type: String,
        enum: ['active', 'inactive', 'out_of_stock'],
        default: 'active'
    },
    isFeatured: {
        type: Boolean,
        default: false
    },

    // Thông tin người tạo/cập nhật
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, {
    timestamps: true
});

// Index để tìm kiếm nhanh
freshFlowerSchema.index({ name: 'text', category: 1, status: 1 });
freshFlowerSchema.index({ price: 1 });
freshFlowerSchema.index({ stock: 1 });

module.exports = mongoose.model('FreshFlower', freshFlowerSchema);
