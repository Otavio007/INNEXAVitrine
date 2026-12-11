import { billingCreationEnabled } from "./billing-config";
export class MercadoPagoError extends Error {
  constructor(
    public status: number,
    public invalidCancellationStatus = false,
  ) {
    super(
      `Mercado Pago retornou ${status}. Não foi possível concluir a solicitação; confira a situação da assinatura.`,
    );
  }
}
export async function mp(
  path: string,
  method = "GET",
  payload?: unknown,
  key?: string,
) {
  const verb = method.toUpperCase();
  const cancellation =
    verb === "PUT" &&
    /^\/preapproval\/[A-Za-z0-9_-]+$/.test(path) &&
    payload &&
    typeof payload === "object" &&
    Object.keys(payload).length === 1 &&
    ["cancelled", "canceled"].includes(
      (payload as { status?: string }).status ?? "",
    );
  if (verb !== "GET" && !cancellation && !billingCreationEnabled())
    throw new Error(
      "Cobranças desativadas. Nenhum contrato foi criado ou alterado.",
    );
  const token = process.env.MERCADO_PAGO_ACCESS_TOKEN?.trim();
  if (!token) throw new Error("Mercado Pago ainda não configurado.");
  const response = await fetch(`https://api.mercadopago.com${path}`, {
    method: verb,
    signal: AbortSignal.timeout(8000),
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(key ? { "X-Idempotency-Key": key } : {}),
    },
    ...(payload ? { body: JSON.stringify(payload) } : {}),
  });
  if (!response.ok) {
    const detail = await response.json().catch(() => null);
    throw new MercadoPagoError(
      response.status,
      response.status === 400 &&
        /^Invalid preapproval status param:\s*(cancelled|canceled)$/i.test(
          detail?.message ?? "",
        ),
    );
  }
  return response.json();
}
export async function verifySignature(
  id: string,
  requestId: string,
  signature: string,
  secret: string,
  now = Date.now(),
) {
  const parts = Object.fromEntries(
    signature.split(",").map((s) => s.trim().split("=")),
  );
  const { ts, v1 } = parts;
  if (!ts || !v1 || !/^[a-f0-9]{64}$/.test(v1)) return false;
  const time = Number(ts);
  const millis = time < 1e12 ? time * 1000 : time;
  if (!Number.isFinite(time) || Math.abs(now - millis) > 300000) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signed = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(
      `id:${id.toLowerCase()};request-id:${requestId};ts:${ts};`,
    ),
  );
  const hex = Array.from(new Uint8Array(signed))
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("");
  let difference = 0;
  for (let i = 0; i < hex.length; i++)
    difference |= hex.charCodeAt(i) ^ v1.charCodeAt(i);
  return difference === 0;
}
