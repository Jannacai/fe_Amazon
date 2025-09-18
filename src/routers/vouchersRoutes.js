const express = require('express');
const {
    getAllVouchers,
    getAllActiveVouchers,
    getVoucherById,
    getVoucherByCode,
    createVoucher,
    updateVoucher,
    deleteVoucher,
    updateVoucherStatus,
    validateVoucher
} = require('../controllers/vouchersController');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Public routes (không cần đăng nhập)
router.get('/validate', validateVoucher); // POST request để validate voucher
router.get('/:code', getVoucherByCode);
router.get('/public/active', getAllActiveVouchers); // Lấy danh sách voucher đang hoạt động

// Admin routes (cần đăng nhập và có quyền admin)
router.get('/', authenticateToken, requireRole(['admin', 'manager']), getAllVouchers);
router.get('/id/:id', authenticateToken, requireRole(['admin', 'manager']), getVoucherById);
router.post('/', authenticateToken, requireRole(['admin', 'manager']), createVoucher);
router.put('/:id', authenticateToken, requireRole(['admin', 'manager']), updateVoucher);
router.delete('/:id', authenticateToken, requireRole(['admin', 'manager']), deleteVoucher);
router.patch('/:id/status', authenticateToken, requireRole(['admin', 'manager']), updateVoucherStatus);

module.exports = router;
