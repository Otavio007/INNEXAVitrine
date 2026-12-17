import { requestIp } from "../../server/db";
import { serverDb, body, sameOrigin } from "../../server/db";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const ip = requestIp(request);
    if (!ip) return new Response(null, { status: 204 });
    const input = await body(request);
    const db = serverDb();

    const { data: ok } = await db.rpc("consume_request_limit", {
      bucket: `view:${input.storeId}:${ip}`,
      maximum: 40,
      seconds: 600,
    });
    if (ok)
      await db.rpc("record_analytics", {
        shop: input.storeId,
        kind: input.event,
        item: input.productId ?? null,
      });
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 204 });
  }
}
