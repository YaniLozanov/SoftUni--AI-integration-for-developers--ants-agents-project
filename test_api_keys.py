#!/usr/bin/env python3
"""
API Keys Test Script for AI Ant Swarm
Tests OpenAI and Anthropic API keys loaded from .env file
Run with: python test_api_keys.py
"""

import os
import sys
import json
import requests
from dotenv import load_dotenv
from typing import Dict, Optional, Tuple

def load_environment() -> Dict[str, Optional[str]]:
    """Load API keys from .env file"""
    print("🔍 Loading environment variables...")
    
    # Check if .env file exists
    if not os.path.exists('.env'):
        print("❌ .env file not found!")
        print("Please create .env file from .env-sample and add your API keys")
        return {'openai': None, 'anthropic': None}
    
    # Try to load .env file with error handling
    try:
        load_dotenv()
        print("✅ .env file loaded successfully")
    except Exception as e:
        print(f"⚠️  Warning: Could not parse .env file: {e}")
        print("Trying to read .env file manually...")
        
        # Manual parsing as fallback
        try:
            with open('.env', 'r') as f:
                for line in f:
                    line = line.strip()
                    if line and not line.startswith('#') and '=' in line:
                        key, value = line.split('=', 1)
                        key = key.strip()
                        value = value.strip().strip('"\'')  # Remove quotes
                        os.environ[key] = value
            print("✅ .env file read manually")
        except Exception as e2:
            print(f"❌ Failed to read .env file: {e2}")
            return {'openai': None, 'anthropic': None}
    
    # Get API keys
    openai_key = os.getenv('OPENAI_API_KEY')
    anthropic_key = os.getenv('ANTHROPIC_API_KEY')
    
    # Remove quotes if present (common issue with .env files)
    if openai_key:
        openai_key = openai_key.strip('"\'')
    if anthropic_key:
        anthropic_key = anthropic_key.strip('"\'')
    
    # Additional validation
    if openai_key and openai_key.startswith('your-'):
        print("⚠️  OpenAI key appears to be placeholder text")
        openai_key = None
    if anthropic_key and anthropic_key.startswith('your-'):
        print("⚠️  Anthropic key appears to be placeholder text")
        anthropic_key = None
    
    return {
        'openai': openai_key,
        'anthropic': anthropic_key
    }

def test_openai_api(api_key: str) -> Tuple[bool, str]:
    """Test OpenAI API with a simple request"""
    print("\n🤖 Testing OpenAI API...")
    print(f"Using API key: {api_key}")
    
    if not api_key:
        return False, "No API key provided"
    
    url = "https://api.openai.com/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    
    payload = {
        "model": "gpt-4o-mini",
        "messages": [
            {"role": "user", "content": "Say 'Hello from Python test!' and nothing else."}
        ],
        "max_tokens": 20,
        "temperature": 0.7
    }
    
    try:
        print(f"Making request to: {url}")
        print(f"Headers: {json.dumps(headers, indent=2)}")
        print(f"Payload: {json.dumps(payload, indent=2)}")
        
        response = requests.post(url, headers=headers, json=payload, timeout=30)
        
        if response.status_code == 200:
            data = response.json()
            message = data['choices'][0]['message']['content'].strip()
            return True, f"✅ Success: {message}"
        else:
            error_data = response.json() if response.headers.get('content-type', '').startswith('application/json') else response.text
            return False, f"❌ Error {response.status_code}: {error_data}"
            
    except requests.exceptions.RequestException as e:
        return False, f"❌ Request failed: {str(e)}"
    except Exception as e:
        return False, f"❌ Unexpected error: {str(e)}"

def test_anthropic_api(api_key: str) -> Tuple[bool, str]:
    """Test Anthropic API with a simple request"""
    print("\n🧠 Testing Anthropic API...")
    print(f"Using API key: {api_key}")
    
    if not api_key:
        return False, "No API key provided"
    
    url = "https://api.anthropic.com/v1/messages"
    headers = {
        "x-api-key": api_key,
        "Content-Type": "application/json",
        "anthropic-version": "2023-06-01"
    }
    
    payload = {
        "model": "claude-sonnet-4-20250514",
        "max_tokens": 20,
        "messages": [
            {"role": "user", "content": "Say 'Hello from Python test!' and nothing else."}
        ]
    }
    
    try:
        print(f"Making request to: {url}")
        print(f"Headers: {json.dumps(headers, indent=2)}")
        print(f"Payload: {json.dumps(payload, indent=2)}")
        
        response = requests.post(url, headers=headers, json=payload, timeout=30)
        
        if response.status_code == 200:
            data = response.json()
            message = data['content'][0]['text'].strip()
            return True, f"✅ Success: {message}"
        else:
            error_data = response.json() if response.headers.get('content-type', '').startswith('application/json') else response.text
            return False, f"❌ Error {response.status_code}: {error_data}"
            
    except requests.exceptions.RequestException as e:
        return False, f"❌ Request failed: {str(e)}"
    except Exception as e:
        return False, f"❌ Unexpected error: {str(e)}"

def check_dependencies():
    """Check if required Python packages are installed"""
    print("📦 Checking dependencies...")
    
    missing_packages = []
    
    try:
        import requests
        print("✅ requests package found")
    except ImportError:
        missing_packages.append("requests")
    
    try:
        import dotenv
        print("✅ python-dotenv package found")
    except ImportError:
        missing_packages.append("python-dotenv")
    
    if missing_packages:
        print(f"\n❌ Missing packages: {', '.join(missing_packages)}")
        print("Install them with:")
        print(f"pip install {' '.join(missing_packages)}")
        return False
    
    return True

def main():
    """Main test function"""
    print("🚀 AI Ant Swarm - API Keys Test")
    print("=" * 50)
    
    # Check dependencies
    if not check_dependencies():
        sys.exit(1)
    
    # Load environment variables
    keys = load_environment()
    
    # Display key status
    print(f"\n🔑 API Keys Status:")
    print(f"OpenAI Key: {'✅ Present' if keys['openai'] else '❌ Missing'}")
    print(f"Anthropic Key: {'✅ Present' if keys['anthropic'] else '❌ Missing'}")
    
    if keys['openai']:
        print(f"OpenAI Key length: {len(keys['openai'])} characters")
        print(f"OpenAI Key starts with: {keys['openai'][:10]}...")
        print(f"OpenAI Key (full): {keys['openai']}")
    
    if keys['anthropic']:
        print(f"Anthropic Key length: {len(keys['anthropic'])} characters")
        print(f"Anthropic Key starts with: {keys['anthropic'][:10]}...")
        print(f"Anthropic Key (full): {keys['anthropic']}")
    
    # Test APIs
    results = {}
    
    if keys['openai']:
        success, message = test_openai_api(keys['openai'])
        results['openai'] = (success, message)
        print(message)
    else:
        print("\n🤖 Skipping OpenAI test (no API key)")
        results['openai'] = (False, "No API key")
    
    if keys['anthropic']:
        success, message = test_anthropic_api(keys['anthropic'])
        results['anthropic'] = (success, message)
        print(message)
    else:
        print("\n🧠 Skipping Anthropic test (no API key)")
        results['anthropic'] = (False, "No API key")
    
    # Summary
    print("\n" + "=" * 50)
    print("📊 Test Summary:")
    
    openai_success = results['openai'][0]
    anthropic_success = results['anthropic'][0]
    
    print(f"OpenAI API: {'✅ Working' if openai_success else '❌ Failed'}")
    print(f"Anthropic API: {'✅ Working' if anthropic_success else '❌ Failed'}")
    
    if openai_success and anthropic_success:
        print("\n🎉 All APIs are working correctly!")
        print("You can now use the AI Ant Swarm application.")
    elif openai_success or anthropic_success:
        print(f"\n⚠️  Partial success - {'OpenAI' if openai_success else 'Anthropic'} is working")
        print("You can use the working API, but some features may be limited.")
    else:
        print("\n❌ No APIs are working. Please check your API keys and internet connection.")
        print("\nTroubleshooting:")
        print("1. Verify your .env file exists and has correct API keys")
        print("2. Check that API keys are valid and have sufficient credits")
        print("3. Ensure you have internet connectivity")
        print("4. Try running: pip install requests python-dotenv")
    
    return openai_success or anthropic_success

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
