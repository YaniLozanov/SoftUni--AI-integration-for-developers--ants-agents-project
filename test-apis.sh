#!/bin/bash

echo "🚀 AI Ant Swarm - API Keys Test"
echo "================================"

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python3 is not installed or not in PATH"
    echo "Please install Python from https://python.org"
    exit 1
fi

# Check if .env file exists
if [ ! -f .env ]; then
    echo "❌ .env file not found"
    echo "Please create .env file from .env-sample"
    exit 1
fi

# Install dependencies if needed
echo "📦 Installing Python dependencies..."
pip3 install -r requirements.txt

# Run the test
echo ""
echo "🧪 Running API tests..."
python3 test_api_keys.py

echo ""
echo "Press Enter to continue..."
read
