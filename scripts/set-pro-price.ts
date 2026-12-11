import { serverDb } from "../src/server/db";
import { mp } from "../src/server/mercadopago";
import {
  assertCataloguePlan,
  sourcePlanId,
} from "../src/server/billing-config";

process.loadEnvFile(".env");
async function main() {
  const mode = process.argv[2];
  if (!["test", "restore"].includes(mode))
    throw new Error("Use test para R$ 5 ou restore para R$ 29,90.");
  const cents = mode === "test" ? 500 : 2990;
  const sourceId = sourcePlanId("pro");
  const merchant = await mp("/users/me");
  let remote = await mp("/preapproval_plan/" + encodeURIComponent(sourceId));
  if (process.argv.includes("--update-provider") && mode === "restore") {
    // Administrative catalogue restoration only; never modify individual contracts.
    const previous = Number(remote.auto_recurring?.transaction_amount) * 100;
    if (![500, 2990].includes(Math.round(previous)))
      throw new Error("Preço anterior do Pro inesperado.");
    assertCataloguePlan(
      remote,
      sourceId,
      Math.round(previous),
      String(merchant.id),
    );
    if (Math.round(previous) !== cents) {
      const response = await fetch(
        "https://api.mercadopago.com/preapproval_plan/" +
          encodeURIComponent(sourceId),
        {
          method: "PUT",
          headers: {
            Authorization:
              "Bearer " + process.env.MERCADO_PAGO_ACCESS_TOKEN?.trim(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            auto_recurring: {
              transaction_amount: cents / 100,
              currency_id: "BRL",
            },
          }),
          signal: AbortSignal.timeout(15000),
        },
      );
      if (!response.ok)
        throw new Error(
          "Não foi possível restaurar o catálogo no Mercado Pago: " +
            response.status,
        );
      remote = await mp("/preapproval_plan/" + encodeURIComponent(sourceId));
    }
  }
  assertCataloguePlan(remote, sourceId, cents, String(merchant.id));
  const db = serverDb();
  const result = await db
    .from("plans")
    .update({ price_cents: cents })
    .eq("id", "pro")
    .in("price_cents", [500, 2990])
    .select("id,price_cents")
    .single();
  if (result.error)
    throw new Error("Não foi possível atualizar o preço do Pro.");
  console.log(
    JSON.stringify({
      plan: result.data.id,
      priceCents: result.data.price_cents,
      existingSubscriptionsChanged: false,
      billingFlagsChanged: false,
    }),
  );
}
main().catch((error) => {
  console.error(
    error instanceof Error ? error.message : "Falha ao ajustar preço.",
  );
  process.exitCode = 1;
});
