import {
  authenticated,
  userDb,
  sameOrigin,
  body,
  failure,
} from "../../server/db";
export async function PATCH(request: Request) {
  try {
    sameOrigin(request);
    const { db, user } = await authenticated(request);
    const input = await body(request);
    if (typeof input.name !== "string")
      throw new Error("Informe o nome da empresa.");
    const name = input.name.trim();
    if (!name || name.length > 120 || /[\u0000-\u001f\u007f]/.test(name))
      throw new Error("Informe um nome de empresa entre 1 e 120 caracteres.");
    const access = await userDb(request).rpc("can_access", {
      org: input.organizationId,
      permission: "settings",
      shop: null,
    });
    if (access.error || !access.data)
      return Response.json(
        { error: "Sem permissão para alterar esta empresa." },
        { status: 403 },
      );
    const result = await db
      .from("organizations")
      .update({ name })
      .eq("id", input.organizationId)
      .eq("owner_id", user.id)
      .is("deactivated_at", null)
      .select("id,name")
      .maybeSingle();
    if (result.error) throw result.error;
    if (!result.data)
      return Response.json(
        {
          error: "Somente o proprietário ativo pode alterar o nome da empresa.",
        },
        { status: 403 },
      );
    return Response.json(
      { organization: result.data },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return failure(error);
  }
}
