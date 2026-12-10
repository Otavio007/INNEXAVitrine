import { createClient } from "@supabase/supabase-js";
export function serverDb() {
  const url = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Servidor ainda não configurado.");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
export async function authenticated(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer /i, "");
  if (!token) throw new Error("Login obrigatório.");
  const db = serverDb();
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) throw new Error("Sessão inválida.");
  const profile = await db
    .from("profiles")
    .select("disabled_at")
    .eq("id", data.user.id)
    .maybeSingle();
  if (profile.error)
    throw new Error("Não foi possível verificar o estado da conta.");
  if (profile.data?.disabled_at)
    throw new Error(
      "Conta desativada. Entre em contato para solicitar a recuperação.",
    );
  return { db, user: data.user };
}
export function userDb(request: Request) {
  const url = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Servidor ainda não configurado.");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: { Authorization: request.headers.get("authorization") ?? "" },
    },
  });
}
export async function requireOrgAccess(
  request: Request,
  org: string,
  permission: string,
) {
  const { data, error } = await userDb(request).rpc("can_access", {
    org,
    permission,
    shop: null,
  });
  if (error || !data) throw new Error("Sem acesso a esta organização.");
}
export function sameOrigin(request: Request) {
  const allowed = process.env.APP_URL;
  const origin = request.headers.get("origin");
  if (origin && allowed && origin !== new URL(allowed).origin)
    throw new Error("Origem não autorizada.");
}
export async function body(request: Request) {
  if (Number(request.headers.get("content-length")) > 64000)
    throw new Error("Solicitação muito grande.");
  if (!request.body) throw new Error("Solicitação vazia.");
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let raw = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 64000) {
        await reader.cancel();
        throw new Error("Solicitação muito grande.");
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
  } finally {
    reader.releaseLock();
  }
  return JSON.parse(raw);
}
export function failure(error: unknown, status = 400) {
  console.error(error instanceof Error ? error.message : "Request failed");
  return Response.json(
    { error: error instanceof Error ? error.message : "Falha na operação." },
    { status },
  );
}
