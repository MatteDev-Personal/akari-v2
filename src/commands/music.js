'use strict';

const { SlashCommandBuilder } = require('discord.js');
const embed = require('../utils/embed');
const musicService = require('../services/musicService');

const data = new SlashCommandBuilder()
  .setName('music')
  .setDescription('Player musicale (SoundCloud)')
  .addSubcommand(sub =>
    sub.setName('play')
      .setDescription('Riproduci una canzone o aggiungila alla coda')
      .addStringOption(opt =>
        opt.setName('query').setDescription('Nome canzone, artista o URL SoundCloud').setRequired(true)
      )
  )
  .addSubcommand(sub => sub.setName('stop').setDescription('Ferma la musica ed esci dal canale vocale'))
  .addSubcommand(sub => sub.setName('skip').setDescription('Salta la canzone corrente'))
  .addSubcommand(sub => sub.setName('pause').setDescription('Metti in pausa la riproduzione'))
  .addSubcommand(sub => sub.setName('resume').setDescription('Riprendi la riproduzione'))
  .addSubcommand(sub => sub.setName('queue').setDescription('Mostra le canzoni in coda'));

async function execute(interaction) {
  const sub = interaction.options.getSubcommand();
  const voiceChannel = interaction.member?.voice.channel;

  if (sub !== 'queue' && !voiceChannel) {
    return interaction.reply({
      embeds: [embed.error('Non sei in un canale vocale', 'Entra in un canale vocale prima di usare i comandi musicali.')],
      ephemeral: true,
    });
  }

  await interaction.deferReply();

  try {
    if (sub === 'play') {
      const query = interaction.options.getString('query');
      const res = await musicService.play(voiceChannel, query, {
        textChannel: interaction.channel,
        member: interaction.member,
      });
      if (res.type === 'playlist') {
        return interaction.editReply({ embeds: [embed.success(`Playlist aggiunta`, `**${res.name}** — ${res.count} canzoni in coda`)] });
      }
      const msg = res.position > 1
        ? `**${res.name}** aggiunto in coda (posizione ${res.position})`
        : `**${res.name}** — in riproduzione a breve`;
      return interaction.editReply({ embeds: [embed.info('🎵 Trovato', msg)] });
    }

    if (sub === 'stop') {
      musicService.stop(interaction.guildId);
      return interaction.editReply({ embeds: [embed.success('Fermato', 'Musica fermata e coda svuotata.')] });
    }

    if (sub === 'skip') {
      await musicService.skip(interaction.guildId);
      return interaction.editReply({ embeds: [embed.success('Saltato', 'Canzone saltata.')] });
    }

    if (sub === 'pause') {
      musicService.pause(interaction.guildId);
      return interaction.editReply({ embeds: [embed.info('In pausa', 'Usa `/music resume` per riprendere.')] });
    }

    if (sub === 'resume') {
      musicService.resume(interaction.guildId);
      return interaction.editReply({ embeds: [embed.success('Ripreso', 'Riproduzione ripresa.')] });
    }

    if (sub === 'queue') {
      const queue = musicService.getQueue(interaction.guildId);
      if (!queue?.songs.length) {
        return interaction.editReply({ embeds: [embed.info('Coda vuota', 'Nessuna canzone in coda.')] });
      }
      const lines = queue.songs.slice(0, 10).map((s, i) =>
        `${i === 0 ? '▶️' : `\`${i}.\``} **${s.info.title}** — ${s.formattedDuration}`
      );
      if (queue.songs.length > 10) lines.push(`_...e altre ${queue.songs.length - 10} canzoni_`);
      return interaction.editReply({
        embeds: [embed.info(`Coda musicale — ${queue.songs.length} canzoni`, lines.join('\n'))],
      });
    }
  } catch (err) {
    console.error('[music]', err.message);
    return interaction.editReply({ embeds: [embed.error('Errore', err.message)] });
  }
}

module.exports = { data, execute };
