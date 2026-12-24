const startedAt = Date.now();

const helpText = [
  "🤖 **Nairbo — central de comandos**",
  "",
  "`/help` — mostra esta lista",
  "`/test` — testa se o bot está respondendo",
  "`/ping` — verifica a latência do runtime",
  "`/about` — informações do bot",
  "`/echo <texto>` — repete uma mensagem",
  "`/time` — mostra data e hora",
  "`/calc <expressão>` — calcula uma expressão matemática simples",
  "`/random [mínimo] [máximo]` — sorteia um número",
  "`/uptime` — tempo ligado",
  "`/status` — estado do runtime"
].join("\n");

function safeNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function calculate(expression) {
  const source = String(expression ?? "").trim();
  if (!source || !/^[\d\s()+\-*/%.]+$/.test(source)) {
    throw new Error("Use apenas números e operadores +, -, *, /, % e parênteses.");
  }
  // Parser pequeno de expressões: sem eval e sem execução de código.
  const tokens = source.match(/\d+(?:\.\d+)?|[()+\-*/%]/g) ?? [];
  if (tokens.join("") !== source.replace(/\s/g, "")) throw new Error("Expressão inválida.");
  let index = 0;
  function primary() {
    const token = tokens[index++];
    if (token === "+" || token === "-") return (token === "-" ? -1 : 1) * primary();
    if (token === "(") {
      const value = sum();
      if (tokens[index++] !== ")") throw new Error("Parênteses não correspondem.");
      return value;
    }
    const value = Number(token);
    if (!Number.isFinite(value)) throw new Error("Número inválido.");
    return value;
  }
  function product() {
    let value = primary();
    while (["*", "/", "%"].includes(tokens[index])) {
      const op = tokens[index++];
      const right = primary();
      if ((op === "/" || op === "%") && right === 0) throw new Error("Não é possível dividir por zero.");
      value = op === "*" ? value * right : op === "/" ? value / right : value % right;
    }
    return value;
  }
  function sum() {
    let value = product();
    while (tokens[index] === "+" || tokens[index] === "-") {
      const op = tokens[index++];
      const right = product();
      value = op === "+" ? value + right : value - right;
    }
    return value;
  }
  const result = sum();
  if (index !== tokens.length || !Number.isFinite(result)) throw new Error("Expressão inválida.");
  return result;
}

export function createCommandRegistry({ botName = "Nairbo" } = {}) {
  const commands = new Map();
  const register = (name, description, execute) => commands.set(name, { name, description, execute });

  register("help", "Lista os comandos disponíveis.", () => ({ text: helpText }));
  register("test", "Testa a resposta do bot.", ({ user }) => ({
    text: `✅ **Teste concluído!**\nO bot **${botName}** está funcionando corretamente.${user?.name ? `\nOlá, ${user.name}!` : ""}`,
    data: { ok: true, bot: botName, checkedAt: new Date().toISOString() }
  }));
  register("ping", "Verifica a latência do runtime.", () => ({ text: "🏓 Pong! O runtime está respondendo.", data: { ok: true } }));
  register("about", "Mostra informações do bot.", () => ({ text: `🤖 **${botName}**\nBot de demonstração integrado por comandos HTTP da Nairbo.`, data: { name: botName, version: "1.0.0" } }));
  register("echo", "Repete o texto informado.", ({ args }) => {
    const message = args.join(" ").trim();
    return { text: message ? `💬 ${message}` : "Informe um texto. Exemplo: /echo Olá, Nairbo!" };
  });
  register("time", "Mostra a data e hora atuais.", () => {
    const now = new Date();
    return { text: `🕒 ${new Intl.DateTimeFormat("pt-BR", { dateStyle: "full", timeStyle: "long" }).format(now)}`, data: { iso: now.toISOString() } };
  });
  register("calc", "Calcula uma expressão matemática simples.", ({ args }) => {
    try {
      const result = calculate(args.join(" "));
      return { text: `🧮 Resultado: **${result}**`, data: { result } };
    } catch (error) {
      return { text: `Não consegui calcular: ${error.message}`, error: true };
    }
  });
  register("random", "Sorteia um número entre mínimo e máximo.", ({ args }) => {
    const min = Math.ceil(safeNumber(args[0], 1));
    const max = Math.floor(safeNumber(args[1], 100));
    if (max < min || max - min > 1_000_000) return { text: "Intervalo inválido. Use /random 1 100." , error: true };
    const value = Math.floor(Math.random() * (max - min + 1)) + min;
    return { text: `🎲 Número sorteado: **${value}**`, data: { value, min, max } };
  });
  register("uptime", "Mostra há quanto tempo o bot está ligado.", () => {
    const seconds = Math.floor((Date.now() - startedAt) / 1000);
    return { text: `⏱️ Ativo há **${seconds} segundos**.`, data: { seconds } };
  });
  register("status", "Mostra o estado do runtime.", () => ({ text: "🟢 Tudo operacional.", data: { status: "online", uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000) } }));

  return {
    list: () => [...commands.values()].map(({ name, description }) => ({ name, description })),
    execute: async (rawName, payload = {}) => {
      const name = String(rawName ?? "").replace(/^\//, "").trim().toLowerCase();
      const command = commands.get(name);
      if (!command) return { ok: false, text: `Comando "/${name}" não encontrado. Use /help para ver os comandos.`, error: "COMMAND_NOT_FOUND" };
      const args = Array.isArray(payload.args) ? payload.args.map(String) : String(payload.args ?? "").trim().split(/\s+/).filter(Boolean);
      try {
        const result = await command.execute({ ...payload, args });
        return { ok: !result.error, command: name, ...result };
      } catch (error) {
        return { ok: false, command: name, text: "Ocorreu um erro ao executar este comando.", error: "COMMAND_FAILED" };
      }
    }
  };
}
