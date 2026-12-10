import { test } from "node:test";
import assert from "node:assert/strict";
import {
  quoteLine,
  quoteCart,
  whatsappLink,
  visibleStock,
  stockDelta,
  selectPublished,
  orderMessage,
  type Product,
} from "../src/domain/commerce";

const p: Product = {
  id: "p",
  name: "Café",
  description: "",
  category: "Café",
  sku: "",
  images: [],
  price: 2000,
  inquiry: false,
  minimum: 1,
  unit: "un",
  stock: 10,
  stockMode: "block",
  available: true,
  featured: true,
  variants: [],
  groups: [],
  tiers: [
    { minimum: 10, price: 1700 },
    { minimum: 50, price: 1500 },
  ],
};
const line = { key: "1", productId: "p", quantity: 1, addonIds: [], note: "" };
test("preço por quantidade nos limites das faixas, em centavos", () => {
  for (const [q, price] of [
    [9, 2000],
    [10, 1700],
    [49, 1700],
    [50, 1500],
  ])
    assert.equal(
      quoteLine({ ...p, stockMode: "untracked" }, { ...line, quantity: q })
        .total,
      q * price,
    );
});
test("opções obrigatórias e adicionais não podem ser omitidos ou duplicados", () => {
  const product = {
    ...p,
    groups: [
      {
        id: "g",
        name: "Leite",
        minimum: 1,
        maximum: 1,
        options: [{ id: "o", name: "Aveia", price: 200, available: true }],
      },
    ],
  };
  assert.throws(() => quoteLine(product, line));
  assert.equal(
    quoteLine(product, { ...line, addonIds: ["o"], quantity: 2 }).total,
    4400,
  );
  assert.throws(() => quoteLine(product, { ...line, addonIds: ["o", "o"] }));
});
test("variação é obrigatória e tem preço e estoque próprios", () => {
  const product = {
    ...p,
    variants: [
      { id: "v", name: "M", sku: "M", stock: 1, price: 2500, available: true },
    ],
  };
  assert.throws(() => quoteLine(product, line));
  assert.equal(quoteLine(product, { ...line, variantId: "v" }).total, 2500);
  assert.throws(() =>
    quoteLine(product, { ...line, variantId: "v", quantity: 2 }),
  );
});
test("itens com adicionais diferentes compartilham o mesmo saldo", () => {
  assert.throws(() =>
    quoteCart(
      [p],
      [
        { ...line, quantity: 6 },
        { ...line, key: "2", quantity: 5 },
      ],
    ),
  );
});
test("estoque não bloqueante ou desativado não aparece ao comprador", () => {
  assert.equal(visibleStock({ ...p, stockMode: "allow_negative" }, true), null);
  assert.equal(visibleStock({ ...p, stockMode: "untracked" }, true), null);
  assert.equal(visibleStock(p, true), 10);
  assert.equal(stockDelta(2, 5, "block"), -3);
  assert.equal(stockDelta(2, 5, "untracked"), 0);
});
test("preço sob consulta não vira produto gratuito", () =>
  assert.equal(quoteLine({ ...p, inquiry: true }, line).total, null));
test("WhatsApp usa telefone internacional e mensagem codificada", () => {
  assert.equal(
    whatsappLink("+55 (19) 99520-3113", "Olá & café"),
    "https://wa.me/5519995203113?text=Ol%C3%A1%20%26%20caf%C3%A9",
  );
  assert.throws(() => whatsappLink("123", "x"));
});
test("redução seleciona lojas antigas e produtos distintos, independentemente do compartilhamento", () => {
  assert.deepEqual(
    selectPublished(
      [
        { id: "b", createdAt: "2026-02" },
        { id: "a", createdAt: "2026-01" },
      ],
      [
        { id: "p", storeId: "a", position: 0 },
        { id: "p", storeId: "b", position: 1 },
        { id: "q", storeId: "a", position: 2 },
      ],
      2,
      1,
    ),
    { stores: ["a", "b"], products: ["p"] },
  );
});

test("a mensagem usa o idioma da vitrine e identifica itens sem preço definido", () => {
  const inquiry = quoteLine(
    { ...p, inquiry: true },
    { key: "q", productId: "p", quantity: 1, addonIds: [], note: "" },
  );
  const text = orderMessage("IV-QA", [inquiry], "Customer", 0, "", "EUR", "en");
  assert.match(text, /Request IV-QA/);
  assert.match(text, /Price on request/);
  assert.match(text, /Estimated total/);
  assert.match(text, /Subject to confirmation/);
  assert.ok(!text.includes("Sob consulta"));
});
