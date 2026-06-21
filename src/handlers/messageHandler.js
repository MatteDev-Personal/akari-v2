'use strict';

const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require('discord.js');
const { isSottopagato } = require('./permissionHandler');
const { classifyIntent } = require('../services/nlpService');
const { ask } = require('../services/aiService');
const embed = require('../utils/embed');

const sofferenzaCmd = require('../commands/sofferenza');
const helpCmd = require('../commands/help');

// Intenti che aprono un modal: non si aprono da messaggio direttamente,
// ma tramite un pulsante che genera un'interazione cliccabile dall'utente.
const MODAL_INTENTS = {
  commit:   { label: '📝 Avvia commit',    customId: 'nlp_trigger_commit'   },
  standup:  { label: '☀️ Avvia standup',   customId: 'nlp_trigger_standup'  },
  task_add: { label: '➕ Aggiungi task',   customId: 'nlp_trigger_task_add' },
  review:   { label: '🔍 Richiedi review', customId: 'nlp_trigger_review'   },
  vote:     { label: '📊 Crea sondaggio',  customId: 'nlp_trigger_vote'     },
};

const CONFIDENCE_THRESHOLD = 0.55;

// Esposto per interactionHandler
const MODAL_BUTTON_IDS = Object.values(MODAL_INTENTS).map(m => m.customId);

/**
 * Risponde SOLO se il bot viene taggato (@Akari).
 */
function shouldRespond(message, clientId) {
  if (message.author.bot) return false;
  return message.mentions.users.has(clientId);
}

function cleanMessage(message, clientId) {
  return message.content
    .replace(new RegExp(`<@!?${clientId}>`, 'g'), '')
    .trim();
}

/**
 * Crea una finta interaction compatibile con i comandi che usano
 * deferReply/editReply (scadenze, sprint, task list/mine, sofferenza, help).
 */
function makeFakeInteraction(message, overrides = {}) {
  let deferred = false;
  return {
    user: message.author,
    member: message.member,
    channel: message.channel,
    channelId: message.channelId,
    guild: message.guild,
    replied: false,
    deferred: false,
    options: {
      getSubcommand: () => overrides.subcommand ?? null,
      getString: (name) => overrides.strings?.[name] ?? null,
    },
    async deferReply() {
      deferred = true;
      this.deferred = true;
    },
    async reply(opts) {
      this.replied = true;
      return message.channel.send({ ...opts, ephemeral: undefined });
    },
    async editReply(opts) {
      return message.channel.send({ ...opts, ephemeral: undefined });
    },
  };
}

/**
 * Entry point per i messaggi: ascolta i tag @Akari e classifica l'intento.
 */
async function handleMessage(message, client) {
  if (!shouldRespond(message, client.user.id)) return;
  if (!message.guild) {
    return message.reply({
      embeds: [embed.info('Solo nei server', 'Akari funziona solo all\'interno del server, non in DM.')],
    }).catch(() => {});
  }

  const text = cleanMessage(message, client.user.id);
  if (!text) {
    return message.reply({
      embeds: [embed.info('Ciao! 👋', 'Come posso aiutarti? Scrivi `/help` per vedere tutte le mie funzionalità.')],
    });
  }

  await message.channel.sendTyping();

  let classification;
  try {
    classification = await classifyIntent(text);
  } catch (err) {
    console.error('[messageHandler] Errore NLP:', err.message);
    return message.reply({
      embeds: [embed.error('Errore', 'Non riesco a connettermi al servizio AI. Usa i comandi slash nel frattempo.')],
    });
  }

  const { intent, confidence, reply } = classification;

  if (intent === 'chat') {
    try {
      const response = await ask(text);
      return message.reply(response || reply);
    } catch (err) {
      console.error('[messageHandler] Errore chat AI:', err.message);
      return message.reply({
        embeds: [embed.info('Ciao! 👋', 'Non riesco a rispondere in questo momento. Prova un comando slash!')],
      });
    }
  }

  if (confidence < CONFIDENCE_THRESHOLD || intent === 'unknown') {
    return message.reply({
      embeds: [embed.info('Non ho capito 🤔', `${reply}\n\nPuoi usare \`/help\` per la lista completa dei comandi.`)],
    });
  }

  await dispatchIntent(intent, message, reply);
}

/**
 * Esegue l'azione corrispondente all'intento.
 * - Comandi senza input aggiuntivo: esegue direttamente.
 * - Comandi che richiedono modal: manda un pulsante cliccabile.
 *   Quando l'utente clicca, quell'interazione (button) può aprire il modal.
 */
async function dispatchIntent(intent, message, aiReply) {
  const member = message.member;

  function checkPerm() {
    if (!isSottopagato(member)) {
      message.reply({ embeds: [embed.noPermission()] });
      return false;
    }
    return true;
  }

  // --- Comandi che aprono modal: servono un pulsante come ponte ---
  if (MODAL_INTENTS[intent]) {
    const permRequired = ['commit', 'standup', 'task_add', 'review'];
    if (permRequired.includes(intent) && !checkPerm()) return;

    const { label, customId } = MODAL_INTENTS[intent];
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(customId)
        .setLabel(label)
        .setStyle(ButtonStyle.Primary)
    );

    return message.reply({
      content: aiReply,
      components: [row],
    });
  }

  // --- Comandi diretti (nessun input extra richiesto) ---
  await message.reply(aiReply);

  switch (intent) {
    case 'sofferenza': {
      const fake = makeFakeInteraction(message);
      await sofferenzaCmd.execute(fake);
      break;
    }
    case 'help': {
      const fake = makeFakeInteraction(message);
      await helpCmd.execute(fake);
      break;
    }
    default:
      break;
  }
}

module.exports = { handleMessage, MODAL_BUTTON_IDS };
