const express = require('express');
const {
    getAllJuices,
    getJuiceById,
    createJuice,
    updateJuice,
    deleteJuice,
    updateStock,
    getCategories
} = require('../../controllers/juicesController');
const { authenticateToken, requireRole } = require('../../middleware/auth');
const { uploadMultipleImages, handleUploadError } = require('../../middleware/upload');

const router = express.Router();

// Public routes (không cần đăng nhập)
router.get('/', getAllJuices);
router.get('/categories', getCategories);
router.get('/:id', getJuiceById);

// Admin routes (cần đăng nhập và có quyền admin)
router.post('/', authenticateToken, requireRole(['admin', 'manager']), uploadMultipleImages, handleUploadError, createJuice);
router.put('/:id', authenticateToken, requireRole(['admin', 'manager']), uploadMultipleImages, handleUploadError, updateJuice);
router.delete('/:id', authenticateToken, requireRole(['admin', 'manager']), deleteJuice);
router.patch('/:id/stock', authenticateToken, requireRole(['admin', 'manager']), updateStock);

module.exports = router;
