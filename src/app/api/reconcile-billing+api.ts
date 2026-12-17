import { retryBillingEvents } from "../../server/billing-webhook";
import { cronAuthorized } from "../../../supabase/functions/_cron";
import { mp } from "../../server/mercadopago";
import { billingLiveMode } from "../../server/billing-config";
import { serverDb, failure } from "../../server/db";
import {
  billingStore,
  syncSubscription,
  UnmanagedContract,
} from "../../server/billing-sync";
async function reconcile(request: Request) {
  if (process.env.BILLING_RECONCILIATION_ENABLED !== "true")
    return Response.json(
      { error: "Reconciliação financeira desativada." },
      { status: 503 },
    );
  const secret = process.env.ENTITLEMENTS_CRON_SECRET;
  if (!secret || secret.length < 32)
    return Response.json(
      { error: "Agendamento não configurado." },
      { status: 503 },
    );
  if (!cronAuthorized(request, secret))
    return Response.json({ error: "Não autorizado." }, { status: 401 });
  try {
    const db = serverDb();
    const lock = await db.rpc("consume_request_limit", {
      bucket: "billing-reconcile-job",
      maximum: 1,
      seconds: 40,
    });
    if (lock.error) throw lock.error;
    if (!lock.data) return Response.json({ ok: true, busy: true });
    if (process.env.BILLING_WEBHOOKS_ENABLED === "true")
      await retryBillingEvents(db).catch(() =>
        console.error(
          "Fila de notificações indisponível. Verifique a migração 025.",
        ),
      );
    const contracts = await db
      .from("subscriptions")
      .select("*")
      .not("provider_id", "is", null)
      .or("status.neq.expired,cancel_at_period_end.eq.false")
      .order("last_synced_at", { ascending: true, nullsFirst: true })
      .order("created_at")
      .limit(1);
    if (contracts.error) throw contracts.error;
    for (const sub of contracts.data ?? []) {
      try {
        const result = await syncSubscription(
          sub.provider_id,
          billingStore(db),
          mp,
          billingLiveMode(),
        );
        if (result.complete) {
          const settled = await db.rpc("reconcile_billing_entitlement", {
            subscription_ref: sub.id,
          });
          if (settled.error) throw settled.error;
        }
      } catch (error) {
        await db
          .from("subscriptions")
          .update({ last_synced_at: new Date().toISOString() })
          .eq("id", sub.id);
        await db.from("audit_logs").insert({
          organization_id: sub.organization_id,
          action: "billing_sync_failed",
          entity_id: sub.id,
          after_data: { code: "provider_verification_failed" },
        });
        throw error;
      }
    }
    return Response.json(
      { ok: true, processed: contracts.data?.length ?? 0 },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return failure(e, 500);
  }
}
export const POST = reconcile;
export function GET() {
  return new Response(null, { status: 405, headers: { Allow: "POST" } });
}
