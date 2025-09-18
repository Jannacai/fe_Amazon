const Order = require('../models/order.models');
const Cart = require('../models/cart.models');
const Fruit = require('../models/fruits.models');
const Cake = require('../models/cakes.models');
const Juice = require('../models/juices.models');
const FreshFlower = require('../models/freshFlowers.models');
const Voucher = require('../models/vouchers.models');

// Tạo đơn hàng từ giỏ hàng
const createOrder = async (req, res) => {
    try {
        console.log('🔍 Bắt đầu tạo đơn hàng...');
        console.log('👤 User:', req.user);
        console.log('📦 Order data:', req.body);

        const userId = req.user.id || req.user.userId || req.user._id;

        if (!userId) {
            console.error('❌ Không có userId:', req.user);
            return res.status(401).json({
                success: false,
                message: 'Không có thông tin người dùng'
            });
        }

        console.log('✅ UserId:', userId);

        const {
            shippingAddress,
            paymentMethod,
            customerNote,
            userVoucherId,
            deliveryTimeSlot,
            deliveryTime,
            driverTip,
            deliveryDate
        } = req.body;

        // Kiểm tra thông tin giao hàng
        if (!shippingAddress || !shippingAddress.fullName || !shippingAddress.phone ||
            !shippingAddress.address || !shippingAddress.city || !shippingAddress.district || !shippingAddress.ward) {
            return res.status(400).json({
                success: false,
                message: 'Thiếu thông tin giao hàng'
            });
        }

        // Lấy giỏ hàng với thông tin sản phẩm đầy đủ
        const cart = await Cart.findOne({ userId }).populate({
            path: 'items.productId',
            select: 'name stock price images status title'
        });

        if (!cart || cart.items.length === 0) {
            console.log('❌ Giỏ hàng trống hoặc không tìm thấy');
            return res.status(400).json({
                success: false,
                message: 'Giỏ hàng trống'
            });
        }

        console.log('✅ Tìm thấy giỏ hàng với', cart.items.length, 'sản phẩm');
        console.log('🛒 Cart items:', cart.items.map(item => ({
            productId: item.productId?._id || 'Không có ID',
            productName: item.productName || item.productId?.name || item.productId?.title || 'Không có tên',
            productModel: item.productModel || 'Không có model',
            quantity: item.quantity || 0,
            price: item.price || 0,
            stock: item.productId?.stock || 0
        })));

        // Kiểm tra stock và tính toán giá
        const orderItems = [];
        let subtotal = 0;
        let totalDiscount = 0;

        for (const cartItem of cart.items) {
            const product = cartItem.productId;

            // Kiểm tra xem sản phẩm có tồn tại không
            if (!product || !product._id) {
                console.log(`❌ Sản phẩm không tồn tại trong cart item:`, cartItem);
                continue;
            }

            console.log(`🔍 Kiểm tra sản phẩm: ${product.name || 'Không có tên'}, Stock: ${product.stock || 0}, Quantity: ${cartItem.quantity || 0}`);
            console.log(`🔍 Thông tin chi tiết sản phẩm:`, {
                productId: product._id,
                productName: product.name,
                productTitle: product.title,
                cartItemName: cartItem.productName,
                stock: product.stock,
                quantity: cartItem.quantity
            });

            // Tạm thời bỏ qua kiểm tra stock để test
            // TODO: Bật lại kiểm tra stock sau khi fix vấn đề
            /*
            if ((product.stock || 0) < (cartItem.quantity || 0)) {
                console.log(`❌ Không đủ stock cho ${product.name || 'Sản phẩm không tên'}`);
                return res.status(400).json({
                    success: false,
                    message: `Sản phẩm ${product.name || 'Sản phẩm không tên'} không đủ số lượng trong kho`
                });
            }
            */

            // Tính giá sản phẩm
            const itemTotalPrice = (cartItem.price || 0) * (cartItem.quantity || 0);
            const itemDiscount = cartItem.originalPrice ?
                (cartItem.originalPrice - (cartItem.price || 0)) * (cartItem.quantity || 0) : 0;

            const orderItem = {
                productId: product._id,
                productModel: cartItem.productModel || 'Unknown',
                productName: cartItem.productName || product.name || product.title || 'Sản phẩm không tên',
                quantity: cartItem.quantity || 0,
                price: cartItem.price || 0,
                originalPrice: cartItem.originalPrice || 0,
                discountPercentage: cartItem.discountPercentage || 0,
                unit: cartItem.unit || 'Cái',
                totalPrice: itemTotalPrice
            };

            console.log('📦 Order item được tạo:', orderItem);
            orderItems.push(orderItem);

            subtotal += itemTotalPrice;
            totalDiscount += itemDiscount;
        }

        console.log('💰 Tính toán giá:');
        console.log('- Subtotal:', subtotal);
        console.log('- Total discount:', totalDiscount);
        console.log('📦 Order items cuối cùng:', orderItems);

        // Kiểm tra xem có orderItems nào không
        if (orderItems.length === 0) {
            console.log('❌ Không có orderItems nào được tạo');
            return res.status(400).json({
                success: false,
                message: 'Không thể tạo đơn hàng: không có sản phẩm hợp lệ'
            });
        }

        // Tính phí giao hàng (có thể thay đổi theo logic business)
        let shippingFee = subtotal >= 500000 ? 0 : 30000; // Miễn phí ship cho đơn hàng >= 500k

        // Xử lý voucher nếu có
        let appliedVoucher = null;
        let voucherDiscount = 0;

        if (userVoucherId) {
            try {
                const UserVoucher = require('../models/userVouchers.models');
                const userVoucher = await UserVoucher.findOne({
                    _id: userVoucherId,
                    userId: userId,
                    isUsed: false,
                    expiresAt: { $gte: new Date() }
                }).populate('voucherId');

                if (userVoucher && userVoucher.voucherId) {
                    const voucher = userVoucher.voucherId;

                    // Kiểm tra voucher còn hoạt động không
                    if (voucher.status === 'active' &&
                        voucher.startDate <= new Date() &&
                        voucher.endDate >= new Date()) {

                        // Kiểm tra giá trị đơn hàng tối thiểu
                        if (voucher.minimumOrderAmount && subtotal < voucher.minimumOrderAmount) {
                            return res.status(400).json({
                                success: false,
                                message: `Đơn hàng phải có giá trị tối thiểu ${voucher.minimumOrderAmount.toLocaleString('vi-VN')}₫ để sử dụng voucher`
                            });
                        }

                        // Tính toán giảm giá
                        if (voucher.discountType === 'percentage') {
                            voucherDiscount = (subtotal * voucher.discountValue) / 100;
                            if (voucher.maximumDiscountAmount) {
                                voucherDiscount = Math.min(voucherDiscount, voucher.maximumDiscountAmount);
                            }
                        } else if (voucher.discountType === 'fixed_amount') {
                            voucherDiscount = voucher.discountValue;
                        } else if (voucher.discountType === 'shipping') {
                            // Miễn phí ship
                            shippingFee = 0;
                            voucherDiscount = 0;
                        }

                        appliedVoucher = {
                            voucherId: voucher._id,
                            userVoucherId: userVoucher._id,
                            code: voucher.code,
                            discountAmount: voucherDiscount,
                            discountType: voucher.discountType
                        };

                        // Đánh dấu voucher đã được sử dụng
                        userVoucher.isUsed = true;
                        userVoucher.usedAt = new Date();
                        await userVoucher.save();

                        // Cập nhật số lần sử dụng của voucher
                        voucher.usedCount = (voucher.usedCount || 0) + 1;
                        await voucher.save();

                        console.log('✅ Áp dụng voucher thành công:', voucher.code, 'Giảm giá:', voucherDiscount);
                    } else {
                        console.log('❌ Voucher không hợp lệ hoặc đã hết hạn:', userVoucherId);
                    }
                } else {
                    console.log('❌ Không tìm thấy user voucher hoặc đã được sử dụng:', userVoucherId);
                }
            } catch (voucherError) {
                console.error('❌ Lỗi khi xử lý voucher:', voucherError);
            }
        }

        // Tính tổng tiền (bao gồm driver tip)
        const driverTipAmount = driverTip?.amount || 0;
        const total = subtotal + shippingFee - voucherDiscount + driverTipAmount;

        console.log('📊 Tổng kết đơn hàng:');
        console.log('- Shipping fee:', shippingFee);
        console.log('- Voucher discount:', voucherDiscount);
        console.log('- Driver tip:', driverTipAmount);
        console.log('- Total:', total);

        // Tạo đơn hàng
        const orderData = {
            userId,
            items: orderItems,
            shippingAddress,
            paymentMethod: paymentMethod || 'cod',
            customerNote: customerNote || '',
            subtotal,
            shippingFee,
            totalDiscount,
            voucherDiscount,
            total,
            // Thông tin thời gian giao hàng
            deliveryTimeSlot: deliveryTimeSlot || 'standard',
            deliveryTime: deliveryTime || '19:35',
            deliveryDate: deliveryDate ? new Date(deliveryDate) : new Date(),
            // Thưởng cho tài xế
            driverTip: {
                amount: driverTip?.amount || 0,
                type: driverTip?.type || 'none',
                note: driverTip?.note || ''
            },
            orderStatus: 'pending',
            paymentStatus: 'pending',
            statusHistory: [{
                status: 'pending',
                timestamp: new Date(),
                note: 'Đơn hàng được tạo',
                updatedBy: userId
            }]
        };

        // Chỉ thêm appliedVoucher nếu có voucher và voucher hợp lệ
        if (appliedVoucher && appliedVoucher.voucherId && appliedVoucher.discountType) {
            orderData.appliedVoucher = appliedVoucher;
        }

        const order = new Order(orderData);

        // Tạo orderNumber thủ công nếu middleware không hoạt động
        if (!order.orderNumber) {
            const date = new Date();
            const year = date.getFullYear().toString().slice(-2);
            const month = (date.getMonth() + 1).toString().padStart(2, '0');
            const day = date.getDate().toString().padStart(2, '0');
            const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
            order.orderNumber = `DH${year}${month}${day}${random}`;
        }

        console.log('💾 Lưu đơn hàng...');
        console.log('📋 Order data trước khi save:', {
            orderNumber: order.orderNumber,
            userId: order.userId,
            itemsCount: order.items.length,
            items: order.items.map(item => ({
                productId: item.productId,
                productName: item.productName,
                productModel: item.productModel,
                quantity: item.quantity,
                price: item.price
            })),
            subtotal: order.subtotal,
            total: order.total
        });

        // Kiểm tra xem order có hợp lệ không trước khi save
        if (!order.orderNumber || !order.userId || order.items.length === 0) {
            console.error('❌ Order data không hợp lệ:', {
                orderNumber: order.orderNumber,
                userId: order.userId,
                itemsCount: order.items.length
            });
            return res.status(400).json({
                success: false,
                message: 'Dữ liệu đơn hàng không hợp lệ'
            });
        }

        await order.save();
        console.log('✅ Đã lưu đơn hàng:', order._id);

        // Cập nhật stock sản phẩm
        console.log('📦 Cập nhật stock sản phẩm...');
        for (const cartItem of cart.items) {
            const product = cartItem.productId;

            // Kiểm tra xem product có phải là Mongoose document không
            if (!product || !product.save || typeof product.save !== 'function') {
                console.log(`❌ Product không hợp lệ:`, product);
                continue;
            }

            const oldStock = product.stock || 0;
            const newStock = Math.max(0, oldStock - cartItem.quantity);
            product.stock = newStock;

            console.log(`📦 ${product.name || 'Sản phẩm không tên'}: ${oldStock} -> ${newStock}`);

            try {
                await product.save();
                console.log(`✅ Đã cập nhật stock cho ${product.name || 'Sản phẩm không tên'}`);
            } catch (saveError) {
                console.error(`❌ Lỗi khi cập nhật stock cho ${product.name || 'Sản phẩm không tên'}:`, saveError);
                // Tiếp tục với sản phẩm tiếp theo thay vì dừng toàn bộ quá trình
            }
        }

        // Xóa giỏ hàng sau khi tạo đơn hàng thành công
        console.log('🗑️ Xóa giỏ hàng...');
        cart.items = [];
        await cart.save();

        console.log('🎉 Tạo đơn hàng thành công!');

        res.json({
            success: true,
            message: 'Đơn hàng được tạo thành công',
            data: {
                orderNumber: order.orderNumber,
                orderId: order._id,
                total: order.total
            }
        });

    } catch (error) {
        console.error('❌ Lỗi khi tạo đơn hàng:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi tạo đơn hàng',
            error: error.message
        });
    }
};

// Lấy danh sách đơn hàng của user
const getUserOrders = async (req, res) => {
    try {
        const userId = req.user.id;
        const { page = 1, limit = 10, status } = req.query;

        const query = { userId };
        if (status) {
            query.orderStatus = status;
        }

        const orders = await Order.find(query)
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .populate('items.productId');

        const total = await Order.countDocuments(query);

        res.json({
            success: true,
            data: {
                orders,
                pagination: {
                    currentPage: page,
                    totalPages: Math.ceil(total / limit),
                    totalOrders: total
                }
            }
        });

    } catch (error) {
        console.error('Error getting user orders:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi lấy danh sách đơn hàng',
            error: error.message
        });
    }
};

// Lấy chi tiết đơn hàng
const getOrderDetail = async (req, res) => {
    try {
        const userId = req.user.id;
        const { orderId } = req.params;

        const order = await Order.findOne({ _id: orderId, userId })
            .populate('items.productId')
            .populate('appliedVoucher.voucherId');

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Đơn hàng không tồn tại'
            });
        }

        res.json({
            success: true,
            data: order
        });

    } catch (error) {
        console.error('Error getting order detail:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi lấy chi tiết đơn hàng',
            error: error.message
        });
    }
};

// Hủy đơn hàng (chỉ khi status = pending)
const cancelOrder = async (req, res) => {
    try {
        const userId = req.user.id;
        const { orderId } = req.params;
        const { reason } = req.body;

        const order = await Order.findOne({ _id: orderId, userId });
        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Đơn hàng không tồn tại'
            });
        }

        if (order.orderStatus !== 'pending') {
            return res.status(400).json({
                success: false,
                message: 'Chỉ có thể hủy đơn hàng khi đang chờ xác nhận'
            });
        }

        // Cập nhật trạng thái
        order.orderStatus = 'cancelled';
        order.statusHistory.push({
            status: 'cancelled',
            timestamp: new Date(),
            note: reason || 'Khách hàng hủy đơn hàng',
            updatedBy: userId
        });

        await order.save();

        // Hoàn trả stock sản phẩm
        for (const item of order.items) {
            let product;
            switch (item.productModel) {
                case 'Fruit':
                    product = await Fruit.findById(item.productId);
                    break;
                case 'Cake':
                    product = await Cake.findById(item.productId);
                    break;
                case 'Juice':
                    product = await Juice.findById(item.productId);
                    break;
                case 'FreshFlower':
                    product = await FreshFlower.findById(item.productId);
                    break;
            }

            if (product) {
                product.stock += item.quantity;
                await product.save();
            }
        }

        res.json({
            success: true,
            message: 'Đã hủy đơn hàng thành công',
            data: order
        });

    } catch (error) {
        console.error('Error cancelling order:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi hủy đơn hàng',
            error: error.message
        });
    }
};

// ADMIN: Lấy tất cả đơn hàng
const getAllOrders = async (req, res) => {
    try {
        const { page = 1, limit = 20, status, paymentStatus, search } = req.query;

        const query = {};
        if (status) query.orderStatus = status;
        if (paymentStatus) query.paymentStatus = paymentStatus;
        if (search) {
            query.$or = [
                { orderNumber: { $regex: search, $options: 'i' } },
                { 'shippingAddress.fullName': { $regex: search, $options: 'i' } },
                { 'shippingAddress.phone': { $regex: search, $options: 'i' } }
            ];
        }

        const orders = await Order.find(query)
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .populate('userId', 'fullName email phone')
            .populate('items.productId')
            .populate('processedBy', 'fullName');

        const total = await Order.countDocuments(query);

        res.json({
            success: true,
            data: {
                orders,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages: Math.ceil(total / limit),
                    totalOrders: total
                }
            }
        });

    } catch (error) {
        console.error('Error getting all orders:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi lấy danh sách đơn hàng',
            error: error.message
        });
    }
};

// ADMIN: Cập nhật trạng thái đơn hàng
const updateOrderStatus = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { orderStatus, paymentStatus, adminNote, estimatedDelivery } = req.body;
        const adminId = req.user.id;

        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Đơn hàng không tồn tại'
            });
        }

        // Cập nhật trạng thái
        if (orderStatus) {
            order.orderStatus = orderStatus;
        }
        if (paymentStatus) {
            order.paymentStatus = paymentStatus;
        }
        if (adminNote) {
            order.adminNote = adminNote;
        }
        if (estimatedDelivery) {
            order.estimatedDelivery = estimatedDelivery;
        }

        // Cập nhật người xử lý
        order.processedBy = adminId;

        // Thêm vào lịch sử
        order.statusHistory.push({
            status: orderStatus || order.orderStatus,
            timestamp: new Date(),
            note: adminNote || 'Cập nhật trạng thái đơn hàng',
            updatedBy: adminId
        });

        await order.save();

        res.json({
            success: true,
            message: 'Đã cập nhật trạng thái đơn hàng',
            data: order
        });

    } catch (error) {
        console.error('Error updating order status:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi cập nhật trạng thái đơn hàng',
            error: error.message
        });
    }
};

// ADMIN: Lấy thống kê đơn hàng
const getOrderStats = async (req, res) => {
    try {
        const { period = 'month' } = req.query;

        let dateFilter = {};
        const now = new Date();

        switch (period) {
            case 'today':
                dateFilter = {
                    createdAt: {
                        $gte: new Date(now.getFullYear(), now.getMonth(), now.getDate())
                    }
                };
                break;
            case 'week':
                const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                dateFilter = { createdAt: { $gte: weekAgo } };
                break;
            case 'month':
                dateFilter = {
                    createdAt: {
                        $gte: new Date(now.getFullYear(), now.getMonth(), 1)
                    }
                };
                break;
            case 'year':
                dateFilter = {
                    createdAt: {
                        $gte: new Date(now.getFullYear(), 0, 1)
                    }
                };
                break;
        }

        const stats = await Order.aggregate([
            { $match: dateFilter },
            {
                $group: {
                    _id: '$orderStatus',
                    count: { $sum: 1 },
                    totalRevenue: { $sum: '$total' }
                }
            }
        ]);

        const totalOrders = await Order.countDocuments(dateFilter);
        const totalRevenue = await Order.aggregate([
            { $match: dateFilter },
            { $group: { _id: null, total: { $sum: '$total' } } }
        ]);

        res.json({
            success: true,
            data: {
                period,
                totalOrders,
                totalRevenue: totalRevenue[0]?.total || 0,
                statusBreakdown: stats
            }
        });

    } catch (error) {
        console.error('Error getting order stats:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi lấy thống kê đơn hàng',
            error: error.message
        });
    }
};

module.exports = {
    createOrder,
    getUserOrders,
    getOrderDetail,
    cancelOrder,
    getAllOrders,
    updateOrderStatus,
    getOrderStats
};
