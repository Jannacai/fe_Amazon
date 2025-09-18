const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../../src/models/users.models');

// Đăng ký
const register = async (req, res) => {
    const { email, password, fullName, phone, address, city, district, ward } = req.body;

    try {
        console.log('Register data:', { email, fullName, phone, address, city, district, ward });

        // Validation
        if (!email || !password || !fullName || !phone || !address || !city || !district || !ward) {
            return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin' });
        }

        // Validate phone number (Vietnamese format)
        const phoneRegex = /^(0|\+84)(3[2-9]|5[689]|7[06-9]|8[1-689]|9[0-46-9])[0-9]{7}$/;
        if (!phoneRegex.test(phone)) {
            return res.status(400).json({ message: 'Số điện thoại không hợp lệ' });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'Email đã tồn tại' });
        }

        const existingPhone = await User.findOne({ phone });
        if (existingPhone) {
            return res.status(400).json({ message: 'Số điện thoại đã được sử dụng' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = new User({
            email,
            password: hashedPassword,
            fullName,
            phone,
            address,
            city,
            district,
            ward,
            role: 'customer',
        });

        await user.save();

        res.status(201).json({ message: 'Đăng ký thành công' });
    } catch (error) {
        console.error('Register error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Đăng nhập
const login = async (req, res) => {
    const { email, password } = req.body;

    try {
        console.log('Login data:', { email, password });
        const user = await User.findOne({ email });
        if (!user) {
            console.log('User not found for email:', email);
            return res.status(400).json({ message: 'Email hoặc mật khẩu không đúng' });
        }

        console.log('User found:', user.email);
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            console.log('Password mismatch for user:', email);
            return res.status(400).json({ message: 'Email hoặc mật khẩu không đúng' });
        }

        const accessToken = jwt.sign(
            { userId: user._id, role: user.role },
            process.env.JWT_ACCESS_SECRET || 'your_jwt_access_secret_key_here_2024',
            { expiresIn: '15m' }
        );

        const refreshToken = jwt.sign(
            { userId: user._id },
            process.env.JWT_REFRESH_SECRET || 'your_jwt_refresh_secret_key_here_2024',
            { expiresIn: '30d' }
        );

        user.refreshToken = refreshToken;
        await user.save();
        console.log('Login successful, tokens generated:', { accessToken, refreshToken });
        console.log('Login - User data being sent:', {
            email: user.email,
            fullName: user.fullName,
            phone: user.phone,
            address: user.address,
            city: user.city,
            district: user.district,
            ward: user.ward,
            role: user.role,
            customerLevel: user.customerLevel
        });

        res.status(200).json({
            message: 'Đăng nhập thành công',
            accessToken,
            refreshToken,
            user: {
                email: user.email,
                fullName: user.fullName,
                phone: user.phone,
                address: user.address,
                city: user.city,
                district: user.district,
                ward: user.ward,
                role: user.role,
                customerLevel: user.customerLevel || 'standard'
            },
        });
    } catch (error) {
        console.error('Login error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Làm mới access token
const refreshToken = async (req, res) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
        return res.status(401).json({ message: 'Không tìm thấy refresh token' });
    }

    try {
        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || 'your_jwt_refresh_secret_key_here_2024');
        const user = await User.findById(decoded.userId);

        if (!user || user.refreshToken !== refreshToken) {
            return res.status(403).json({ message: 'Refresh token không hợp lệ' });
        }

        const accessToken = jwt.sign(
            { userId: user._id, role: user.role },
            process.env.JWT_ACCESS_SECRET,
            { expiresIn: '15m' }
        );

        res.status(200).json({ accessToken });
    } catch (error) {
        console.error('Refresh token error:', error.message);
        res.status(403).json({ message: 'Refresh token không hợp lệ', error: error.message });
    }
};

// Lấy thông tin người dùng
const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId).select('-password -refreshToken');
        if (!user) {
            return res.status(404).json({ message: 'Người dùng không tồn tại' });
        }
        res.status(200).json({ user });
    } catch (error) {
        console.error('Get me error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

// Cập nhật thông tin người dùng
const updateUserProfile = async (req, res) => {
    try {
        const { fullName, phone, address, city, district, ward } = req.body;
        const userId = req.user.userId;

        console.log('Update profile request:', { userId, fullName, phone, address, city, district, ward });

        // Validation
        if (!fullName || !phone || !address || !city || !district || !ward) {
            return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin' });
        }

        // Validate phone number (Vietnamese format)
        const phoneRegex = /^(0|\+84)(3[2-9]|5[689]|7[06-9]|8[1-689]|9[0-46-9])[0-9]{7}$/;
        if (!phoneRegex.test(phone)) {
            return res.status(400).json({ message: 'Số điện thoại không hợp lệ' });
        }

        // Kiểm tra phone number có bị trùng với user khác không
        const existingPhone = await User.findOne({ phone, _id: { $ne: userId } });
        if (existingPhone) {
            return res.status(400).json({ message: 'Số điện thoại đã được sử dụng bởi tài khoản khác' });
        }

        // Cập nhật thông tin user
        const updatedUser = await User.findByIdAndUpdate(
            userId,
            {
                fullName,
                phone,
                address,
                city,
                district,
                ward
            },
            { new: true, runValidators: true }
        ).select('-password -refreshToken');

        if (!updatedUser) {
            return res.status(404).json({ message: 'Người dùng không tồn tại' });
        }

        console.log('Profile updated successfully:', updatedUser.email);

        res.status(200).json({
            message: 'Cập nhật thông tin thành công',
            user: updatedUser
        });
    } catch (error) {
        console.error('Update profile error:', error.message);
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

module.exports = { register, login, refreshToken, getMe, updateUserProfile };