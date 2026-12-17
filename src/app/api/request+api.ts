import { requestIp } from "../../server/db";
import { serverDb, body, failure, sameOrigin } from "../../server/db";
import { maskCpf } from "../../domain/dining";
import {
  whatsappLink,
  orderMessage,
  type QuotedLine,
} from "../../domain/commerce";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const ip = requestIp(request);
    if (!ip)
      return Response.json(
        { error: "Origem não identificada." },
        { status: 400 },
      );
    const input = await body(request);
    const db = serverDb();

    const { data: allowed, error: rateError } = await db.rpc(
      "consume_request_limit",
      { bucket: `request:${input.storeId}:${ip}`, maximum: 12, seconds: 600 },
    );
    if (rateError || !allowed)
      return Response.json(
        { error: "Muitas tentativas. Aguarde alguns minutos." },
        { status: 429 },
      );
    const { data, error } = await db.rpc("create_request", {
      shop: input.storeId,
      key: input.key,
      buyer: input.buyer,
      lines: input.lines,
    });
    if (error) throw error;
    const { data: order, error: readError } = await db
      .from("orders")
      .select(
        "*,stores(whatsapp,currency,locale,store_settings!store_settings_id_fkey(whatsapp_message)),order_items(*,order_item_addons(*))",
      )
      .eq("id", data.id)
      .single();
    if (readError) throw readError;
    const lines: QuotedLine[] = order.order_items.map((i: any) => ({
      key: i.id,
      productId: i.product_id,
      quantity: i.quantity,
      addonIds: [],
      note: i.note,
      name: i.name,
      variantName: i.variant_name,
      unitPrice: i.unit_price_cents,
      total:
        i.unit_price_cents === null ? null : i.quantity * i.unit_price_cents,
      addons: i.order_item_addons.map((a: any) => ({
        id: a.option_id,
        name: a.name,
        price: a.price_cents,
        available: true,
      })),
    }));
    const message = orderMessage(
      order.reference,
      lines,
      order.buyer_name,
      order.delivery_fee_cents,
      [
        order.fulfillment === "dine_in"
          ? `Mesa / Table: ${order.table_number} · CPF: ${maskCpf(order.buyer_cpf || "")}`
          : order.fulfillment === "delivery"
            ? `${order.stores.locale === "en" ? "Delivery" : order.stores.locale === "es" ? "Entrega" : "Entrega"}: ${order.address}`
            : order.stores.locale === "en"
              ? "Collection at the business"
              : order.stores.locale === "es"
                ? "Recogida en el local"
                : "Retirada no local",
        order.buyer_phone ? "Tel: +" + order.buyer_phone : "",
        order.payment_preference,
        order.buyer_note,
      ]
        .filter(Boolean)
        .join("\n"),
      order.stores.currency,
      order.stores.locale,
    );
    return Response.json(
      {
        reference: order.reference,
        whatsappUrl: whatsappLink(
          order.stores.whatsapp,
          [order.stores.store_settings?.whatsapp_message, message]
            .filter(Boolean)
            .join("\n\n"),
        ),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
