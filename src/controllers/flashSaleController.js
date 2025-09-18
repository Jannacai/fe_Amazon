const FlashSale = require('../models/flashSale.models');
const FreshFlower = require('../models/freshFlowers.models');
const Cake = require('../models/cakes.models');
const Fruit = require('../models/fruits.models');
const Juice = require('../models/juices.models');

// Lấy tất cả flash sale (admin)
const getAllFlashSales = async (req, res) => {
    try {
        const flashSales = await FlashSale.find({ isDeleted: { $ne: true } })
            .populate('product', 'name images price category')
            .populate('createdBy', 'username email')
            .sort({ order: 1, createdAt: -1 });

        res.json({
            success: true,
            flashSales: flashSales
        });
    } catch (error) {
        console.error('❌ Lỗi khi lấy danh sách flash sale:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi lấy danh sách flash sale'
        });
    }
};

// Lấy flash sale đang hoạt động (public)
const getActiveFlashSales = async (req, res) => {
    try {
        const now = new Date();
        console.log('🔍 Debug - Tìm flash sale active, thời gian hiện tại:', now);

        // Tìm tất cả flash sale không bị xóa
        const allFlashSales = await FlashSale.find({
            isDeleted: { $ne: true }
        }).populate('product', 'name images price category');

        console.log('🔍 Debug - Tất cả flash sale:', allFlashSales.length);
        console.log('🔍 Debug - Chi tiết flash sale:', allFlashSales.map(fs => ({
            id: fs._id,
            title: fs.title,
            status: fs.status,
            startTime: fs.startTime,
            endTime: fs.endTime,
            soldQuantity: fs.soldQuantity,
            flashSaleQuantity: fs.flashSaleQuantity
        })));

        // Lọc theo điều kiện
        const activeFlashSales = allFlashSales.filter(flashSale => {
            const isActive = flashSale.status === 'active';
            const isStarted = flashSale.startTime <= now;
            const isNotEnded = flashSale.endTime > now;
            const hasStock = flashSale.soldQuantity < flashSale.flashSaleQuantity;

            console.log('🔍 Debug - Flash sale filter:', {
                id: flashSale._id,
                title: flashSale.title,
                isActive,
                isStarted,
                isNotEnded,
                hasStock,
                startTime: flashSale.startTime,
                endTime: flashSale.endTime,
                now: now
            });

            return isActive && isStarted && isNotEnded && hasStock;
        });

        console.log('🔍 Debug - Flash sale active cuối cùng:', activeFlashSales.length);

        res.json({
            success: true,
            flashSales: activeFlashSales
        });
    } catch (error) {
        console.error('❌ Lỗi khi lấy flash sale đang hoạt động:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi lấy flash sale'
        });
    }
};

// Lấy flash sale theo ID
const getFlashSaleById = async (req, res) => {
    try {
        const { id } = req.params;
        const flashSale = await FlashSale.findById(id)
            .populate('product', 'name images price category description')
            .populate('createdBy', 'username email');

        if (!flashSale) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy flash sale'
            });
        }

        res.json({
            success: true,
            flashSale: flashSale
        });
    } catch (error) {
        console.error('❌ Lỗi khi lấy flash sale:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi lấy flash sale'
        });
    }
};

// Tạo flash sale mới
const createFlashSale = async (req, res) => {
    try {
        const {
            title,
            productId,
            productModel,
            flashSalePrice,
            discountPercentage,
            flashSaleQuantity,
            startTime,
            endTime,
            order
        } = req.body;

        // Kiểm tra sản phẩm tồn tại
        let product;
        switch (productModel) {
            case 'FreshFlower':
                product = await FreshFlower.findById(productId);
                break;
            case 'Cake':
                product = await Cake.findById(productId);
                break;
            case 'Fruit':
                product = await Fruit.findById(productId);
                break;
            case 'Juice':
                product = await Juice.findById(productId);
                break;
            default:
                return res.status(400).json({
                    success: false,
                    message: 'Loại sản phẩm không hợp lệ'
                });
        }

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy sản phẩm'
            });
        }

        // Kiểm tra thời gian
        if (new Date(startTime) >= new Date(endTime)) {
            return res.status(400).json({
                success: false,
                message: 'Thời gian kết thúc phải sau thời gian bắt đầu'
            });
        }

        // Kiểm tra giá flash sale
        if (flashSalePrice >= product.price) {
            return res.status(400).json({
                success: false,
                message: 'Giá flash sale phải thấp hơn giá gốc'
            });
        }

        // Kiểm tra phần trăm giảm giá
        const calculatedDiscount = Math.round(((product.price - flashSalePrice) / product.price) * 100);
        if (Math.abs(calculatedDiscount - discountPercentage) > 5) {
            return res.status(400).json({
                success: false,
                message: `Phần trăm giảm giá không khớp. Giá gốc: ${product.price}, Giá flash sale: ${flashSalePrice}, Phần trăm giảm: ${calculatedDiscount}%`
            });
        }

        // Debug: Log thông tin user
        console.log('🔍 Debug - req.user:', req.user);
        console.log('🔍 Debug - req.user.userId:', req.user?.userId);

        // Kiểm tra req.user
        if (!req.user || !req.user.userId) {
            return res.status(401).json({
                success: false,
                message: 'Thông tin người dùng không hợp lệ'
            });
        }

        const flashSale = new FlashSale({
            title,
            product: productId,
            productModel,
            flashSalePrice,
            discountPercentage,
            flashSaleQuantity,
            startTime: new Date(startTime),
            endTime: new Date(endTime),
            order: order || 0,
            createdBy: req.user.userId
        });

        await flashSale.save();

        // Populate thông tin sản phẩm để trả về
        await flashSale.populate('product', 'name images price category');

        res.status(201).json({
            success: true,
            message: 'Tạo flash sale thành công',
            flashSale: flashSale
        });
    } catch (error) {
        console.error('❌ Lỗi khi tạo flash sale:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi tạo flash sale'
        });
    }
};

// Cập nhật flash sale
const updateFlashSale = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;

        // Kiểm tra flash sale tồn tại
        const flashSale = await FlashSale.findById(id);
        if (!flashSale) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy flash sale'
            });
        }

        // Cập nhật thời gian nếu có
        if (updateData.startTime) {
            updateData.startTime = new Date(updateData.startTime);
        }
        if (updateData.endTime) {
            updateData.endTime = new Date(updateData.endTime);
        }

        // Kiểm tra thời gian nếu cả hai đều được cập nhật
        if (updateData.startTime && updateData.endTime) {
            if (updateData.startTime >= updateData.endTime) {
                return res.status(400).json({
                    success: false,
                    message: 'Thời gian kết thúc phải sau thời gian bắt đầu'
                });
            }
        }

        // Cập nhật thông tin người cập nhật
        updateData.updatedBy = req.user.userId;
        updateData.updatedAt = new Date();

        const updatedFlashSale = await FlashSale.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        ).populate('product', 'name images price category');

        res.json({
            success: true,
            message: 'Cập nhật flash sale thành công',
            flashSale: updatedFlashSale
        });
    } catch (error) {
        console.error('❌ Lỗi khi cập nhật flash sale:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi cập nhật flash sale'
        });
    }
};

// Xóa flash sale (soft delete)
const deleteFlashSale = async (req, res) => {
    try {
        const { id } = req.params;

        const flashSale = await FlashSale.findById(id);
        if (!flashSale) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy flash sale'
            });
        }

        // Soft delete
        flashSale.isDeleted = true;
        flashSale.updatedBy = req.user.userId;
        await flashSale.save();

        res.json({
            success: true,
            message: 'Xóa flash sale thành công'
        });
    } catch (error) {
        console.error('❌ Lỗi khi xóa flash sale:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi xóa flash sale'
        });
    }
};

// Thay đổi trạng thái flash sale
const toggleFlashSaleStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const flashSale = await FlashSale.findById(id);
        if (!flashSale) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy flash sale'
            });
        }

        flashSale.status = status;
        flashSale.updatedBy = req.user.userId;
        await flashSale.save();

        res.json({
            success: true,
            message: 'Cập nhật trạng thái flash sale thành công',
            flashSale: flashSale
        });
    } catch (error) {
        console.error('❌ Lỗi khi cập nhật trạng thái flash sale:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi cập nhật trạng thái'
        });
    }
};

// Sắp xếp lại thứ tự flash sale
const reorderFlashSales = async (req, res) => {
    try {
        const { flashSaleIds } = req.body; // Array of IDs theo thứ tự mới

        if (!Array.isArray(flashSaleIds) || flashSaleIds.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Danh sách ID flash sale không hợp lệ'
            });
        }

        // Cập nhật thứ tự cho từng flash sale
        const updatePromises = flashSaleIds.map((id, index) => {
            return FlashSale.findByIdAndUpdate(id, { order: index });
        });

        await Promise.all(updatePromises);

        res.json({
            success: true,
            message: 'Sắp xếp lại thứ tự flash sale thành công'
        });
    } catch (error) {
        console.error('❌ Lỗi khi sắp xếp lại flash sale:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi sắp xếp lại thứ tự'
        });
    }
};

// Tăng số lượng đã bán (khi có đơn hàng)
const incrementSoldQuantity = async (req, res) => {
    try {
        const { id } = req.params;
        const { quantity = 1 } = req.body;

        const flashSale = await FlashSale.findById(id);
        if (!flashSale) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy flash sale'
            });
        }

        const success = flashSale.incrementSold(quantity);
        if (!success) {
            return res.status(400).json({
                success: false,
                message: 'Số lượng flash sale không đủ'
            });
        }

        await flashSale.save();

        res.json({
            success: true,
            message: 'Cập nhật số lượng đã bán thành công',
            flashSale: flashSale
        });
    } catch (error) {
        console.error('❌ Lỗi khi cập nhật số lượng đã bán:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi cập nhật số lượng'
        });
    }
};

module.exports = {
    getAllFlashSales,
    getActiveFlashSales,
    getFlashSaleById,
    createFlashSale,
    updateFlashSale,
    deleteFlashSale,
    toggleFlashSaleStatus,
    reorderFlashSales,
    incrementSoldQuantity
};
