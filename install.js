#!/usr/bin/env node

/**
 * Installation script for AI Ant Swarm
 * Run with: node install.js
 */

const fs = require('fs');
const path = require('path');

console.log('🚀 AI Ant Swarm Installation\n');

// Check if .env exists
const envPath = path.join(__dirname, '.env');
const envSamplePath = path.join(__dirname, '.env-sample');

if (!fs.existsSync(envPath)) {
  if (fs.existsSync(envSamplePath)) {
    console.log('📋 Creating .env file from .env-sample...');
    fs.copyFileSync(envSamplePath, envPath);
    console.log('✅ .env file created');
    console.log('⚠️  Please edit .env and add your actual API keys');
  } else {
    console.log('❌ .env-sample file not found');
    process.exit(1);
  }
} else {
  console.log('✅ .env file already exists');
}

// Check if node_modules exists
const nodeModulesPath = path.join(__dirname, 'node_modules');
if (!fs.existsSync(nodeModulesPath)) {
  console.log('📦 Installing dependencies...');
  const { execSync } = require('child_process');
  try {
    execSync('npm install', { stdio: 'inherit' });
    console.log('✅ Dependencies installed');
  } catch (error) {
    console.log('❌ Failed to install dependencies:', error.message);
    process.exit(1);
  }
} else {
  console.log('✅ Dependencies already installed');
}

console.log('\n🎉 Installation complete!');
console.log('\nNext steps:');
console.log('1. Edit .env file and add your API keys');
console.log('2. Run: npm start');
console.log('3. Open http://localhost:3000 in your browser');
console.log('4. Start collaborating with AI agents!');
console.log('\nFor testing: node test-server.js');
