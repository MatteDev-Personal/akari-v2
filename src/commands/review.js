'use strict';

const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const embed = require('../utils/embed');
const { isSottopagato } = require('../handlers/permissionHandler');

const data = new SlashCommandBuilder()
  .setName('review')
  .setDescription('Richiedi una code review')
  .addStringOption(opt =>
    opt.setName('link')
      .setDescription('Link alla Pull Request')
      .setRequired(true)
  )
  .addStringOption(opt =>
    opt.setName('nota')
      .setDescription('Nota opzionale per i reviewer')
      .setRequired(false)
  );

async function execute(interaction) {
  if (!isSottopagato(interaction.member)) {
    return interaction.reply({ embeds: [embed.noPermission()], ephemeral: true });
  }

  const link = interaction.options.getString('link');
  const nota = interaction.options.getString('nota');

  const reviewEmbed = new EmbedBuilder()
    .setColor(0xFEE75C)
    .setTitle('🔍 Richiesta di Code Review')
    .addFields(
      { name: '👤 Autore', value: interaction.user.toString(), inline: true },
      { name: '🔗 Pull Request', value: link, inline: false },
    )
    .setTimestamp();

  if (nota) {
    reviewEmbed.addFields({ name: '💬 Nota', value: nota, inline: false });
  }

  const roleTag = `<@&${process.env.SOTTOPAGATO_ROLE_ID}>`;

  return interaction.reply({
    content: `${roleTag} — nuova PR da revisionare!`,
    embeds: [reviewEmbed],
  });
}

module.exports = { data, execute };
