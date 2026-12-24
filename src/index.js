import { createServer } from "node:http";
import { createCommandRegistry } from "./commands.js";
import { verifyNibSignature } from "./security.js";

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";
const BOT_NAME = process.env.BOT_NAME || "Nairbo";
const NIB_BOT_ID = String(process.env.NIB_BOT_ID || "").trim();
const NIB_BOT_TOKEN = String(process.env.NIB_BOT_TOKEN || "").trim();
const NIB_SIGNING_SECRET = String(process.env.NIB_SIGNING_SECRET || "").trim();
const NAIRBO_API_URL = String(process.env.NAIRBO_API_URL || "").trim().replace(/\/+$/, "");
const registry = createCommandRegistry({ botName: BOT_NAME });
const startedAt = Date.now();
let heartbeat = { ok: false, lastSuccessAt: null, lastError: "Aguardando primeiro heartbeat." };
const processedEvents = new Map();
const EVENT_MAX_AGE_MS = 5 * 60 * 1000;

function validateConfig() {
  if (!/^[a-f0-9]{16}$/.test(NIB_BOT_ID)) throw new Error("NIB_BOT_ID ausente ou inválido.");
  if (!/^nib_[A-Za-z0-9_-]{32,}$/.test(NIB_BOT_TOKEN)) throw new Error("NIB_BOT_TOKEN ausente ou inválido. Use o token emitido pelo NIB Studio.");
  if (NIB_SIGNING_SECRET.length < 32) throw new Error("NIB_SIGNING_SECRET ausente ou inválido. Use o segredo HMAC emitido pelo NIB Studio.");
  let api;
  try { api = new URL(NAIRBO_API_URL); } catch { throw new Error("NAIRBO_API_URL precisa ser uma URL HTTPS válida."); }
  if (api.protocol !== "https:" || api.username || api.password) throw new Error("NAIRBO_API_URL precisa usar HTTPS e não pode conter credenciais.");
}

function send(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(body));
}

async function readRawBody(req, maxBytes = 64 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) throw new Error("PAYLOAD_TOO_LARGE");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function normalizeArgs(value) {
  if (Array.isArray(value)) return value.map(String);
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) => item == null ? [] : [String(item)]);
  }
  return String(value ?? "").trim().split(/\s+/).filter(Boolean);
}

async function sendHeartbeat() {
  try {
    const response = await fetch(`${NAIRBO_API_URL}/api/bot-runtime/${NIB_BOT_ID}/ping`, {
      method: "POST",
      headers: { authorization: `Bearer ${NIB_BOT_TOKEN}` },
      signal: AbortSignal.timeout(10_000),
      redirect: "error"
    });
    if (!response.ok) throw new Error(`Nairbo respondeu HTTP ${response.status}.`);
    heartbeat = { ok: true, lastSuccessAt: new Date().toISOString(), lastError: null };
  } catch (error) {
    heartbeat = { ...heartbeat, ok: false, lastError: String(error.message || "Falha no heartbeat.").slice(0, 180) };
    console.error("[NIB heartbeat]", heartbeat.lastError);
  }
}

validateConfig();

const server = createServer(async (req, res) => {
  const url = new URL(req.url || "/", "http://localhost");
  if (req.method === "GET" && url.pathname === "/health") {
    return send(res, 200, {
      ok: true, name: BOT_NAME, status: "online",
      nib: { configured: true, heartbeat: heartbeat.ok, lastHeartbeatAt: heartbeat.lastSuccessAt },
      uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000)
    });
  }
  if (req.method === "GET" && url.pathname === "/") {
    return send(res, 200, { ok: true, name: BOT_NAME, message: "Runtime NIB da Nairbo ativo.", endpoint: "POST /nib/events/command" });
  }
  if (req.method !== "POST" || url.pathname !== "/nib/events/command") {
    return send(res, 404, { ok: false, error: "NOT_FOUND", message: "Rota não encontrada." });
  }

  try {
    const rawBody = await readRawBody(req);
    const signature = req.headers["x-nib-signature"];
    if (!verifyNibSignature(rawBody, signature, NIB_SIGNING_SECRET)) {
      return send(res, 401, { ok: false, error: "INVALID_SIGNATURE", message: "Assinatura NIB inválida." });
    }
    let event;
    try { event = JSON.parse(rawBody.toString("utf8")); }
    catch { return send(res, 400, { ok: false, error: "INVALID_JSON" }); }

    const eventId = String(req.headers["x-nib-event-id"] || "");
    if (!eventId || eventId !== String(event.id || "")) {
      return send(res, 400, { ok: false, error: "INVALID_EVENT_ID" });
    }
    const createdAt = Number(event.createdAt);
    if (!Number.isFinite(createdAt) || Math.abs(Date.now() - createdAt) > EVENT_MAX_AGE_MS) {
      return send(res, 400, { ok: false, error: "EXPIRED_EVENT" });
    }
    const now = Date.now();
    for (const [id, expiresAt] of processedEvents) if (expiresAt <= now) processedEvents.delete(id);
    if (processedEvents.has(eventId)) {
      return send(res, 409, { ok: false, error: "DUPLICATE_EVENT" });
    }
    processedEvents.set(eventId, now + EVENT_MAX_AGE_MS);
    if (event.type !== "command.execute" || event.botId !== NIB_BOT_ID) {
      return send(res, 400, { ok: false, error: "UNSUPPORTED_EVENT" });
    }
    const commandName = String(event.command || "").replace(/^\//, "").trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9_-]{1,30}$/.test(commandName)) {
      return send(res, 400, { ok: false, error: "INVALID_COMMAND" });
    }

    let result = await registry.execute(commandName, {
      args: normalizeArgs(event.args),
      user: event.user || null,
      room: event.roomId ? { id: event.roomId } : null,
      context: { eventId, createdAt: event.createdAt || null }
    });
    // Comandos criados no NIB Studio também chegam por este contrato.
    // Se ainda não houver lógica própria no runtime, confirme o recebimento sem falhar a execução.
    if (!result.ok && result.error === "COMMAND_NOT_FOUND") {
      result = {
        ok: true,
        command: commandName,
        message: `O comando /${commandName} foi recebido pelo bot ${BOT_NAME}.`,
        data: { command: commandName, args: normalizeArgs(event.args), receivedAt: new Date().toISOString() }
      };
    } else if (result.ok) {
      result = { ...result, message: result.message || result.text || "Comando executado." };
    }
    return send(res, 200, result);
  } catch (error) {
    const status = error.message === "PAYLOAD_TOO_LARGE" ? 413 : 500;
    return send(res, status, { ok: false, error: status === 413 ? "PAYLOAD_TOO_LARGE" : "INTERNAL_ERROR" });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`NIB Runtime ${BOT_NAME} ativo em ${HOST}:${PORT}`);
  console.log("Comandos:", registry.list().map(command => `/${command.name}`).join(", "));
  void sendHeartbeat();
  const timer = setInterval(sendHeartbeat, 45_000);
  timer.unref();
});
