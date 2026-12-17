import { cronAuthorized } from "../_cron.ts";
// Optional scheduler bridge. It delegates provider verification to the application;
// never expire access using only a locally stored due date before checking payments.
Deno.serve(async (request) => {
  const secret = Deno.env.get("ENTITLEMENTS_CRON_SECRET");
  if (
    request.method !== "POST" ||
    !secret ||
    secret.length < 32 ||
    !cronAuthorized(request, secret)
  )
    return new Response("Unauthorized", { status: 401 });
  if (Deno.env.get("BILLING_RECONCILIATION_ENABLED") !== "true")
    return new Response("Reconciliation disabled", { status: 503 });
  const configured = Deno.env.get("APP_URL");
  if (!configured || !configured.startsWith("https://"))
    return new Response("Public HTTPS APP_URL required", { status: 503 });
  try {
    const result = await fetch(new URL("/api/reconcile-billing", configured), {
      method: "POST",
      headers: { authorization: "Bearer " + secret },
      signal: AbortSignal.timeout(25000),
    });
    return new Response(await result.text(), {
      status: result.status,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response("Reconciliation unavailable", { status: 503 });
  }
});
