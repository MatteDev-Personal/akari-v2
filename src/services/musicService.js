'use strict';

const { DisTube } = require('distube');
const { YtDlpPlugin } = require('@distube/yt-dlp');
const fs = require('fs');
const path = require('path');

let distube = null;

function init(client) {
  const cookiesPath = path.join(__dirname, '../../config/cookies.txt');
  const ytdlpOptions = {};

  if (fs.existsSync(cookiesPath)) {
    ytdlpOptions.cookies = cookiesPath;
    console.log('[music] cookies.txt trovato — YouTube su VPS abilitato');
  } else {
    console.log('[music] cookies.txt assente in config/ — YouTube potrebbe essere bloccato su VPS');
  }

  distube = new DisTube(client, {
    emitNewSongOnly: true,
    joinNewVoiceChannel: true,
    plugins: [new YtDlpPlugin({ update: false, ytdlpOptions })],
  });

  distube
    .on('playSong', (queue, song) => {
      queue.textChannel?.send({
        embeds: [{
          color: 0x5865F2,
          title: '▶️ In riproduzione',
          description: `**[${song.name}](${song.url})**`,
          fields: [
            { name: 'Durata', value: song.formattedDuration, inline: true },
            { name: 'Richiesto da', value: song.user?.toString() ?? '—', inline: true },
          ],
          thumbnail: { url: song.thumbnail },
        }],
      });
    })
    .on('addSong', (queue, song) => {
      queue.textChannel?.send(`➕ **${song.name}** aggiunto in coda (posizione ${queue.songs.length})`);
    })
    .on('error', (channel, error) => {
      console.error('[music]', error.message);
      channel?.send({
        embeds: [{ color: 0xED4245, title: '❌ Errore musicale', description: error.message }],
      });
    })
    .on('finish', queue => {
      queue.textChannel?.send('✅ Coda terminata. A presto!');
    })
    .on('empty', queue => {
      queue.textChannel?.send('🔇 Canale vocale vuoto — esco.');
    });

  return distube;
}

function get() {
  if (!distube) throw new Error('DisTube non inizializzato');
  return distube;
}

module.exports = { init, get };
