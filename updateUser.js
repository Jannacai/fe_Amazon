const mongoose = require('mongoose');
require('dotenv').config();

// Kết nối MongoDB
mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('Connected to MongoDB'))
    .catch(err => console.error('MongoDB connection error:', err));

// Import User model
const User = require('./src/models/users.models');

async function updateUsers() {
    try {
        // Tìm tất cả users không có fullName
        const usersWithoutFullName = await User.find({ fullName: { $exists: false } });
        console.log('Users without fullName:', usersWithoutFullName.length);

        if (usersWithoutFullName.length > 0) {
            // Cập nhật từng user
            for (const user of usersWithoutFullName) {
                // Tạo fullName từ email (tạm thời)
                const emailPrefix = user.email.split('@')[0];
                const fullName = emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1);

                await User.findByIdAndUpdate(user._id, {
                    fullName: fullName,
                    phone: '0900000000', // Số mặc định
                    address: 'Chưa cập nhật',
                    city: 'Hồ Chí Minh',
                    district: 'Quận 1',
                    ward: 'Phường Bến Nghé'
                });

                console.log(`Updated user ${user.email} with fullName: ${fullName}`);
            }
        }

        // Kiểm tra lại
        const allUsers = await User.find({});
        console.log('\nAll users after update:');
        allUsers.forEach(user => {
            console.log(`- ${user.email}: ${user.fullName || 'NO FULLNAME'}`);
        });

    } catch (error) {
        console.error('Error updating users:', error);
    } finally {
        mongoose.connection.close();
    }
}

updateUsers();
