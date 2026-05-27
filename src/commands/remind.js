'use strict';

const { SlashCommandBuilder } = require('discord.js');
const embed = require('../utils/embed');

const data = new SlashCommandBuilder()
  .setName('remind')
  .setDescription('Imposta un promemoria')
  .addStringOption(opt =>
    opt.setName('messaggio').setDescription('Testo del promemoria').setRequired(true)
  )
  .addStringOption(opt =>
    opt.setName('quando')
      .setDescription('Es: 30m · 1h · 1h30m · 15:30 · domani')
      .setRequired(true)
  )
  .addBooleanOption(opt =>
    opt.setName('all')
      .setDescription('Manda nel canale invece che in DM (default: false)')
      .setRequired(false)
  );

/**
 * Supporta: 30m, 1h, 2h30m, 15:30, domani
 * @returns {Date|null}
 */
function parseWhen(input) {
  const s = input.trim().toLowerCase();
  const now = Date.now();

  // Duration: 30m, 1h, 1h30m, 2h30m — with Italian words too
  const dur = s.match(/^(?:(\d+)\s*(?:h|ora|ore))?(?:\s*(\d+)\s*(?:m|min|minuti?))?$/);
  if (dur && (dur[1] || dur[2])) {
    const h = parseInt(dur[1] ?? 0);
    const m = parseInt(dur[2] ?? 0);
    if (h + m > 0) return new Date(now + (h * 60 + m) * 60_000);
  }

  // Time: 15:30 or 9:00 (same day, or next day if already past)
  const time = s.match(/^(\d{1,2}):(\d{2})$/);
  if (time) {
    const d = new Date();
    d.setHours(parseInt(time[1]), parseInt(time[2]), 0, 0);
    if (d.getTime() <= now) d.setDate(d.getDate() + 1);
    return d;
  }

  if (s === 'domani') return new Date(now + 24 * 60 * 60_000);

  return null;
}

async function execute(interaction) {
  const messaggio = interaction.options.getString('messaggio');
  const quando = interaction.options.getString('quando');
  const sendToAll = interaction.options.getBoolean('all') ?? false;

  const fireAt = parseWhen(quando);
  if (!fireAt) {
    return interaction.reply({
      embeds: [embed.error('Formato non riconosciuto', 'Formati validi: `30m` `1h` `1h30m` `15:30` `domani`')],
      ephemeral: true,
    });
  }

  const delay = fireAt.getTime() - Date.now();
  if (delay < 10_000) {
    return interaction.reply({
      embeds: [embed.error('Troppo vicino', 'Il promemoria deve essere almeno 10 secondi nel futuro.')],
      ephemeral: true,
    });
  }
  if (delay > 7 * 24 * 60 * 60_000) {
    return interaction.reply({
      embeds: [embed.error('Troppo lontano', 'Massimo 7 giorni nel futuro.')],
      ephemeral: true,
    });
  }

  const timeStr = fireAt.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  const dateStr = fireAt.toLocaleDateString('it-IT');
  const isToday = fireAt.toDateString() === new Date().toDateString();
  const label = isToday ? `oggi alle ${timeStr}` : `${dateStr} alle ${timeStr}`;

  await interaction.reply({
    embeds: [embed.success(
      'Promemoria impostato',
      `**${messaggio}**\n📅 ${label}  ${sendToAll ? '📢 Nel canale' : '📬 In DM'}`
    )],
    ephemeral: true,
  });

  setTimeout(async () => {
    try {
      if (sendToAll) {
        await interaction.channel.send({
          content: `⏰ <@${interaction.user.id}>`,
          embeds: [embed.info('Promemoria', messaggio)],
        });
      } else {
        await interaction.user.send({ embeds: [embed.info('⏰ Promemoria da Akari', messaggio)] });
      }
    } catch (err) {
      console.error('[remind] Invio fallito:', err.message);
    }
  }, delay);
}

module.exports = { data, execute };
