const mongoose = require('mongoose');

const fruitSchema = new mongoose.Schema({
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
        enum: ['Trái cây nhiệt đới', 'Trái cây có múi', 'Trái cây mọng nước', 'Trái cây khô', 'Trái cây nhập khẩu', 'Trái cây địa phương'],
        default: 'Trái cây địa phương'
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
        enum: ['Kg', 'Quả', 'Gói', 'Hộp', 'Túi'],
        default: 'Kg'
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

    // Đặc điểm trái cây
    fruitType: {
        type: String,
        required: true,
        enum: ['Tươi', 'Đông lạnh', 'Sấy khô', 'Đóng hộp'],
        default: 'Tươi'
    },
    ripeness: {
        type: String,
        required: true,
        enum: ['Chưa chín', 'Vừa chín', 'Chín', 'Rất chín'],
        default: 'Vừa chín'
    },
    origin: {
        type: String,
        required: true,
        trim: true,
        default: 'Việt Nam'
    },
    season: {
        type: String,
        enum: ['Mùa xuân', 'Mùa hè', 'Mùa thu', 'Mùa đông', 'Quanh năm'],
        default: 'Quanh năm'
    },

    // Thông tin dinh dưỡng
    nutritionalInfo: {
        calories: Number, // Calo/100g
        protein: Number, // Protein/100g
        carbs: Number, // Carbohydrate/100g
        fiber: Number, // Chất xơ/100g
        vitamins: [String], // Vitamin có trong trái cây
        minerals: [String] // Khoáng chất có trong trái cây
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
fruitSchema.index({ name: 'text', category: 1, status: 1 });
fruitSchema.index({ price: 1 });
fruitSchema.index({ stock: 1 });

module.exports = mongoose.model('Fruit', fruitSchema);
