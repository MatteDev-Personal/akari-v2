'use strict';

const embed = require('../utils/embed');
const standup = require('../commands/standup');
const commit = require('../commands/commit');
const task = require('../commands/task');
const vote = require('../commands/vote');
const review = require('../commands/review');

const {
  ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, EmbedBuilder,
} = require('discord.js');
const makeService = require('../services/makeService');

async function handleInteraction(interaction, commands) {
  try {

    // --- Slash commands ---
    if (interaction.isChatInputCommand()) {
      const command = commands.get(interaction.commandName);
      if (!command) {
        return interaction.reply({
          embeds: [embed.error('Comando sconosciuto', `Il comando /${interaction.commandName} non esiste.`)],
          ephemeral: true,
        });
      }
      return await command.execute(interaction);
    }

    // --- Select menus ---
    if (interaction.isStringSelectMenu()) {
      if (interaction.customId === commit.SELECT_TYPE_ID) {
        return await commit.handleTypeSelect(interaction);
      }
    }

    // --- Buttons ---
    if (interaction.isButton()) {
      if (interaction.customId === commit.BTN_ALL_FILES) {
        return await commit.handleAllFiles(interaction);
      }
      if (interaction.customId === commit.BTN_SPECIFIC_FILES) {
        return await commit.handleSpecificFiles(interaction);
      }
      if (interaction.customId.startsWith('task_delete_confirm_') || interaction.customId === 'task_delete_cancel') {
        return await task.handleButton(interaction);
      }
      if (interaction.customId === 'nlp_trigger_commit') {
        return await commit.execute(interaction);
      }
      if (interaction.customId === 'nlp_trigger_standup') {
        return await standup.execute(interaction);
      }
      if (interaction.customId === 'nlp_trigger_task_add') {
        return await openTaskAddModal(interaction);
      }
      if (interaction.customId === 'nlp_trigger_review') {
        return await openReviewModal(interaction);
      }
      if (interaction.customId === 'nlp_trigger_vote') {
        return await openVoteModal(interaction);
      }
    }

    // --- Modals ---
    if (interaction.isModalSubmit()) {
      if (interaction.customId === standup.MODAL_ID) {
        return await standup.handleModal(interaction);
      }
      if (interaction.customId === commit.MODAL_ID) {
        return await commit.handleModal(interaction);
      }
      if (interaction.customId === commit.FILES_MODAL_ID) {
        return await commit.handleFilesModal(interaction);
      }
      if (interaction.customId === 'nlp_task_add_modal') {
        return await handleTaskAddModal(interaction);
      }
      if (interaction.customId === 'nlp_review_modal') {
        return await handleReviewModal(interaction);
      }
      if (interaction.customId === 'nlp_vote_modal') {
        return await handleVoteModal(interaction);
      }
    }

  } catch (err) {
    console.error('[interactionHandler] Errore non gestito:', err);
    const errorEmbed = embed.error('Errore interno', 'Si è verificato un errore imprevisto. Riprova tra qualche secondo.');
    if (interaction.replied || interaction.deferred) {
      await interaction.editReply({ embeds: [errorEmbed] }).catch(() => {});
    } else {
      await interaction.reply({ embeds: [errorEmbed], ephemeral: true }).catch(() => {});
    }
  }
}

async function openTaskAddModal(interaction) {
  const modal = new ModalBuilder()
    .setCustomId('nlp_task_add_modal')
    .setTitle('Aggiungi Task');
  modal.addComponents(
    new ActionRowBuilder().addComponents(
      new TextInputBuilder().setCustomId('titolo').setLabel('Titolo del task').setStyle(TextInputStyle.Short).setRequired(true)
    ),
    new ActionRowBuilder().addComponents(
      new TextInputBuilder().setCustomId('assegnatario').setLabel('Assegnatario').setStyle(TextInputStyle.Short).setRequired(true)
    ),
    new ActionRowBuilder().addComponents(
      new TextInputBuilder().setCustomId('scadenza').setLabel('Scadenza (es. 2026-06-01)').setStyle(TextInputStyle.Short).setRequired(false)
    ),
  );
  return interaction.showModal(modal);
}

async function handleTaskAddModal(interaction) {
  const titolo = interaction.fields.getTextInputValue('titolo');
  const assegnatario = interaction.fields.getTextInputValue('assegnatario');
  const scadenza = interaction.fields.getTextInputValue('scadenza') || null;
  await interaction.deferReply();
  try {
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
  } catch (err) {
    return interaction.editReply({ embeds: [embed.error('Errore', err.message)] });
  }
}

async function openReviewModal(interaction) {
  const modal = new ModalBuilder()
    .setCustomId('nlp_review_modal')
    .setTitle('Richiedi Code Review');
  modal.addComponents(
    new ActionRowBuilder().addComponents(
      new TextInputBuilder().setCustomId('link').setLabel('Link alla Pull Request').setStyle(TextInputStyle.Short).setRequired(true)
    ),
    new ActionRowBuilder().addComponents(
      new TextInputBuilder().setCustomId('nota').setLabel('Nota per i reviewer (opzionale)').setStyle(TextInputStyle.Paragraph).setRequired(false)
    ),
  );
  return interaction.showModal(modal);
}

async function handleReviewModal(interaction) {
  const link = interaction.fields.getTextInputValue('link');
  const nota = interaction.fields.getTextInputValue('nota');
  const reviewEmbed = new EmbedBuilder()
    .setColor(0xFEE75C)
    .setTitle('🔍 Richiesta di Code Review')
    .addFields(
      { name: '👤 Autore', value: interaction.user.toString(), inline: true },
      { name: '🔗 Pull Request', value: link, inline: false },
    )
    .setTimestamp();
  if (nota) reviewEmbed.addFields({ name: '💬 Nota', value: nota });
  const roleTag = `<@&${process.env.SOTTOPAGATO_ROLE_ID}>`;
  return interaction.reply({ content: `${roleTag} — nuova PR da revisionare!`, embeds: [reviewEmbed] });
}

async function openVoteModal(interaction) {
  const modal = new ModalBuilder()
    .setCustomId('nlp_vote_modal')
    .setTitle('Crea Sondaggio');
  modal.addComponents(
    new ActionRowBuilder().addComponents(
      new TextInputBuilder().setCustomId('domanda').setLabel('Domanda del sondaggio').setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(200)
    ),
  );
  return interaction.showModal(modal);
}

async function handleVoteModal(interaction) {
  const domanda = interaction.fields.getTextInputValue('domanda');
  const voteEmbed = new EmbedBuilder()
    .setColor(0x5865F2)
    .setTitle('📊 Sondaggio')
    .setDescription(`**${domanda}**\n\nVota con le reaction qui sotto!`)
    .setFooter({ text: `Aperto da ${interaction.user.tag}` })
    .setTimestamp();
  const msg = await interaction.reply({ embeds: [voteEmbed], fetchReply: true });
  await msg.react('✅');
  await msg.react('❌');
}

module.exports = { handleInteraction };
