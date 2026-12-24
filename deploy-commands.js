require('dotenv').config();
const { REST, Routes } = require('discord.js');
const { commandData } = require('./src/commands');

const { DISCORD_TOKEN, CLIENT_ID, GUILD_ID } = process.env;
if (!DISCORD_TOKEN || !CLIENT_ID) {
  console.error('Configure DISCORD_TOKEN e CLIENT_ID no arquivo .env');
  process.exit(1);
}

const rest = new REST({ version: '10' }).setToken(DISCORD_TOKEN);
const route = GUILD_ID
  ? Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID)
  : Routes.applicationCommands(CLIENT_ID);

(async () => {
  try {
    console.log(`Registrando ${commandData.length} comandos ${GUILD_ID ? 'no servidor de teste' : 'globalmente'}...`);
    await rest.put(route, { body: commandData.map(command => command.toJSON()) });
    console.log('Comandos registrados com sucesso.');
  } catch (error) {
    console.error('Falha ao registrar comandos:', error);
    process.exitCode = 1;
  }
})();
