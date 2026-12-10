import { serverDb, body, failure } from "../../server/db";
import { mp, verifySignature } from "../../server/mercadopago";
import { nextMonth } from "../../domain/billing";
export async function POST(request: Request) {
  if (process.env.BILLING_ENABLED !== "true")
    return Response.json(
      { error: "Cobrança desativada neste ambiente." },
      { status: 503 },
    );
  try {
    const url = new URL(request.url);
    const input = await body(request);
    const id = url.searchParams.get("data.id") ?? String(input.data?.id ?? "");
    const requestId = request.headers.get("x-request-id") ?? "";
    const signature = request.headers.get("x-signature") ?? "";
    const secret = process.env.MERCADO_PAGO_WEBHOOK_SECRET;
    if (
      !secret ||
      !id ||
      !requestId ||
      !(await verifySignature(id, requestId, signature, secret))
    )
      return Response.json({ error: "Assinatura inválida." }, { status: 401 });
    if (input.type !== "subscription_authorized_payment")
      return Response.json({ ok: true, ignored: true });
    const invoice = await mp(`/authorized_payments/${encodeURIComponent(id)}`);
    if (!invoice.preapproval_id || !invoice.payment?.id)
      return Response.json({ ok: true, pending: true });
    const payment = await mp(
      `/v1/payments/${encodeURIComponent(invoice.payment.id)}`,
    );
    const provider = await mp(
      `/preapproval/${encodeURIComponent(invoice.preapproval_id)}`,
    );
    const db = serverDb();
    const { data: sub } = await db
      .from("subscriptions")
      .select("*")
      .eq("provider_id", String(provider.id))
      .single();
    if (!sub || String(provider.external_reference) !== sub.id)
      throw new Error("Assinatura não corresponde ao contrato.");
    if (
      payment.currency_id !== "BRL" ||
      Number(payment.transaction_amount) !== Number(invoice.transaction_amount)
    )
      throw new Error("Valores incompatíveis.");
    const paidUntil = nextMonth(invoice.debit_date);
    const { error } = await db.rpc("record_subscription_payment", {
      subscription_ref: sub.id,
      payment_ref: String(payment.id),
      payment_status: payment.status,
      amount: Math.round(Number(payment.transaction_amount) * 100),
      cycle_end: paidUntil,
      paid_date: payment.date_approved,
    });
    if (error) throw error;
    return Response.json({ ok: true });
  } catch (e) {
    return failure(e, 500);
  }
}
