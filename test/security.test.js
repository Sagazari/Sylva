import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { verifyNibSignature } from "../src/security.js";

const secret = "a".repeat(48);
const body = Buffer.from('{"type":"command.execute","botId":"0123456789abcdef"}');
const sign = (input = body) => createHmac("sha256", secret).update(input).digest("hex");

test("aceita assinatura HMAC válida do NIB", () => {
  assert.equal(verifyNibSignature(body, sign(), secret), true);
});

test("rejeita corpo alterado", () => {
  assert.equal(verifyNibSignature(Buffer.from(body.toString() + " "), sign(), secret), false);
});

test("rejeita assinatura ausente ou malformada", () => {
  assert.equal(verifyNibSignature(body, "", secret), false);
  assert.equal(verifyNibSignature(body, "xyz", secret), false);
});

test("rejeita segredo curto ou ausente", () => {
  assert.equal(verifyNibSignature(body, sign(), "short"), false);
  assert.equal(verifyNibSignature(body, sign(), undefined), false);
});
