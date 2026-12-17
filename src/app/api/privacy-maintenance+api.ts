import { cronAuthorized } from "../../../supabase/functions/_cron";
import { serverDb, failure } from "../../server/db";
import { mp } from "../../server/mercadopago";
export async function POST(request: Request) {
  const secret = process.env.ENTITLEMENTS_CRON_SECRET;
  if (!secret || secret.length < 32 || !cronAuthorized(request, secret))
    return Response.json({ error: "Não autorizado." }, { status: 401 });
  if (process.env.PRIVACY_RETENTION_ENABLED !== "true")
    return Response.json({ error: "Retenção não ativada." }, { status: 503 });
  try {
    const db = serverDb();
    const lock = await db.rpc("consume_request_limit", {
      bucket: "privacy-maintenance-job",
      maximum: 1,
      seconds: 300,
    });
    if (lock.error) throw lock.error;
    if (!lock.data) return Response.json({ ok: true, busy: true });
    const maintenance = await db.rpc("privacy_maintenance");
    if (maintenance.error) throw maintenance.error;
    const queue = await db.rpc("privacy_purge_queue");
    if (queue.error) throw queue.error;
    let removed = 0,
      deferred = 0;
    let storageCalls = 0;
    for (const item of queue.data ?? []) {
      try {
        if (!item.database_erased_at) {
          const prepared = await db.rpc("claim_privacy_purge", {
            actor: item.user_id,
          });
          if (prepared.error) throw prepared.error;
        }
        await db.rpc("note_privacy_attempt", {
          actor: item.user_id,
          failed: false,
        });
        const { data: organizations, error } = await db
          .from("organizations")
          .select("id")
          .eq("owner_id", item.user_id);
        if (error) throw error;
        for (const org of organizations ?? []) {
          const subs = await db
            .from("subscriptions")
            .select("provider_id,cancel_at_period_end")
            .eq("organization_id", org.id);
          if (subs.error) throw subs.error;
          for (const sub of subs.data ?? [])
            if (sub.provider_id) {
              const provider = await mp(
                "/preapproval/" + encodeURIComponent(sub.provider_id),
              );
              if (!["cancelled", "canceled"].includes(provider.status))
                throw new Error(
                  "Retenção adiada: verificar recorrência antes de excluir.",
                );
            }
        }
        if (!item.database_erased_at) {
          const claim = await db.rpc("claim_privacy_purge", {
            actor: item.user_id,
          });
          if (claim.error) throw claim.error;
          await db.rpc("note_privacy_attempt", {
            actor: item.user_id,
            failed: false,
          });
          for (const org of claim.data ?? []) {
            // Listing by the organization prefix also finds orphan uploads. Delete physical files via Storage API.
            const removeFolder = async (prefix: string): Promise<void> => {
              for (;;) {
                if (++storageCalls > 40)
                  throw new Error("Continuar arquivos no próximo lote.");
                const listing = await db.storage
                  .from("catalogue")
                  .list(prefix, { limit: 100 });
                if (listing.error) throw listing.error;
                if (!listing.data?.length) break;
                for (const file of listing.data) {
                  if (++storageCalls > 40)
                    throw new Error("Continuar arquivos no próximo lote.");
                  const path = prefix + "/" + file.name;
                  if (!path.startsWith(org + "/"))
                    throw new Error("Prefixo de arquivo inválido.");
                  if (!file.id) await removeFolder(path);
                  else {
                    const deleted = await db.storage
                      .from("catalogue")
                      .remove([path]);
                    if (deleted.error) throw deleted.error;
                  }
                }
                // Empty virtual folders disappear automatically after their children are removed.
              }
            };
            await removeFolder(org);
          }
          const erased = await db.rpc("erase_privacy_account", {
            actor: item.user_id,
          });
          if (erased.error) throw erased.error;
        }
        const identity = await db.auth.admin.deleteUser(item.user_id);
        if (identity.error && identity.error.status !== 404)
          throw identity.error;
        const finished = await db.rpc("finish_privacy_purge", {
          actor: item.user_id,
        });
        if (finished.error) throw finished.error;
        removed++;
      } catch {
        deferred++;
        await db.rpc("note_privacy_attempt", {
          actor: item.user_id,
          failed: true,
        });
      }
    }
    return Response.json(
      {
        ok: true,
        cpfRemoved: maintenance.data,
        accountsRemoved: removed,
        deferred,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return failure(
      new Error(
        "Manutenção de privacidade incompleta. Verifique o agendamento e os registros antes de tentar novamente.",
      ),
      500,
    );
  }
}
