const mongoose = require('mongoose');

const cakeSchema = new mongoose.Schema({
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
        enum: ['Bánh kem', 'Bánh ngọt', 'Bánh mì', 'Bánh quy', 'Bánh trái cây', 'Bánh đặc biệt'],
        default: 'Bánh ngọt'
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
        enum: ['Cái', 'Kg', 'Gói', 'Hộp', 'Phần'],
        default: 'Cái'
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

    // Đặc điểm bánh
    cakeType: {
        type: String,
        required: true,
        enum: ['Bánh tươi', 'Bánh đông lạnh', 'Bánh khô'],
        default: 'Bánh tươi'
    },
    flavor: {
        type: String,
        required: true,
        trim: true
    },
    size: {
        type: String,
        enum: ['Nhỏ', 'Vừa', 'Lớn', 'Rất lớn'],
        default: 'Vừa'
    },
    weight: {
        type: Number, // Trọng lượng tính bằng gram
        min: 0
    },

    // Thông tin thành phần và dị ứng
    ingredients: [{
        type: String,
        trim: true
    }],
    allergens: [{
        type: String,
        enum: ['Sữa', 'Trứng', 'Đậu phộng', 'Hạt cây', 'Đậu nành', 'Lúa mì', 'Cá', 'Động vật có vỏ'],
        default: []
    }],

    // Thông tin bảo quản
    shelfLife: {
        type: Number, // Số ngày bảo quản được
        min: 1,
        default: 3
    },
    storageConditions: {
        type: String,
        default: 'Bảo quản trong tủ lạnh'
    },

    // Mô tả và thông tin bổ sung
    description: {
        type: String,
        trim: true,
        maxlength: 1000
    },
    servingInstructions: {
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
cakeSchema.index({ name: 'text', category: 1, status: 1 });
cakeSchema.index({ price: 1 });
cakeSchema.index({ stock: 1 });

module.exports = mongoose.model('Cake', cakeSchema);
