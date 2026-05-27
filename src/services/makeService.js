'use strict';

const fetch = require('node-fetch');
const loader = require('../config/loader');

/**
 * Chiama un webhook Make con il payload fornito.
 * @param {string} action - Chiave in make-webhooks.json
 * @param {object} payload - Dati da inviare
 * @returns {Promise<any>} - Risposta parsata (JSON se possibile)
 */
async function callWebhook(action, payload = {}) {
  const webhooks = loader.webhooks();
  const url = webhooks[action];

  if (!url || url.includes('PLACEHOLDER')) {
    throw new Error(`Webhook non configurato per l'azione: ${action}. Aggiorna config/make-webhooks.json.`);
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Webhook Make ha risposto con errore ${response.status}: ${response.statusText}`);
  }

  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

module.exports = { callWebhook };
