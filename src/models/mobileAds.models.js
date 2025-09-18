const mongoose = require('mongoose');

const mobileAdsSchema = new mongoose.Schema({
    // Thông tin ảnh
    imageUrl: {
        type: String,
        required: [true, 'URL ảnh là bắt buộc'],
        trim: true
    },

    // Public ID từ Cloudinary để xóa ảnh
    publicId: {
        type: String,
        required: [true, 'Public ID là bắt buộc'],
        trim: true
    },

    // Trạng thái hoạt động
    isActive: {
        type: Boolean,
        default: true
    },

    // Thứ tự hiển thị
    order: {
        type: Number,
        default: 0,
        min: 0
    },

    // Tiêu đề ảnh quảng cáo
    title: {
        type: String,
        trim: true,
        maxlength: [100, 'Tiêu đề không được quá 100 ký tự']
    },

    // Mô tả ảnh quảng cáo (tùy chọn)
    description: {
        type: String,
        trim: true,
        maxlength: [500, 'Mô tả không được quá 500 ký tự']
    },

    // Loại ảnh quảng cáo
    type: {
        type: String,
        enum: ['banner', 'promotion', 'featured', 'other'],
        default: 'banner'
    },

    // Thời gian bắt đầu hiển thị
    startDate: {
        type: Date,
        default: Date.now
    },

    // Thời gian kết thúc hiển thị (tùy chọn)
    endDate: {
        type: Date
    },

    // Thông tin người tạo (tùy chọn)
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },

    // Thông tin người cập nhật
    updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },

    // Thông tin thống kê
    views: {
        type: Number,
        default: 0
    },

    clicks: {
        type: Number,
        default: 0
    },

    // Trạng thái xóa mềm
    isDeleted: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true, // Tự động thêm createdAt và updatedAt
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Index để tối ưu query
mobileAdsSchema.index({ isActive: 1, order: 1 });
mobileAdsSchema.index({ isDeleted: 1 });
mobileAdsSchema.index({ startDate: 1, endDate: 1 });

// Virtual field để kiểm tra ảnh có đang hoạt động không
mobileAdsSchema.virtual('isCurrentlyActive').get(function () {
    const now = new Date();
    if (!this.isActive) return false;
    if (this.startDate && now < this.startDate) return false;
    if (this.endDate && now > this.endDate) return false;
    return true;
});

// Middleware pre-save để tự động cập nhật thứ tự
mobileAdsSchema.pre('save', async function (next) {
    if (this.isNew && this.order === undefined) {
        const lastAd = await this.constructor.findOne().sort({ order: -1 });
        this.order = lastAd ? lastAd.order + 1 : 0;
    }
    next();
});

// Middleware pre-remove để cập nhật thứ tự các ảnh còn lại
mobileAdsSchema.pre('remove', async function (next) {
    await this.constructor.updateMany(
        { order: { $gt: this.order } },
        { $inc: { order: -1 } }
    );
    next();
});

// Static method để lấy ảnh quảng cáo đang hoạt động
mobileAdsSchema.statics.getActiveAds = function () {
    const now = new Date();
    return this.find({
        isActive: true,
        isDeleted: false,
        $or: [
            { startDate: { $lte: now } },
            { startDate: { $exists: false } }
        ],
        $or: [
            { endDate: { $gte: now } },
            { endDate: { $exists: false } }
        ]
    }).sort({ order: 1 });
};

// Instance method để tăng số lượt xem
mobileAdsSchema.methods.incrementViews = function () {
    this.views += 1;
    return this.save();
};

// Instance method để tăng số lượt click
mobileAdsSchema.methods.incrementClicks = function () {
    this.clicks += 1;
    return this.save();
};

// Instance method để kiểm tra ảnh có hết hạn không
mobileAdsSchema.methods.isExpired = function () {
    if (!this.endDate) return false;
    return new Date() > this.endDate;
};

// Instance method để kích hoạt ảnh
mobileAdsSchema.methods.activate = function () {
    this.isActive = true;
    this.startDate = new Date();
    return this.save();
};

// Instance method để tạm dừng ảnh
mobileAdsSchema.methods.deactivate = function () {
    this.isActive = false;
    return this.save();
};

// Instance method để xóa mềm
mobileAdsSchema.methods.softDelete = function () {
    this.isDeleted = true;
    this.isActive = false;
    return this.save();
};

// Instance method để khôi phục
mobileAdsSchema.methods.restore = function () {
    this.isDeleted = false;
    return this.save();
};

const MobileAd = mongoose.model('MobileAd', mobileAdsSchema);

module.exports = MobileAd;
