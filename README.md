# Nairbo — bot de testes para Discord

Bot simples em **Node.js 20+** e **discord.js v14**, com comandos slash e respostas em português.

## Requisitos

- Node.js 20 ou superior (recomendado: Node.js 22 LTS)
- npm
- Uma aplicação e um bot criados no [Discord Developer Portal](https://discord.com/developers/applications)

## Instalação

```bash
npm install
```

Crie um arquivo chamado `.env` na raiz, copiando o modelo:

```bash
cp .env.example .env
```

No Windows, crie o arquivo manualmente ou use:

```powershell
Copy-Item .env.example .env
```

Preencha `DISCORD_TOKEN`, `CLIENT_ID` e `GUILD_ID`. O `GUILD_ID` é opcional, mas recomendado durante os testes: os comandos aparecem quase imediatamente no servidor indicado. Sem ele, os comandos são registrados globalmente e podem demorar para propagar.

## Configurar o bot no Discord

1. Abra https://discord.com/developers/applications e crie uma aplicação chamada **Nairbo**.
2. Entre em **Bot** e clique em **Reset Token** (ou copie o token existente). Guarde-o em segredo.
3. Em **OAuth2 → General**, copie o **Application ID** para `CLIENT_ID`.
4. Ative o bot e gere um convite em **OAuth2 → URL Generator**.
5. Marque os escopos `bot` e `applications.commands`.
6. Em permissões do bot, selecione no mínimo **View Channels**, **Send Messages**, **Embed Links**, **Read Message History** e **Add Reactions**.
7. Convide o bot para seu servidor de teste. Copie o ID do servidor com o Modo Desenvolvedor do Discord ativado e use em `GUILD_ID`.

## Registrar comandos e iniciar

Execute na raiz do projeto:

```bash
npm run deploy
npm start
```

Deixe o processo rodando para o bot ficar online. Para desenvolvimento com reinício automático:

```bash
npm run dev
```

## Comandos

| Comando | O que faz |
|---|---|
| `/test` | Confirma que o bot está funcionando, com status e latência |
| `/help` | Lista os comandos |
| `/ping` | Latência do gateway e da API |
| `/uptime` | Tempo online |
| `/serverinfo` | Informações do servidor |
| `/userinfo` | Informações de um usuário |
| `/avatar` | Exibe o avatar |
| `/coinflip` | Cara ou coroa |
| `/dice` | Dado de seis lados |
| `/8ball` | Resposta aleatória para uma pergunta |
| `/poll` | Enquete com 2 a 10 opções separadas por `|` |
| `/say` | Envia texto pelo bot; exige Gerenciar mensagens |

## Verificação

```bash
npm run check
```

O comando verifica a sintaxe dos arquivos JavaScript. Não substitui um teste real conectado ao Discord.

## Segurança

- Nunca publique o arquivo `.env` nem compartilhe o token.
- Se o token vazar, gere outro no Developer Portal e atualize o `.env`.
- O bot usa apenas a intenção de servidor necessária para comandos slash; não precisa ativar Message Content Intent.
