import {
  authenticated,
  userDb,
  body,
  failure,
  sameOrigin,
} from "../../server/db";

export async function PATCH(request: Request) {
  try {
    sameOrigin(request);
    const { db, user } = await authenticated(request);
    const data = await body(request);
    if (typeof data.published !== "boolean")
      throw new Error("Estado da loja inválido.");
    const store = await db
      .from("stores")
      .select("id,organization_id,published,blocked")
      .eq("id", data.storeId)
      .single();
    if (store.error || !store.data) throw new Error("Loja não encontrada.");
    const access = await userDb(request).rpc("can_access", {
      org: store.data.organization_id,
      permission: "settings",
      shop: store.data.id,
    });
    if (access.error || !access.data)
      throw new Error("Sem permissão para alterar esta loja.");
    if (data.published && store.data.blocked)
      throw new Error(
        "Esta loja está bloqueada. Entre em contato com o suporte.",
      );
    const org = await db
      .from("organizations")
      .select("blocked,deactivated_at")
      .eq("id", store.data.organization_id)
      .single();
    if (org.error || !org.data || org.data.blocked || org.data.deactivated_at)
      throw new Error("Empresa indisponível.");
    const result = await db
      .from("stores")
      .update({ published: data.published })
      .eq("id", store.data.id)
      .eq("organization_id", store.data.organization_id);
    if (result.error) throw result.error;
    await db
      .from("audit_logs")
      .insert({
        organization_id: store.data.organization_id,
        actor_id: user.id,
        action: "store_publication",
        entity_id: store.data.id,
        before_data: { published: store.data.published },
        after_data: { published: data.published },
      });
    return Response.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
