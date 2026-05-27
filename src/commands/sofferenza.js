'use strict';

const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

const FRASI = [
  'Il codice che funziona in locale non capisce che il suo scopo nella vita è funzionare anche in produzione.',
  'Un bug in produzione alle 23:58 del 31 dicembre è considerato un messaggio personale dall\'universo.',
  'Stack Overflow è giù. Non è un bug, è un feature: adesso devi capire davvero cosa stai facendo.',
  'La documentazione era corretta al momento della scrittura. Poi qualcuno ha toccato il codice.',
  '"Funzionava ieri" è la frase più potente e inutile dell\'informatica.',
  'Il tuo collega ha scritto quel codice spaghetti. Il tuo collega sei tu, sei mesi fa.',
  'Ogni volta che scrivi `// TODO fix this` nasci un altro tecnico del debito.',
  'Il tempo stimato è sempre esatto. Il problema è che stai usando l\'unità di misura sbagliata.',
  'In informatica ci sono solo due cose difficili: invalidare la cache e dare nomi alle variabili.',
  'Il merge conflict più difficile è quello con le tue aspettative di vita.',
  'DevOps: l\'arte di automatizzare i problemi abbastanza velocemente da crearne di nuovi.',
  'Il senior developer non sa di più. Sa solo perché soffrire meno.',
  'La feature era semplice. Poi è arrivato il cliente con "un piccolo cambiamento".',
  '"It works on my machine" — il motto ufficioso di ogni sviluppatore dal 1996.',
  'Ogni riga di codice è un errore potenziale. Quindi il programmatore migliore non scrive codice.',
];

const data = new SlashCommandBuilder()
  .setName('sofferenza')
  .setDescription('Ricevi conforto esistenziale da Akari 🍵');

async function execute(interaction) {
  const frase = FRASI[Math.floor(Math.random() * FRASI.length)];

  const sofEmbed = new EmbedBuilder()
    .setColor(0x9B59B6)
    .setTitle('🍵 Parole di Conforto')
    .setDescription(`*"${frase}"*`)
    .setFooter({ text: 'Con affetto, Akari' })
    .setTimestamp();

  return interaction.reply({ embeds: [sofEmbed] });
}

module.exports = { data, execute };
