import test from "node:test";
import assert from "node:assert/strict";
import { createCommandRegistry } from "../src/commands.js";

const bot = createCommandRegistry({ botName: "Nairbo" });

test("/test confirma que o bot está funcionando", async () => {
  const result = await bot.execute("test");
  assert.equal(result.ok, true);
  assert.match(result.text, /Nairbo/);
});

test("/help lista os comandos", async () => {
  const result = await bot.execute("help");
  assert.equal(result.ok, true);
  assert.match(result.text, /\/test/);
  assert.match(result.text, /\/help/);
});

test("/echo repete o texto", async () => {
  const result = await bot.execute("echo", { args: ["Olá", "Nairbo"] });
  assert.equal(result.text, "💬 Olá Nairbo");
});

test("/calc calcula sem eval", async () => {
  const result = await bot.execute("calc", { args: ["(2+3)*4"] });
  assert.equal(result.data.result, 20);
});

test("/calc rejeita código", async () => {
  const result = await bot.execute("calc", { args: ["process.exit()"] });
  assert.equal(result.ok, false);
});

test("comando desconhecido informa /help", async () => {
  const result = await bot.execute("inexistente");
  assert.equal(result.ok, false);
  assert.match(result.text, /\/help/);
});
