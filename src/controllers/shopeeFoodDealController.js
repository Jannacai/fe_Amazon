const ShopeeFoodDeal = require('../models/shopeeFoodDeal.model');

// Lấy danh sách tất cả ShopeeFood Deals
const getAllShopeeFoodDeals = async (req, res) => {
    try {
        console.log('🔍 API getAllShopeeFoodDeals được gọi');

        const shopeeFoodDeals = await ShopeeFoodDeal.find()
            .populate('product')
            .sort({ order: 1, createdAt: -1 });

        console.log('📦 Tìm thấy deals:', shopeeFoodDeals.length);

        // Nếu không có deals nào, trả về mảng rỗng
        if (!shopeeFoodDeals || shopeeFoodDeals.length === 0) {
            console.log('⚠️ Không có deals nào trong database');
            return res.status(200).json({
                success: true,
                shopeeFoodDeals: [],
                message: 'Không có ShopeeFood Deals nào'
            });
        }

        res.status(200).json({
            success: true,
            shopeeFoodDeals,
            message: 'Lấy danh sách ShopeeFood Deals thành công'
        });
    } catch (error) {
        console.error('❌ Lỗi khi lấy danh sách ShopeeFood Deals:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi lấy danh sách ShopeeFood Deals',
            error: error.message
        });
    }
};

// Lấy ShopeeFood Deal theo ID
const getShopeeFoodDealById = async (req, res) => {
    try {
        const { id } = req.params;

        const shopeeFoodDeal = await ShopeeFoodDeal.findById(id).populate('product');

        if (!shopeeFoodDeal) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy ShopeeFood Deal'
            });
        }

        res.status(200).json({
            success: true,
            shopeeFoodDeal,
            message: 'Lấy ShopeeFood Deal thành công'
        });
    } catch (error) {
        console.error('Lỗi khi lấy ShopeeFood Deal:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi lấy ShopeeFood Deal',
            error: error.message
        });
    }
};

// Tạo mới ShopeeFood Deal
const createShopeeFoodDeal = async (req, res) => {
    try {
        const { productId, productModel, discountPercentage, title, order } = req.body;

        // Kiểm tra dữ liệu đầu vào
        if (!productId || !productModel) {
            return res.status(400).json({
                success: false,
                message: 'Thiếu thông tin sản phẩm'
            });
        }

        // Kiểm tra xem sản phẩm đã có trong deals chưa
        const existingDeal = await ShopeeFoodDeal.findOne({
            productId,
            productModel
        });

        if (existingDeal) {
            return res.status(400).json({
                success: false,
                message: 'Sản phẩm này đã có trong ShopeeFood Deals'
            });
        }

        // Tạo mới
        const newShopeeFoodDeal = new ShopeeFoodDeal({
            productId,
            productModel,
            discountPercentage: discountPercentage || 20,
            title: title || 'quà tặng',
            order: order || 0
        });

        await newShopeeFoodDeal.save();

        // Populate để trả về dữ liệu đầy đủ
        const populatedDeal = await ShopeeFoodDeal.findById(newShopeeFoodDeal._id).populate('product');

        res.status(201).json({
            success: true,
            shopeeFoodDeal: populatedDeal,
            message: 'Tạo ShopeeFood Deal thành công'
        });
    } catch (error) {
        console.error('Lỗi khi tạo ShopeeFood Deal:', error);

        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: 'Sản phẩm này đã có trong ShopeeFood Deals'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Lỗi server khi tạo ShopeeFood Deal',
            error: error.message
        });
    }
};

// Cập nhật ShopeeFood Deal
const updateShopeeFoodDeal = async (req, res) => {
    try {
        const { id } = req.params;
        const { productId, productModel, discountPercentage, title, order } = req.body;

        const updatedDeal = await ShopeeFoodDeal.findByIdAndUpdate(
            id,
            {
                productId,
                productModel,
                discountPercentage,
                title,
                order,
                updatedAt: Date.now()
            },
            { new: true }
        ).populate('product');

        if (!updatedDeal) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy ShopeeFood Deal để cập nhật'
            });
        }

        res.status(200).json({
            success: true,
            shopeeFoodDeal: updatedDeal,
            message: 'Cập nhật ShopeeFood Deal thành công'
        });
    } catch (error) {
        console.error('Lỗi khi cập nhật ShopeeFood Deal:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi cập nhật ShopeeFood Deal',
            error: error.message
        });
    }
};

// Cập nhật trạng thái ShopeeFood Deal
const updateShopeeFoodDealStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!['active', 'inactive', 'pending'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Trạng thái không hợp lệ'
            });
        }

        const updatedDeal = await ShopeeFoodDeal.findByIdAndUpdate(
            id,
            {
                status,
                updatedAt: Date.now()
            },
            { new: true }
        ).populate('product');

        if (!updatedDeal) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy ShopeeFood Deal'
            });
        }

        res.status(200).json({
            success: true,
            shopeeFoodDeal: updatedDeal,
            message: 'Cập nhật trạng thái thành công'
        });
    } catch (error) {
        console.error('Lỗi khi cập nhật trạng thái ShopeeFood Deal:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi cập nhật trạng thái',
            error: error.message
        });
    }
};

// Xóa ShopeeFood Deal
const deleteShopeeFoodDeal = async (req, res) => {
    try {
        const { id } = req.params;

        const deletedDeal = await ShopeeFoodDeal.findByIdAndDelete(id);

        if (!deletedDeal) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy ShopeeFood Deal để xóa'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Xóa ShopeeFood Deal thành công'
        });
    } catch (error) {
        console.error('Lỗi khi xóa ShopeeFood Deal:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi xóa ShopeeFood Deal',
            error: error.message
        });
    }
};

module.exports = {
    getAllShopeeFoodDeals,
    getShopeeFoodDealById,
    createShopeeFoodDeal,
    updateShopeeFoodDeal,
    updateShopeeFoodDealStatus,
    deleteShopeeFoodDeal
};
