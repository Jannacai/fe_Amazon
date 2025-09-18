const express = require('express');
const router = express.Router();
const {
    getAllShopeeFoodDeals,
    getShopeeFoodDealById,
    createShopeeFoodDeal,
    updateShopeeFoodDeal,
    updateShopeeFoodDealStatus,
    deleteShopeeFoodDeal
} = require('../controllers/shopeeFoodDealController');

// Middleware xác thực token (nếu cần)
// const { authenticateToken } = require('../middleware/auth');

// Áp dụng middleware xác thực cho tất cả routes
// router.use(authenticateToken);

// Debug middleware
router.use((req, res, next) => {
    console.log(`🛣️ ShopeeFoodDeal Route: ${req.method} ${req.path}`);
    next();
});

// Routes cho ShopeeFood Deals
router.get('/', getAllShopeeFoodDeals);
router.get('/:id', getShopeeFoodDealById);
router.post('/', createShopeeFoodDeal);
router.put('/:id', updateShopeeFoodDeal);
router.patch('/:id/status', updateShopeeFoodDealStatus);
router.delete('/:id', deleteShopeeFoodDeal);

module.exports = router;
