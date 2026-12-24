require('dotenv').config();
const { Client, GatewayIntentBits, Events, EmbedBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { commandData } = require('./src/commands');

if (!process.env.DISCORD_TOKEN) {
  console.error('ERRO: configure DISCORD_TOKEN no arquivo .env');
  process.exit(1);
}

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
const startedAt = Date.now();

client.once(Events.ClientReady, readyClient => {
  console.log(`Nairbo conectado como ${readyClient.user.tag}`);
  console.log(`Pronto em ${readyClient.guilds.cache.size} servidor(es).`);
});

client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand()) return;

  try {
    const { commandName } = interaction;

    if (commandName === 'test') {
      const embed = new EmbedBuilder()
        .setColor(0xF47721)
        .setTitle('Nairbo está funcionando!')
        .setDescription('O comando **/test** foi executado com sucesso.')
        .addFields(
          { name: 'Status', value: 'Online', inline: true },
          { name: 'Latência', value: `${client.ws.ping} ms`, inline: true },
          { name: 'Servidor', value: interaction.guild?.name ?? 'Mensagem direta', inline: true }
        )
        .setFooter({ text: 'Nairbo • Bot de testes' })
        .setTimestamp();
      return interaction.reply({ embeds: [embed] });
    }

    if (commandName === 'help') {
      const embed = new EmbedBuilder()
        .setColor(0xF47721)
        .setTitle('Central de comandos • Nairbo')
        .setDescription('Comandos disponíveis para testar o bot.')
        .addFields(
          { name: '🧪 Testes', value: '`/test` — verifica se o bot está funcionando\n`/ping` — mostra a latência\n`/uptime` — mostra há quanto tempo está online', inline: false },
          { name: '👥 Servidor e perfil', value: '`/serverinfo` — informações do servidor\n`/userinfo` — informações de um usuário\n`/avatar` — mostra o avatar de alguém', inline: false },
          { name: '🎲 Diversão', value: '`/coinflip` — cara ou coroa\n`/dice` — lança um dado\n`/8ball` — responde uma pergunta', inline: false },
          { name: '🛠️ Utilidades', value: '`/poll` — cria uma enquete\n`/say` — envia uma mensagem como o bot (requer Gerenciar mensagens)', inline: false }
        )
        .setFooter({ text: 'Nairbo • Use /help sempre que precisar' });
      return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }

    if (commandName === 'ping') {
      return interaction.reply(`🏓 Pong! Gateway: **${client.ws.ping} ms** • API: **${Date.now() - interaction.createdTimestamp} ms**`);
    }

    if (commandName === 'uptime') {
      const seconds = Math.floor((Date.now() - startedAt) / 1000);
      const days = Math.floor(seconds / 86400);
      const hours = Math.floor((seconds % 86400) / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      return interaction.reply(`⏱️ Estou online há **${days}d ${hours}h ${minutes}min**.`);
    }

    if (commandName === 'serverinfo') {
      const guild = interaction.guild;
      if (!guild) return interaction.reply({ content: 'Esse comando só funciona em um servidor.', flags: MessageFlags.Ephemeral });
      await guild.fetch();
      const embed = new EmbedBuilder().setColor(0xF47721).setTitle(guild.name);
      const serverIcon = guild.iconURL({ size: 256 });
      if (serverIcon) embed.setThumbnail(serverIcon);
      embed.addFields(
          { name: 'Membros', value: String(guild.memberCount), inline: true },
          { name: 'Canais', value: String(guild.channels.cache.size), inline: true },
          { name: 'Criado em', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:D>`, inline: true },
          { name: 'Dono', value: `<@${guild.ownerId}>`, inline: true },
          { name: 'ID', value: guild.id, inline: true }
        );
      return interaction.reply({ embeds: [embed] });
    }

    if (commandName === 'userinfo') {
      const user = interaction.options.getUser('usuario') ?? interaction.user;
      const member = interaction.guild ? await interaction.guild.members.fetch(user.id).catch(() => null) : null;
      const embed = new EmbedBuilder().setColor(0xF47721).setTitle(`Perfil de ${user.username}`)
        .setThumbnail(user.displayAvatarURL({ size: 256 }))
        .addFields(
          { name: 'Usuário', value: user.tag, inline: true },
          { name: 'ID', value: user.id, inline: true },
          { name: 'Conta criada', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:D>`, inline: true },
          { name: 'Entrou no servidor', value: member ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:D>` : 'Não disponível', inline: true }
        );
      return interaction.reply({ embeds: [embed] });
    }

    if (commandName === 'avatar') {
      const user = interaction.options.getUser('usuario') ?? interaction.user;
      const url = user.displayAvatarURL({ size: 1024 });
      const embed = new EmbedBuilder().setColor(0xF47721).setTitle(`Avatar de ${user.username}`).setImage(url);
      return interaction.reply({ embeds: [embed] });
    }

    if (commandName === 'coinflip') {
      const result = Math.random() < 0.5 ? '🪙 **Cara!**' : '🪙 **Coroa!**';
      return interaction.reply(result);
    }

    if (commandName === 'dice') {
      const value = Math.floor(Math.random() * 6) + 1;
      return interaction.reply(`🎲 Você tirou **${value}** no dado.`);
    }

    if (commandName === '8ball') {
      const answers = ['Com certeza!', 'É bem provável.', 'Pode ser que sim.', 'Não conte com isso.', 'Acho que não.', 'Tente novamente mais tarde.'];
      const question = interaction.options.getString('pergunta', true);
      return interaction.reply(`🎱 **Pergunta:** ${question}\n**Resposta:** ${answers[Math.floor(Math.random() * answers.length)]}`);
    }

    if (commandName === 'poll') {
      const question = interaction.options.getString('pergunta', true);
      const rawOptions = interaction.options.getString('opcoes', true);
      const options = rawOptions.split('|').map(value => value.trim()).filter(Boolean).slice(0, 10);
      if (options.length < 2) return interaction.reply({ content: 'Informe pelo menos duas opções separadas por |. Ex.: Pizza | Hambúrguer', flags: MessageFlags.Ephemeral });
      const reactions = ['🇦', '🇧', '🇨', '🇩', '🇪', '🇫', '🇬', '🇭', '🇮', '🇯'];
      const embed = new EmbedBuilder().setColor(0xF47721).setTitle(`📊 ${question}`)
        .setDescription(options.map((option, index) => `${reactions[index]} ${option}`).join('\n'))
        .setFooter({ text: `Enquete criada por ${interaction.user.username}` });
      const message = await interaction.reply({ embeds: [embed], fetchReply: true });
      for (let i = 0; i < options.length; i++) await message.react(reactions[i]);
      return;
    }

    if (commandName === 'say') {
      if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages)) {
        return interaction.reply({ content: 'Você precisa da permissão **Gerenciar mensagens** para usar esse comando.', flags: MessageFlags.Ephemeral });
      }
      const text = interaction.options.getString('mensagem', true);
      await interaction.reply({ content: 'Mensagem enviada.', flags: MessageFlags.Ephemeral });
      return interaction.channel.send({ content: text, allowedMentions: { parse: [] } });
    }
  } catch (error) {
    console.error(`Erro no comando /${interaction.commandName}:`, error);
    const response = { content: 'Ocorreu um erro ao executar esse comando. Veja o console para detalhes.', flags: MessageFlags.Ephemeral };
    if (interaction.replied || interaction.deferred) await interaction.followUp(response).catch(() => {});
    else await interaction.reply(response).catch(() => {});
  }
});

client.login(process.env.DISCORD_TOKEN);
