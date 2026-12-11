import { assertCataloguePlan } from "./billing-config";
import type { MpClient } from "./billing-sync";
export function checkoutUrl(provider: any) {
  const url = new URL(provider.init_point);
  if (
    url.protocol !== "https:" ||
    ![
      "www.mercadopago.com.br",
      "www.mercadopago.com",
      "www.mercadopago.com.ar",
      "sandbox.mercadopago.com.br",
    ].includes(url.hostname) ||
    url.searchParams.get("preapproval_id") !== String(provider.id)
  )
    throw new Error("Endereço de contratação inválido.");
  return url.href;
}
export function hostedCheckoutPayload(input: {
  id: string;
  email: string;
  name: string;
  price: number;
  sourcePlan: any;
  sourceId: string;
  merchant: string;
  appUrl: string;
}) {
  assertCataloguePlan(
    input.sourcePlan,
    input.sourceId,
    input.price,
    input.merchant,
  );
  const origin = new URL(input.appUrl);
  if (
    origin.protocol !== "https:" ||
    origin.username ||
    origin.password ||
    origin.hostname === "localhost"
  )
    throw new Error(
      "Configure APP_URL com o endereço HTTPS público da plataforma.",
    );
  return {
    reason: "INNEXA Vitrine " + input.name,
    external_reference: input.id,
    payer_email: input.email,
    back_url: origin.origin + "/dashboard",
    auto_recurring: {
      frequency: 1,
      frequency_type: "months",
      transaction_amount: input.price / 100,
      currency_id: "BRL",
    },
    status: "pending",
  };
}
