import { nextMonth } from "../domain/billing";
import { moneyCents } from "./billing-config";
import { mp, MercadoPagoError } from "./mercadopago";
import type { serverDb } from "./db";
export type Contract = {
  id: string;
  provider_id: string | null;
  plan_id: string;
  next_price_cents: number | null;
  billing_amount_cents: number | null;
  source_plan_id: string | null;
  merchant_id: string | null;
  invoice_sync_offset?: number;
};
export interface BillingStore {
  byProvider(id: string): Promise<Contract | null>;
  byId(id: string): Promise<Contract | null>;
  state(sub: Contract, provider: any): Promise<void>;
  payment(sub: Contract, payment: any, invoice: any): Promise<void>;
  advance(sub: Contract, expected: number, next: number): Promise<void>;
}
export type MpClient = (
  path: string,
  method?: string,
  payload?: unknown,
  key?: string,
) => Promise<any>;
export class UnmanagedContract extends Error {}
function date(value: unknown) {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value)))
    throw new Error("Data inválida na cobrança.");
  return value;
}
export async function checkContract(
  provider: any,
  store: BillingStore,
  client: MpClient = mp,
) {
  if (!provider.id) throw new Error("Assinatura inválida no provedor.");
  let sub = await store.byProvider(String(provider.id));
  if (
    !sub &&
    /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(String(provider.external_reference))
  )
    sub = await store.byId(String(provider.external_reference));
  if (!sub)
    throw new UnmanagedContract("Assinatura não gerenciada pela Innexa.");
  if (
    String(provider.external_reference) !== sub.id ||
    (sub.provider_id && String(provider.id) !== sub.provider_id)
  )
    throw new Error("Assinatura não corresponde à conta e ao contrato.");
  if (!sub.merchant_id || String(provider.collector_id) !== sub.merchant_id)
    throw new Error("Recebedor da assinatura incompatível.");
  const recurring = provider.auto_recurring;
  const expected = sub.next_price_cents ?? sub.billing_amount_cents;
  if (
    !expected ||
    recurring?.currency_id !== "BRL" ||
    recurring?.frequency !== 1 ||
    recurring?.frequency_type !== "months" ||
    moneyCents(recurring?.transaction_amount) !== expected
  )
    throw new Error(
      "Valor ou recorrência da assinatura incompatível com o contrato.",
    );
  if (
    provider.preapproval_plan_id &&
    String(provider.preapproval_plan_id) !== sub.source_plan_id
  )
    throw new Error("Plano externo incompatível.");
  date(provider.last_modified);
  if (
    !["pending", "authorized", "paused", "canceled", "cancelled"].includes(
      provider.status,
    )
  )
    throw new Error("Estado de assinatura não reconhecido.");
  return sub;
}
export async function syncProviderState(
  providerId: string,
  store: BillingStore,
  client: MpClient = mp,
) {
  const provider = await client(
    "/preapproval/" + encodeURIComponent(providerId),
  );
  if (String(provider.id) !== providerId)
    throw new Error("Identificador da assinatura incompatível.");
  const sub = await checkContract(provider, store, client);
  await store.state(sub, provider);
  return { sub, provider };
}
export async function syncInvoice(
  invoice: any,
  store: BillingStore,
  client: MpClient = mp,
  liveMode = true,
  known?: { sub: Contract; provider: any },
) {
  if (!invoice.preapproval_id) throw new Error("Fatura sem assinatura.");
  const context =
    known ??
    (await syncProviderState(String(invoice.preapproval_id), store, client));
  const { sub, provider } = context;
  if (String(invoice.preapproval_id) !== String(provider.id))
    throw new Error("Fatura de outra assinatura.");
  if (!invoice.payment?.id) return { pending: true };
  const payment = await client(
    "/v1/payments/" + encodeURIComponent(String(invoice.payment.id)),
  );
  if (
    String(payment.id) !== String(invoice.payment.id) ||
    String(payment.collector_id) !== sub.merchant_id ||
    payment.live_mode !== liveMode
  )
    throw new Error("Pagamento ou ambiente incompatível.");
  const amount = moneyCents(payment.transaction_amount);
  if (
    payment.currency_id !== "BRL" ||
    invoice.currency_id !== "BRL" ||
    amount !== moneyCents(invoice.transaction_amount) ||
    amount !== (sub.next_price_cents ?? sub.billing_amount_cents)
  )
    throw new Error("Pagamento incompatível com o valor contratado.");
  if (
    ![
      "pending",
      "approved",
      "authorized",
      "in_process",
      "in_mediation",
      "rejected",
      "canceled",
      "cancelled",
      "refunded",
      "charged_back",
    ].includes(payment.status)
  )
    throw new Error("Estado de pagamento não reconhecido.");
  const cycle = nextMonth(date(invoice.debit_date));
  if (payment.status === "approved") {
    const approved = date(payment.date_approved);
    if (Date.parse(approved) > Date.now() + 300000)
      throw new Error("Data de aprovação inválida.");
  }
  await store.payment(sub, payment, { ...invoice, cycle_end: cycle });
  return { paymentId: String(payment.id), status: payment.status };
}
export async function syncPayment(
  paymentId: string,
  store: BillingStore,
  client: MpClient = mp,
  liveMode = true,
) {
  const invoices = await client(
    "/authorized_payments/search?payment_id=" +
      encodeURIComponent(paymentId) +
      "&limit=100",
  );
  const matching = (invoices.results ?? []).filter(
    (i: any) => String(i.payment?.id) === paymentId,
  );
  if (matching.length !== 1)
    throw new Error(
      "Não foi possível identificar uma única fatura para o pagamento.",
    );
  const invoice = await client(
    "/authorized_payments/" + encodeURIComponent(String(matching[0].id)),
  );
  if (String(invoice.payment?.id) !== paymentId)
    throw new Error("Pagamento não corresponde à fatura.");
  return syncInvoice(invoice, store, client, liveMode);
}
export async function syncSubscription(
  providerId: string,
  store: BillingStore,
  client: MpClient = mp,
  liveMode = true,
) {
  const context = await syncProviderState(providerId, store, client);
  let offset = context.sub.invoice_sync_offset ?? 0;
  const page = await client(
    "/authorized_payments/search?preapproval_id=" +
      encodeURIComponent(providerId) +
      "&limit=1&offset=" +
      offset,
  );
  if (!Array.isArray(page.results))
    throw new Error("Resposta inválida ao consultar faturas.");
  const total = Number(page.paging?.total ?? page.results.length);
  if (!Number.isFinite(total) || total < 0)
    throw new Error("Paginação inválida.");
  if (!page.results.length) {
    if (offset < total) throw new Error("Reconciliação incompleta.");
    await store.advance(context.sub, offset, 0);
    return { processed: 0, complete: true, nextOffset: 0 };
  }
  for (const item of page.results.slice(0, 1)) {
    const invoice = await client(
      "/authorized_payments/" + encodeURIComponent(String(item.id)),
    );
    await syncInvoice(invoice, store, client, liveMode, context);
    const next = offset + 1 >= total ? 0 : offset + 1;
    await store.advance(context.sub, offset, next);
    return { processed: 1, complete: next === 0, nextOffset: next };
  }
  throw new Error("Resposta inválida de paginação.");
}
export function billingStore(db: ReturnType<typeof serverDb>): BillingStore {
  async function value(result: any) {
    if (result.error) throw result.error;
    return result.data;
  }
  return {
    byProvider: async (id) =>
      value(
        await db
          .from("subscriptions")
          .select("*")
          .eq("provider_id", id)
          .maybeSingle(),
      ),
    byId: async (id) =>
      value(
        await db.from("subscriptions").select("*").eq("id", id).maybeSingle(),
      ),
    state: async (sub, provider) => {
      await value(
        await db.rpc("record_billing_state", {
          subscription_ref: sub.id,
          provider_ref: String(provider.id),
          new_status: provider.status,
          modified_at: provider.last_modified,
        }),
      );
    },
    advance: async (sub, expected, next) => {
      const result = await db
        .from("subscriptions")
        .update({
          invoice_sync_offset: next,
          last_synced_at: new Date().toISOString(),
        })
        .eq("id", sub.id)
        .eq("invoice_sync_offset", expected)
        .select("id")
        .maybeSingle();
      if (result.error) throw result.error;
      if (!result.data)
        throw new Error(
          "Outra sincronização avançou o contrato. Tente novamente.",
        );
    },
    payment: async (sub, payment, invoice) => {
      await value(
        await db.rpc("record_subscription_payment", {
          subscription_ref: sub.id,
          payment_ref: String(payment.id),
          payment_status: payment.status,
          amount: moneyCents(payment.transaction_amount),
          cycle_end: invoice.cycle_end,
          paid_date: payment.date_approved ?? null,
        }),
      );
    },
  };
}

export async function cancelProviderContract(
  providerId: string,
  store: BillingStore,
  client: MpClient = mp,
) {
  const current = await syncProviderState(providerId, store, client);
  if (!["canceled", "cancelled"].includes(current.provider.status)) {
    const path = "/preapproval/" + encodeURIComponent(providerId);
    try {
      // Production API accepts "cancelled"; some documentation uses "canceled".
      await client(path, "PUT", { status: "cancelled" });
    } catch (error) {
      // Retry the alternate spelling only for an explicit invalid-status reply.
      // Never repeat ambiguous network failures or unrelated payment errors.
      if (
        !(error instanceof MercadoPagoError) ||
        !error.invalidCancellationStatus
      )
        throw error;
      await client(path, "PUT", { status: "canceled" });
    }
  }
  const confirmed = await syncProviderState(providerId, store, client);
  if (!["canceled", "cancelled"].includes(confirmed.provider.status))
    throw new Error("Cancelamento ainda não confirmado pelo Mercado Pago.");
  return confirmed;
}
