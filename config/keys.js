// API Keys Management with Server Fallback and Modal Input
// Priority: Server -> localStorage -> window vars -> modal input

let OPENAI_API_KEY = '';
let ANTHROPIC_API_KEY = '';
let keysLoaded = false;

// Helper function to get from localStorage or window
function getFromStorage(name) {
  try {
    if (typeof window !== 'undefined') {
      if (window[name]) return window[name];
      if (window.localStorage) {
        const v = window.localStorage.getItem(name);
        if (v) return v;
      }
    }
  } catch (_) {}
  return '';
}

// Load keys from server
async function loadKeysFromServer() {
  try {
    const response = await fetch('/api/keys');
    const data = await response.json();
    
    if (data.success && data.keys) {
      OPENAI_API_KEY = data.keys.OPENAI_API_KEY || '';
      ANTHROPIC_API_KEY = data.keys.ANTHROPIC_API_KEY || '';
      
      // Store in localStorage for future use
      if (typeof window !== 'undefined' && window.localStorage) {
        if (OPENAI_API_KEY) {
          window.localStorage.setItem('OPENAI_API_KEY', OPENAI_API_KEY);
        }
        if (ANTHROPIC_API_KEY) {
          window.localStorage.setItem('ANTHROPIC_API_KEY', ANTHROPIC_API_KEY);
        }
      }
      
      keysLoaded = true;
      return true;
    }
  } catch (error) {
    console.warn('Failed to load keys from server:', error);
  }
  return false;
}

// Show modal for manual key input
function showKeyInputModal() {
  return new Promise((resolve) => {
    // Create modal overlay
    const overlay = document.createElement('div');
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.8);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 10000;
    `;

    // Create modal content
    const modal = document.createElement('div');
    modal.style.cssText = `
      background: white;
      padding: 30px;
      border-radius: 16px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
      max-width: 500px;
      width: 90%;
      text-align: center;
    `;

    modal.innerHTML = `
      <h2 style="margin-bottom: 20px; color: #2d3748;">API Keys Required</h2>
      <p style="margin-bottom: 25px; color: #718096; line-height: 1.5;">
        The server couldn't load your API keys. Please enter them manually:
      </p>
      
      <div style="margin-bottom: 20px;">
        <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #2d3748;">
          OpenAI API Key:
        </label>
        <input 
          type="password" 
          id="openai-key-input" 
          placeholder="sk-..." 
          style="width: 100%; padding: 12px; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 14px;"
        />
      </div>
      
      <div style="margin-bottom: 25px;">
        <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #2d3748;">
          Anthropic API Key:
        </label>
        <input 
          type="password" 
          id="anthropic-key-input" 
          placeholder="sk-ant-..." 
          style="width: 100%; padding: 12px; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 14px;"
        />
      </div>
      
      <div style="display: flex; gap: 12px; justify-content: center;">
        <button id="save-keys-btn" style="
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 8px;
          font-weight: 600;
          cursor: pointer;
        ">Save Keys</button>
        <button id="cancel-keys-btn" style="
          background: #e2e8f0;
          color: #4a5568;
          border: none;
          padding: 12px 24px;
          border-radius: 8px;
          font-weight: 600;
          cursor: pointer;
        ">Cancel</button>
      </div>
    `;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    // Handle save button
    document.getElementById('save-keys-btn').addEventListener('click', () => {
      const openaiKey = document.getElementById('openai-key-input').value.trim();
      const anthropicKey = document.getElementById('anthropic-key-input').value.trim();
      
      if (openaiKey || anthropicKey) {
        OPENAI_API_KEY = openaiKey;
        ANTHROPIC_API_KEY = anthropicKey;
        
        // Store in localStorage
        if (typeof window !== 'undefined' && window.localStorage) {
          if (openaiKey) window.localStorage.setItem('OPENAI_API_KEY', openaiKey);
          if (anthropicKey) window.localStorage.setItem('ANTHROPIC_API_KEY', anthropicKey);
        }
        
        keysLoaded = true;
        document.body.removeChild(overlay);
        resolve(true);
      } else {
        alert('Please enter at least one API key.');
      }
    });

    // Handle cancel button
    document.getElementById('cancel-keys-btn').addEventListener('click', () => {
      document.body.removeChild(overlay);
      resolve(false);
    });

    // Focus first input
    setTimeout(() => {
      document.getElementById('openai-key-input').focus();
    }, 100);
  });
}


// Export getters that ensure keys are loaded
export function getOpenAIKey() {
  return OPENAI_API_KEY;
}

export function getAnthropicKey() {
  return ANTHROPIC_API_KEY;
}

export function areKeysLoaded() {
  return keysLoaded;
}

// Export the initializeKeys function
export async function initializeKeys() {
  if (keysLoaded) return;

  // First try to load from server
  const serverLoaded = await loadKeysFromServer();
  
  if (serverLoaded && OPENAI_API_KEY && ANTHROPIC_API_KEY) {
    return; // Successfully loaded from server
  }

  // Try localStorage as fallback
  const storedOpenAI = getFromStorage('OPENAI_API_KEY');
  const storedAnthropic = getFromStorage('ANTHROPIC_API_KEY');
  
  if (storedOpenAI || storedAnthropic) {
    OPENAI_API_KEY = storedOpenAI;
    ANTHROPIC_API_KEY = storedAnthropic;
    keysLoaded = true;
    return;
  }

  // Show modal for manual input
  await showKeyInputModal();
}

// Initialize keys when module loads
if (typeof window !== 'undefined') {
  initializeKeys();
}

// Legacy exports for backward compatibility
export { OPENAI_API_KEY, ANTHROPIC_API_KEY };

export default { 
  OPENAI_API_KEY, 
  ANTHROPIC_API_KEY, 
  getOpenAIKey, 
  getAnthropicKey, 
  areKeysLoaded,
  initializeKeys
};

