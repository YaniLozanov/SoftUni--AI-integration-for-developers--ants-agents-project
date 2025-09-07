/**
 * Simple test script to verify server functionality
 * Run with: node test-server.js
 */

const https = require('https');
const http = require('http');

// Simple HTTP request function using built-in modules
function makeRequest(url, options) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const isHttps = urlObj.protocol === 'https:';
    const client = isHttps ? https : http;
    
    const requestOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port || (isHttps ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: options.headers || {}
    };

    const req = client.request(requestOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve({
            ok: res.statusCode >= 200 && res.statusCode < 300,
            status: res.statusCode,
            json: () => Promise.resolve(jsonData),
            text: () => Promise.resolve(data)
          });
        } catch (error) {
          resolve({
            ok: res.statusCode >= 200 && res.statusCode < 300,
            status: res.statusCode,
            json: () => Promise.reject(error),
            text: () => Promise.resolve(data)
          });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    if (options.body) {
      req.write(options.body);
    }
    
    req.end();
  });
}

const BASE_URL = 'http://localhost:3000';

async function testServer() {
  console.log('🧪 Testing AI Ant Swarm Server...\n');

  try {
    // Test 1: Server is running
    console.log('1. Testing server connectivity...');
    const response = await makeRequest(`${BASE_URL}/api/keys`);
    const data = await response.json();
    
    if (data.success) {
      console.log('✅ Server is running and responding');
      console.log(`   OpenAI Key: ${data.keys.OPENAI_API_KEY ? '✅ Loaded' : '❌ Missing'}`);
      console.log(`   Anthropic Key: ${data.keys.ANTHROPIC_API_KEY ? '✅ Loaded' : '❌ Missing'}`);
    } else {
      console.log('❌ Server responded with error:', data.error);
    }

    // Test 2: Test OpenAI endpoint (if key available)
    if (data.keys.OPENAI_API_KEY) {
      console.log('\n2. Testing OpenAI endpoint...');
      try {
        const openaiResponse = await makeRequest(`${BASE_URL}/api/openai`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: 'Say "Hello from test!"' }],
            max_tokens: 10
          })
        });
        
        const openaiData = await openaiResponse.json();
        if (openaiData.success) {
          console.log('✅ OpenAI endpoint working');
          console.log(`   Response: ${openaiData.data.choices[0].message.content}`);
        } else {
          console.log('❌ OpenAI endpoint error:', openaiData.error);
        }
      } catch (error) {
        console.log('❌ OpenAI test failed:', error.message);
      }
    } else {
      console.log('\n2. Skipping OpenAI test (no API key)');
    }

    // Test 3: Test Anthropic endpoint (if key available)
    if (data.keys.ANTHROPIC_API_KEY) {
      console.log('\n3. Testing Anthropic endpoint...');
      try {
        const anthropicResponse = await makeRequest(`${BASE_URL}/api/anthropic`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'claude-sonnet-4-20250514',
            messages: [{ role: 'user', content: 'Say "Hello from test!"' }],
            max_tokens: 10
          })
        });
        
        const anthropicData = await anthropicResponse.json();
        if (anthropicData.success) {
          console.log('✅ Anthropic endpoint working');
          console.log(`   Response: ${anthropicData.data.content[0].text}`);
        } else {
          console.log('❌ Anthropic endpoint error:', anthropicData.error);
        }
      } catch (error) {
        console.log('❌ Anthropic test failed:', error.message);
      }
    } else {
      console.log('\n3. Skipping Anthropic test (no API key)');
    }

    console.log('\n🎉 Server test completed!');
    console.log('\nTo start using the app:');
    console.log('1. Open http://localhost:3000 in your browser');
    console.log('2. Create some agents using "Add New Ant"');
    console.log('3. Select a discussion mode');
    console.log('4. Start collaborating!');

  } catch (error) {
    console.log('❌ Server test failed:', error.message);
    console.log('\nMake sure the server is running:');
    console.log('1. Run: npm start');
    console.log('2. Check that port 3000 is available');
    console.log('3. Verify your .env file is configured correctly');
  }
}

// Run the test
testServer();
