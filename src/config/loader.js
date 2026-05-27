'use strict';

const fs = require('fs');
const path = require('path');

const CONFIG_DIR = path.join(__dirname, '../../config');

function load(filename) {
  const filepath = path.join(CONFIG_DIR, filename);
  if (!fs.existsSync(filepath)) {
    throw new Error(`File di configurazione non trovato: ${filepath}`);
  }
  const ext = path.extname(filename);
  if (ext === '.json') {
    return JSON.parse(fs.readFileSync(filepath, 'utf-8'));
  }
  return fs.readFileSync(filepath, 'utf-8');
}

module.exports = {
  users: () => load('users.json'),
  docs: () => load('docs.json'),
  webhooks: () => load('make-webhooks.json'),
  systemPrompt: () => load('akari-system-prompt.md'),
};
