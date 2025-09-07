/**
 * OpenAI client that uses server proxy for API calls.
 * Falls back to direct API calls if server is unavailable.
 */
import { OPEN_AI_CONFIG } from '../config/config.js';
import { getOpenAIKey } from '../config/keys.js';

/**
 * Calls OpenAI through server proxy or direct API.
 *
 * Preferred: pass a single config object. Any missing fields are filled from OPEN_AI_CONFIG.
 * Backward compatible: positional args (model, topP, temperature, systemPrompt, prompt, maxOutputTokens).
 *
 * @param {object|string} configOrModel - Config object or model string.
 * @param {number} [topP]
 * @param {number} [temperature]
 * @param {string} [systemPrompt]
 * @param {string} [prompt]
 * @param {number} [maxOutputTokens]
 * @returns {Promise<{ text: string, raw: any }>} The assistant message text and the raw API response.
 */
export async function requestOpenAI(configOrModel, topP, temperature, systemPrompt, prompt, maxOutputTokens) {
  const providedConfig = typeof configOrModel === 'object' && configOrModel !== null
    ? configOrModel
    : {
        model: configOrModel,
        topP,
        temperature,
        systemPrompt,
        prompt,
        maxOutputTokens
      };

  const cfg = { ...OPEN_AI_CONFIG, ...providedConfig };

  // Try server proxy first
  try {
    const response = await fetch('/api/openai', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: String(cfg.model),
        messages: [
          { role: 'system', content: cfg.systemPrompt ?? '' },
          { role: 'user', content: cfg.prompt ?? '' }
        ],
        temperature: typeof cfg.temperature === 'number' ? cfg.temperature : Number(cfg.temperature) || OPEN_AI_CONFIG.temperature,
        top_p: typeof cfg.topP === 'number' ? cfg.topP : Number(cfg.topP) || OPEN_AI_CONFIG.topP,
        max_tokens: typeof cfg.maxOutputTokens === 'number' ? cfg.maxOutputTokens : Number(cfg.maxOutputTokens) || OPEN_AI_CONFIG.maxOutputTokens
      })
    });

    if (response.ok) {
      const data = await response.json();
      if (data.success) {
        const text = data.data?.choices?.[0]?.message?.content ?? '';
        return { text, raw: data.data };
      }
    }
  } catch (error) {
    console.warn('Server proxy failed, falling back to direct API:', error);
  }

  // Fallback to direct API call
  const apiKey = getOpenAIKey();
  if (!apiKey) {
    throw new Error('OpenAI API key not found. Please check your server configuration or enter keys manually.');
  }

  const url = 'https://api.openai.com/v1/chat/completions';

  const body = {
    model: String(cfg.model),
    messages: [
      { role: 'system', content: cfg.systemPrompt ?? '' },
      { role: 'user', content: cfg.prompt ?? '' }
    ],
    temperature: typeof cfg.temperature === 'number' ? cfg.temperature : Number(cfg.temperature) || OPEN_AI_CONFIG.temperature,
    top_p: typeof cfg.topP === 'number' ? cfg.topP : Number(cfg.topP) || OPEN_AI_CONFIG.topP,
    max_tokens: typeof cfg.maxOutputTokens === 'number' ? cfg.maxOutputTokens : Number(cfg.maxOutputTokens) || OPEN_AI_CONFIG.maxOutputTokens
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI API error ${response.status}: ${errorText}`);
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content ?? '';
  return { text, raw: data };
}

export default requestOpenAI;


