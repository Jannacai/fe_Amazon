const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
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
    productName: {
        type: String,
        required: true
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
    totalPrice: {
        type: Number,
        required: true,
        min: 0
    }
});

const orderSchema = new mongoose.Schema({
    orderNumber: {
        type: String,
        required: true,
        unique: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    items: [orderItemSchema],

    // Thông tin giao hàng
    shippingAddress: {
        fullName: {
            type: String,
            required: true
        },
        phone: {
            type: String,
            required: true
        },
        address: {
            type: String,
            required: true
        },
        city: {
            type: String,
            required: true
        },
        district: {
            type: String,
            required: true
        },
        ward: {
            type: String,
            required: true
        },
        note: String
    },

    // Thông tin thanh toán
    paymentMethod: {
        type: String,
        required: true,
        enum: ['cod', 'bank_transfer', 'momo', 'vnpay'],
        default: 'cod'
    },
    paymentStatus: {
        type: String,
        required: true,
        enum: ['pending', 'paid', 'failed', 'refunded'],
        default: 'pending'
    },

    // Thông tin đơn hàng
    orderStatus: {
        type: String,
        required: true,
        enum: ['pending', 'confirmed', 'processing', 'shipping', 'delivered', 'cancelled'],
        default: 'pending'
    },

    // Thông tin giá cả
    subtotal: {
        type: Number,
        required: true,
        min: 0
    },
    shippingFee: {
        type: Number,
        required: true,
        min: 0,
        default: 0
    },
    totalDiscount: {
        type: Number,
        required: true,
        min: 0,
        default: 0
    },
    voucherDiscount: {
        type: Number,
        required: true,
        min: 0,
        default: 0
    },
    total: {
        type: Number,
        required: true,
        min: 0
    },

    // Voucher áp dụng
    appliedVoucher: {
        voucherId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Voucher'
        },
        userVoucherId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'UserVoucher'
        },
        code: String,
        discountAmount: {
            type: Number,
            default: 0
        },
        discountType: {
            type: String,
            enum: ['percentage', 'fixed_amount', 'shipping'],
            required: false
        }
    },

    // Thông tin giao hàng
    estimatedDelivery: {
        type: Date
    },
    actualDelivery: {
        type: Date
    },

    // Thông tin thời gian giao hàng
    deliveryTimeSlot: {
        type: String,
        required: true,
        enum: ['priority', 'standard', 'economy'],
        default: 'standard'
    },
    deliveryTime: {
        type: String,
        required: true,
        default: '19:35'
    },
    deliveryDate: {
        type: Date,
        required: true,
        default: Date.now
    },

    // Thưởng cho tài xế
    driverTip: {
        amount: {
            type: Number,
            min: 0,
            default: 0
        },
        type: {
            type: String,
            enum: ['none', 'fixed', 'custom'],
            default: 'none'
        },
        note: String
    },

    // Ghi chú
    customerNote: {
        type: String,
        trim: true,
        default: ''
    },
    adminNote: String,

    // Người xử lý
    processedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },

    // Lịch sử trạng thái
    statusHistory: [{
        status: {
            type: String,
            required: true
        },
        timestamp: {
            type: Date,
            default: Date.now
        },
        note: String,
        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    }]

}, {
    timestamps: true
});

// Middleware để tự động tạo orderNumber
orderSchema.pre('save', function (next) {
    if (!this.orderNumber) {
        const date = new Date();
        const year = date.getFullYear().toString().slice(-2);
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const day = date.getDate().toString().padStart(2, '0');
        const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
        this.orderNumber = `DH${year}${month}${day}${random}`;
    }

    // Tự động tính toán totals
    this.subtotal = this.items.reduce((sum, item) => sum + item.totalPrice, 0);
    this.total = this.subtotal + this.shippingFee - this.voucherDiscount + this.driverTip.amount;

    // Tự động cập nhật statusHistory
    if (this.isModified('orderStatus')) {
        this.statusHistory.push({
            status: this.orderStatus,
            timestamp: new Date(),
            note: this.adminNote || 'Cập nhật trạng thái đơn hàng'
        });
    }

    next();
});

// Index để tìm kiếm nhanh
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ orderNumber: 1 });
orderSchema.index({ orderStatus: 1 });
orderSchema.index({ paymentStatus: 1 });
orderSchema.index({ deliveryDate: 1 });
orderSchema.index({ deliveryTimeSlot: 1 });

module.exports = mongoose.model('Order', orderSchema);
