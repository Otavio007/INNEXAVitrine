import { test } from "node:test";
import assert from "node:assert/strict";
import {
  sameOrigin,
  checkUploadLength,
  requestIp,
  appOrigin,
} from "../src/server/db";
import { GET as billing } from "../src/app/api/billing+api";
import { GET as reconcile } from "../src/app/api/reconcile-billing+api";
import { POST as analytics } from "../src/app/api/analytics+api";
import { POST as order } from "../src/app/api/request+api";
import { cronAuthorized } from "../supabase/functions/_cron";
test("Origem, limites de imagem, remetente e rotinas", async (t) => {
  const old = process.env.APP_URL;
  t.after(() => {
    if (old) process.env.APP_URL = old;
    else delete process.env.APP_URL;
  });
  const origin = "https://example.invalid";
  process.env.APP_URL = origin;
  const req = (h: Record<string, string> = {}) =>
    new Request(origin, { headers: h });
  assert.equal(appOrigin(true), origin);
  sameOrigin(req({ origin }));
  assert.throws(() => sameOrigin(req()));
  assert.throws(() => checkUploadLength(req()));
  checkUploadLength(req({ "content-length": "2200000" }));
  assert.throws(() => checkUploadLength(req({ "content-length": "2200001" })));
  assert.equal(
    requestIp(req({ "x-vercel-forwarded-for": " 192.0.2.1, 192.0.2.2" })),
    "192.0.2.1",
  );
  assert.equal((await order(req({ origin }))).status, 400);
  assert.equal((await analytics(req({ origin }))).status, 204);
  const response = await billing(req());
  assert.deepEqual(Object.keys(await response.json()), ["enabled"]);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(reconcile().status, 405);
  const sample = "x".repeat(32);
  assert.equal(cronAuthorized(req(), sample), false);
  assert.ok(cronAuthorized(req({ authorization: "Bearer " + sample }), sample));
  process.env.APP_URL = "http://localhost:8088";
  assert.throws(() => appOrigin(true));
  delete process.env.APP_URL;
  assert.throws(() => sameOrigin(req({ origin })));
});
