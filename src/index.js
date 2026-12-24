import { createServer } from "node:http";
import { createCommandRegistry } from "./commands.js";

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";
const BOT_NAME = process.env.BOT_NAME || "Nairbo";
const BOT_TOKEN = process.env.BOT_TOKEN || "";
const registry = createCommandRegistry({ botName: BOT_NAME });
const startedAt = Date.now();

function send(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 64 * 1024) throw new Error("PAYLOAD_TOO_LARGE");
  }
  if (!raw) return {};
  return JSON.parse(raw);
}

function authorized(req) {
  if (!BOT_TOKEN) return true;
  return req.headers.authorization === `Bearer ${BOT_TOKEN}`;
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  if (req.method === "GET" && url.pathname === "/health") {
    return send(res, 200, { ok: true, name: BOT_NAME, status: "online", uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000) });
  }
  if (req.method === "GET" && url.pathname === "/commands") {
    return send(res, 200, { ok: true, bot: BOT_NAME, commands: registry.list() });
  }
  if (req.method === "GET" && url.pathname === "/") {
    return send(res, 200, { ok: true, name: BOT_NAME, message: "Runtime Nairbo ativo.", endpoints: ["GET /health", "GET /commands", "POST /interactions", "POST /commands/:name"] });
  }
  if (!authorized(req)) return send(res, 401, { ok: false, error: "UNAUTHORIZED", message: "Token inválido ou ausente." });

  try {
    if (req.method === "POST" && url.pathname === "/interactions") {
      const body = await readBody(req);
      const result = await registry.execute(body.name || body.command, {
        args: body.args ?? body.options ?? [],
        user: body.user ?? null,
        room: body.room ?? null,
        context: body.context ?? null
      });
      return send(res, result.ok ? 200 : 400, result);
    }
    if (req.method === "POST" && url.pathname.startsWith("/commands/")) {
      const name = decodeURIComponent(url.pathname.slice("/commands/".length));
      const body = await readBody(req);
      const result = await registry.execute(name, body);
      return send(res, result.ok ? 200 : 400, result);
    }
    return send(res, 404, { ok: false, error: "NOT_FOUND", message: "Rota não encontrada." });
  } catch (error) {
    const status = error.message === "PAYLOAD_TOO_LARGE" ? 413 : error instanceof SyntaxError ? 400 : 500;
    return send(res, status, { ok: false, error: status === 413 ? "PAYLOAD_TOO_LARGE" : status === 400 ? "INVALID_JSON" : "INTERNAL_ERROR" });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`🤖 ${BOT_NAME} online em http://${HOST}:${PORT}`);
  console.log("Comandos:", registry.list().map(command => `/${command.name}`).join(", "));
});
