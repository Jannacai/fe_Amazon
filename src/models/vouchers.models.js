const mongoose = require('mongoose');

const voucherSchema = new mongoose.Schema({
    // Thông tin cơ bản
    code: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        uppercase: true,
        maxlength: 20
    },
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },
    description: {
        type: String,
        trim: true,
        maxlength: 500
    },

    // Loại giảm giá
    discountType: {
        type: String,
        required: true,
        enum: ['percentage', 'fixed_amount'],
        default: 'percentage'
    },
    discountValue: {
        type: Number,
        required: true,
        min: 0
    },

    // Điều kiện áp dụng
    minimumOrderAmount: {
        type: Number,
        min: 0,
        default: 0
    },
    maximumDiscountAmount: {
        type: Number,
        min: 0
    },

    // Áp dụng cho sản phẩm
    applicableProducts: {
        type: String,
        enum: ['all', 'specific_categories', 'specific_products'],
        default: 'all'
    },
    productCategories: [{
        type: String,
        enum: ['fresh_flowers', 'cakes', 'fruits', 'juices']
    }],
    specificProducts: [{
        type: mongoose.Schema.Types.ObjectId,
        refPath: 'productModel'
    }],
    productModel: {
        type: String,
        enum: ['FreshFlower', 'Cake', 'Fruit', 'Juice']
    },

    // Thời gian hiệu lực
    startDate: {
        type: Date,
        required: true
    },
    endDate: {
        type: Date,
        required: true
    },

    // Giới hạn sử dụng
    usageLimit: {
        type: Number,
        min: 1,
        default: 1
    },
    usedCount: {
        type: Number,
        min: 0,
        default: 0
    },
    perUserLimit: {
        type: Number,
        min: 1,
        default: 1
    },

    // Trạng thái
    status: {
        type: String,
        enum: ['active', 'inactive', 'expired'],
        default: 'active'
    },
    isPublic: {
        type: Boolean,
        default: true
    },

    // Thông tin người tạo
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
voucherSchema.index({ code: 1 });
voucherSchema.index({ status: 1, startDate: 1, endDate: 1 });
voucherSchema.index({ applicableProducts: 1, productCategories: 1 });

// Middleware để kiểm tra voucher có còn hiệu lực không
voucherSchema.pre('save', function (next) {
    const now = new Date();
    if (this.endDate < now) {
        this.status = 'expired';
    }
    next();
});

// Method để kiểm tra voucher có thể sử dụng không
voucherSchema.methods.isValid = function () {
    const now = new Date();
    return (
        this.status === 'active' &&
        this.startDate <= now &&
        this.endDate >= now &&
        this.usedCount < this.usageLimit
    );
};

// Method để tính toán giá giảm
voucherSchema.methods.calculateDiscount = function (orderAmount) {
    if (orderAmount < this.minimumOrderAmount) {
        return 0;
    }

    let discount = 0;
    if (this.discountType === 'percentage') {
        discount = (orderAmount * this.discountValue) / 100;
    } else {
        discount = this.discountValue;
    }

    if (this.maximumDiscountAmount && discount > this.maximumDiscountAmount) {
        discount = this.maximumDiscountAmount;
    }

    return Math.min(discount, orderAmount);
};

module.exports = mongoose.model('Voucher', voucherSchema);
