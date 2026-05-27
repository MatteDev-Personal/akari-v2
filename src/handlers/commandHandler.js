'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Carica tutti i moduli comandi da src/commands/ e li restituisce come Map.
 * @returns {Map<string, object>}
 */
function loadCommands() {
  const commandsDir = path.join(__dirname, '../commands');
  const files = fs.readdirSync(commandsDir).filter(f => f.endsWith('.js'));
  const commands = new Map();

  for (const file of files) {
    const mod = require(path.join(commandsDir, file));
    if (!mod.data || !mod.execute) {
      console.warn(`[commandHandler] Modulo ${file} non ha data o execute — saltato.`);
      continue;
    }
    commands.set(mod.data.name, mod);
    console.log(`[commandHandler] Caricato comando: /${mod.data.name}`);
  }

  return commands;
}

module.exports = { loadCommands };
