// Test script để kiểm tra ShopeeFood API
const axios = require('axios');

async function testShopeeFoodAPI() {
    try {
        console.log('🧪 Testing ShopeeFood API...');

        const response = await axios.get('http://localhost:5000/api/shopee-food-deals');
        console.log('✅ API Response:', response.status);
        console.log('📦 Data:', JSON.stringify(response.data, null, 2));

    } catch (error) {
        console.error('❌ API Error:', error.response?.status, error.response?.data || error.message);
    }
}

// Chạy test
testShopeeFoodAPI();
