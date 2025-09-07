#!/usr/bin/env node

/**
 * Debug script for AI Ant Swarm server
 * Run with: node debug-server.js
 */

const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

console.log('🔍 AI Ant Swarm Server Debug\n');

// Check .env file
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  console.log('✅ .env file found');
  
  // Load and check environment variables
  dotenv.config();
  
  const openaiKey = process.env.OPENAI_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  
  console.log(`OpenAI Key: ${openaiKey ? '✅ Present' : '❌ Missing'}`);
  console.log(`Anthropic Key: ${anthropicKey ? '✅ Present' : '❌ Missing'}`);
  
  if (openaiKey) {
    console.log(`OpenAI Key length: ${openaiKey.length} characters`);
    console.log(`OpenAI Key starts with: ${openaiKey.substring(0, 10)}...`);
  }
  
  if (anthropicKey) {
    console.log(`Anthropic Key length: ${anthropicKey.length} characters`);
    console.log(`Anthropic Key starts with: ${anthropicKey.substring(0, 10)}...`);
  }
} else {
  console.log('❌ .env file not found');
  console.log('Please create .env file from .env-sample');
}

// Check package.json
const packagePath = path.join(__dirname, 'package.json');
if (fs.existsSync(packagePath)) {
  console.log('\n✅ package.json found');
  const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  console.log(`Dependencies: ${Object.keys(packageJson.dependencies || {}).length} packages`);
} else {
  console.log('\n❌ package.json not found');
}

// Check node_modules
const nodeModulesPath = path.join(__dirname, 'node_modules');
if (fs.existsSync(nodeModulesPath)) {
  console.log('✅ node_modules found');
} else {
  console.log('❌ node_modules not found - run npm install');
}

// Check server.js
const serverPath = path.join(__dirname, 'server.js');
if (fs.existsSync(serverPath)) {
  console.log('✅ server.js found');
} else {
  console.log('❌ server.js not found');
}

console.log('\n🔧 Troubleshooting steps:');
console.log('1. Make sure .env file exists and has valid API keys');
console.log('2. Run: npm install');
console.log('3. Run: npm start');
console.log('4. Check server console for error messages');
console.log('5. Test with: npm test');
