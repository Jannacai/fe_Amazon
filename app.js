const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

// Import models để đảm bảo MongoDB tạo collections
require('./src/models/users.models');
require('./src/models/vouchers.models');
require('./src/models/userVouchers.models');
require('./src/models/fruits.models');
require('./src/models/cakes.models');
require('./src/models/juices.models');
require('./src/models/freshFlowers.models');
require('./src/models/cart.models');
require('./src/models/order.models');
require('./src/models/mobileAds.models');
require('./src/models/mobileSlider.models');
require('./src/models/shopeeFoodDeal.model');

const app = express();

// Middleware
app.use(cors({
    origin: 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Chỉ áp dụng JSON parsing cho các routes cần thiết
app.use('/api/auth', express.json());
app.use('/api/users', express.json());
app.use('/api/vouchers', express.json());
app.use('/api/user-vouchers', express.json());
app.use('/api/orders', express.json());
app.use('/api/cart', express.json());
app.use('/api/fruits', express.json());
app.use('/api/cakes', express.json());
app.use('/api/juices', express.json());
app.use('/api/fresh-flowers', express.json());
app.use('/api/mobile-ads', express.json());
app.use('/api/mobile-slider', express.json());
app.use('/api/flash-sale', express.json());
app.use('/api/shopee-food-deals', express.json());

// URL encoded parsing cho form data
app.use(express.urlencoded({ extended: true }));

// Debug: Log all registered routes
app._router.stack.forEach(function (r) {
    if (r.route && r.route.path) {
        console.log(`🛣️ Route: ${Object.keys(r.route.methods)} ${r.route.path}`);
    }
});

// Request logging middleware
app.use((req, res, next) => {
    console.log(`🌐 ${req.method} ${req.url} - ${new Date().toISOString()}`);
    next();
});

// Routes
const routes = require('./src/routers');
app.use('/api', routes);

// Debug: Log routes after registration
console.log('🔍 API routes registered. Testing cart routes...');

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('Connected to MongoDB'))
    .catch(err => console.error('MongoDB connection error:', err));

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('❌ Error middleware caught:', err.message);

    // Xử lý lỗi JSON parsing
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        console.error('❌ JSON parsing error:', err.message);
        return res.status(400).json({
            message: 'Dữ liệu JSON không hợp lệ',
            error: err.message
        });
    }

    // Xử lý các lỗi khác
    console.error(err.stack);
    res.status(500).json({ message: 'Có lỗi xảy ra!' });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({ message: 'API endpoint không tồn tại' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});