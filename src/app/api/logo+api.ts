import {
  authenticated,
  userDb,
  sameOrigin,
  body,
  failure,
} from "../../server/db";
async function storeAccess(
  request: Request,
  db: ReturnType<typeof userDb>,
  storeId: unknown,
) {
  const result = await db
    .from("stores")
    .select("id,organization_id,logo_url")
    .eq("id", storeId)
    .single();
  if (result.error || !result.data) throw new Error("Loja não encontrada.");
  const access = await userDb(request).rpc("can_access", {
    org: result.data.organization_id,
    permission: "settings",
    shop: result.data.id,
  });
  if (access.error || !access.data)
    throw new Error("Sem permissão para esta loja.");
  return result.data;
}
async function clean(
  db: ReturnType<typeof userDb>,
  path: string,
  store: string,
) {
  const record = await db
    .from("store_banners")
    .select("id")
    .eq("store_id", store)
    .eq("kind", "logo")
    .eq("path", path)
    .maybeSingle();
  if (record.error) throw record.error;
  if (!record.data) return;
  const removed = await db.storage.from("catalogue").remove([path]);
  if (removed.error) throw removed.error;
  const deleted = await db
    .from("store_banners")
    .delete()
    .eq("id", record.data.id);
  if (deleted.error) throw deleted.error;
}
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const { db } = await authenticated(request);
    if (Number(request.headers.get("content-length")) > 2200000)
      throw new Error("Escolha uma logo de até 2 MB.");
    const form = (await request.formData()) as unknown as {
      get: (name: string) => unknown;
    };
    const shop = await storeAccess(request, db, form.get("storeId"));
    const file = form.get("image");
    if (
      !(file instanceof File) ||
      file.size < 12 ||
      file.size > 2 * 1024 * 1024
    )
      throw new Error("Escolha uma logo de até 2 MB.");
    const buffer = new Uint8Array(await file.arrayBuffer());
    const jpeg = buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255;
    const png =
      buffer[0] === 137 &&
      buffer[1] === 80 &&
      buffer[2] === 78 &&
      buffer[3] === 71;
    const webp =
      String.fromCharCode(...buffer.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...buffer.slice(8, 12)) === "WEBP";
    if (!jpeg && !png && !webp) throw new Error("Use PNG, JPEG ou WebP.");
    const path = `${shop.organization_id}/logos/${shop.id}/${crypto.randomUUID()}.${png ? "png" : jpeg ? "jpg" : "webp"}`;
    const record = await db
      .from("store_banners")
      .insert({
        organization_id: shop.organization_id,
        store_id: shop.id,
        kind: "logo",
        path,
        bytes: file.size,
      })
      .select("id")
      .single();
    if (record.error) throw record.error;
    const upload = await db.storage
      .from("catalogue")
      .upload(path, buffer, {
        contentType: png ? "image/png" : jpeg ? "image/jpeg" : "image/webp",
        upsert: false,
      });
    if (upload.error) {
      await db.from("store_banners").delete().eq("id", record.data.id);
      throw upload.error;
    }
    let update = db.from("stores").update({ logo_url: path }).eq("id", shop.id);
    update = shop.logo_url
      ? update.eq("logo_url", shop.logo_url)
      : update.is("logo_url", null);
    const saved = await update.select("id").maybeSingle();
    if (saved.error || !saved.data) {
      await clean(db, path, shop.id);
      throw new Error(
        "A logo foi alterada em outra sessão. Reabra a loja e tente novamente.",
      );
    }
    let warning = "";
    if (shop.logo_url)
      try {
        await clean(db, shop.logo_url, shop.id);
      } catch {
        warning =
          "Logo salva. A limpeza do arquivo anterior precisa ser revisada.";
      }
    return Response.json({ path, warning });
  } catch (e) {
    return failure(e);
  }
}
export async function DELETE(request: Request) {
  try {
    sameOrigin(request);
    const { db } = await authenticated(request);
    const input = await body(request);
    const shop = await storeAccess(request, db, input.storeId);
    if (!shop.logo_url) return Response.json({ ok: true });
    const saved = await db
      .from("stores")
      .update({ logo_url: null })
      .eq("id", shop.id)
      .eq("logo_url", shop.logo_url)
      .select("id")
      .maybeSingle();
    if (saved.error || !saved.data)
      throw new Error("A logo mudou. Reabra a loja antes de remover.");
    let warning = "";
    try {
      await clean(db, shop.logo_url, shop.id);
    } catch {
      warning =
        "Logo removida da vitrine. A limpeza do arquivo precisa ser revisada.";
    }
    return Response.json({ ok: true, warning });
  } catch (e) {
    return failure(e);
  }
}
