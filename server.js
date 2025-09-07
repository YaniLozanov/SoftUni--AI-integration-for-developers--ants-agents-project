const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const https = require('https');
const http = require('http');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.'));

// Helper function to remove quotes from environment variables
function cleanEnvValue(value) {
  if (typeof value === 'string') {
    return value.replace(/^["']|["']$/g, '');
  }
  return value;
}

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

// Get API keys from environment
const getApiKeys = () => {
  const openaiKey = cleanEnvValue(process.env.OPENAI_API_KEY);
  const anthropicKey = cleanEnvValue(process.env.ANTHROPIC_API_KEY);
  
  return {
    openai: openaiKey || '',
    anthropic: anthropicKey || ''
  };
};

// API endpoint to get keys
app.get('/api/keys', (req, res) => {
  try {
    const keys = getApiKeys();
    res.json({
      success: true,
      keys: {
        OPENAI_API_KEY: keys.openai,
        ANTHROPIC_API_KEY: keys.anthropic
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to load API keys from server'
    });
  }
});

// OpenAI API proxy
app.post('/api/openai', async (req, res) => {
  try {
    console.log('OpenAI API request received');
    const keys = getApiKeys();
    
    if (!keys.openai) {
      console.log('OpenAI API key not found');
      return res.status(400).json({
        success: false,
        error: 'OpenAI API key not found in server environment'
      });
    }

    const { model, messages, temperature, top_p, max_tokens } = req.body;
    console.log('Making OpenAI API call with model:', model);

    const response = await makeRequest('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${keys.openai}`
      },
      body: JSON.stringify({
        model: model || 'gpt-4o-mini',
        messages: messages || [],
        temperature: temperature || 1,
        top_p: top_p || 1,
        max_tokens: max_tokens || 256
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenAI API error:', response.status, errorText);
      throw new Error(`OpenAI API error ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    console.log('OpenAI API call successful');
    res.json({
      success: true,
      data: data
    });

  } catch (error) {
    console.error('OpenAI proxy error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Anthropic API proxy
app.post('/api/anthropic', async (req, res) => {
  try {
    console.log('Anthropic API request received');
    const keys = getApiKeys();
    
    if (!keys.anthropic) {
      console.log('Anthropic API key not found');
      return res.status(400).json({
        success: false,
        error: 'Anthropic API key not found in server environment'
      });
    }

    const { model, messages, system, temperature, top_p, max_tokens, tools } = req.body;
    console.log('Making Anthropic API call with model:', model);

    const response = await makeRequest('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': keys.anthropic,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: model || 'claude-sonnet-4-20250514',
        messages: messages || [],
        system: system || '',
        temperature: temperature || 1,
        top_p: top_p || 1,
        max_tokens: max_tokens || 1024,
        ...(tools ? { tools } : {})
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Anthropic API error:', response.status, errorText);
      throw new Error(`Anthropic API error ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    console.log('Anthropic API call successful');
    res.json({
      success: true,
      data: data
    });

  } catch (error) {
    console.error('Anthropic proxy error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Serve the main application
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 AI Ant Swarm server running on http://localhost:${PORT}`);
  console.log(`📁 Serving static files from: ${__dirname}`);
  
  const keys = getApiKeys();
  console.log(`🔑 OpenAI API Key: ${keys.openai ? '✅ Loaded' : '❌ Missing'}`);
  console.log(`🔑 Anthropic API Key: ${keys.anthropic ? '✅ Loaded' : '❌ Missing'}`);
  
  if (!keys.openai || !keys.anthropic) {
    console.log('⚠️  Some API keys are missing. Please check your .env file.');
  }
});

module.exports = app;
