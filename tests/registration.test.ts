import { test } from "node:test";
import assert from "node:assert/strict";
import { registrationData } from "../src/domain/registration";
const input = {
  name: " Otávio Ribeiro ",
  email: " TESTE@example.com ",
  whatsapp: "(19) 99520-3113",
  city: " Campinas ",
  cnpj: "",
  password: "Teste-123456",
};
test("cadastro normaliza dados e permite CNPJ vazio", () => {
  const result = registrationData(input);
  assert.deepEqual(result.metadata, {
    full_name: "Otávio Ribeiro",
    whatsapp: "5519995203113",
    city: "Campinas",
    city_id: "3509502",
    city_state: "SP",
    cnpj: null,
  });
  assert.equal(result.email, "teste@example.com");
  assert.equal(
    registrationData({ ...input, cnpj: "12.345.678/0001-90" }).metadata.cnpj,
    "12345678000190",
  );
});
test("cadastro exige nome, email, WhatsApp, cidade e senha", () => {
  for (const field of ["name", "email", "whatsapp", "city", "password"])
    assert.throws(() => registrationData({ ...input, [field]: "" }));
  assert.throws(() => registrationData({ ...input, email: "invalido" }));
  assert.throws(() => registrationData({ ...input, whatsapp: "123" }));
  assert.throws(() => registrationData({ ...input, cnpj: "123" }));
  assert.throws(() => registrationData({ ...input, city: "americna" }));
  assert.equal(
    registrationData({ ...input, city: "AMERICANA" }).metadata.city,
    "Americana",
  );
});
