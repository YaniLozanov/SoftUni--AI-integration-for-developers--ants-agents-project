import antService from './services/antService.js';
import { renderAntsList } from './services/htmlService.js';
import chatService from './services/chatService.js';
import { activateSwarm } from './services/swarmService.js';
import collaborationService from './services/collaborationService.js';
import { initializeKeys } from './config/keys.js';

document.addEventListener('DOMContentLoaded', async () => {
  // Initialize API keys
  await initializeKeys();

  const addButton = document.getElementById('addAntBtn');
  if (addButton) {
    addButton.addEventListener('click', () => {
      antService.createAnt();
      renderAntsList();
    });
  }

  const sendBtn = document.getElementById('sendBtn');
  const chatInput = document.getElementById('chatInput');
  if (sendBtn && chatInput) {
    const send = async () => {
      const value = chatInput.value.trim();
      if (!value) return;
      
      chatInput.value = '';
      
      // Get selected discussion type
      const discussionType = document.querySelector('input[name="discussionType"]:checked')?.value || 'standard';
      
      try {
        if (discussionType === 'standard') {
          // Use swarm service for standard mode (multiple agents)
          const ants = antService.getAnts();
          if (ants.length === 0) {
            throw new Error('No agents available. Please add at least one agent first.');
          }
          await activateSwarm(value);
        } else {
          // Use collaboration service for discussion modes
          const customRounds = document.getElementById('customRounds')?.value;
          const maxTokens = document.getElementById('maxTokens')?.value;
          const maxWords = document.getElementById('maxWords')?.value;
          
          const rounds = customRounds ? parseInt(customRounds) : null;
          const limits = {
            maxTokens: maxTokens ? parseInt(maxTokens) : 512,
            maxWords: maxWords ? parseInt(maxWords) : 200
          };
          
          await collaborationService.startDiscussion(value, discussionType, rounds, limits);
        }
      } catch (error) {
        console.error('Error sending message:', error);
        // Show error in chat
        const chatArea = document.getElementById('chatArea');
        if (chatArea) {
          const errorMsg = document.createElement('div');
          errorMsg.className = 'message assistant';
          errorMsg.textContent = `Error: ${error.message}`;
          chatArea.appendChild(errorMsg);
          chatArea.scrollTop = chatArea.scrollHeight;
        }
      }
    };
    
    sendBtn.addEventListener('click', send);
    chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        send();
      }
    });
  }

  // Handle discussion type changes
  const discussionTypeInputs = document.querySelectorAll('input[name="discussionType"]');
  discussionTypeInputs.forEach(input => {
    input.addEventListener('change', (e) => {
      const selectedType = e.target.value;
      
      // Update UI based on discussion type
      updateUIForDiscussionType(selectedType);
    });
  });

  // Initial render (in case there are pre-populated ants)
  renderAntsList();
});

/**
 * Update UI based on selected discussion type
 */
function updateUIForDiscussionType(discussionType) {
  const chatInput = document.getElementById('chatInput');
  const roundsConfig = document.getElementById('roundsConfig');
  
  if (!chatInput) return;

  const placeholders = {
    standard: 'Describe your problem for multiple AI agents to solve...',
    debate: 'Present a topic for debate...',
    consensus: 'Describe a problem that needs consensus...',
    iterative: 'Describe a problem for iterative improvement...',
    collaborative: 'Describe a problem for collaborative solving...'
  };

  chatInput.placeholder = placeholders[discussionType] || placeholders.standard;
  
  // Show/hide rounds configuration for collaboration modes
  if (roundsConfig) {
    if (discussionType === 'standard') {
      roundsConfig.style.display = 'none';
    } else {
      roundsConfig.style.display = 'block';
      
      // Set default rounds based on discussion type
      const defaultRounds = {
        debate: 3,
        consensus: 4,
        iterative: 3,
        collaborative: 5
      };
      
      const customRoundsInput = document.getElementById('customRounds');
      if (customRoundsInput) {
        customRoundsInput.value = defaultRounds[discussionType] || 3;
      }
    }
  }
}


