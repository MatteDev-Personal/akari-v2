'use strict';

const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const embed = require('../utils/embed');

const data = new SlashCommandBuilder()
  .setName('vote')
  .setDescription('Apri un sondaggio rapido ✅ ❌')
  .addStringOption(opt =>
    opt.setName('domanda')
      .setDescription('La domanda del sondaggio')
      .setRequired(true)
  );

async function execute(interaction) {
  const domanda = interaction.options.getString('domanda');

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

module.exports = { data, execute };
