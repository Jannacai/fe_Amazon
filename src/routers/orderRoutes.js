const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authenticateToken, requireAdminOrManager } = require('../middleware/auth');

// Routes cho user thường
router.use(authenticateToken);

// Tạo đơn hàng
router.post('/', orderController.createOrder);

// Lấy danh sách đơn hàng của user
router.get('/my-orders', orderController.getUserOrders);

// Lấy chi tiết đơn hàng
router.get('/:orderId', orderController.getOrderDetail);

// Hủy đơn hàng
router.put('/:orderId/cancel', orderController.cancelOrder);

// Routes cho admin/manager
router.use(requireAdminOrManager);

// Lấy tất cả đơn hàng
router.get('/', orderController.getAllOrders);

// Cập nhật trạng thái đơn hàng
router.put('/:orderId/status', orderController.updateOrderStatus);

// Lấy thống kê đơn hàng
router.get('/stats/overview', orderController.getOrderStats);

module.exports = router;
