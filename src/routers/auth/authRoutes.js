"use strict";

const express = require('express');
const { register, login, refreshToken, getMe, updateUserProfile } = require('../../controllers/authController');
const { authenticateToken } = require('../../middleware/auth');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/refresh-token', refreshToken);
router.get('/me', authenticateToken, getMe);
router.put('/update-profile', authenticateToken, updateUserProfile);

module.exports = router;