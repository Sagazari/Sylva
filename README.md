# Nairbo Bot Runtime (Sylva)

Runtime HTTP nativo para bots criados no NIB Studio da Nairbo. Não é um bot Discord.

## Requisitos

- Node.js 20.12 ou superior.
- Um bot criado no NIB Studio.
- URL HTTPS pública para este serviço (por exemplo, Render).

## Configuração no Render

Crie um Web Service apontando para este repositório e configure:

| Variável | Valor |
| --- | --- |
| `NIB_BOT_ID` | ID do bot exibido/fornecido pelo NIB Studio |
| `NIB_BOT_TOKEN` | Token `nib_...` emitido pelo NIB Studio |
| `NIB_SIGNING_SECRET` | Segredo HMAC exibido uma única vez na criação do bot |
| `NAIRBO_API_URL` | `https://nairboo.onrender.com` |
| `BOT_NAME` | Nome público opcional, padrão `Nairbo` |

**Não crie um `BOT_TOKEN` separado.** O token NIB é usado pelo runtime para enviar heartbeat autenticado à Nairbo. O segredo de assinatura valida os eventos recebidos.

No NIB Studio, configure o campo **Backend HTTPS** com a URL pública deste serviço. O NIB envia comandos para `POST /nib/events/command` e mantém o status online por heartbeat a cada 45 segundos.

## Rodar localmente

```bash
npm install
cp .env.example .env
# Preencha as credenciais reais emitidas pelo NIB Studio no .env
npm start
```

No Windows, crie o arquivo `.env` manualmente ou use as variáveis de ambiente do terminal/serviço. O Node.js não carrega `.env` automaticamente; para desenvolvimento local use `node --env-file=.env src/index.js` (Node 20.6+).

## Rotas

- `GET /` — identificação do runtime.
- `GET /health` — saúde do processo e estado do heartbeat.
- `POST /nib/events/command` — endpoint de eventos NIB, protegido por HMAC-SHA256 sobre o corpo bruto.

## Comandos de demonstração

- `/help`, `/test`, `/ping`, `/about`
- `/echo`, `/time`, `/calc`, `/random`
- `/uptime`, `/status`

Comandos cadastrados no NIB Studio que ainda não tenham lógica específica no runtime recebem uma confirmação de recebimento. Implemente sua lógica em `src/commands.js`.

## Segurança

- O runtime falha ao iniciar se as credenciais NIB estiverem ausentes ou inválidas.
- Eventos são verificados por HMAC-SHA256 com comparação em tempo constante.
- O ID do evento é conferido com o corpo e o ID do bot é validado.
- O token NIB nunca é aceito como assinatura de webhook e não é exposto em endpoints públicos.
