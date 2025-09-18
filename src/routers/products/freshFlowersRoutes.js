const express = require('express');
const {
    getAllFreshFlowers,
    getFreshFlowerById,
    createFreshFlower,
    updateFreshFlower,
    deleteFreshFlower,
    updateStock,
    getCategories
} = require('../../controllers/freshFlowersController');
const { authenticateToken, requireRole } = require('../../middleware/auth');
const { uploadMultipleImages, handleUploadError } = require('../../middleware/upload');

const router = express.Router();

// Public routes (không cần đăng nhập)
router.get('/', getAllFreshFlowers);
router.get('/categories', getCategories);
router.get('/:id', getFreshFlowerById);

// Admin routes (cần đăng nhập và có quyền admin)
router.post('/',
    authenticateToken,
    requireRole(['admin', 'manager']),
    uploadMultipleImages,
    handleUploadError,
    createFreshFlower
);
router.put('/:id', authenticateToken, requireRole(['admin', 'manager']), uploadMultipleImages, handleUploadError, updateFreshFlower);
router.delete('/:id', authenticateToken, requireRole(['admin', 'manager']), deleteFreshFlower);
router.patch('/:id/stock', authenticateToken, requireRole(['admin', 'manager']), updateStock);

module.exports = router;
