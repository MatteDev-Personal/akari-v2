'use strict';

const fetch = require('node-fetch');
const loader = require('../config/loader');

/**
 * Invia un messaggio ad OpenRouter e restituisce il testo della risposta.
 * @param {string} userMessage
 * @returns {Promise<string>}
 */
async function ask(userMessage) {
  const systemPrompt = loader.systemPrompt();
  const model = process.env.OPENROUTER_MODEL || 'mistralai/mistral-7b-instruct';

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://github.com/learning-by-project/akari',
      'X-Title': 'Akari Discord Bot',
    },
    body: JSON.stringify({
      model,
      max_tokens: 1024,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`OpenRouter error ${response.status}: ${err}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content?.trim() ?? '';
}

module.exports = { ask };
