'use strict';

const fetch = require('node-fetch');
const loader = require('../config/loader');

/**
 * Intenti riconosciuti da Akari.
 * Ogni intento corrisponde a un'azione o a un comando slash.
 */
const INTENTS = [
  'commit',
  'task_add',
  'task_done',
  'task_delete',
  'post',
  'standup',
  'vote',
  'review',
  'sofferenza',
  'help',
  'chat',
  'unknown',
];

const SYSTEM_PROMPT_NLP = `Sei Akari, un bot Discord per un team di sviluppo.
Il tuo compito è classificare il messaggio dell'utente in uno di questi intenti:

- commit: vuole creare/generare un messaggio di commit. Es: "fai un commit", "messaggio di commit", "committiamo"
- task_add: vuole creare/aggiungere una nuova task. Es: "crea una task", "aggiungi task", "nuova task", "creiamo una task", "nuova attività"
- task_done: vuole segnare un task come completato. Es: "task fatto", "segna completato", "ho finito il task"
- task_delete: vuole eliminare un task. Es: "elimina task", "cancella task", "rimuovi task"
- post: vuole pubblicare un post/aggiornamento. Es: "scrivi un post", "pubblica", "comunicato"
- standup: vuole fare lo standup. Es: "standup", "aggiornamento giornaliero", "daily"
- vote: vuole creare un sondaggio. Es: "sondaggio", "votiamo", "votazione"
- review: vuole richiedere una code review. Es: "review", "rivedi il codice", "code review"
- sofferenza: vuole vedere l'indice di sofferenza. Es: "sofferenza", "quanto siamo a rischio"
- help: vuole aiuto sui comandi. Es: "aiuto", "help", "cosa sai fare", "comandi"
- chat: SOLO per saluti, domande personali, chit-chat senza legame ai comandi. Es: "come va?", "ciao", "sei sveglia?", "che ore sono"
- unknown: nulla di quanto sopra corrisponde

Rispondi SOLO con un oggetto JSON nel formato:
{"intent": "<intento>", "confidence": <0.0-1.0>, "reply": "<risposta breve in italiano, max 1 frase, tono amichevole>"}

- "intent" deve essere esattamente uno dei valori elencati sopra.
- "confidence" indica quanto sei sicuro (1.0 = certissimo).
- "reply" è quello che Akari dice mentre avvia l'azione (es. "Certo! Avvio il commit 🚀").
- Se l'intento è "unknown", reply spiega gentilmente che non hai capito e suggerisce /help.
- Non aggiungere niente al di fuori del JSON.`;

/**
 * Classifica l'intento di un messaggio libero usando l'AI.
 * @param {string} message - Testo del messaggio utente
 * @returns {Promise<{intent: string, confidence: number, reply: string}>}
 */
async function classifyIntent(message) {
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
      max_tokens: 150,
      temperature: 0.1, // bassa temperatura = più deterministico per classificazione
      messages: [
        { role: 'system', content: SYSTEM_PROMPT_NLP },
        { role: 'user', content: message },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenRouter error ${response.status}`);
  }

  const data = await response.json();
  const raw = data.choices?.[0]?.message?.content?.trim() ?? '{}';

  // Strip markdown code fences (```json ... ``` or ``` ... ```)
  const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

  try {
    const parsed = JSON.parse(cleaned);
    if (!INTENTS.includes(parsed.intent)) parsed.intent = 'unknown';
    if (typeof parsed.confidence !== 'number') parsed.confidence = 0.5;
    if (!parsed.reply) parsed.reply = 'Capito! Un momento...';
    return parsed;
  } catch {
    console.error('[nlpService] Risposta non parsabile:', raw);
    return {
      intent: 'unknown',
      confidence: 0,
      reply: 'Non ho capito bene. Scrivi `/help` per vedere cosa so fare! 😊',
    };
  }
}

module.exports = { classifyIntent, INTENTS };
