import antService from './antService.js';
import requestOpenAI from '../clients/openai.js';
import requestClaude from '../clients/claude.js';
import { renderCollaborationView, updateAgentStatus, addDiscussionMessage, updateDiscussionProgress, appendAssistantMessage, clearWelcomeMessage } from './htmlService.js';
import { parseMarkdown } from '../utils/markdownParser.js';
import { CLAUDE_CONFIG, DISCUSSION_MODE_PROMPTS, CLAUDE_DISCUSSION_PROMPTS, CLAUDE_ANALYSIS_SETTINGS } from '../config/config.js';

/**
 * Discussion Types Configuration
 */
const DISCUSSION_TYPES = {
  standard: {
    name: 'Standard',
    description: 'Independent agent responses',
    rounds: 1,
    interaction: 'none'
  },
  debate: {
    name: 'Debate',
    description: 'Agents argue different perspectives',
    rounds: 3,
    interaction: 'debate'
  },
  consensus: {
    name: 'Consensus',
    description: 'Agents work toward agreement',
    rounds: 4,
    interaction: 'consensus'
  },
  iterative: {
    name: 'Iterative',
    description: 'Agents build on each other\'s ideas',
    rounds: 3,
    interaction: 'iterative'
  },
  collaborative: {
    name: 'Collaborative',
    description: 'Agents work together on shared solution',
    rounds: 5,
    interaction: 'collaborative'
  }
};

/**
 * Collaboration Service for Multi-Agent Discussions
 */
class CollaborationService {
  constructor() {
    this.currentDiscussion = null;
    this.discussionHistory = [];
    this.agentStatuses = new Map();
    this.votes = new Map();
    this.consensusThreshold = 0.7; // 70% agreement needed
  }

  /**
   * Start a new discussion with the specified type
   */
  async startDiscussion(problemText, discussionType = 'standard', customRounds = null, limits = {}) {
    // Clear welcome message when starting discussion
    clearWelcomeMessage();
    
    const ants = antService.getAnts();
    if (!Array.isArray(ants) || ants.length === 0 || !problemText) {
      throw new Error('No agents available or problem text missing');
    }

    const config = { ...DISCUSSION_TYPES[discussionType] };
    if (!config) {
      throw new Error(`Unknown discussion type: ${discussionType}`);
    }
    
    // Override rounds if custom value provided
    if (customRounds && customRounds > 0) {
      config.rounds = customRounds;
    }
    
    // Add limits to config
    config.limits = {
      maxTokens: limits.maxTokens || 512,
      maxWords: limits.maxWords || 200
    };

    this.currentDiscussion = {
      id: Date.now().toString(),
      type: discussionType,
      config,
      problem: problemText.trim(),
      ants: ants.map(ant => ({
        id: ant.id,
        name: ant.name,
        model: ant.model,
        config: {
          topP: ant.topP,
          temperature: ant.temperature,
          systemPrompt: ant.systemPrompt,
          maxOutputTokens: ant.maxOutputTokens
        }
      })),
      rounds: [],
      status: 'active',
      startTime: Date.now()
    };

    // Initialize agent statuses
    this.agentStatuses.clear();
    ants.forEach(ant => {
      this.agentStatuses.set(ant.id, {
        status: 'idle',
        currentRound: 0,
        responses: [],
        votes: []
      });
    });

    // Initialize collaboration view
    renderCollaborationView(this.currentDiscussion);

    // Start the discussion
    await this.executeDiscussion();

    return this.currentDiscussion;
  }

  /**
   * Execute the discussion based on the type
   */
  async executeDiscussion() {
    const { config, problem, ants } = this.currentDiscussion;
    
    for (let round = 0; round < config.rounds; round++) {
      // Update progress display
      updateDiscussionProgress(round, config.rounds);
      
      await this.executeRound(round, problem, ants);
      
      // Update progress after round completion
      updateDiscussionProgress(round + 1, config.rounds);
      
      // Check if consensus reached (for consensus mode)
      if (config.interaction === 'consensus' && this.checkConsensus()) {
        break;
      }
    }

    this.currentDiscussion.status = 'completed';
    this.currentDiscussion.endTime = Date.now();
    
    // Update final progress
    updateDiscussionProgress(config.rounds, config.rounds, 100);
    
    // Generate and send conclusion to main chat
    await this.generateConclusion();
  }

  /**
   * Execute a single discussion round
   */
  async executeRound(roundNumber, problem, ants) {
    const round = {
      number: roundNumber,
      startTime: Date.now(),
      responses: [],
      interactions: []
    };

    this.currentDiscussion.rounds.push(round);

    // Update agent statuses
    ants.forEach(ant => {
      this.agentStatuses.set(ant.id, {
        ...this.agentStatuses.get(ant.id),
        status: 'thinking',
        currentRound: roundNumber
      });
      updateAgentStatus(ant.id, 'thinking', '', this.currentDiscussion.id);
    });

    // Generate responses based on discussion type
    const responses = await this.generateRoundResponses(roundNumber, problem, ants);
    
    // Process responses and interactions
    for (const response of responses) {
      round.responses.push(response);
      
      // Update agent status
      this.agentStatuses.set(response.antId, {
        ...this.agentStatuses.get(response.antId),
        status: 'completed',
        responses: [...this.agentStatuses.get(response.antId).responses, response]
      });
      updateAgentStatus(response.antId, 'completed', '', this.currentDiscussion.id);
    }

    // Handle interactions between agents
    if (this.currentDiscussion.config.interaction !== 'none') {
      await this.processInteractions(round, ants);
    }

    round.endTime = Date.now();
  }

  /**
   * Generate responses for a round based on discussion type
   */
  async generateRoundResponses(roundNumber, problem, ants) {
    const { type, interaction } = this.currentDiscussion.config;
    const responses = [];

    if (type === 'standard') {
      // Standard mode - all agents respond independently
      const promises = ants.map(ant => this.generateAgentResponse(ant, problem, roundNumber));
      return await Promise.all(promises);
    }

    // Collaborative modes
    for (const ant of ants) {
      const context = this.buildContextForAgent(ant, roundNumber, problem);
      const response = await this.generateAgentResponse(ant, context, roundNumber);
      responses.push(response);
    }

    return responses;
  }

  /**
   * Build context for an agent based on previous responses and discussion type
   */
  buildContextForAgent(ant, roundNumber, originalProblem) {
    const { interaction } = this.currentDiscussion.config;
    const previousResponses = this.getPreviousResponses(roundNumber);
    
    let context = `Original Problem: ${originalProblem}\n\n`;
    
    if (roundNumber === 0) {
      return originalProblem;
    }

    switch (interaction) {
      case 'debate':
        context += `You are participating in a debate. Previous responses from other agents:\n\n`;
        previousResponses.forEach((resp, index) => {
          context += `Agent ${resp.name}: ${resp.text}\n\n`;
        });
        context += `Now provide your counter-argument or supporting evidence.`;
        break;

      case 'consensus':
        context += `We are working toward consensus. Previous responses:\n\n`;
        previousResponses.forEach((resp, index) => {
          context += `${resp.name}: ${resp.text}\n\n`;
        });
        context += `Please respond to the previous points and work toward finding common ground.`;
        break;

      case 'iterative':
        context += `Build upon the previous ideas. Previous responses:\n\n`;
        previousResponses.forEach((resp, index) => {
          context += `${resp.name}: ${resp.text}\n\n`;
        });
        context += `Please build upon, refine, or improve the ideas presented above.`;
        break;

      case 'collaborative':
        context += `We are collaborating on a shared solution. Previous work:\n\n`;
        previousResponses.forEach((resp, index) => {
          context += `${resp.name}: ${resp.text}\n\n`;
        });
        context += `Please contribute to our collaborative solution, building on what others have shared.`;
        break;
    }

    return context;
  }

  /**
   * Generate a response from a specific agent
   */
  async generateAgentResponse(ant, context, roundNumber) {
    try {
      const { limits } = this.currentDiscussion.config;
      const config = {
        model: ant.model,
        topP: ant.config.topP,
        temperature: ant.config.temperature,
        systemPrompt: this.buildSystemPrompt(ant, roundNumber, limits),
        prompt: context,
        maxOutputTokens: limits.maxTokens || ant.config.maxOutputTokens
      };

      const { text, raw } = await requestOpenAI(config);
      
      const response = {
        antId: ant.id,
        name: ant.name,
        model: ant.model,
        text: text || '',
        round: roundNumber,
        timestamp: Date.now(),
        raw
      };

      // Add to discussion history
      addDiscussionMessage(response, this.currentDiscussion.id);
      
      return response;
    } catch (error) {
      console.error(`Error generating response for ${ant.name}:`, error);
      return {
        antId: ant.id,
        name: ant.name,
        model: ant.model,
        text: `Error: ${error.message}`,
        round: roundNumber,
        timestamp: Date.now(),
        error: true
      };
    }
  }

  /**
   * Build system prompt based on discussion type and round
   */
  buildSystemPrompt(ant, roundNumber, limits = {}) {
    const { interaction } = this.currentDiscussion.config;
    const basePrompt = ant.config.systemPrompt || 'You are a helpful assistant.';
    
    // Add response length constraints
    const lengthConstraints = [];
    if (limits.maxWords) {
      lengthConstraints.push(`Keep your response under ${limits.maxWords} words.`);
    }
    if (limits.maxTokens) {
      lengthConstraints.push(`Limit your response to approximately ${Math.floor(limits.maxTokens * 0.75)} words (${limits.maxTokens} tokens).`);
    }
    
    const lengthInstruction = lengthConstraints.length > 0 ? 
      `\n\nIMPORTANT: ${lengthConstraints.join(' ')}` : '';
    
    // Use enhanced prompts from config for special discussion modes
    if (interaction !== 'none' && DISCUSSION_MODE_PROMPTS[interaction]) {
      return `${basePrompt}\n\n${DISCUSSION_MODE_PROMPTS[interaction]}${lengthInstruction}`;
    }
    
    // Fallback to default behavior for standard mode
    return `${basePrompt}${lengthInstruction}`;
  }

  /**
   * Process interactions between agents (voting, consensus building, etc.)
   */
  async processInteractions(round, ants) {
    const { interaction } = this.currentDiscussion.config;
    
    switch (interaction) {
      case 'consensus':
        await this.processConsensusVoting(round, ants);
        break;
      case 'debate':
        await this.processDebateInteractions(round, ants);
        break;
      case 'iterative':
        await this.processIterativeRefinement(round, ants);
        break;
      case 'collaborative':
        await this.processCollaborativeWork(round, ants);
        break;
    }
  }

  /**
   * Process consensus voting
   */
  async processConsensusVoting(round, ants) {
    // For now, implement basic voting logic
    // In a full implementation, this would analyze responses and have agents vote
  }

  /**
   * Process debate interactions
   */
  async processDebateInteractions(round, ants) {
    // Process debate interactions between agents
  }

  /**
   * Process iterative refinement
   */
  async processIterativeRefinement(round, ants) {
    // Process iterative refinement of ideas
  }

  /**
   * Process collaborative work
   */
  async processCollaborativeWork(round, ants) {
    // Process collaborative work between agents
  }

  /**
   * Get previous responses for context building
   */
  getPreviousResponses(roundNumber) {
    const responses = [];
    for (let i = 0; i < roundNumber; i++) {
      const round = this.currentDiscussion.rounds[i];
      if (round && round.responses) {
        responses.push(...round.responses);
      }
    }
    return responses;
  }

  /**
   * Check if consensus has been reached
   */
  checkConsensus() {
    // Simple consensus check - in a full implementation, this would analyze
    // the content of responses and determine if agents agree
    return this.currentDiscussion.rounds.length >= 2;
  }

  /**
   * Generate and send conclusion to main chat
   */
  async generateConclusion() {
    if (!this.currentDiscussion) return;
    
    const { problem, rounds, config } = this.currentDiscussion;
    const allResponses = [];
    
    // Collect all responses from all rounds
    rounds.forEach(round => {
      if (round.responses) {
        allResponses.push(...round.responses);
      }
    });
    
    if (allResponses.length === 0) return;
    
    // Show loading indicator
    const chatArea = document.getElementById('chatArea');
    if (chatArea) {
      const loadingEl = document.createElement('div');
      loadingEl.className = 'message assistant conclusion-loading';
      loadingEl.innerHTML = `
        <div class="conclusion-header">
          <h4>🎯 ${config.name} Discussion Conclusion</h4>
          <span class="conclusion-meta">${allResponses.length} responses across ${rounds.length} rounds • AI-Generated by Claude</span>
        </div>
        <div class="conclusion-content">
          <div class="loading-conclusion">
            <div class="spinner"></div>
            <span>Claude is analyzing the discussion and generating a conclusion...</span>
          </div>
        </div>
      `;
      chatArea.appendChild(loadingEl);
      chatArea.scrollTop = chatArea.scrollHeight;
    }
    
    // Generate AI-powered conclusion using Claude
    const conclusionText = await this.generateAIConclusion(problem, allResponses, config);
    
    // Replace loading with actual conclusion
    if (chatArea) {
      const loadingEl = chatArea.querySelector('.conclusion-loading');
      if (loadingEl) {
        // Create compact conclusion summary that opens modal
        const stickyConclusion = document.createElement('div');
        stickyConclusion.className = 'conclusion-sticky';
        // Store conclusion text in data attribute to avoid escaping issues
        const conclusionHtml = parseMarkdown(conclusionText);
        
        stickyConclusion.innerHTML = `
          <div class="conclusion-summary" data-conclusion-text="${encodeURIComponent(conclusionHtml)}" onclick="openConclusionModalFromData(this)">
            <h4>
              🎯 ${config.name} Discussion Conclusion
              <span class="expand-icon">👁️</span>
            </h4>
            <div class="conclusion-meta">${allResponses.length} responses across ${rounds.length} rounds • AI-Generated by Claude • Click to view full conclusion</div>
          </div>
        `;
        
        // Insert at the bottom of chat area
        chatArea.appendChild(stickyConclusion);
        
        // Remove loading element
        loadingEl.remove();
        
        // Scroll to bottom to show new conclusion
        chatArea.scrollTop = chatArea.scrollHeight;
      }
    }
  }
  
  /**
   * Generate AI-powered conclusion using Claude to analyze agent responses
   * Handles multi-step responses where Claude might need to think and generate multiple responses
   */
  async generateAIConclusion(problem, responses, config) {
    try {
      const { interaction } = config;
      
      // Build context for Claude
      const context = this.buildConclusionContext(problem, responses, interaction);
      
      // Create Claude prompt based on discussion type
      const claudePrompt = this.buildClaudeConclusionPrompt(interaction, context);
      
      // Get current Claude settings from UI or use defaults
      const claudeSettings = this.getCurrentClaudeSettings();
      
      // Use multi-step conversation to get complete analysis
      const completeAnalysis = await this.getCompleteClaudeAnalysis(
        claudePrompt, 
        interaction, 
        claudeSettings
      );
      
      return completeAnalysis;
    } catch (error) {
      console.error('Error generating AI conclusion:', error);
      // Fallback to template-based conclusion
      return this.buildConclusionText(problem, responses, config);
    }
  }

  /**
   * Get complete analysis from Claude using multi-step conversation
   * Continues until Claude provides a complete, final analysis
   */
  async getCompleteClaudeAnalysis(initialPrompt, interaction, claudeSettings) {
    const systemPrompt = this.getClaudeConclusionSystemPrompt(interaction);
    const maxAttempts = 3;
    let conversationHistory = [
      { role: 'user', content: initialPrompt }
    ];
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        // Get Claude's response
        const { text: claudeResponse } = await requestClaude({
          model: 'claude-sonnet-4-20250514',
          systemPrompt: systemPrompt,
          messages: conversationHistory,
          temperature: claudeSettings.temperature,
          topP: claudeSettings.topP,
          maxOutputTokens: claudeSettings.maxTokens
        });
        
        // Add Claude's response to conversation history
        conversationHistory.push({ role: 'assistant', content: claudeResponse });
        
        // Check if this is a complete analysis (not just an acknowledgment)
        if (this.isCompleteAnalysis(claudeResponse, attempt)) {
          return claudeResponse;
        }
        
        // If not complete, ask Claude to continue with the full analysis
        if (attempt < maxAttempts) {
          const followUpPrompt = `Please provide your complete analysis now. I need the full conclusion with detailed insights, not just an acknowledgment.`;
          conversationHistory.push({ role: 'user', content: followUpPrompt });
        }
        
      } catch (error) {
        console.error(`Error in Claude analysis attempt ${attempt}:`, error);
        if (attempt === maxAttempts) {
          throw error;
        }
      }
    }
    
    // If we've exhausted attempts, return the last response
    const lastResponse = conversationHistory[conversationHistory.length - 1];
    return lastResponse?.content || 'Analysis generation failed.';
  }

  /**
   * Check if Claude's response is a complete analysis or just an acknowledgment
   */
  isCompleteAnalysis(response, attempt) {
    if (!response || response.length < 100) {
      return false;
    }
    
    // Check for acknowledgment phrases that indicate incomplete response
    const acknowledgmentPhrases = [
      "I'll analyze",
      "Let me analyze",
      "I'll examine",
      "Let me examine",
      "I'll review",
      "Let me review",
      "I'll provide",
      "Let me provide",
      "I'll give you",
      "Let me give you"
    ];
    
    const lowerResponse = response.toLowerCase();
    const hasAcknowledgment = acknowledgmentPhrases.some(phrase => 
      lowerResponse.includes(phrase.toLowerCase())
    );
    
    // If it's the first attempt and has acknowledgment, it's likely incomplete
    if (attempt === 1 && hasAcknowledgment && response.length < 500) {
      return false;
    }
    
    // Check for analysis indicators
    const analysisIndicators = [
      "## analysis",
      "## conclusion",
      "## summary",
      "## findings",
      "## key points",
      "## recommendations",
      "**analysis**",
      "**conclusion**",
      "**summary**",
      "**findings**",
      "**key points**",
      "**recommendations**"
    ];
    
    const hasAnalysisStructure = analysisIndicators.some(indicator => 
      lowerResponse.includes(indicator.toLowerCase())
    );
    
    // If it has analysis structure and is substantial, it's likely complete
    if (hasAnalysisStructure && response.length > 300) {
      return true;
    }
    
    // If it's a later attempt and substantial, consider it complete
    if (attempt > 1 && response.length > 500) {
      return true;
    }
    
    return false;
  }
  
  /**
   * Build context for Claude conclusion analysis
   */
  buildConclusionContext(problem, responses, interaction) {
    let context = `Original Problem: ${problem}\n\n`;
    context += `Discussion Type: ${interaction}\n\n`;
    context += `Agent Responses:\n\n`;
    
    responses.forEach((response, index) => {
      context += `Agent ${response.name} (Round ${response.round + 1}):\n`;
      context += `${response.text}\n\n`;
    });
    
    return context;
  }
  
  /**
   * Build Claude prompt for conclusion analysis
   */
  buildClaudeConclusionPrompt(interaction, context) {
    const basePrompt = `Please analyze the following agent discussion and provide a comprehensive conclusion. Use clear headings and bullet points instead of numbered lists.\n\n${context}`;
    
    switch (interaction) {
      case 'debate':
        return `${basePrompt}\n\nAs an impartial judge, analyze the arguments presented by each agent. Identify the strongest points, key disagreements, and provide a balanced assessment of the debate. Conclude with your recommendation based on the evidence presented. Use headings and bullet points, not numbered lists.`;
      
      case 'consensus':
        return `${basePrompt}\n\nAnalyze how the agents worked toward consensus. Identify areas of agreement, common ground found, and the final consensus reached. Highlight the collaborative process and the strength of the agreed solution. Use headings and bullet points, not numbered lists.`;
      
      case 'iterative':
        return `${basePrompt}\n\nTrace the evolution of ideas through the iterative process. Show how each round built upon previous responses, what improvements were made, and how the solution was refined. Conclude with the final, most refined solution. Use headings and bullet points, not numbered lists.`;
      
      case 'collaborative':
        return `${basePrompt}\n\nAnalyze how the agents collaborated to create a solution. Identify how different perspectives were integrated, what synergies emerged, and how the collaborative effort produced something greater than individual contributions. Conclude with the integrated solution. Use headings and bullet points, not numbered lists.`;
      
      default:
        return `${basePrompt}\n\nAnalyze the agent responses and provide a comprehensive summary with key insights and conclusions. Use headings and bullet points, not numbered lists.`;
    }
  }
  
  /**
   * Get Claude system prompt for conclusion analysis
   */
  getClaudeConclusionSystemPrompt(interaction) {
    // Use the enhanced prompts from config, with fallback to default
    if (CLAUDE_DISCUSSION_PROMPTS[interaction]) {
      return CLAUDE_DISCUSSION_PROMPTS[interaction];
    }
    
    // Fallback for standard mode or unknown interactions
    return CLAUDE_DISCUSSION_PROMPTS.standard;
  }

  /**
   * Get current Claude settings from UI or use defaults
   */
  getCurrentClaudeSettings() {
    // Try to get settings from global function (if available)
    if (typeof getClaudeSettings === 'function') {
      return getClaudeSettings();
    }
    
    // Fallback to default settings from config
    return { ...CLAUDE_ANALYSIS_SETTINGS };
  }
  
  /**
   * Build conclusion text based on discussion type (fallback)
   */
  buildConclusionText(problem, responses, config) {
    const { interaction } = config;
    
    let conclusion = `<h5>Problem:</h5><p>${problem}</p>`;
    
    switch (interaction) {
      case 'debate':
        conclusion += `
          <h5>Debate Summary:</h5>
          <p>After ${responses.length} responses across ${config.rounds} rounds, here are the key arguments presented:</p>
          <ul>
            ${responses.map((r, i) => `<li><strong>${r.name}:</strong> ${r.text.substring(0, 200)}${r.text.length > 200 ? '...' : ''}</li>`).join('')}
          </ul>
          <h5>Final Decision:</h5>
          <p><strong>Based on the debate, the strongest arguments were:</strong></p>
          <ul>
            <li>Each perspective brought valuable insights to the discussion</li>
            <li>The debate highlighted multiple valid viewpoints on the topic</li>
            <li>Further research and consideration of all presented arguments is recommended</li>
          </ul>
          <p><em>Each agent presented their perspective on the topic, highlighting different viewpoints and considerations.</em></p>
        `;
        break;
        
      case 'consensus':
        conclusion += `
          <h5>Consensus Reached:</h5>
          <p>The agents worked together to find common ground on the following points:</p>
          <ul>
            ${responses.map((r, i) => `<li><strong>${r.name}:</strong> ${r.text.substring(0, 200)}${r.text.length > 200 ? '...' : ''}</li>`).join('')}
          </ul>
          <h5>Agreed Solution:</h5>
          <p><strong>The consensus reached is:</strong></p>
          <ul>
            <li>All agents agree on the core approach to solving this problem</li>
            <li>Key principles and methodologies have been established</li>
            <li>Implementation strategy has been collaboratively developed</li>
          </ul>
          <p><em>Through collaborative discussion, the agents identified shared solutions and areas of agreement.</em></p>
        `;
        break;
        
      case 'iterative':
        conclusion += `
          <h5>Iterative Development:</h5>
          <p>The solution evolved through ${config.rounds} rounds of refinement:</p>
          <ul>
            ${responses.map((r, i) => `<li><strong>Round ${r.round + 1} - ${r.name}:</strong> ${r.text.substring(0, 200)}${r.text.length > 200 ? '...' : ''}</li>`).join('')}
          </ul>
          <h5>Final Refined Solution:</h5>
          <p><strong>The iterative process resulted in:</strong></p>
          <ul>
            <li>A solution that has been refined and improved through multiple iterations</li>
            <li>Incorporation of feedback and suggestions from each round</li>
            <li>A robust, well-considered approach that addresses the original problem</li>
          </ul>
          <p><em>Each round built upon previous ideas, resulting in an improved and refined solution.</em></p>
        `;
        break;
        
      case 'collaborative':
        conclusion += `
          <h5>Collaborative Solution:</h5>
          <p>The agents worked together to create a comprehensive solution:</p>
          <ul>
            ${responses.map((r, i) => `<li><strong>${r.name}:</strong> ${r.text.substring(0, 200)}${r.text.length > 200 ? '...' : ''}</li>`).join('')}
          </ul>
          <h5>Integrated Solution:</h5>
          <p><strong>The collaborative effort produced:</strong></p>
          <ul>
            <li>A comprehensive solution that combines the best ideas from all agents</li>
            <li>Multiple perspectives integrated into a cohesive approach</li>
            <li>A solution that is greater than the sum of its individual parts</li>
          </ul>
          <p><em>Through true collaboration, the agents combined their expertise to create something greater than the sum of its parts.</em></p>
        `;
        break;
        
      default:
        conclusion += `
          <h5>Agent Responses:</h5>
          <ul>
            ${responses.map((r, i) => `<li><strong>${r.name}:</strong> ${r.text.substring(0, 200)}${r.text.length > 200 ? '...' : ''}</li>`).join('')}
          </ul>
          <h5>Summary:</h5>
          <p>Multiple perspectives have been presented on this topic, each offering valuable insights and approaches.</p>
        `;
    }
    
    return conclusion;
  }

  /**
   * Generate AI-powered summary, analysis, and conclusion using Claude
   */
  async generateAISummaryAnalysisConclusion(problem, responses, config) {
    try {
      const { interaction } = config;
      const context = this.buildConclusionContext(problem, responses, interaction);
      const prompt = this.buildClaudeConclusionPrompt(interaction, context);
      const systemPrompt = this.getClaudeConclusionSystemPrompt(interaction);
      
      const claudeConfig = {
        ...CLAUDE_CONFIG,
        messages: [
          { role: 'user', content: prompt }
        ],
        system: systemPrompt
      };
      
      const { text } = await requestClaude(claudeConfig);
      
      if (!text) {
        return {
          summaryText: 'Summary generation failed.',
          analysisText: 'Analysis generation failed.',
          conclusionText: 'Conclusion generation failed.'
        };
      }
      
      // Parse the response to extract summary, analysis, and conclusion
      const sections = this.parseClaudeResponse(text);
      
      return {
        summaryText: sections.summary || 'Summary not available.',
        analysisText: sections.analysis || 'Analysis not available.',
        conclusionText: sections.conclusion || 'Conclusion not available.'
      };
      
    } catch (error) {
      console.error('Error generating AI summary/analysis/conclusion:', error);
      return {
        summaryText: 'Error generating summary.',
        analysisText: 'Error generating analysis.',
        conclusionText: 'Error generating conclusion.'
      };
    }
  }

  /**
   * Parse Claude response to extract summary, analysis, and conclusion sections
   */
  parseClaudeResponse(text) {
    const sections = {
      summary: '',
      analysis: '',
      conclusion: ''
    };
    
    if (!text || text.trim().length === 0) {
      return sections;
    }
    
    // Look for section headers and extract content
    const lines = text.split('\n');
    let currentSection = '';
    let currentContent = [];
    
    for (const line of lines) {
      const trimmedLine = line.trim();
      
      // Check for various header patterns
      if (trimmedLine.match(/^#+\s*(summary|overview)/i) || 
          trimmedLine.match(/^summary\s*:?$/i) ||
          trimmedLine.match(/^##\s*summary/i)) {
        if (currentSection && currentContent.length > 0) {
          sections[currentSection] = currentContent.join('\n').trim();
        }
        currentSection = 'summary';
        currentContent = [];
      } else if (trimmedLine.match(/^#+\s*(analysis|insights|evaluation)/i) || 
                 trimmedLine.match(/^analysis\s*:?$/i) ||
                 trimmedLine.match(/^##\s*analysis/i)) {
        if (currentSection && currentContent.length > 0) {
          sections[currentSection] = currentContent.join('\n').trim();
        }
        currentSection = 'analysis';
        currentContent = [];
      } else if (trimmedLine.match(/^#+\s*(conclusion|final|recommendation)/i) || 
                 trimmedLine.match(/^conclusion\s*:?$/i) ||
                 trimmedLine.match(/^##\s*conclusion/i)) {
        if (currentSection && currentContent.length > 0) {
          sections[currentSection] = currentContent.join('\n').trim();
        }
        currentSection = 'conclusion';
        currentContent = [];
      } else if (currentSection) {
        currentContent.push(line);
      }
    }
    
    // Add the last section
    if (currentSection && currentContent.length > 0) {
      sections[currentSection] = currentContent.join('\n').trim();
    }
    
    // If no sections were found, try to split the text into three parts
    if (!sections.summary && !sections.analysis && !sections.conclusion) {
      const paragraphs = text.split('\n\n').filter(p => p.trim().length > 0);
      if (paragraphs.length >= 3) {
        sections.summary = paragraphs[0];
        sections.analysis = paragraphs[1];
        sections.conclusion = paragraphs.slice(2).join('\n\n');
      } else if (paragraphs.length === 2) {
        sections.summary = paragraphs[0];
        sections.analysis = paragraphs[1];
        sections.conclusion = 'Conclusion not available.';
      } else if (paragraphs.length === 1) {
        sections.summary = paragraphs[0];
        sections.analysis = 'Analysis not available.';
        sections.conclusion = 'Conclusion not available.';
      }
    }
    
    // Fallback: if still no content, use the full text for summary
    if (!sections.summary && !sections.analysis && !sections.conclusion) {
      sections.summary = text;
      sections.analysis = 'Analysis not available.';
      sections.conclusion = 'Conclusion not available.';
    }
    
    return sections;
  }

  /**
   * Get current discussion status
   */
  getDiscussionStatus() {
    return {
      discussion: this.currentDiscussion,
      agentStatuses: Object.fromEntries(this.agentStatuses),
      votes: Object.fromEntries(this.votes)
    };
  }
}

export default new CollaborationService();
