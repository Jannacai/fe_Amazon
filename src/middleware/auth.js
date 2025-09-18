const jwt = require('jsonwebtoken');

// Middleware xác thực token
const authenticateToken = (req, res, next) => {
    const token = req.headers['authorization']?.split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: 'Không có token' });
    }

    // Sử dụng secret tạm thời nếu không có env variable
    const secret = process.env.JWT_ACCESS_SECRET || 'your_jwt_access_secret_key_here_2024';
    jwt.verify(token, secret, (err, user) => {
        if (err) {
            return res.status(403).json({ message: 'Token không hợp lệ', error: err.message });
        }

        // Fix: Map the JWT payload to match what all controllers expect
        req.user = {
            id: user.userId,           // For cartController, orderController
            userId: user.userId,       // For authController, cakesController, etc.
            _id: user.userId,          // For mobileAdsController, mobileSliderController
            role: user.role,
            email: user.email
        };
        next();
    });
};

// Middleware kiểm tra quyền truy cập
const requireRole = (allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ message: 'Chưa đăng nhập' });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                message: 'Không có quyền truy cập',
                requiredRoles: allowedRoles,
                userRole: req.user.role
            });
        }

        next();
    };
};

// Middleware kiểm tra quyền admin
const requireAdmin = (req, res, next) => {
    return requireRole(['admin'])(req, res, next);
};

// Middleware kiểm tra quyền admin hoặc manager
const requireAdminOrManager = (req, res, next) => {
    return requireRole(['admin', 'manager'])(req, res, next);
};

module.exports = {
    authenticateToken,
    requireRole,
    requireAdmin,
    requireAdminOrManager
};
