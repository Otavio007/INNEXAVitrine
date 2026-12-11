import { billingLiveMode } from "./billing-config";
import { serverDb, body, failure } from "./db";
import { mp, verifySignature } from "./mercadopago";
import {
  billingStore,
  syncProviderState,
  syncInvoice,
  syncPayment,
  UnmanagedContract,
} from "./billing-sync";
export function createBillingWebhook(
  deps: {
    store?: () => ReturnType<typeof billingStore>;
    client?: typeof mp;
  } = {},
) {
  return async function POST(request: Request) {
    if (process.env.BILLING_WEBHOOKS_ENABLED !== "true")
      return Response.json(
        {
          error:
            "Recebimento de eventos de cobrança desativado neste ambiente.",
        },
        { status: 503 },
      );
    try {
      const url = new URL(request.url),
        input = await body(request);
      const id =
        url.searchParams.get("data.id") ?? String(input.data?.id ?? "");
      const requestId = request.headers.get("x-request-id") ?? "",
        signature = request.headers.get("x-signature") ?? "",
        secret = process.env.MERCADO_PAGO_WEBHOOK_SECRET?.trim();
      if (
        !secret ||
        !id ||
        !/^[A-Za-z0-9_-]{1,120}$/.test(id) ||
        !requestId ||
        !(await verifySignature(id, requestId, signature, secret))
      )
        return Response.json(
          { error: "Assinatura inválida." },
          { status: 401 },
        );
      if (input.data?.id !== undefined && String(input.data.id) !== id)
        return Response.json(
          { error: "Identificadores incompatíveis." },
          { status: 400 },
        );
      const topic = input.type ?? url.searchParams.get("type");
      const store = deps.store?.() ?? billingStore(serverDb());
      const client = deps.client ?? mp;
      if (topic === "subscription_preapproval")
        await syncProviderState(id, store, client);
      else if (topic === "subscription_authorized_payment") {
        const invoice = await client(
          "/authorized_payments/" + encodeURIComponent(id),
        );
        if (String(invoice.id) !== id) throw new Error("Fatura incompatível.");
        await syncInvoice(invoice, store, client, billingLiveMode());
      } else if (topic === "payment")
        await syncPayment(id, store, client, billingLiveMode());
      else return Response.json({ ok: true, ignored: true });
      return Response.json(
        { ok: true },
        { headers: { "Cache-Control": "no-store" } },
      );
    } catch (e) {
      if (e instanceof UnmanagedContract)
        return Response.json({ ok: true, unmanaged: true });
      return failure(e, 500);
    }
  };
}
