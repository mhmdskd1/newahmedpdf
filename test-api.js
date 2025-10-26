const fetch = require('node-fetch');

async function testAPI() {
  try {
    const response = await fetch('http://localhost:3001/api/reports/company-profits', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const status = response.status;
    const data = await response.json();

    console.log('HTTP Status:', status);
    console.log('Response Data:', JSON.stringify(data, null, 2));

  } catch (error) {
    console.error('Error testing API:', error.message);
  }
}

testAPI();