// Test script để kiểm tra Mobile Ads API
const axios = require('axios');

async function testMobileAdsAPI() {
    try {
        console.log('🧪 Testing Mobile Ads API...');

        const response = await axios.get('http://localhost:5000/api/mobile-ads', {
            params: {
                status: 'true',
                limit: 10,
                sortBy: 'order',
                sortOrder: 'asc'
            }
        });

        console.log('✅ API Response:', response.status);
        console.log('📦 Data:', JSON.stringify(response.data, null, 2));

    } catch (error) {
        console.error('❌ API Error:', error.response?.status, error.response?.data || error.message);
        console.error('❌ Full error:', error);
    }
}

// Chạy test
testMobileAdsAPI();
