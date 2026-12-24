const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

const commandData = [
  new SlashCommandBuilder().setName('test').setDescription('Testa se o Nairbo está funcionando.'),
  new SlashCommandBuilder().setName('help').setDescription('Mostra todos os comandos disponíveis.'),
  new SlashCommandBuilder().setName('ping').setDescription('Mostra a latência do bot.'),
  new SlashCommandBuilder().setName('uptime').setDescription('Mostra há quanto tempo o bot está online.'),
  new SlashCommandBuilder().setName('serverinfo').setDescription('Mostra informações deste servidor.'),
  new SlashCommandBuilder().setName('userinfo').setDescription('Mostra informações de um usuário.')
    .addUserOption(option => option.setName('usuario').setDescription('Usuário para consultar.')),
  new SlashCommandBuilder().setName('avatar').setDescription('Mostra o avatar de um usuário.')
    .addUserOption(option => option.setName('usuario').setDescription('Usuário para consultar.')),
  new SlashCommandBuilder().setName('coinflip').setDescription('Joga cara ou coroa.'),
  new SlashCommandBuilder().setName('dice').setDescription('Lança um dado de seis lados.'),
  new SlashCommandBuilder().setName('8ball').setDescription('Responde uma pergunta aleatória.')
    .addStringOption(option => option.setName('pergunta').setDescription('Sua pergunta.').setRequired(true).setMaxLength(300)),
  new SlashCommandBuilder().setName('poll').setDescription('Cria uma enquete com até 10 opções.')
    .addStringOption(option => option.setName('pergunta').setDescription('Pergunta da enquete.').setRequired(true).setMaxLength(200))
    .addStringOption(option => option.setName('opcoes').setDescription('Opções separadas por | (ex.: Sim | Não).').setRequired(true).setMaxLength(800)),
  new SlashCommandBuilder().setName('say').setDescription('Envia uma mensagem pelo bot (requer Gerenciar mensagens).')
    .addStringOption(option => option.setName('mensagem').setDescription('Mensagem que será enviada.').setRequired(true).setMaxLength(1800))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
];

module.exports = { commandData };
