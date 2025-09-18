const mongoose = require('mongoose');

const juiceSchema = new mongoose.Schema({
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
        enum: ['Nước ép trái cây', 'Nước ép rau củ', 'Sinh tố', 'Nước ép hỗn hợp', 'Nước ép đặc biệt'],
        default: 'Nước ép trái cây'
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
        enum: ['Chai', 'Ly', 'Bình', 'Hộp', 'Gói'],
        default: 'Chai'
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

    // Đặc điểm nước ép
    juiceType: {
        type: String,
        required: true,
        enum: ['Tươi', 'Đóng chai', 'Đông lạnh', 'Bột pha'],
        default: 'Tươi'
    },
    flavor: {
        type: String,
        required: true,
        trim: true
    },
    volume: {
        type: Number, // Thể tích tính bằng ml
        required: true,
        min: 0
    },
    sugarContent: {
        type: String,
        enum: ['Không đường', 'Ít đường', 'Vừa phải', 'Nhiều đường'],
        default: 'Vừa phải'
    },

    // Thông tin thành phần
    ingredients: [{
        type: String,
        trim: true
    }],
    additives: [{
        type: String,
        trim: true
    }],

    // Thông tin dinh dưỡng
    nutritionalInfo: {
        calories: Number, // Calo/100ml
        protein: Number, // Protein/100ml
        carbs: Number, // Carbohydrate/100ml
        fiber: Number, // Chất xơ/100ml
        vitamins: [String], // Vitamin có trong nước ép
        minerals: [String] // Khoáng chất có trong nước ép
    },

    // Thông tin bảo quản
    shelfLife: {
        type: Number, // Số ngày bảo quản được
        min: 1,
        default: 7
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
    taste: {
        type: String,
        trim: true,
        maxlength: 200
    },
    servingTemperature: {
        type: String,
        enum: ['Lạnh', 'Mát', 'Nhiệt độ phòng', 'Nóng'],
        default: 'Lạnh'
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
juiceSchema.index({ name: 'text', category: 1, status: 1 });
juiceSchema.index({ price: 1 });
juiceSchema.index({ stock: 1 });

module.exports = mongoose.model('Juice', juiceSchema);
