import { authenticated, body, failure, sameOrigin } from "../../server/db";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const { db, user } = await authenticated(request);
    const data = await body(request);
    const { data: org } = await db
      .from("organizations")
      .select("*")
      .eq("id", data.organizationId)
      .eq("owner_id", user.id)
      .single();
    if (!org) throw new Error("Somente o proprietário pode convidar.");
    const { data: plan } = await db
      .from("plans")
      .select("users_limit")
      .eq("id", org.plan_id)
      .single();
    const { count } = await db
      .from("organization_members")
      .select("*", { count: "exact", head: true })
      .eq("organization_id", org.id);
    if ((count ?? 0) >= plan!.users_limit)
      throw new Error("Limite de usuários atingido.");
    if (
      !Array.isArray(data.permissions) ||
      data.permissions.some(
        (p: string) =>
          ![
            "catalogue",
            "products",
            "orders",
            "stock",
            "settings",
            "reports",
          ].includes(p),
      )
    )
      throw new Error("Permissões inválidas.");
    const { data: shops } = await db
      .from("stores")
      .select("id")
      .eq("organization_id", org.id);
    if (
      !Array.isArray(data.stores) ||
      data.stores.some((id: string) => !shops?.some((s) => s.id === id))
    )
      throw new Error("Loja inválida.");
    // The server does not enumerate existing users or reveal whether an email is registered.
    const { data: invite, error } = await db.auth.admin.inviteUserByEmail(
      data.email,
      { redirectTo: `${process.env.APP_URL}/auth?mode=reset` },
    );
    if (error) throw error;
    const { error: memberError } = await db
      .from("organization_members")
      .insert({
        organization_id: org.id,
        user_id: invite.user.id,
        permissions: data.permissions,
        store_ids: data.stores,
        role: "staff",
      });
    if (memberError) throw memberError;
    return Response.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
