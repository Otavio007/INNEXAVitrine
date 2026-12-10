import {
  authenticated,
  failure,
  sameOrigin,
  body,
  userDb,
} from "../../server/db";
import { mp } from "../../server/mercadopago";
export async function DELETE(request: Request) {
  try {
    sameOrigin(request);
    const { db, user } = await authenticated(request);
    const { data: owned, error: orgError } = await db
      .from("organizations")
      .select("id")
      .eq("owner_id", user.id);
    if (orgError) throw orgError;
    if (owned?.length) {
      const { data: subscriptions, error } = await db
        .from("subscriptions")
        .select("id,provider_id,cancel_at_period_end")
        .in(
          "organization_id",
          owned.map((o) => o.id),
        );
      if (error) throw error;
      for (const sub of subscriptions ?? []) {
        if (sub.provider_id && !sub.cancel_at_period_end) {
          const provider = await mp(
            `/preapproval/${encodeURIComponent(sub.provider_id)}`,
          );
          if (provider.status !== "cancelled")
            await mp(
              `/preapproval/${encodeURIComponent(sub.provider_id)}`,
              "PUT",
              { status: "cancelled" },
            );
        }
        const changed = await db
          .from("subscriptions")
          .update({ cancel_at_period_end: true, status: "cancelled" })
          .eq("id", sub.id);
        if (changed.error) throw changed.error;
      }
    }
    const disabled = await db.rpc("deactivate_account", { actor: user.id });
    if (disabled.error) throw disabled.error;
    const ban = await db.auth.admin.updateUserById(user.id, {
      ban_duration: "876000h",
    });
    if (ban.error)
      await db
        .from("audit_logs")
        .insert({
          actor_id: user.id,
          action: "auth_ban_pending",
          after_data: { code: ban.error.code ?? ban.error.status },
        });
    return Response.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const { db } = await authenticated(request);
    const access = await userDb(request).rpc("is_platform_admin");
    if (access.error || !access.data)
      return Response.json(
        { error: "Somente o administrador da plataforma." },
        { status: 403 },
      );
    const input = await body(request);
    if (input.action !== "reactivate" || typeof input.userId !== "string")
      throw new Error("Operação inválida.");
    const restored = await db.auth.admin.updateUserById(input.userId, {
      ban_duration: "none",
    });
    if (restored.error) throw restored.error;
    const enabled = await db.rpc("reactivate_account", { actor: input.userId });
    if (enabled.error) throw enabled.error;
    return Response.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
