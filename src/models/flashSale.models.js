const mongoose = require('mongoose');

const flashSaleSchema = new mongoose.Schema({
    // Thông tin cơ bản
    title: {
        type: String,
        required: true,
        trim: true
    },

    // Sản phẩm flash sale
    product: {
        type: mongoose.Schema.Types.ObjectId,
        refPath: 'productModel',
        required: true
    },

    // Model của sản phẩm (để biết sản phẩm thuộc loại nào)
    productModel: {
        type: String,
        required: true,
        enum: ['FreshFlower', 'Cake', 'Fruit', 'Juice']
    },

    // Giá flash sale
    flashSalePrice: {
        type: Number,
        required: true,
        min: 0
    },

    // Phần trăm giảm giá
    discountPercentage: {
        type: Number,
        required: true,
        min: 0,
        max: 100
    },

    // Số lượng flash sale
    flashSaleQuantity: {
        type: Number,
        required: true,
        min: 1
    },

    // Số lượng đã bán
    soldQuantity: {
        type: Number,
        default: 0,
        min: 0
    },

    // Thời gian bắt đầu và kết thúc
    startTime: {
        type: Date,
        required: true
    },

    endTime: {
        type: Date,
        required: true
    },

    // Trạng thái
    status: {
        type: String,
        enum: ['active', 'inactive', 'expired', 'scheduled'],
        default: 'scheduled'
    },

    // Sắp xếp
    order: {
        type: Number,
        default: 0
    },

    // Người tạo và cập nhật
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },

    // Thời gian tạo và cập nhật
    createdAt: {
        type: Date,
        default: Date.now
    },

    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Index để tối ưu query
flashSaleSchema.index({ status: 1, startTime: 1, endTime: 1 });
flashSaleSchema.index({ product: 1 });
flashSaleSchema.index({ order: 1 });

// Middleware để tự động cập nhật trạng thái
flashSaleSchema.pre('save', function (next) {
    const now = new Date();

    if (this.startTime <= now && this.endTime > now) {
        this.status = 'active';
    } else if (this.endTime <= now) {
        this.status = 'expired';
    } else if (this.startTime > now) {
        this.status = 'scheduled';
    }

    this.updatedAt = now;
    next();
});

// Method để kiểm tra flash sale có đang hoạt động không
flashSaleSchema.methods.isActive = function () {
    const now = new Date();
    return this.status === 'active' &&
        this.startTime <= now &&
        this.endTime > now &&
        this.soldQuantity < this.flashSaleQuantity;
};

// Method để tính thời gian còn lại
flashSaleSchema.methods.getTimeRemaining = function () {
    const now = new Date();
    if (this.endTime <= now) return 0;
    return this.endTime - now;
};

// Method để tăng số lượng đã bán
flashSaleSchema.methods.incrementSold = function (quantity = 1) {
    if (this.soldQuantity + quantity <= this.flashSaleQuantity) {
        this.soldQuantity += quantity;
        return true;
    }
    return false;
};

module.exports = mongoose.model('FlashSale', flashSaleSchema);















