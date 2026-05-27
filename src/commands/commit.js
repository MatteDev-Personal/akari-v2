'use strict';

const {
  SlashCommandBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} = require('discord.js');
const embed = require('../utils/embed');
const aiService = require('../services/aiService');
const gitService = require('../services/gitService');
const loader = require('../config/loader');

const MODAL_ID = 'commit_modal';
const SELECT_TYPE_ID = 'commit_type_select';
const BTN_ALL_FILES = 'commit_files_all';
const BTN_SPECIFIC_FILES = 'commit_files_specific';
const FILES_MODAL_ID = 'commit_files_modal';

// Stato temporaneo per conversazione multi-step (in-memory, per sessione)
// Struttura: Map<userId, { type, interactionId }>
const pendingState = new Map();

const data = new SlashCommandBuilder()
  .setName('commit')
  .setDescription('Genera un messaggio di commit con AI e ottieni i comandi git pronti');

async function execute(interaction) {
  // Step 1: selezione tipo commit
  const typeSelect = new StringSelectMenuBuilder()
    .setCustomId(SELECT_TYPE_ID)
    .setPlaceholder('Scegli il tipo di modifica...')
    .addOptions([
      { label: 'feat — Nuova funzionalità', value: 'feat', emoji: '✨' },
      { label: 'fix — Correzione bug', value: 'fix', emoji: '🐛' },
      { label: 'docs — Documentazione', value: 'docs', emoji: '📚' },
      { label: 'chore — Manutenzione', value: 'chore', emoji: '🔧' },
      { label: 'refactor — Refactoring', value: 'refactor', emoji: '♻️' },
      { label: 'test — Test', value: 'test', emoji: '✅' },
      { label: 'style — Stile/formattazione', value: 'style', emoji: '🎨' },
    ]);

  const row = new ActionRowBuilder().addComponents(typeSelect);

  return interaction.reply({
    embeds: [embed.info('Nuovo Commit', 'Iniziamo! Seleziona il **tipo** di modifica che stai committando.')],
    components: [row],
    ephemeral: true,
  });
}

// Gestisce la selezione del tipo
async function handleTypeSelect(interaction) {
  if (interaction.customId !== SELECT_TYPE_ID) return;

  const type = interaction.values[0];
  pendingState.set(interaction.user.id, { type });

  // Apre il modal con i dettagli del commit
  const modal = new ModalBuilder()
    .setCustomId(MODAL_ID)
    .setTitle('Dettagli del Commit');

  const scope = new TextInputBuilder()
    .setCustomId('scope')
    .setLabel('Scope (opzionale) — es. auth, api, db')
    .setStyle(TextInputStyle.Short)
    .setRequired(false)
    .setMaxLength(50);

  const descrizione = new TextInputBuilder()
    .setCustomId('descrizione')
    .setLabel('Descrizione breve della modifica')
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(100);

  const descrizioneEstesa = new TextInputBuilder()
    .setCustomId('descrizione_estesa')
    .setLabel('Descrizione estesa (opzionale)')
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(false)
    .setMaxLength(500);

  const breaking = new TextInputBuilder()
    .setCustomId('breaking')
    .setLabel('Breaking changes? (sì / no)')
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setValue('no')
    .setMaxLength(10);

  const extra = new TextInputBuilder()
    .setCustomId('extra')
    .setLabel('Branch e issue (es. "main #42")')
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setPlaceholder('main #42')
    .setMaxLength(100);

  modal.addComponents(
    new ActionRowBuilder().addComponents(scope),
    new ActionRowBuilder().addComponents(descrizione),
    new ActionRowBuilder().addComponents(descrizioneEstesa),
    new ActionRowBuilder().addComponents(breaking),
    new ActionRowBuilder().addComponents(extra),
  );

  return interaction.showModal(modal);
}

// Gestisce il submit del modal principale
async function handleModal(interaction) {
  if (interaction.customId !== MODAL_ID) return;

  const state = pendingState.get(interaction.user.id) ?? {};
  const type = state.type ?? 'chore';

  const scope = interaction.fields.getTextInputValue('scope').trim();
  const descrizione = interaction.fields.getTextInputValue('descrizione').trim();
  const descrizioneEstesa = interaction.fields.getTextInputValue('descrizione_estesa').trim();
  const breaking = interaction.fields.getTextInputValue('breaking').trim().toLowerCase();
  const extraRaw = interaction.fields.getTextInputValue('extra').trim();

  // Parsing branch e issue dal campo combinato
  const extraParts = extraRaw.split(/\s+/);
  const branch = extraParts[0] ?? 'main';
  const issues = extraParts.slice(1).filter(p => p.startsWith('#')).join(', ');

  // Salva state per il prossimo step
  pendingState.set(interaction.user.id, {
    type, scope, descrizione, descrizioneEstesa,
    breaking: breaking === 'sì' || breaking === 'si' || breaking === 'yes',
    issues, branch,
  });

  // Chiedi quali file aggiungere
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(BTN_ALL_FILES)
      .setLabel('git add . (tutti i file)')
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId(BTN_SPECIFIC_FILES)
      .setLabel('Scegli file specifici')
      .setStyle(ButtonStyle.Secondary),
  );

  return interaction.reply({
    embeds: [embed.info('File da aggiungere', 'Vuoi aggiungere **tutti i file modificati** o specificarne alcuni?')],
    components: [row],
    ephemeral: true,
  });
}

// Bottone: tutti i file
async function handleAllFiles(interaction) {
  if (interaction.customId !== BTN_ALL_FILES) return;
  await finalizeCommit(interaction, 'all');
}

// Bottone: file specifici → apre un altro modal
async function handleSpecificFiles(interaction) {
  if (interaction.customId !== BTN_SPECIFIC_FILES) return;

  const modal = new ModalBuilder()
    .setCustomId(FILES_MODAL_ID)
    .setTitle('File specifici da aggiungere');

  const filesInput = new TextInputBuilder()
    .setCustomId('files')
    .setLabel('Elenco file separati da spazio')
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(true)
    .setPlaceholder('src/App.java src/config/AppConfig.java');

  modal.addComponents(new ActionRowBuilder().addComponents(filesInput));
  return interaction.showModal(modal);
}

// Modal file specifici
async function handleFilesModal(interaction) {
  if (interaction.customId !== FILES_MODAL_ID) return;
  const files = interaction.fields.getTextInputValue('files').trim();
  await finalizeCommit(interaction, files);
}

async function finalizeCommit(interaction, files) {
  await interaction.deferUpdate().catch(() => interaction.deferReply({ ephemeral: true }));

  const state = pendingState.get(interaction.user.id);
  if (!state) {
    return interaction.editReply({ embeds: [embed.error('Sessione scaduta', 'Riavvia con `/commit`.')], components: [] });
  }

  const users = loader.users();
  const userConfig = users[interaction.user.id];

  if (!userConfig) {
    return interaction.editReply({
      embeds: [embed.error('Utente non configurato', `Il tuo ID Discord (${interaction.user.id}) non è presente in \`config/users.json\`. Chiedi a un amministratore di aggiungerti.`)],
      components: [],
    });
  }

  // Costruisci prompt per AI
  const isBreaking = state.breaking ? 'Sì' : 'No';
  const scopePart = state.scope ? `(${state.scope})` : '';
  const prompt = `Genera un messaggio di commit in formato Conventional Commits con queste informazioni:

Tipo: ${state.type}
Scope: ${state.scope || 'nessuno'}
Descrizione breve: ${state.descrizione}
Descrizione estesa: ${state.descrizioneEstesa || 'nessuna'}
Breaking changes: ${isBreaking}
Issue collegati: ${state.issues || 'nessuno'}
Co-autore: ${userConfig.name}

Rispondi SOLO con il messaggio di commit, niente altro. Formato:
${state.type}${scopePart}: <descrizione>

<corpo opzionale>

Co-authored-by: Akari <akari@learning-by-project.it>`;

  let commitMessage;
  try {
    commitMessage = await aiService.ask(prompt);
  } catch (err) {
    console.error('[commit] AI error:', err.message);
    // Fallback senza AI
    commitMessage = `${state.type}${scopePart}: ${state.descrizione}`;
    if (state.descrizioneEstesa) commitMessage += `\n\n${state.descrizioneEstesa}`;
    if (state.issues) commitMessage += `\n\nCloses ${state.issues}`;
    commitMessage += '\n\nCo-authored-by: Akari <akari@learning-by-project.it>';
  }

  const gitCommands = gitService.buildCommands({
    gitUsername: userConfig.git_username,
    gitEmail: userConfig.git_email,
    files,
    commitMessage,
    branch: state.branch,
  });

  // Pulizia state
  pendingState.delete(interaction.user.id);

  const resultEmbed = new EmbedBuilder()
    .setColor(0x57F287)
    .setTitle('✅ Commit Pronto!')
    .setDescription(`Copia e incolla questi comandi nel tuo terminale:\n\n\`\`\`bash\n${gitCommands}\n\`\`\``)
    .addFields({ name: '📝 Messaggio generato', value: `\`\`\`\n${commitMessage.slice(0, 900)}\n\`\`\`` })
    .setFooter({ text: `Generato per ${userConfig.name}` })
    .setTimestamp();

  return interaction.editReply({ embeds: [resultEmbed], components: [] });
}

module.exports = {
  data,
  execute,
  handleTypeSelect,
  handleModal,
  handleAllFiles,
  handleSpecificFiles,
  handleFilesModal,
  SELECT_TYPE_ID,
  MODAL_ID,
  BTN_ALL_FILES,
  BTN_SPECIFIC_FILES,
  FILES_MODAL_ID,
};
