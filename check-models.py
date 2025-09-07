#!/usr/bin/env python3
"""
Model Availability Checker
Checks which AI models are available and working
Run with: python check-models.py
"""

import os
import json
import requests
from dotenv import load_dotenv

def load_environment():
    """Load API keys from .env file"""
    load_dotenv()
    
    # Manual parsing as fallback
    if not os.path.exists('.env'):
        print("❌ .env file not found!")
        return None, None
    
    try:
        with open('.env', 'r') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, value = line.split('=', 1)
                    key = key.strip()
                    value = value.strip().strip('"\'')
                    os.environ[key] = value
    except Exception as e:
        print(f"❌ Error reading .env file: {e}")
        return None, None
    
    openai_key = os.getenv('OPENAI_API_KEY')
    anthropic_key = os.getenv('ANTHROPIC_API_KEY')
    
    return openai_key, anthropic_key

def check_openai_models(api_key):
    """Check available OpenAI models"""
    print("\n🤖 Checking OpenAI Models...")
    
    if not api_key:
        print("❌ No OpenAI API key provided")
        return []
    
    url = "https://api.openai.com/v1/models"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    
    try:
        response = requests.get(url, headers=headers, timeout=30)
        
        if response.status_code == 200:
            data = response.json()
            models = [model['id'] for model in data['data']]
            
            # Filter for chat completion models
            chat_models = [m for m in models if 'gpt' in m.lower() and 'instruct' not in m.lower()]
            
            print(f"✅ Found {len(chat_models)} chat completion models:")
            for model in sorted(chat_models):
                print(f"   - {model}")
            
            return chat_models
        else:
            print(f"❌ Error {response.status_code}: {response.text}")
            return []
            
    except Exception as e:
        print(f"❌ Request failed: {e}")
        return []

def test_openai_model(api_key, model):
    """Test a specific OpenAI model"""
    print(f"\n🧪 Testing {model}...")
    
    url = "https://api.openai.com/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    
    payload = {
        "model": model,
        "messages": [{"role": "user", "content": "Say 'Hello!'"}],
        "max_tokens": 10
    }
    
    try:
        response = requests.post(url, headers=headers, json=payload, timeout=30)
        
        if response.status_code == 200:
            data = response.json()
            message = data['choices'][0]['message']['content'].strip()
            print(f"✅ {model}: {message}")
            return True
        else:
            error_data = response.json() if response.headers.get('content-type', '').startswith('application/json') else response.text
            print(f"❌ {model}: Error {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ {model}: {e}")
        return False

def test_anthropic_models(api_key):
    """Test Anthropic models"""
    print("\n🧠 Testing Anthropic Models...")
    
    if not api_key:
        print("❌ No Anthropic API key provided")
        return []
    
    # Known Anthropic models to test
    models_to_test = [
        "claude-sonnet-4-20250514",
        "claude-3-5-sonnet-20241022",
        "claude-3-5-haiku-20241022",
        "claude-3-opus-20240229",
        "claude-3-sonnet-20240229",
        "claude-3-haiku-20240307"
    ]
    
    working_models = []
    
    for model in models_to_test:
        print(f"\n🧪 Testing {model}...")
        
        url = "https://api.anthropic.com/v1/messages"
        headers = {
            "x-api-key": api_key,
            "Content-Type": "application/json",
            "anthropic-version": "2023-06-01"
        }
        
        payload = {
            "model": model,
            "max_tokens": 10,
            "messages": [{"role": "user", "content": "Say 'Hello!'"}]
        }
        
        try:
            response = requests.post(url, headers=headers, json=payload, timeout=30)
            
            if response.status_code == 200:
                data = response.json()
                message = data['content'][0]['text'].strip()
                print(f"✅ {model}: {message}")
                working_models.append(model)
            else:
                error_data = response.json() if response.headers.get('content-type', '').startswith('application/json') else response.text
                print(f"❌ {model}: Error {response.status_code}")
                
        except Exception as e:
            print(f"❌ {model}: {e}")
    
    return working_models

def main():
    """Main function"""
    print("🔍 AI Model Availability Checker")
    print("=" * 40)
    
    # Load API keys
    openai_key, anthropic_key = load_environment()
    
    if not openai_key and not anthropic_key:
        print("❌ No API keys found in .env file")
        return
    
    # Test OpenAI models
    if openai_key:
        openai_models = check_openai_models(openai_key)
        
        # Test a few popular models
        popular_models = ['gpt-4o-mini', 'gpt-4o', 'gpt-3.5-turbo']
        for model in popular_models:
            if model in openai_models:
                test_openai_model(openai_key, model)
    
    # Test Anthropic models
    if anthropic_key:
        anthropic_models = test_anthropic_models(anthropic_key)
    
    print("\n" + "=" * 40)
    print("📊 Summary:")
    
    if openai_key:
        print(f"OpenAI: {'✅ Working' if openai_models else '❌ No models available'}")
    
    if anthropic_key:
        print(f"Anthropic: {'✅ Working' if anthropic_models else '❌ No models available'}")
    
    print("\n💡 Recommended models:")
    print("OpenAI: gpt-4o-mini (cost-effective), gpt-4o (most capable)")
    print("Anthropic: claude-sonnet-4-20250514 (latest), claude-3-5-sonnet-20241022 (stable)")

if __name__ == "__main__":
    main()
