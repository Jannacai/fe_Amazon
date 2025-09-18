const mongoose = require('mongoose');

const userVoucherSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    voucherId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Voucher',
        required: true
    },
    voucherCode: {
        type: String,
        required: true
    },
    collectedAt: {
        type: Date,
        default: Date.now
    },
    isUsed: {
        type: Boolean,
        default: false
    },
    usedAt: {
        type: Date
    },
    orderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order'
    },
    expiresAt: {
        type: Date,
        required: true
    }
}, {
    timestamps: true
});

// Index để tối ưu query
userVoucherSchema.index({ userId: 1, voucherId: 1 }, { unique: true });
userVoucherSchema.index({ userId: 1, isUsed: 1 });
userVoucherSchema.index({ expiresAt: 1 });

// Middleware để tự động cập nhật expiresAt từ voucher
userVoucherSchema.pre('save', async function (next) {
    if (this.isNew && !this.expiresAt) {
        try {
            const Voucher = require('./vouchers.models');
            const voucher = await Voucher.findById(this.voucherId);
            if (voucher) {
                this.expiresAt = voucher.endDate;
            }
        } catch (error) {
            console.error('Error setting expiresAt:', error);
        }
    }
    next();
});

module.exports = mongoose.model('UserVoucher', userVoucherSchema);
