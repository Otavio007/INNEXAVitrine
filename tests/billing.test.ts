import { test } from "node:test";
import assert from "node:assert/strict";
import {
  entitlementAfterExpiry,
  nextMonth,
  planChange,
} from "../src/domain/billing";
test("tolerância de sete dias termina no instante correto", () => {
  const end = "2026-12-10T12:00:00Z";
  assert.equal(
    entitlementAfterExpiry(end, false, new Date("2026-12-17T11:59:59Z")),
    "grace",
  );
  assert.equal(
    entitlementAfterExpiry(end, false, new Date("2026-12-17T12:00:00Z")),
    "free",
  );
  assert.equal(entitlementAfterExpiry(end, true, new Date(end)), "free");
});
test("primeiro pagamento, upgrade e redução têm momentos diferentes", () => {
  assert.equal(planChange("free", "pro"), "after_payment");
  assert.equal(planChange("pro", "business"), "immediate_next_price");
  assert.equal(planChange("business", "pro"), "at_period_end");
});
test("ciclo mensal não salta fevereiro", () => {
  assert.equal(nextMonth("2027-01-31T12:00:00Z"), "2027-02-28T12:00:00.000Z");
});
