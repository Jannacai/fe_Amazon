"use strict";

const express = require('express');
const router = express.Router();

// Import các routes
const authRoutes = require('./auth/authRoutes');
const cartRoutes = require('./cartRoutes');
const orderRoutes = require('./orderRoutes');
const flashSaleRoutes = require('./flashSaleRoutes');
const mobileAdsRoutes = require('./mobileAdsRoutes');
const mobileSliderRoutes = require('./mobileSliderRoutes');
const voucherRoutes = require('./vouchersRoutes');

// Product routes
const fruitsRoutes = require('./products/fruitsRoutes');
const cakesRoutes = require('./products/cakesRoutes');
const juicesRoutes = require('./products/juicesRoutes');
const freshFlowersRoutes = require('./products/freshFlowersRoutes');

// Shipping address routes
const shippingAddressRoutes = require('./shippingAddressRoutes');

// User voucher routes
const userVoucherRoutes = require('./userVoucherRoutes');

// ShopeeFood Deal routes
const shopeeFoodDealRoutes = require('./shopeeFoodDealRoutes');

// Sử dụng các routes
router.use('/auth', authRoutes);
router.use('/cart', cartRoutes);
router.use('/orders', orderRoutes);
router.use('/flash-sale', flashSaleRoutes);
router.use('/mobile-ads', mobileAdsRoutes);
router.use('/mobile-slider', mobileSliderRoutes);
router.use('/vouchers', voucherRoutes);

// Product routes
router.use('/fruits', fruitsRoutes);
router.use('/cakes', cakesRoutes);
router.use('/juices', juicesRoutes);
router.use('/fresh-flowers', freshFlowersRoutes);

// Shipping address routes
router.use('/users', shippingAddressRoutes);

// User voucher routes
router.use('/user-vouchers', userVoucherRoutes);

// ShopeeFood Deal routes
router.use('/shopee-food-deals', shopeeFoodDealRoutes);

module.exports = router;