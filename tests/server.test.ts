import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { verifySignature } from "../src/server/mercadopago";
import { body } from "../src/server/db";
test("webhook rejeita adulteração e repetição fora da janela", async () => {
  const now = Date.UTC(2026, 11, 10, 12);
  const ts = String(now);
  const id = "abc123";
  const requestId = "req-123";
  const secret = "test-only-secret";
  const signature = createHmac("sha256", secret)
    .update(`id:${id};request-id:${requestId};ts:${ts};`)
    .digest("hex");
  assert.equal(
    await verifySignature(
      id,
      requestId,
      `ts=${ts},v1=${signature}`,
      secret,
      now,
    ),
    true,
  );
  assert.equal(
    await verifySignature(
      "other",
      requestId,
      `ts=${ts},v1=${signature}`,
      secret,
      now,
    ),
    false,
  );
  assert.equal(
    await verifySignature(
      id,
      requestId,
      `ts=${ts},v1=${signature}`,
      secret,
      now + 300001,
    ),
    false,
  );
  assert.equal(
    await verifySignature(id, requestId, "invalid", secret, now),
    false,
  );
});
test("API limita o corpo antes de carregar conteúdo excessivo", async () => {
  assert.deepEqual(
    await body(
      new Request("http://localhost", {
        method: "POST",
        body: JSON.stringify({ name: "Café" }),
      }),
    ),
    { name: "Café" },
  );
  await assert.rejects(
    () =>
      body(
        new Request("http://localhost", {
          method: "POST",
          body: "x".repeat(64001),
        }),
      ),
    /grande/,
  );
  await assert.rejects(
    () =>
      body(
        new Request("http://localhost", {
          method: "POST",
          headers: { "content-length": "999999" },
          body: "{}",
        }),
      ),
    /grande/,
  );
});
