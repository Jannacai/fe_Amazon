const mongoose = require('mongoose');

const mobileSliderSchema = new mongoose.Schema({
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

    // Thứ tự hiển thị trong slider
    order: {
        type: Number,
        default: 0,
        min: 0
    },

    // Tiêu đề ảnh slider
    title: {
        type: String,
        trim: true,
        maxlength: [100, 'Tiêu đề không được quá 100 ký tự']
    },

    // Mô tả ảnh slider (tùy chọn)
    description: {
        type: String,
        trim: true,
        maxlength: [500, 'Mô tả không được quá 500 ký tự']
    },

    // Link khi click vào ảnh (tùy chọn)
    link: {
        type: String,
        trim: true,
        maxlength: [500, 'Link không được quá 500 ký tự']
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

    // Thông tin người tạo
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
mobileSliderSchema.index({ isActive: 1, order: 1 });
mobileSliderSchema.index({ isDeleted: 1 });
mobileSliderSchema.index({ startDate: 1, endDate: 1 });

// Virtual field để kiểm tra ảnh có đang hoạt động không
mobileSliderSchema.virtual('isCurrentlyActive').get(function () {
    const now = new Date();
    if (!this.isActive) return false;
    if (this.startDate && now < this.startDate) return false;
    if (this.endDate && now > this.endDate) return false;
    return true;
});

// Middleware pre-save để tự động cập nhật thứ tự
mobileSliderSchema.pre('save', async function (next) {
    if (this.isNew && this.order === undefined) {
        const lastSlider = await this.constructor.findOne().sort({ order: -1 });
        this.order = lastSlider ? lastSlider.order + 1 : 0;
    }
    next();
});

// Middleware pre-remove để cập nhật thứ tự các ảnh còn lại
mobileSliderSchema.pre('remove', async function (next) {
    await this.constructor.updateMany(
        { order: { $gt: this.order } },
        { $inc: { order: -1 } }
    );
    next();
});

// Static method để lấy ảnh slider đang hoạt động
mobileSliderSchema.statics.getActiveSliders = function () {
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
mobileSliderSchema.methods.incrementViews = function () {
    this.views += 1;
    return this.save();
};

// Instance method để tăng số lượt click
mobileSliderSchema.methods.incrementClicks = function () {
    this.clicks += 1;
    return this.save();
};

// Instance method để kiểm tra ảnh có hết hạn không
mobileSliderSchema.methods.isExpired = function () {
    if (!this.endDate) return false;
    return new Date() > this.endDate;
};

// Instance method để kích hoạt ảnh
mobileSliderSchema.methods.activate = function () {
    this.isActive = true;
    this.startDate = new Date();
    return this.save();
};

// Instance method để tạm dừng ảnh
mobileSliderSchema.methods.deactivate = function () {
    this.isActive = false;
    return this.save();
};

// Instance method để xóa mềm
mobileSliderSchema.methods.softDelete = function () {
    this.isDeleted = true;
    this.isActive = false;
    return this.save();
};

// Instance method để khôi phục
mobileSliderSchema.methods.restore = function () {
    this.isDeleted = false;
    return this.save();
};

const MobileSlider = mongoose.model('MobileSlider', mobileSliderSchema);

module.exports = MobileSlider;















