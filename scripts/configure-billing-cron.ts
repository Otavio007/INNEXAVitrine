import { serverDb } from "../src/server/db";
process.loadEnvFile(".env");
async function main() {
  const base = "https://innexavitrine.vercel.app";
  const secret = process.env.ENTITLEMENTS_CRON_SECRET;
  if (!secret || secret.length < 32) throw new Error("Segredo local inválido.");
  const check = await fetch(base + "/api/billing", {
    signal: AbortSignal.timeout(15000),
  });
  const config = await check.json();
  if (!check.ok || !config.enabled)
    throw new Error("Contratação ainda desativada no site.");
  const response = await fetch(base + "/api/reconcile-billing", {
    method: "POST",
    headers: { Authorization: "Bearer " + secret },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok)
    throw new Error("Sincronização recusou a configuração local.");
  const db = serverDb();
  if (process.argv.includes("--apply")) {
    const result = await db.rpc("configure_billing_cron", {
      job_secret: secret,
    });
    if (result.error)
      throw new Error(
        "Execute primeiro supabase/operations/billing_cron.sql no SQL Editor e tente novamente.",
      );
  }
  const status = await db.rpc("billing_cron_status");
  if (status.error)
    throw new Error("Instalador SQL do agendamento ainda não aplicado.");
  console.log(JSON.stringify(status.data));
  if (
    !status.data.configured ||
    !status.data.secretConfigured ||
    status.data.legacyJobs > 0
  )
    process.exitCode = 1;
}
main().catch((error) => {
  console.error(
    error instanceof Error
      ? error.message
      : "Falha na configuração do agendamento.",
  );
  process.exitCode = 1;
});
