const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');
const { authenticateToken } = require('../middleware/auth');

// Tất cả routes đều yêu cầu authentication
router.use(authenticateToken);

// Lấy giỏ hàng
router.get('/', cartController.getCart);

// Thêm sản phẩm vào giỏ hàng
router.post('/add', cartController.addToCart);

// Cập nhật số lượng sản phẩm
router.put('/update', cartController.updateCartItem);

// Xóa sản phẩm khỏi giỏ hàng
router.delete('/remove', cartController.removeFromCart);

// Xóa toàn bộ giỏ hàng
router.delete('/clear', cartController.clearCart);

// Áp dụng voucher
router.post('/apply-voucher', cartController.applyVoucher);

module.exports = router;
