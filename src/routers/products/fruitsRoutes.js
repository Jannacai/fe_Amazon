const express = require('express');
const {
    getAllFruits,
    getFruitById,
    createFruit,
    updateFruit,
    deleteFruit,
    updateStock,
    getCategories
} = require('../../controllers/fruitsController');
const { authenticateToken, requireRole } = require('../../middleware/auth');
const { uploadMultipleImages, handleUploadError } = require('../../middleware/upload');

const router = express.Router();

// Public routes (không cần đăng nhập)
router.get('/', getAllFruits);
router.get('/categories', getCategories);
router.get('/:id', getFruitById);

// Admin routes (cần đăng nhập và có quyền admin)
router.post('/', authenticateToken, requireRole(['admin', 'manager']), uploadMultipleImages, handleUploadError, createFruit);
router.put('/:id', authenticateToken, requireRole(['admin', 'manager']), uploadMultipleImages, handleUploadError, updateFruit);
router.delete('/:id', authenticateToken, requireRole(['admin', 'manager']), deleteFruit);
router.patch('/:id/stock', authenticateToken, requireRole(['admin', 'manager']), updateStock);

module.exports = router;
