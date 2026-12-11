import { test } from "node:test";
import assert from "node:assert/strict";
import { publicStoreUrl } from "../src/domain/public-url";
test("QR code sempre usa endereço público HTTPS, mesmo com ambiente local ou inválido", () => {
  for (const base of [
    undefined,
    "",
    "http://localhost:8088",
    "https://localhost",
    "https://127.0.0.1",
    "https://[::1]",
    "inválida",
  ])
    assert.equal(
      publicStoreUrl("innexa3d", base),
      "https://innexavitrine.vercel.app/s/innexa3d",
    );
  assert.equal(
    publicStoreUrl("loja", "https://innexavitrine.vercel.app/"),
    "https://innexavitrine.vercel.app/s/loja",
  );
  assert.equal(
    publicStoreUrl("loja", "https://catalogo.exemplo.com/"),
    "https://catalogo.exemplo.com/s/loja",
  );
});
