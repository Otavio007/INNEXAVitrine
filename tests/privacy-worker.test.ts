import { test } from "node:test";
import assert from "node:assert/strict";
import { POST } from "../src/app/api/privacy-maintenance+api";
test("worker de retenção: falha em arquivo adia exclusão; retomada remove banco antes da identidade", async (t) => {
  const vars = {
    SUPABASE_URL: "https://fixture.invalid",
    SUPABASE_SERVICE_ROLE_KEY: "secret-fixture",
    ENTITLEMENTS_CRON_SECRET: "s".repeat(32),
    PRIVACY_RETENTION_ENABLED: "true",
    MERCADO_PAGO_ACCESS_TOKEN: "fixture",
  };
  const before = Object.fromEntries(
    Object.keys(vars).map((k) => [k, process.env[k]]),
  );
  Object.assign(process.env, vars);
  const original = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = original;
    for (const [k, v] of Object.entries(before)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });
  const org = "95000000-0000-0000-0000-000000000001",
    user = "95000000-0000-0000-0000-000000000002";
  let failing = true,
    listed = false;
  let calls: string[] = [];
  globalThis.fetch = async (input: any, options: any) => {
    const url = new URL(
      typeof input === "string" ? input : (input.url ?? input.toString()),
    );
    const method = options?.method ?? "GET";
    let result: any = {};
    let status = 200;
    calls.push(method + " " + url.pathname);
    if (url.hostname === "api.mercadopago.com")
      result = { status: "cancelled" };
    else if (url.hostname !== "fixture.invalid")
      throw Error("Rede real proibida");
    else if (url.pathname.includes("/rpc/")) {
      const name = url.pathname.split("/").pop();
      if (name === "consume_request_limit") result = true;
      if (name === "privacy_maintenance") result = 1;
      if (name === "privacy_purge_queue")
        result = [{ user_id: user, database_erased_at: null }];
      if (name === "claim_privacy_purge") result = [org];
    } else if (url.pathname.endsWith("/organizations")) result = [{ id: org }];
    else if (url.pathname.endsWith("/subscriptions"))
      result = [{ provider_id: "fixture-sub", cancel_at_period_end: true }];
    else if (url.pathname.includes("/object/list/")) {
      result = listed ? [] : [{ id: "file", name: "photo.png" }];
      listed = true;
    } else if (url.pathname.includes("/storage/") && method === "DELETE") {
      const body = JSON.parse(options.body);
      assert.equal(body.prefixes[0], org + "/photo.png");
      if (failing) {
        status = 400;
        result = {
          statusCode: "400",
          error: "fixture-storage-failure",
          message: "fixture",
        };
      } else result = [];
    }
    return new Response(JSON.stringify(result), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  };
  const request = () =>
    new Request("https://app.invalid/api/privacy-maintenance", {
      method: "POST",
      headers: { authorization: "Bearer " + "s".repeat(32) },
    });
  let response = await POST(request());
  assert.equal((await response.json()).deferred, 1);
  assert.equal(
    calls.some((c) => c.includes("/rpc/erase_privacy_account")),
    false,
  );
  assert.equal(
    calls.some((c) => c.includes("/admin/users/")),
    false,
  );
  failing = false;
  listed = false;
  calls = [];
  response = await POST(request());
  const body = await response.json();
  assert.equal(body.accountsRemoved, 1, JSON.stringify({ body, calls }));
  assert.equal(body.deferred, 0);
  const erase = calls.findIndex((c) =>
      c.includes("/rpc/erase_privacy_account"),
    ),
    identity = calls.findIndex((c) => c.includes("/admin/users/"));
  assert.ok(erase >= 0 && identity > erase);
  assert.ok(calls.some((c) => c.includes("/rpc/finish_privacy_purge")));
});
