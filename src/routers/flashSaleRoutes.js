const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
    getAllFlashSales,
    getActiveFlashSales,
    getFlashSaleById,
    createFlashSale,
    updateFlashSale,
    deleteFlashSale,
    toggleFlashSaleStatus,
    reorderFlashSales,
    incrementSoldQuantity
} = require('../controllers/flashSaleController');

// Public routes (không cần authentication)
router.get('/active', getActiveFlashSales); // Lấy flash sale đang hoạt động
router.get('/:id', getFlashSaleById); // Lấy flash sale theo ID

// Protected routes (cần authentication)
router.get('/', authenticateToken, getAllFlashSales); // Lấy tất cả flash sale (admin)
router.post('/', authenticateToken, createFlashSale); // Tạo flash sale mới
router.put('/:id', authenticateToken, updateFlashSale); // Cập nhật flash sale
router.delete('/:id', authenticateToken, deleteFlashSale); // Xóa flash sale
router.patch('/:id/status', authenticateToken, toggleFlashSaleStatus); // Thay đổi trạng thái
router.patch('/:id/sold', authenticateToken, incrementSoldQuantity); // Tăng số lượng đã bán
router.post('/reorder', authenticateToken, reorderFlashSales); // Sắp xếp lại thứ tự

module.exports = router;















