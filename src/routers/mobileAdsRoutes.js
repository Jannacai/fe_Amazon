const express = require('express');
const router = express.Router();
const mobileAdsController = require('../controllers/mobileAdsController');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

// Debug middleware
router.use((req, res, next) => {
    console.log(`🛣️ MobileAds Route: ${req.method} ${req.path}`);
    next();
});

// Public routes - không cần xác thực
router.get('/', mobileAdsController.getAllMobileAds);
router.get('/:id', mobileAdsController.getMobileAdById);

// Protected routes - cần xác thực và quyền admin
router.post('/',
    authenticateToken,
    requireRole(['admin', 'manager']),
    upload.single('image'),
    mobileAdsController.createMobileAd
);

router.put('/:id',
    authenticateToken,
    requireRole(['admin', 'manager']),
    upload.single('image'),
    mobileAdsController.updateMobileAd
);

router.delete('/:id',
    authenticateToken,
    requireRole(['admin', 'manager']),
    mobileAdsController.deleteMobileAd
);

router.patch('/:id/status',
    authenticateToken,
    requireRole(['admin', 'manager']),
    mobileAdsController.toggleMobileAdStatus
);

router.patch('/reorder',
    authenticateToken,
    requireRole(['admin', 'manager']),
    mobileAdsController.reorderMobileAds
);

module.exports = router;
