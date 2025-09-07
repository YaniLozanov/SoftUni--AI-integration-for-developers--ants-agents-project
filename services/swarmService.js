import antService from './antService.js';
import requestOpenAI from '../clients/openai.js';
import requestClaude from '../clients/claude.js';
import { renderResponses, clearWelcomeMessage, appendAssistantMessage } from './htmlService.js';
import { CLAUDE_CONFIG } from '../config/config.js';

/**
 * Activates the swarm for a given problem statement.
 * Steps:
 * 1) Copy the problem into each ant's prompt
 * 2) Fire async OpenAI calls for each ant
 * 3) Await all responses
 * 4) Console.log the results
 *
 * @param {string} problemText
 * @returns {Promise<Array<{ antId:string, name:string, model:string, text:string }>>}
 */
export async function activateSwarm(problemText) {
  // Clear welcome message when activating swarm
  clearWelcomeMessage();
  
  const problem = String(problemText ?? '').trim();
  const ants = antService.getAnts();
  if (!Array.isArray(ants) || ants.length === 0 || !problem) return [];

  const calls = ants.map((ant) => {
    const cfg = {
      model: ant.model,
      topP: ant.topP,
      temperature: ant.temperature,
      systemPrompt: ant.systemPrompt,
      prompt: problem,
      maxOutputTokens: ant.maxOutputTokens
    };
    return requestOpenAI(cfg).then(({ text }) => ({
      antId: ant.id,
      name: ant.name,
      model: ant.model,
      text: text || ''
    }));
  });

  const results = await Promise.all(calls);
  renderResponses(results);
  
  // Generate Claude summary for conversation
  try {
    const summary = await generateClaudeSummary(problem, results);
    if (summary) {
      appendAssistantMessage(summary);
    }
  } catch (error) {
    console.error('Error generating Claude summary:', error);
  }
  
  return results;
}

/**
 * Generate a concise summary using Claude
 */
async function generateClaudeSummary(problem, results) {
  if (!results || results.length === 0) return null;
  
  const agentResponses = results.map((result, index) => 
    `**Agent ${index + 1} (${result.name}):**\n${result.text}`
  ).join('\n\n');
  
  const prompt = `Please provide a concise summary of the following AI agent responses:

Agent Responses:
${agentResponses}

Simply summarize the key points from both responses in a clear, brief format.`;

  try {
    const config = {
      ...CLAUDE_CONFIG,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ]
    };
    
    const { text } = await requestClaude(config);
    return text || 'Summary generation failed.';
  } catch (error) {
    console.error('Error calling Claude for summary:', error);
    return null;
  }
}

export default { activateSwarm };


