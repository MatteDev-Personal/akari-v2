'use strict';

const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

const data = new SlashCommandBuilder()
  .setName('help')
  .setDescription('Mostra tutte le funzionalità di Akari');

const COMMANDS = [
  {
    category: '📋 Task & Progetto',
    items: [
      { name: '/task add', desc: 'Aggiungi un nuovo task (titolo, assegnatario, scadenza)', role: '🔒' },
      { name: '/task done [id]', desc: 'Segna un task come completato', role: '🔒' },
      { name: '/task delete [id]', desc: 'Elimina un task (con conferma)', role: '🔒' },
    ],
  },
  {
    category: '💻 Sviluppo',
    items: [
      { name: '/commit', desc: 'Genera un messaggio di commit con AI e i comandi git pronti', role: '🔒' },
      { name: '/review [link]', desc: 'Richiedi una code review taggando il team', role: '🔒' },
    ],
  },
  {
    category: '📢 Comunicazione',
    items: [
      { name: '/standup', desc: 'Compila il daily standup (cosa hai fatto, cosa farai, blocchi)', role: '🔒' },
      { name: '/vote [domanda]', desc: 'Apri un sondaggio rapido ✅ ❌' },
      { name: '/remind [messaggio] [quando]', desc: 'Imposta un promemoria (es. 30m, 1h, 15:30, domani)' },
    ],
  },
  {
    category: '🎵 Musica',
    items: [
      { name: '/music play [query]', desc: 'Riproduci una canzone o aggiungila alla coda' },
      { name: '/music stop', desc: 'Ferma la musica ed esci dal canale vocale' },
      { name: '/music skip', desc: 'Salta la canzone corrente' },
      { name: '/music pause / resume', desc: 'Metti in pausa o riprendi la riproduzione' },
      { name: '/music queue', desc: 'Mostra le canzoni in coda' },
    ],
  },
  {
    category: '🎭 Extra',
    items: [
      { name: '/sofferenza', desc: 'Ricevi conforto esistenziale da Akari 🍵' },
      { name: '/help', desc: 'Mostra questo messaggio' },
    ],
  },
];

const NLP_EXAMPLES = [
  '"vorrei fare un commit"',
  '"ho bisogno di una review"',
  '"apri uno standup"',
  '"crea un sondaggio"',
];

async function execute(interaction) {
  const embed = new EmbedBuilder()
    .setColor(0x5865F2)
    .setTitle('🌸 Akari — Guida ai Comandi')
    .setDescription(
      'Puoi usare i **comandi slash** oppure scrivermi direttamente in questo canale o taggandomi con `@Akari`.\n\n' +
      '> 🔒 = richiede il ruolo **Sottopagato**'
    )
    .setTimestamp();

  for (const section of COMMANDS) {
    const value = section.items
      .map(i => `\`${i.name}\` ${i.role ?? ''}— ${i.desc}`)
      .join('\n');
    embed.addFields({ name: section.category, value, inline: false });
  }

  embed.addFields({
    name: '💬 Linguaggio naturale',
    value: 'Puoi anche scrivermi in modo naturale, per esempio:\n' +
      NLP_EXAMPLES.map(e => `• ${e}`).join('\n'),
    inline: false,
  });

  return interaction.reply({ embeds: [embed], ephemeral: true });
}

module.exports = { data, execute };
