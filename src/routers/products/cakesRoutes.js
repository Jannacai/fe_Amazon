const express = require('express');
const {
    getAllCakes,
    getCakeById,
    createCake,
    updateCake,
    deleteCake,
    updateStock,
    getCategories
} = require('../../controllers/cakesController');
const { authenticateToken, requireRole } = require('../../middleware/auth');
const { uploadMultipleImages, handleUploadError } = require('../../middleware/upload');

const router = express.Router();

// Public routes (không cần đăng nhập)
router.get('/', getAllCakes);
router.get('/categories', getCategories);
router.get('/:id', getCakeById);

// Admin routes (cần đăng nhập và có quyền admin)
router.post('/', authenticateToken, requireRole(['admin', 'manager']), uploadMultipleImages, handleUploadError, createCake);
router.put('/:id', authenticateToken, requireRole(['admin', 'manager']), uploadMultipleImages, handleUploadError, updateCake);
router.delete('/:id', authenticateToken, requireRole(['admin', 'manager']), deleteCake);
router.patch('/:id/stock', authenticateToken, requireRole(['admin', 'manager']), updateStock);

module.exports = router;
