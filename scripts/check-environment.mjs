import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
if (existsSync(".env")) process.loadEnvFile(".env");
const names = [
  "EXPO_PUBLIC_SUPABASE_URL",
  "EXPO_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
];
console.table(
  names.map((name) => ({
    variable: name,
    configured: Boolean(process.env[name]?.trim()),
  })),
);
const url = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
if (!url) {
  process.exitCode = 1;
} else {
  const parsed = new URL(url);
  if (parsed.pathname !== "/")
    throw new Error("Use a URL base do projeto, sem /rest/v1/.");
  const publicKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (publicKey?.startsWith("sb_secret_"))
    throw new Error("Uma chave secreta não pode ser usada no navegador.");
  if (publicKey?.startsWith("eyJ")) {
    const payload = JSON.parse(
      Buffer.from(publicKey.split(".")[1], "base64url").toString(),
    );
    if (payload.role !== "anon")
      throw new Error("A chave pública JWT deve ter papel anon.");
  }
  for (const [kind, key] of [
    ["publishable", publicKey],
    ["secret", process.env.SUPABASE_SERVICE_ROLE_KEY],
  ]) {
    if (!key) {
      console.log(`${kind}: aguardando preenchimento.`);
      continue;
    }
    const client = createClient(parsed.origin, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) =>
          fetch(input, { ...init, signal: AbortSignal.timeout(15000) }),
      },
    });
    const result = await client.from("plans").select("id,name").limit(3);
    console.log(
      JSON.stringify({
        keyType: kind,
        status: result.status,
        errorCode: result.error?.code ?? null,
        planCount: result.data?.length ?? 0,
      }),
    );
    if (result.error?.code === "PGRST205")
      console.log("Chave aceita. Falta aplicar as migrações neste projeto.");
    else if (result.error) {
      console.log("Não foi possível confirmar tabelas e permissões.");
      process.exitCode = 1;
    }
  }
}
