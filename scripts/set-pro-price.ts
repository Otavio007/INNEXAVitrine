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
  const remote = await mp("/preapproval_plan/" + encodeURIComponent(sourceId));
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
