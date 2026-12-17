import { createHash } from "node:crypto";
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
    queue?: Queue;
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

      if (
        ![
          "subscription_preapproval",
          "subscription_authorized_payment",
          "payment",
        ].includes(topic)
      )
        return Response.json({ ok: true, ignored: true });
      const event_key = createHash("sha256")
        .update(JSON.stringify([requestId, id, topic]))
        .digest("hex");
      const job = { event_key, resource_id: id, topic };
      const queue = deps.queue ?? eventQueue(serverDb());
      if (!(await queue.start(job)))
        return Response.json({ ok: true, duplicate: true });
      await runEvent(
        job,
        queue,
        deps.store?.() ?? billingStore(serverDb()),
        deps.client ?? mp,
      );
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

type Job = {
  event_key: string;
  resource_id: string;
  topic: string;
  alert?: boolean;
};
type Queue = {
  start: (job: Job) => Promise<boolean>;
  finish: (event_key: string, outcome: string) => Promise<boolean>;
  alert: (job: Job) => Promise<void>;
};
export function eventQueue(db: ReturnType<typeof serverDb>) {
  async function call(name: string, args: Record<string, unknown> = {}) {
    const { data, error } = await db.rpc("billing_event_" + name, args);
    if (error) throw error;
    return data;
  }
  return {
    start: (job: Job) => call("start", job),
    due: (): Promise<Job[]> => call("due"),
    finish: (event_key: string, outcome: string) =>
      call("finish", { event_key, outcome }),
    async alert(job: Job) {
      const key = process.env.RESEND_API_KEY,
        from = process.env.BILLING_ALERT_FROM;
      if (!key || !from)
        throw Error("Configure o envio dos alertas de assinatura.");
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
          "Idempotency-Key": "billing-" + job.event_key,
        },
        body: JSON.stringify({
          from,
          to: ["otavioribeiroame@gmail.com"],
          subject: "INNEXA Vitrine • Falha na sincronização",
          text:
            "A sincronização falhou após 15 minutos. Confira a assinatura no Mercado Pago. Evento " +
            job.event_key +
            " • " +
            job.topic +
            " • " +
            job.resource_id,
        }),
      });
      if (!response.ok) throw Error("Alerta financeiro pendente.");
    },
  };
}
export async function runEvent(
  job: Job,
  queue: Queue,
  store: ReturnType<typeof billingStore>,
  client: typeof mp,
) {
  const { resource_id: id, topic, event_key } = job;
  async function alert() {
    await queue.alert(job);
    await queue.finish(event_key, "alerted");
  }
  if (job.alert) return alert();
  try {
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
  } catch (e) {
    if (!(e instanceof UnmanagedContract)) {
      if (await queue.finish(event_key, "failed")) await alert();
      throw Error("Sincronização pendente.");
    }
  }
  await queue.finish(event_key, "success");
}
export async function retryBillingEvents(db: ReturnType<typeof serverDb>) {
  const queue = eventQueue(db);
  const results = await Promise.allSettled(
    (await queue.due()).map((job) =>
      runEvent(job, queue, billingStore(db), mp),
    ),
  );
  if (results.some((r) => r.status === "rejected"))
    console.error("Sincronização financeira pendente.");
}
