'use strict';

require('dotenv').config();

const { REST, Routes } = require('discord.js');
const { loadCommands } = require('./handlers/commandHandler');

async function register() {
  const commands = loadCommands();
  const commandData = [...commands.values()].map(c => c.data.toJSON());

  const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

  console.log(`[register] Registrazione di ${commandData.length} comandi slash su Discord...`);

  try {
    await rest.put(
      Routes.applicationGuildCommands(process.env.DISCORD_CLIENT_ID, process.env.GUILD_ID),
      { body: commandData }
    );
    console.log('[register] ✅ Comandi registrati con successo!');
  } catch (err) {
    console.error('[register] ❌ Errore:', err);
    process.exit(1);
  }
}

register();
