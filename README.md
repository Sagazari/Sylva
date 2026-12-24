# Nairbo Bot

Bot de demonstração da Nairbo, executado como um serviço Node.js independente. **Este projeto não usa Discord nem discord.js.** Ele expõe um runtime HTTP para receber comandos enviados pela Nairbo ou por um cliente de teste.

## Requisitos

- Node.js 20.12 ou superior
- npm

## Instalação

```bash
npm install
```

Copie `.env.example` para `.env` e ajuste as variáveis se necessário. O token é opcional no ambiente local:

```bash
cp .env.example .env
```

No Windows, crie uma cópia de `.env.example` chamada `.env`.

## Executar

```bash
npm start
```

Modo de desenvolvimento com reinício automático:

```bash
npm run dev
```

Por padrão, o runtime inicia em `http://localhost:3000`.

## Comandos disponíveis

| Comando | O que faz |
|---|---|
| `/help` | Lista os comandos |
| `/test` | Confirma que o bot responde |
| `/ping` | Verifica a resposta do runtime |
| `/about` | Mostra informações do bot |
| `/echo texto` | Repete o texto |
| `/time` | Data e hora |
| `/calc (2+3)*4` | Calculadora segura |
| `/random 1 100` | Sorteia um número |
| `/uptime` | Tempo em execução |
| `/status` | Estado do serviço |

## API HTTP

- `GET /` — informações e rotas
- `GET /health` — health check
- `GET /commands` — catálogo de comandos
- `POST /interactions` — recebe uma interação da Nairbo
- `POST /commands/:name` — executa um comando diretamente

Exemplo de interação:

```bash
curl -X POST http://localhost:3000/interactions \
  -H "Content-Type: application/json" \
  -d '{"name":"test","user":{"name":"Visitante"},"args":[]}'
```

Exemplo de resposta:

```json
{
  "ok": true,
  "command": "test",
  "text": "Teste concluído! O bot Nairbo está funcionando corretamente.",
  "data": { "ok": true, "bot": "Nairbo" }
}
```

Se `BOT_TOKEN` estiver definido, envie também `Authorization: Bearer SEU_TOKEN` nas rotas privadas. Nunca publique o token no frontend.

## Testes

```bash
npm test
```

Os testes verificam comandos, resposta do bot, calculadora e tratamento de comandos inexistentes.

## Integração com a Nairbo

Configure o runtime como endpoint do bot na Nairbo:

- **Nome:** Nairbo
- **URL base:** URL pública deste serviço
- **Endpoint de interação:** `/interactions`
- **Autenticação:** Bearer token, se `BOT_TOKEN` estiver configurado

O serviço aceita `name` ou `command`, `args`, `user` e `room` no corpo JSON. A Nairbo pode consultar `/commands` para exibir o catálogo de comandos. Para produção, configure HTTPS e um token forte nas variáveis do ambiente.
