const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema({
    productId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        refPath: 'productModel'
    },
    productModel: {
        type: String,
        required: true,
        enum: ['Fruit', 'Cake', 'Juice', 'FreshFlower']
    },
    quantity: {
        type: Number,
        required: true,
        min: 1
    },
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
    unit: {
        type: String,
        required: true,
        enum: ['Kg', 'Quả', 'Gói', 'Hộp', 'Túi']
    },
    productName: {
        type: String,
        default: 'Không có tên'
    },
    productImage: {
        type: String,
        default: '/images/default-fruit.jpg'
    },
    addedAt: {
        type: Date,
        default: Date.now
    }
});

const cartSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    items: [cartItemSchema],
    totalItems: {
        type: Number,
        default: 0
    },
    subtotal: {
        type: Number,
        default: 0
    },
    totalDiscount: {
        type: Number,
        default: 0
    },
    total: {
        type: Number,
        default: 0
    },
    appliedVoucher: {
        voucherId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Voucher'
        },
        discountAmount: {
            type: Number,
            default: 0
        }
    },
    lastUpdated: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Middleware để tự động cập nhật totals
cartSchema.pre('save', function (next) {
    this.totalItems = this.items.reduce((sum, item) => sum + item.quantity, 0);
    this.subtotal = this.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    this.totalDiscount = this.items.reduce((sum, item) => {
        if (item.originalPrice && item.originalPrice > item.price) {
            return sum + ((item.originalPrice - item.price) * item.quantity);
        }
        return sum;
    }, 0);

    // Áp dụng voucher discount nếu có
    if (this.appliedVoucher && this.appliedVoucher.discountAmount) {
        this.total = Math.max(0, this.subtotal - this.appliedVoucher.discountAmount);
    } else {
        this.total = this.subtotal;
    }

    this.lastUpdated = new Date();
    next();
});

module.exports = mongoose.model('Cart', cartSchema);
