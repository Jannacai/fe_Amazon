const mongoose = require('mongoose');

const shopeeFoodDealSchema = new mongoose.Schema({
    productId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        refPath: 'productModel'
    },
    productModel: {
        type: String,
        required: true,
        enum: ['Fruit', 'FreshFlower', 'Cake', 'Juice']
    },
    discountPercentage: {
        type: Number,
        required: true,
        min: 0,
        max: 100,
        default: 20
    },
    order: {
        type: Number,
        default: 0,
        min: 0
    },
    title: {
        type: String,
        default: 'quà tặng',
        trim: true
    },
    status: {
        type: String,
        enum: ['active', 'inactive', 'pending'],
        default: 'active'
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Virtual để populate product
shopeeFoodDealSchema.virtual('product', {
    refPath: 'productModel',
    localField: 'productId',
    foreignField: '_id',
    justOne: true
});

// Enable virtual fields
shopeeFoodDealSchema.set('toJSON', { virtuals: true });
shopeeFoodDealSchema.set('toObject', { virtuals: true });

// Middleware để cập nhật updatedAt
shopeeFoodDealSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

// Index để tối ưu query
shopeeFoodDealSchema.index({ status: 1, order: 1 });
shopeeFoodDealSchema.index({ productModel: 1, productId: 1 });

module.exports = mongoose.model('ShopeeFoodDeal', shopeeFoodDealSchema);
