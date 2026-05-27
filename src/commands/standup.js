'use strict';

const {
  SlashCommandBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
} = require('discord.js');
const embed = require('../utils/embed');
const { isSottopagato } = require('../handlers/permissionHandler');

const MODAL_ID = 'standup_modal';

const data = new SlashCommandBuilder()
  .setName('standup')
  .setDescription('Compila il daily standup');

async function execute(interaction) {
  if (!isSottopagato(interaction.member)) {
    return interaction.reply({ embeds: [embed.noPermission()], ephemeral: true });
  }

  const modal = new ModalBuilder()
    .setCustomId(MODAL_ID)
    .setTitle('Daily Standup ☀️');

  const ieri = new TextInputBuilder()
    .setCustomId('ieri')
    .setLabel('Cosa hai fatto ieri?')
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(true)
    .setMaxLength(500);

  const oggi = new TextInputBuilder()
    .setCustomId('oggi')
    .setLabel('Cosa farai oggi?')
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(true)
    .setMaxLength(500);

  const blocchi = new TextInputBuilder()
    .setCustomId('blocchi')
    .setLabel('Hai blocchi o impedimenti?')
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(false)
    .setPlaceholder('Scrivi "Nessuno" se non hai blocchi')
    .setMaxLength(300);

  modal.addComponents(
    new ActionRowBuilder().addComponents(ieri),
    new ActionRowBuilder().addComponents(oggi),
    new ActionRowBuilder().addComponents(blocchi),
  );

  return interaction.showModal(modal);
}

async function handleModal(interaction) {
  if (interaction.customId !== MODAL_ID) return;

  const ieriVal = interaction.fields.getTextInputValue('ieri');
  const oggiVal = interaction.fields.getTextInputValue('oggi');
  const blocchiVal = interaction.fields.getTextInputValue('blocchi') || 'Nessuno';

  const now = new Date();
  const dateStr = now.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });

  const standupEmbed = embed.success(
    `Standup — ${interaction.user.displayName}`,
    `*${dateStr}*`,
    [
      { name: '⬅️ Ieri', value: ieriVal, inline: false },
      { name: '➡️ Oggi', value: oggiVal, inline: false },
      { name: '🚧 Blocchi', value: blocchiVal, inline: false },
    ]
  );

  return interaction.reply({ embeds: [standupEmbed] });
}

module.exports = { data, execute, handleModal, MODAL_ID };
