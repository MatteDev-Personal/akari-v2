'use strict';

const { EmbedBuilder } = require('discord.js');

const COLORS = {
  success: 0x57F287, // verde
  error: 0xED4245,   // rosso
  info: 0x5865F2,    // blu/indigo
  warning: 0xFEE75C, // giallo
};

function success(title, description, fields = []) {
  const embed = new EmbedBuilder()
    .setColor(COLORS.success)
    .setTitle(`✅ ${title}`)
    .setTimestamp();
  if (description) embed.setDescription(description);
  if (fields.length) embed.addFields(fields);
  return embed;
}

function error(title, description) {
  return new EmbedBuilder()
    .setColor(COLORS.error)
    .setTitle(`❌ ${title}`)
    .setDescription(description)
    .setTimestamp();
}

function info(title, description, fields = []) {
  const embed = new EmbedBuilder()
    .setColor(COLORS.info)
    .setTitle(`ℹ️ ${title}`)
    .setTimestamp();
  if (description) embed.setDescription(description);
  if (fields.length) embed.addFields(fields);
  return embed;
}

function warning(title, description) {
  return new EmbedBuilder()
    .setColor(COLORS.warning)
    .setTitle(`⚠️ ${title}`)
    .setDescription(description)
    .setTimestamp();
}

function noPermission() {
  return error(
    'Permessi insufficienti',
    'Questo comando richiede il ruolo **Sottopagato**. Se pensi che sia un errore, contatta un amministratore.'
  );
}

module.exports = { success, error, info, warning, noPermission };
