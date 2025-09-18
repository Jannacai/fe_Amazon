const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
    collectVoucher,
    getUserVouchers,
    useVoucher,
    removeUserVoucher
} = require('../controllers/userVoucherController');

// Thu thập voucher (POST)
router.post('/collect', authenticateToken, collectVoucher);

// Lấy danh sách voucher của user (GET)
router.get('/my-vouchers', authenticateToken, getUserVouchers);

// Sử dụng voucher (PUT)
router.put('/:userVoucherId/use', authenticateToken, useVoucher);

// Xóa voucher của user (DELETE)
router.delete('/:userVoucherId', authenticateToken, removeUserVoucher);

module.exports = router;
