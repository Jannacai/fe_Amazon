const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Import controller
const {
    getAllMobileSliders,
    getMobileSliderById,
    createMobileSlider,
    updateMobileSlider,
    deleteMobileSlider,
    updateMobileSliderStatus,
    reorderMobileSliders,
    getActiveMobileSliders,
    incrementSliderViews,
    incrementSliderClicks
} = require('../controllers/mobileSliderController');

// Import middleware
const { authenticateToken } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

// Routes không cần xác thực (public)
router.get('/active', getActiveMobileSliders);
router.patch('/:id/views', incrementSliderViews);
router.patch('/:id/clicks', incrementSliderClicks);

// Routes cần xác thực (admin)
router.get('/', authenticateToken, getAllMobileSliders);
router.get('/:id', authenticateToken, getMobileSliderById);
router.post('/', authenticateToken, upload.array('images', 1), createMobileSlider);
router.put('/:id', authenticateToken, upload.array('images', 1), updateMobileSlider);
router.delete('/:id', authenticateToken, deleteMobileSlider);
router.patch('/:id/status', authenticateToken, updateMobileSliderStatus);
router.patch('/reorder', authenticateToken, reorderMobileSliders);

module.exports = router;















