import { getAnts } from '../stores/antsStore.js';
import antService from './antService.js';
import { AVAILABLE_MODELS, OPEN_AI_CONFIG } from '../config/config.js';
import { parseMarkdown } from '../utils/markdownParser.js';

function toFixed2(value) {
  const num = Number(value);
  if (Number.isFinite(num)) return num.toFixed(2);
  return String(value ?? '');
}

function escapeHtml(unsafe) {
  return String(unsafe ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Very small markdown formatter supporting **bold** and lines starting with ##
function formatMarkdownLite(input) {
  const escaped = escapeHtml(input);
  const lines = escaped.split(/\r?\n/);
  const htmlLines = lines.map((line) => {
    // Headings: lines beginning with ##
    const headingMatch = line.match(/^##\s+(.*)$/);
    let formatted = headingMatch ? `<h3>${headingMatch[1]}</h3>` : line;
    // Bold: **text**
    formatted = formatted.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    return formatted;
  });
  return htmlLines.join('<br/>');
}

function createAntRow(ant) {
  const row = document.createElement('div');
  row.className = 'ant-row';
  row.dataset.id = ant.id;

  const nameInput = document.createElement('input');
  nameInput.className = 'ant-name-input';
  nameInput.type = 'text';
  nameInput.value = ant.name;
  nameInput.addEventListener('change', () => {
    antService.updateAnt(ant.id, { name: nameInput.value });
  });

  const modelSelect = document.createElement('select');
  modelSelect.className = 'model-select';
  const models = Array.isArray(AVAILABLE_MODELS) && AVAILABLE_MODELS.length > 0
    ? AVAILABLE_MODELS
    : [OPEN_AI_CONFIG.model];
  models.forEach(model => {
    const opt = document.createElement('option');
    opt.value = model;
    opt.textContent = model;
    if (model === ant.model) opt.selected = true;
    modelSelect.appendChild(opt);
  });
  modelSelect.addEventListener('change', () => {
    antService.updateAnt(ant.id, { model: modelSelect.value });
  });

  const checkboxContainer = document.createElement('div');
  checkboxContainer.className = 'checkbox-container';
  const checkboxId = `rand-${ant.id}`;
  const randomCheckbox = document.createElement('input');
  randomCheckbox.type = 'checkbox';
  randomCheckbox.className = 'custom-checkbox';
  randomCheckbox.id = checkboxId;
  randomCheckbox.checked = true;
  const randomLabel = document.createElement('label');
  randomLabel.className = 'checkbox-label';
  randomLabel.setAttribute('for', checkboxId);
  randomLabel.textContent = 'Random';
  checkboxContainer.appendChild(randomCheckbox);
  checkboxContainer.appendChild(randomLabel);

  const temperatureContainer = document.createElement('div');
  temperatureContainer.className = 'param-container';
  const temperatureLabel = document.createElement('div');
  temperatureLabel.className = 'param-label';
  temperatureLabel.textContent = 'Temperature';
  const temperatureInput = document.createElement('input');
  temperatureInput.className = 'param-input';
  temperatureInput.type = 'number';
  temperatureInput.step = '0.01';
  temperatureInput.min = '0';
  temperatureInput.max = '2';
  temperatureInput.value = toFixed2(ant.temperature);
  temperatureInput.disabled = true;
  temperatureInput.addEventListener('change', () => {
    antService.updateAnt(ant.id, { temperature: temperatureInput.value });
  });
  temperatureContainer.appendChild(temperatureLabel);
  temperatureContainer.appendChild(temperatureInput);

  const topPContainer = document.createElement('div');
  topPContainer.className = 'param-container';
  const topPLabel = document.createElement('div');
  topPLabel.className = 'param-label';
  topPLabel.textContent = 'Top-p';
  const topPInput = document.createElement('input');
  topPInput.className = 'param-input';
  topPInput.type = 'number';
  topPInput.step = '0.01';
  topPInput.min = '0';
  topPInput.max = '1';
  topPInput.value = toFixed2(ant.topP);
  topPInput.disabled = true;
  topPInput.addEventListener('change', () => {
    antService.updateAnt(ant.id, { topP: topPInput.value });
  });
  topPContainer.appendChild(topPLabel);
  topPContainer.appendChild(topPInput);

  randomCheckbox.addEventListener('change', () => {
    const disabled = randomCheckbox.checked;
    temperatureInput.disabled = disabled;
    topPInput.disabled = disabled;
  });

  // Create remove button
  const removeButton = document.createElement('button');
  removeButton.className = 'remove-ant-btn';
  removeButton.innerHTML = '×';
  removeButton.title = 'Remove ant';
  removeButton.addEventListener('click', () => {
    if (confirm(`Are you sure you want to remove "${ant.name}"?`)) {
      antService.removeAnt(ant.id);
      renderAntsList();
    }
  });

  row.appendChild(nameInput);
  row.appendChild(modelSelect);
  row.appendChild(checkboxContainer);
  row.appendChild(temperatureContainer);
  row.appendChild(topPContainer);
  row.appendChild(removeButton);
  return row;
}

export function renderAntsList() {
  const listEl = document.getElementById('antsList');
  if (!listEl) return;
  listEl.innerHTML = '';
  const ants = getAnts();
  ants.forEach(ant => listEl.appendChild(createAntRow(ant)));
}

export function clearWelcomeMessage() {
  const chat = document.getElementById('chatArea');
  if (!chat) return;
  
  // Remove ALL assistant messages from the conversation panel
  const assistantMessages = chat.querySelectorAll('.message.assistant');
  assistantMessages.forEach((message) => {
    message.remove();
  });
}

export function appendUserMessage(text) {
  const chat = document.getElementById('chatArea');
  if (!chat) return;
  
  // Remove welcome message on first user message
  clearWelcomeMessage();
  
  const msg = document.createElement('div');
  msg.className = 'message user';
  msg.textContent = text;
  chat.appendChild(msg);
  chat.scrollTop = chat.scrollHeight;
}

export function appendAssistantMessage(text) {
  const chat = document.getElementById('chatArea');
  if (!chat) return;
  
  // Remove welcome message on first assistant response
  clearWelcomeMessage();
  
  const msg = document.createElement('div');
  msg.className = 'message assistant';
  msg.innerHTML = parseMarkdown(text);
  chat.appendChild(msg);
  chat.scrollTop = chat.scrollHeight;
}

export function appendToolNotice(name, args) {
  const chat = document.getElementById('chatArea');
  if (!chat) return;
  const msg = document.createElement('div');
  msg.className = 'message assistant';
  msg.textContent = `The ${name} activated...`;
  chat.appendChild(msg);
  chat.scrollTop = chat.scrollHeight;
}

let loadingEl = null;
export function setChatLoading(loading) {
  const chat = document.getElementById('chatArea');
  if (!chat) return;
  if (loading) {
    if (!loadingEl) {
      loadingEl = document.createElement('div');
      loadingEl.className = 'loading';
      const spinner = document.createElement('div');
      spinner.className = 'spinner';
      const text = document.createElement('span');
      text.textContent = 'Thinking...';
      loadingEl.appendChild(spinner);
      loadingEl.appendChild(text);
    }
    chat.appendChild(loadingEl);
    chat.scrollTop = chat.scrollHeight;
  } else if (loadingEl && loadingEl.parentElement) {
    loadingEl.parentElement.removeChild(loadingEl);
  }
}

export function appendResponseCard({ name, model, text }) {
  const list = document.getElementById('responsesList');
  if (!list) return;

  const card = document.createElement('div');
  card.className = 'response-card';

  const header = document.createElement('div');
  header.className = 'response-header';

  const antName = document.createElement('div');
  antName.className = 'response-ant-name';
  antName.textContent = name || 'Ant';

  const modelTag = document.createElement('div');
  modelTag.className = 'response-model';
  modelTag.textContent = model || '';

  header.appendChild(antName);
  header.appendChild(modelTag);

  const content = document.createElement('div');
  content.className = 'response-content';
  content.innerHTML = parseMarkdown(text || '');

  card.appendChild(header);
  card.appendChild(content);
  list.appendChild(card);
}

export function renderResponses(results = []) {
  const list = document.getElementById('responsesList');
  if (!list) return;
  list.innerHTML = '';
  results.forEach(r => appendResponseCard(r));
}

/**
 * Render the collaboration view for real-time agent interactions
 */
export function renderCollaborationView(discussion) {
  const responsesList = document.getElementById('responsesList');
  if (!responsesList) return;

  // Don't clear existing content - append new discussion
  // responsesList.innerHTML = '';

  // Create discussion container
  const discussionContainer = document.createElement('div');
  discussionContainer.className = 'discussion-container';
  discussionContainer.id = `discussion-${discussion.id}`;

  // Create collaboration header
  const header = document.createElement('div');
  header.className = 'collaboration-header';
  header.dataset.agentCount = discussion.ants.length;
  header.innerHTML = `
    <div class="collaboration-title">
      <h3>${discussion.config.name} Discussion</h3>
      <span class="discussion-status status-${discussion.status}">${discussion.status}</span>
    </div>
    <div class="discussion-info">
      <span>Rounds: 0/${discussion.config.rounds}</span>
      <span>Agents: ${discussion.ants.length}</span>
    </div>
  `;
  discussionContainer.appendChild(header);

  // Create agent status indicators
  const statusContainer = document.createElement('div');
  statusContainer.className = 'agent-status-container';
  statusContainer.id = `agentStatusContainer-${discussion.id}`;
  discussionContainer.appendChild(statusContainer);

  // Create discussion timeline
  const timeline = document.createElement('div');
  timeline.className = 'discussion-timeline';
  timeline.id = `discussionTimeline-${discussion.id}`;
  discussionContainer.appendChild(timeline);

  // Append the discussion container to responses list
  responsesList.appendChild(discussionContainer);

  // Render initial agent statuses
  discussion.ants.forEach(ant => {
    updateAgentStatus(ant.id, 'idle', discussion.id);
  });
}

/**
 * Update agent status indicator
 */
export function updateAgentStatus(antId, status, message = '', discussionId = null) {
  // Find the appropriate container - either specific discussion or first available
  let container;
  if (discussionId) {
    container = document.getElementById(`agentStatusContainer-${discussionId}`);
  } else {
    container = document.getElementById('agentStatusContainer');
  }
  if (!container) return;

  let statusEl = document.getElementById(`status_${antId}`);
  if (!statusEl) {
    statusEl = document.createElement('div');
    statusEl.className = 'agent-status';
    statusEl.id = `status_${antId}`;
    container.appendChild(statusEl);
  }

  const statusText = {
    'idle': '⏸️ Idle',
    'thinking': '🤔 Thinking...',
    'responding': '💬 Responding...',
    'voting': '🗳️ Voting...',
    'completed': '✅ Completed',
    'error': '❌ Error'
  };

  statusEl.innerHTML = `
    <div class="agent-name">${antId}</div>
    <div class="agent-status-indicator status-${status}">
      ${statusText[status] || status}
    </div>
    ${message ? `<div class="status-message">${message}</div>` : ''}
  `;
}

/**
 * Add a discussion message to the timeline
 */
export function addDiscussionMessage(response, discussionId = null) {
  // Find the appropriate timeline - either specific discussion or first available
  let timeline;
  if (discussionId) {
    timeline = document.getElementById(`discussionTimeline-${discussionId}`);
  } else {
    timeline = document.getElementById('discussionTimeline');
  }
  if (!timeline) return;

  const messageEl = document.createElement('div');
  messageEl.className = `discussion-message round-${response.round}`;
  messageEl.innerHTML = `
    <div class="message-header">
      <span class="agent-name">${response.name}</span>
      <span class="round-number">Round ${response.round + 1}</span>
      <span class="timestamp">${new Date(response.timestamp).toLocaleTimeString()}</span>
    </div>
    <div class="message-content">
      ${parseMarkdown(response.text)}
    </div>
    ${response.error ? '<div class="error-indicator">⚠️ Error occurred</div>' : ''}
  `;

  timeline.appendChild(messageEl);
  timeline.scrollTop = timeline.scrollHeight;
}

/**
 * Update discussion progress
 */
export function updateDiscussionProgress(currentRound, totalRounds, consensus = null) {
  const header = document.querySelector('.collaboration-header');
  if (!header) return;

  // Update the discussion info section
  const infoEl = header.querySelector('.discussion-info');
  if (infoEl) {
    infoEl.innerHTML = `
      <span>Rounds: ${currentRound}/${totalRounds}</span>
      <span>Agents: ${header.dataset.agentCount || 0}</span>
    `;
  }

  const progressEl = header.querySelector('.discussion-progress') || 
    document.createElement('div');
  progressEl.className = 'discussion-progress';
  
  const progressPercent = Math.min((currentRound / totalRounds) * 100, 100);
  progressEl.innerHTML = `
    <div class="progress-bar">
      <div class="progress-fill" style="width: ${progressPercent}%"></div>
    </div>
    <div class="progress-text">
      Round ${currentRound} of ${totalRounds}
      ${consensus ? ` | Consensus: ${consensus}%` : ''}
    </div>
  `;

  if (!header.querySelector('.discussion-progress')) {
    header.appendChild(progressEl);
  }
}

export default { 
  renderAntsList, 
  appendResponseCard, 
  renderResponses,
  renderCollaborationView,
  updateAgentStatus,
  addDiscussionMessage,
  updateDiscussionProgress
};


