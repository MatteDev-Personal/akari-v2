'use strict';

const { Shoukaku, Connectors } = require('shoukaku');

// Per-guild queue: Map<guildId, { player, songs: TrackEntry[], textChannel, playing }>
// TrackEntry: { encoded, info, member, formattedDuration }
const queues = new Map();
let shoukaku = null;

function init(client) {
  const nodes = [{
    name: 'main',
    url: `${process.env.LAVALINK_HOST || 'lavalink'}:2333`,
    auth: process.env.LAVALINK_PASSWORD || 'youshallnotpass',
  }];

  shoukaku = new Shoukaku(new Connectors.DiscordJS(client), nodes, {
    moveOnDisconnect: false,
    resume: false,
    reconnectTries: 3,
    restTimeout: 10000,
  });

  shoukaku.on('error', (name, err) => console.error(`[lavalink:${name}]`, err.message));
  console.log('[music] Lavalink client inizializzato');
  return shoukaku;
}

async function play(voiceChannel, query, { textChannel, member } = {}) {
  if (!shoukaku) throw new Error('Lavalink non inizializzato');
  const guildId = voiceChannel.guild.id;

  const node = shoukaku.getIdealNode();
  if (!node) throw new Error('Nessun nodo Lavalink disponibile — il server sta ancora partendo?');

  const identifier = /^https?:\/\//.test(query) ? query : `scsearch:${query}`;
  const result = await node.rest.resolve(identifier);

  if (!result) throw new Error('Nessun risultato');
  const { loadType, data } = result;

  if (loadType === 'error') throw new Error(data?.message || 'Errore nel caricamento');
  if (loadType === 'empty') throw new Error(`Nessun risultato per: "${query}"`);

  let tracksToAdd;
  let playlistName = null;

  if (loadType === 'search') {
    tracksToAdd = [_toEntry(data[0], member, data.slice(1, 3))];
  } else if (loadType === 'track') {
    tracksToAdd = [_toEntry(data, member)];
  } else if (loadType === 'playlist') {
    tracksToAdd = data.tracks.map(t => _toEntry(t, member));
    playlistName = data.info.name;
  } else {
    throw new Error(`Tipo risposta sconosciuto: ${loadType}`);
  }

  let queue = queues.get(guildId);

  if (!queue) {
    const player = await shoukaku.joinVoiceChannel({
      guildId,
      channelId: voiceChannel.id,
      shardId: voiceChannel.guild.shardId ?? 0,
      deaf: true,
    });

    queue = { player, songs: [], textChannel, playing: false };
    queues.set(guildId, queue);
    _attachListeners(guildId, queue);
  } else {
    queue.textChannel = textChannel;
  }

  const wasEmpty = queue.songs.length === 0;
  queue.songs.push(...tracksToAdd);

  if (wasEmpty && !queue.playing) await _playNext(queue);

  if (playlistName) return { type: 'playlist', count: tracksToAdd.length, name: playlistName };
  return { type: 'song', name: tracksToAdd[0].info.title, formattedDuration: tracksToAdd[0].formattedDuration, position: queue.songs.length };
}

function stop(guildId) {
  const queue = queues.get(guildId);
  if (!queue) throw new Error('Nessuna musica in riproduzione');
  queue.songs = [];
  queue.playing = false;
  try { queue.player.stopTrack(); } catch (_) {}
  try { shoukaku.leaveVoiceChannel(guildId); } catch (_) {}
  queues.delete(guildId);
}

async function skip(guildId) {
  const queue = queues.get(guildId);
  if (!queue?.playing) throw new Error('Nessuna musica in riproduzione');
  await queue.player.stopTrack();
}

function pause(guildId) {
  const queue = queues.get(guildId);
  if (!queue?.playing) throw new Error('Nessuna musica in riproduzione');
  queue.player.setPaused(true);
}

function resume(guildId) {
  const queue = queues.get(guildId);
  if (!queue) throw new Error('Nessuna musica in riproduzione');
  queue.player.setPaused(false);
}

function getQueue(guildId) {
  return queues.get(guildId) ?? null;
}

// ─── helpers ────────────────────────────────────────────────────────────────

function _toEntry(track, member, fallbacks = []) {
  return {
    encoded: track.encoded,
    info: track.info,
    member,
    formattedDuration: _fmt(track.info.length),
    fallbacks: fallbacks.map(t => ({ encoded: t.encoded, info: t.info })),
  };
}

async function _playNext(queue) {
  if (!queue.songs.length) return;
  queue.playing = true;
  const song = queue.songs[0];
  await queue.player.playTrack({ track: { encoded: song.encoded } });
}

function _attachListeners(guildId, queue) {
  queue.player.on('start', () => {
    const s = queue.songs[0];
    if (!s) return;
    queue._nowPlayingMsgPromise = queue.textChannel?.send({
      embeds: [{
        color: 0x5865F2,
        title: '▶️ In riproduzione',
        description: `**[${s.info.title}](${s.info.uri})**`,
        fields: [
          { name: 'Durata', value: s.formattedDuration, inline: true },
          { name: 'Richiesto da', value: s.member?.toString() ?? '—', inline: true },
        ],
        thumbnail: { url: s.info.artworkUrl },
      }],
    }).catch(() => null) ?? Promise.resolve(null);
  });

  queue.player.on('end', (data) => {
    // Lavalink fires 'end' with LOAD_FAILED before 'exception' — let exception handle it
    if (data?.reason === 'loadFailed') return;

    queue.songs.shift();
    if (queue.songs.length > 0) {
      _playNext(queue);
    } else {
      queue.playing = false;
      queue.textChannel?.send('✅ Coda terminata. A presto!');
      try { shoukaku.leaveVoiceChannel(guildId); } catch (_) {}
      queues.delete(guildId);
    }
  });

  queue.player.on('exception', async payload => {
    console.error('[music] track exception:', payload);
    const failed = queue.songs[0];

    // Cancella il messaggio "in riproduzione" del brano fallito
    const sentMsg = await (queue._nowPlayingMsgPromise ?? Promise.resolve(null));
    queue._nowPlayingMsgPromise = null;
    sentMsg?.delete().catch(() => {});

    // Prova il prossimo candidato per la stessa ricerca
    if (failed?.fallbacks?.length > 0) {
      const alt = failed.fallbacks.shift();
      queue.songs[0] = {
        ...failed,
        encoded: alt.encoded,
        info: alt.info,
        formattedDuration: _fmt(alt.info.length),
      };
      queue.playing = false;
      await _playNext(queue);
      return;
    }

    // Nessun candidato rimasto — notifica e salta al brano successivo in coda
    const msg = payload?.exception?.message || 'Errore sconosciuto';
    queue.textChannel?.send({
      embeds: [{ color: 0xED4245, title: '❌ Errore traccia', description: `**${failed?.info?.title ?? '—'}** — ${msg}` }],
    });
    queue.songs.shift();
    queue.playing = false;

    if (queue.songs.length > 0) {
      await _playNext(queue);
    } else {
      queue.textChannel?.send('✅ Coda terminata. A presto!');
      try { shoukaku.leaveVoiceChannel(guildId); } catch (_) {}
      queues.delete(guildId);
    }
  });
}

function _fmt(ms) {
  if (!ms || ms === 0) return '🔴 Live';
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  return h > 0
    ? `${h}:${String(m % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
    : `${m}:${String(s % 60).padStart(2, '0')}`;
}

module.exports = { init, play, stop, skip, pause, resume, getQueue };
