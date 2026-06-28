
require('dotenv').config();
const fs = require('fs');
const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  Events
} = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const sentMessagesFile = './logs.json';
let sentMessages = [];

if (fs.existsSync(sentMessagesFile)) {
  sentMessages = JSON.parse(fs.readFileSync(sentMessagesFile));
}

function saveLogs() {
  fs.writeFileSync(sentMessagesFile, JSON.stringify(sentMessages, null, 2));
}

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  if (message.guild?.id !== process.env.SOURCE_GUILD_ID) return;
  if (message.channel.id !== process.env.SOURCE_CHANNEL_ID) return;

  if (sentMessages.includes(message.id)) return;

  const targetChannel = await client.channels.fetch(process.env.TARGET_CHANNEL_ID);
  if (!targetChannel) return;

  const embed = new EmbedBuilder()
    .setColor('#5865F2')
    .setAuthor({ name: 'IFiora News' })
    .setDescription(message.content || 'Без текста')
    .setTimestamp();

  if (message.attachments.first()) {
    embed.setImage(message.attachments.first().url);
  }

  await targetChannel.send({
    content: '@everyone',
    embeds: [embed]
  });

  sentMessages.push(message.id);
  saveLogs();

  console.log(`[NEWS] Forwarded message ${message.id}`);
});

client.on('ready', async () => {
  console.log(`[BOT] ${client.user.tag} started`);

  const adminChannel = await client.channels.fetch(process.env.ADMIN_PANEL_CHANNEL_ID);

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('announce')
      .setLabel('Создать анонс')
      .setStyle(ButtonStyle.Primary)
  );

  await adminChannel.send({
    content: 'IFiora News Admin Panel',
    components: [row]
  });
});

client.on(Events.InteractionCreate, async interaction => {
  if (interaction.isButton() && interaction.customId === 'announce') {
    const modal = new ModalBuilder()
      .setCustomId('announce_modal')
      .setTitle('Новый анонс');

    const input = new TextInputBuilder()
      .setCustomId('announce_text')
      .setLabel('Текст анонса')
      .setStyle(TextInputStyle.Paragraph);

    modal.addComponents(new ActionRowBuilder().addComponents(input));
    await interaction.showModal(modal);
  }

  if (interaction.isModalSubmit() && interaction.customId === 'announce_modal') {
    const text = interaction.fields.getTextInputValue('announce_text');
    const channel = await client.channels.fetch(process.env.TARGET_CHANNEL_ID);

    const embed = new EmbedBuilder()
      .setColor('#00B0F4')
      .setTitle('📢 IFiora News')
      .setDescription(text)
      .setTimestamp();

    await channel.send({
      content: '@everyone',
      embeds: [embed]
    });

    await interaction.reply({
      content: 'Анонс отправлен.',
      ephemeral: true
    });

    console.log('[ANNOUNCE] New announcement sent');
  }
});

client.login(process.env.TOKEN);
