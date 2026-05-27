'use strict';

const {
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require('discord.js');
const embed = require('../utils/embed');
const makeService = require('../services/makeService');
const { isSottopagato } = require('../handlers/permissionHandler');

const data = new SlashCommandBuilder()
  .setName('task')
  .setDescription('Gestione dei task del progetto')
  .addSubcommand(sub =>
    sub.setName('add')
      .setDescription('Aggiungi un nuovo task')
      .addStringOption(opt => opt.setName('titolo').setDescription('Titolo del task').setRequired(true))
      .addStringOption(opt => opt.setName('assegnatario').setDescription('Nome esatto su Notion').setRequired(true))
      .addStringOption(opt => opt.setName('scadenza').setDescription('Scadenza (es. 2026-06-01)').setRequired(false))
  )
  .addSubcommand(sub =>
    sub.setName('done')
      .setDescription('Segna un task come completato')
      .addStringOption(opt => opt.setName('id').setDescription('ID Notion del task').setRequired(true))
  )
  .addSubcommand(sub =>
    sub.setName('delete')
      .setDescription('Elimina un task')
      .addStringOption(opt => opt.setName('id').setDescription('ID Notion del task').setRequired(true))
  );

async function execute(interaction) {
  const sub = interaction.options.getSubcommand();

  if (!isSottopagato(interaction.member)) {
    return interaction.reply({ embeds: [embed.noPermission()], ephemeral: true });
  }

  await interaction.deferReply();

  try {
    if (sub === 'add') {
      const titolo = interaction.options.getString('titolo');
      const assegnatario = interaction.options.getString('assegnatario');
      const scadenza = interaction.options.getString('scadenza') ?? null;

      await makeService.callWebhook('task_add', {
        title: titolo,
        assignee: assegnatario,
        stato: 'Non iniziato',
        tipo: 'Task',
        due: scadenza,
        content: '',
      });

      return interaction.editReply({
        embeds: [embed.success('Task aggiunto', null, [
          { name: '📌 Titolo', value: titolo, inline: true },
          { name: '👤 Assegnatario', value: assegnatario, inline: true },
          { name: '📅 Scadenza', value: scadenza ?? 'Non specificata', inline: true },
        ])],
      });
    }

    if (sub === 'done') {
      const id = interaction.options.getString('id');
      await makeService.callWebhook('task_done', { task_id: id });
      return interaction.editReply({ embeds: [embed.success('Task completato', `Task \`${id}\` segnato come completato. Ottimo lavoro! 🎉`)] });
    }

    if (sub === 'delete') {
      const id = interaction.options.getString('id');

      // Chiedi conferma con bottoni
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`task_delete_confirm_${id}`)
          .setLabel('Sì, elimina')
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId('task_delete_cancel')
          .setLabel('Annulla')
          .setStyle(ButtonStyle.Secondary),
      );

      return interaction.editReply({
        embeds: [embed.warning('Conferma eliminazione', `Sei sicuro di voler eliminare il task \`${id}\`? Questa azione non è reversibile.`)],
        components: [row],
      });
    }
  } catch (err) {
    console.error('[task]', err.message);
    return interaction.editReply({
      embeds: [embed.error('Errore', err.message)],
    });
  }
}

// Gestisce i click sui bottoni di conferma delete
async function handleButton(interaction) {
  const id = interaction.customId;

  if (id === 'task_delete_cancel') {
    return interaction.update({
      embeds: [embed.info('Annullato', 'Eliminazione annullata.')],
      components: [],
    });
  }

  if (id.startsWith('task_delete_confirm_')) {
    const taskId = id.replace('task_delete_confirm_', '');
    await interaction.deferUpdate();
    try {
      await makeService.callWebhook('task_delete', { task_id: taskId });
      return interaction.editReply({
        embeds: [embed.success('Task eliminato', `Task \`${taskId}\` eliminato correttamente.`)],
        components: [],
      });
    } catch (err) {
      return interaction.editReply({
        embeds: [embed.error('Errore durante l\'eliminazione', err.message)],
        components: [],
      });
    }
  }
}

module.exports = { data, execute, handleButton };
