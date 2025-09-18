const Cart = require('../models/cart.models');
const Fruit = require('../models/fruits.models');
const Cake = require('../models/cakes.models');
const Juice = require('../models/juices.models');
const FreshFlower = require('../models/freshFlowers.models');

// Function để cập nhật tên sản phẩm cho cart items
const updateProductNames = async (cart) => {
    if (!cart || !cart.items || cart.items.length === 0) return cart;

    console.log('🔍 updateProductNames - Bắt đầu cập nhật tên sản phẩm cho', cart.items.length, 'items');

    for (let i = 0; i < cart.items.length; i++) {
        const item = cart.items[i];

        // Chỉ cập nhật nếu chưa có tên hoặc tên là 'Không có tên'
        if (!item.productName || item.productName === 'Không có tên') {
            try {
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
                    item.productName = product.name || product.title || 'Không có tên';
                    item.productImage = product.images?.[0]?.url || '/images/default-fruit.jpg';
                    console.log('🔍 updateProductNames - Cập nhật tên và hình ảnh cho item', i, ':', {
                        name: item.productName,
                        image: item.productImage
                    });
                }
            } catch (error) {
                console.error('🔍 updateProductNames - Lỗi khi cập nhật tên cho item', i, ':', error.message);
            }
        }
    }

    // Lưu cart nếu có thay đổi
    const hasChanges = cart.items.some(item => item.productName && item.productName !== 'Không có tên');
    if (hasChanges) {
        await cart.save();
        console.log('🔍 updateProductNames - Đã lưu cart sau khi cập nhật tên');
    }

    return cart;
};

// Lấy giỏ hàng của user
const getCart = async (req, res) => {
    try {
        const userId = req.user.id;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'User ID không hợp lệ'
            });
        }

        let cart = await Cart.findOne({ userId });

        if (cart && cart.items && cart.items.length > 0) {
            console.log('🔍 getCart - Trước khi cập nhật tên:', {
                cartId: cart._id,
                itemsCount: cart.items.length,
                items: cart.items.map(item => ({
                    productId: item.productId,
                    productModel: item.productModel,
                    quantity: item.quantity,
                    price: item.price,
                    productName: item.productName
                }))
            });

            // Cập nhật tên sản phẩm cho tất cả items
            await updateProductNames(cart);

            console.log('🔍 getCart - Sau khi cập nhật tên:', {
                cartId: cart._id,
                itemsCount: cart.items.length,
                items: cart.items.map(item => ({
                    productId: item.productId,
                    productModel: item.productModel,
                    quantity: item.quantity,
                    price: item.price,
                    productName: item.productName
                }))
            });
        }

        console.log('🔍 getCart - Cart cuối cùng:', {
            cartId: cart?._id,
            itemsCount: cart?.items?.length || 0,
            items: cart?.items?.map(item => ({
                productId: item.productId,
                productModel: item.productModel,
                quantity: item.quantity,
                price: item.price,
                productName: item.productName,
                unit: item.unit,
                originalPrice: item.originalPrice,
                discountPercentage: item.discountPercentage
            })) || []
        });

        if (!cart) {
            // Tạo giỏ hàng mới nếu chưa có
            cart = new Cart({ userId, items: [] });
            await cart.save();
        }

        res.json({
            success: true,
            data: cart
        });
    } catch (error) {
        console.error('Error getting cart:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi lấy giỏ hàng',
            error: error.message
        });
    }
};

// Thêm sản phẩm vào giỏ hàng
const addToCart = async (req, res) => {
    try {
        const userId = req.user.id;
        const { productId, productModel, quantity = 1, flashSalePrice, flashSaleDiscount } = req.body;

        console.log('🔍 AddToCart - Dữ liệu nhận được:', { userId, productId, productModel, quantity, flashSalePrice, flashSaleDiscount });

        if (!productId || !productModel) {
            return res.status(400).json({
                success: false,
                message: 'Thiếu thông tin sản phẩm'
            });
        }

        // Kiểm tra sản phẩm tồn tại và có sẵn
        let product;
        console.log('🔍 addToCart - Tìm sản phẩm với:', { productId, productModel });

        switch (productModel) {
            case 'Fruit':
                product = await Fruit.findById(productId);
                console.log('🔍 addToCart - Fruit.findById result:', product);
                break;
            case 'Cake':
                product = await Cake.findById(productId);
                console.log('🔍 addToCart - Cake.findById result:', product);
                break;
            case 'Juice':
                product = await Juice.findById(productId);
                console.log('🔍 addToCart - Juice.findById result:', product);
                break;
            case 'FreshFlower':
                product = await FreshFlower.findById(productId);
                console.log('🔍 addToCart - FreshFlower.findById result:', product);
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
                message: 'Sản phẩm không tồn tại'
            });
        }

        console.log('🔍 Sản phẩm được tìm thấy:', {
            _id: product._id,
            name: product.name,
            title: product.title,
            price: product.price,
            stock: product.stock,
            unit: product.unit
        });

        if (product.status !== 'active') {
            return res.status(400).json({
                success: false,
                message: 'Sản phẩm không khả dụng'
            });
        }

        if (product.stock < quantity) {
            return res.status(400).json({
                success: false,
                message: 'Số lượng sản phẩm không đủ'
            });
        }

        // Tìm hoặc tạo giỏ hàng
        let cart = await Cart.findOne({ userId });
        if (!cart) {
            cart = new Cart({ userId, items: [] });
        }

        // Kiểm tra sản phẩm đã có trong giỏ hàng chưa
        const existingItemIndex = cart.items.findIndex(
            item => item.productId.toString() === productId && item.productModel === productModel
        );

        if (existingItemIndex > -1) {
            // Cập nhật số lượng nếu đã có
            cart.items[existingItemIndex].quantity += quantity;

            // Cập nhật giá flash sale nếu có
            if (flashSalePrice !== undefined) {
                cart.items[existingItemIndex].price = flashSalePrice;
            }
            if (flashSaleDiscount !== undefined) {
                cart.items[existingItemIndex].discountPercentage = flashSaleDiscount;
            }

            // Cập nhật tên sản phẩm và hình ảnh nếu chưa có
            if (!cart.items[existingItemIndex].productName || cart.items[existingItemIndex].productName === 'Không có tên') {
                cart.items[existingItemIndex].productName = product.name || product.title || 'Không có tên';
                console.log('🔍 addToCart - Cập nhật productName cho item hiện có:', cart.items[existingItemIndex].productName);
            }
            if (!cart.items[existingItemIndex].productImage || cart.items[existingItemIndex].productImage === '/images/default-fruit.jpg') {
                cart.items[existingItemIndex].productImage = product.images?.[0]?.url || '/images/default-fruit.jpg';
                console.log('🔍 addToCart - Cập nhật productImage cho item hiện có:', cart.items[existingItemIndex].productImage);
            }
        } else {
            // Thêm sản phẩm mới
            const finalPrice = flashSalePrice || product.price;
            const finalOriginalPrice = product.originalPrice || product.price;
            const finalDiscountPercentage = flashSaleDiscount || product.discountPercentage || 0;

            const newItem = {
                productId,
                productModel,
                quantity,
                price: finalPrice,
                originalPrice: finalOriginalPrice,
                discountPercentage: finalDiscountPercentage,
                unit: product.unit,
                productName: product.name || product.title || 'Không có tên',
                productImage: product.images?.[0]?.url || '/images/default-fruit.jpg'
            };

            console.log('🔍 addToCart - Item mới sẽ được thêm:', newItem);
            cart.items.push(newItem);

            console.log('🔍 Item được thêm vào giỏ hàng:', {
                productId,
                productModel,
                quantity,
                price: finalPrice,
                originalPrice: finalOriginalPrice,
                discountPercentage: finalDiscountPercentage,
                unit: product.unit
            });
        }

        await cart.save();

        console.log('🔍 Giỏ hàng sau khi lưu:', {
            cartId: cart._id,
            userId: cart.userId,
            itemsCount: cart.items.length,
            items: cart.items.map(item => ({
                productId: item.productId,
                productModel: item.productModel,
                quantity: item.quantity,
                price: item.price
            }))
        });

        console.log('🔍 addToCart - Giỏ hàng cuối cùng:', {
            cartId: cart._id,
            itemsCount: cart.items.length,
            items: cart.items.map(item => ({
                productId: item.productId,
                productModel: item.productModel,
                quantity: item.quantity,
                price: item.price,
                productName: item.productName,
                unit: item.unit,
                originalPrice: item.originalPrice,
                discountPercentage: item.discountPercentage
            }))
        });

        res.json({
            success: true,
            message: 'Đã thêm sản phẩm vào giỏ hàng',
            data: cart
        });

    } catch (error) {
        console.error('Error adding to cart:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi thêm vào giỏ hàng',
            error: error.message
        });
    }
};

// Cập nhật số lượng sản phẩm trong giỏ hàng
const updateCartItem = async (req, res) => {
    try {
        const userId = req.user.id;
        const { productId, productModel, quantity } = req.body;

        if (!productId || !productModel || quantity === undefined || quantity === null) {
            return res.status(400).json({
                success: false,
                message: 'Thiếu thông tin cần thiết'
            });
        }

        if (quantity < 0) {
            return res.status(400).json({
                success: false,
                message: 'Số lượng không được âm'
            });
        }

        const cart = await Cart.findOne({ userId });
        if (!cart) {
            return res.status(404).json({
                success: false,
                message: 'Giỏ hàng không tồn tại'
            });
        }

        const itemIndex = cart.items.findIndex(
            item => item.productId.toString() === productId && item.productModel === productModel
        );

        if (itemIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Sản phẩm không có trong giỏ hàng'
            });
        }

        // Kiểm tra stock
        let product;
        switch (productModel) {
            case 'Fruit':
                product = await Fruit.findById(productId);
                break;
            case 'Cake':
                product = await Cake.findById(productId);
                break;
            case 'Juice':
                product = await Juice.findById(productId);
                break;
            case 'FreshFlower':
                product = await FreshFlower.findById(productId);
                break;
        }

        if (product && product.stock < quantity) {
            return res.status(400).json({
                success: false,
                message: 'Số lượng sản phẩm không đủ'
            });
        }

        cart.items[itemIndex].quantity = quantity;
        await cart.save();

        // Không cần populate nữa, sử dụng productName đã được lưu

        res.json({
            success: true,
            message: 'Đã cập nhật số lượng sản phẩm',
            data: cart
        });

    } catch (error) {
        console.error('Error updating cart item:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi cập nhật giỏ hàng',
            error: error.message
        });
    }
};

// Xóa sản phẩm khỏi giỏ hàng
const removeFromCart = async (req, res) => {
    try {
        const userId = req.user.id;
        const { productId, productModel } = req.body;

        if (!productId || !productModel) {
            return res.status(400).json({
                success: false,
                message: 'Thiếu thông tin sản phẩm'
            });
        }

        const cart = await Cart.findOne({ userId });
        if (!cart) {
            return res.status(404).json({
                success: false,
                message: 'Giỏ hàng không tồn tại'
            });
        }

        cart.items = cart.items.filter(
            item => !(item.productId.toString() === productId && item.productModel === productModel)
        );

        await cart.save();

        // Không cần populate nữa, sử dụng productName đã được lưu

        res.json({
            success: true,
            message: 'Đã xóa sản phẩm khỏi giỏ hàng',
            data: cart
        });

    } catch (error) {
        console.error('Error removing from cart:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi xóa sản phẩm khỏi giỏ hàng',
            error: error.message
        });
    }
};

// Xóa toàn bộ giỏ hàng
const clearCart = async (req, res) => {
    try {
        const userId = req.user.id;

        const cart = await Cart.findOne({ userId });
        if (!cart) {
            return res.status(404).json({
                success: false,
                message: 'Giỏ hàng không tồn tại'
            });
        }

        cart.items = [];
        await cart.save();

        res.json({
            success: true,
            message: 'Đã xóa toàn bộ giỏ hàng',
            data: cart
        });

    } catch (error) {
        console.error('Error clearing cart:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi xóa giỏ hàng',
            error: error.message
        });
    }
};

// Áp dụng voucher vào giỏ hàng
const applyVoucher = async (req, res) => {
    try {
        const userId = req.user.id;
        const { voucherCode } = req.body;

        if (!voucherCode) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng nhập mã voucher'
            });
        }

        // TODO: Kiểm tra voucher có hợp lệ không
        // const voucher = await Voucher.findOne({ code: voucherCode, status: 'active' });

        const cart = await Cart.findOne({ userId });
        if (!cart) {
            return res.status(404).json({
                success: false,
                message: 'Giỏ hàng không tồn tại'
            });
        }

        if (cart.items.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Giỏ hàng trống'
            });
        }

        // TODO: Tính toán discount amount dựa trên voucher
        const discountAmount = 0; // Placeholder

        cart.appliedVoucher = {
            voucherId: null, // TODO: voucher._id
            discountAmount
        };

        await cart.save();

        // Không cần populate nữa, sử dụng productName đã được lưu

        res.json({
            success: true,
            message: 'Đã áp dụng voucher',
            data: cart
        });

    } catch (error) {
        console.error('Error applying voucher:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi áp dụng voucher',
            error: error.message
        });
    }
};

module.exports = {
    getCart,
    addToCart,
    updateCartItem,
    removeFromCart,
    clearCart,
    applyVoucher
};
