'use strict';

require('dotenv').config();

const { Client, GatewayIntentBits, Partials } = require('discord.js');
const { loadCommands } = require('./handlers/commandHandler');
const { handleInteraction } = require('./handlers/interactionHandler');
const { handleMessage } = require('./handlers/messageHandler');
const musicService = require('./services/musicService');

// Validazione variabili d'ambiente obbligatorie
const REQUIRED_ENV = ['DISCORD_TOKEN', 'DISCORD_CLIENT_ID', 'SOTTOPAGATO_ROLE_ID', 'GUILD_ID'];
for (const key of REQUIRED_ENV) {
  if (!process.env[key]) {
    console.error(`[boot] Variabile d'ambiente mancante: ${key}`);
    process.exit(1);
  }
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildVoiceStates,
  ],
  partials: [Partials.Message, Partials.Channel],
});

const commands = loadCommands();

try {
  musicService.init(client);
} catch (err) {
  console.error('[boot] Inizializzazione musicService fallita — i comandi /music non funzioneranno:', err.message);
}

client.once('clientReady', () => {
  console.log(`[Akari] Online come ${client.user.tag} 🌸`);
});

client.on('interactionCreate', interaction => handleInteraction(interaction, commands));
client.on('messageCreate', message => handleMessage(message, client));

client.on('error', err => console.error('[discord.js] Errore client:', err));
process.on('unhandledRejection', err => console.error('[process] Unhandled rejection:', err));

// Graceful shutdown per SIGTERM (Docker stop) e SIGINT (Ctrl+C)
function shutdown(signal) {
  console.log(`[boot] Ricevuto ${signal}, chiusura in corso...`);
  client.destroy();
  process.exit(0);
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

client.login(process.env.DISCORD_TOKEN);
