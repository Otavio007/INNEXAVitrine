import { appOrigin } from "../../server/db";
import { authenticated, body, failure, sameOrigin } from "../../server/db";
export async function GET(request: Request) {
  try {
    const { db, user } = await authenticated(request);
    const orgId = new URL(request.url).searchParams.get("organizationId");
    const org = await db
      .from("organizations")
      .select("id")
      .eq("id", orgId)
      .eq("owner_id", user.id)
      .is("deactivated_at", null)
      .single();
    if (org.error || !org.data)
      throw new Error(
        "Somente o proprietário pode consultar os emails da equipe.",
      );
    const result = await db
      .from("organization_members")
      .select("*")
      .eq("organization_id", org.data.id)
      .order("created_at");
    if (result.error) throw result.error;
    const members = await Promise.all(
      result.data.map(async (member) => {
        const account = await db.auth.admin.getUserById(member.user_id);
        if (account.error)
          throw new Error("Não foi possível consultar os emails da equipe.");
        return { ...member, email: account.data.user?.email ?? null };
      }),
    );
    return Response.json(
      { members },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const redirectTo = appOrigin(true) + "/auth?mode=reset";
    const { db, user } = await authenticated(request);
    const data = await body(request);
    const { data: org } = await db
      .from("organizations")
      .select("*")
      .eq("id", data.organizationId)
      .eq("owner_id", user.id)
      .is("deactivated_at", null)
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
      .eq("organization_id", org.id)
      .eq("active", true);
    if ((count ?? 0) >= plan!.users_limit)
      throw new Error("Limite de usuários atingido.");
    if (
      !Array.isArray(data.permissions) ||
      data.permissions.some(
        (p: string) =>
          ![
            "customers",
            "customers_edit",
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

    let invitedId: string;
    try {
      const { data: invite, error } = await db.auth.admin.inviteUserByEmail(
        data.email,
        { redirectTo },
      );
      if (error || !invite?.user) throw new Error();
      invitedId = invite.user.id;
    } catch {
      return Response.json(
        { error: "Não foi possível enviar o convite." },
        { status: 400 },
      );
    }
    const { error: memberError } = await db
      .from("organization_members")
      .insert({
        organization_id: org.id,
        user_id: invitedId,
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
