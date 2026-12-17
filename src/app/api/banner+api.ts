import { checkUploadLength } from "../../server/db";
import {
  authenticated,
  requireOrgAccess,
  sameOrigin,
  body,
  failure,
} from "../../server/db";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    checkUploadLength(request);
    const { db } = await authenticated(request);
    const form = (await request.formData()) as unknown as {
      get: (name: string) => unknown;
    };
    const file = form.get("image");
    const store = String(form.get("storeId"));
    const { data: shop, error } = await db
      .from("stores")
      .select("id,organization_id")
      .eq("id", store)
      .single();
    if (error || !shop) throw new Error("Loja não encontrada.");
    await requireOrgAccess(request, shop.organization_id, "read");
    const { userDb } = await import("../../server/db");
    const access = await userDb(request).rpc("can_access", {
      org: shop.organization_id,
      permission: "settings",
      shop: store,
    });
    if (access.error || !access.data)
      throw new Error("Sem permissão para esta loja.");
    if (
      !(file instanceof File) ||
      file.size > 2 * 1024 * 1024 ||
      file.size < 12
    )
      throw new Error("Escolha uma imagem de até 2 MB.");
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
    if (!jpeg && !png && !webp) throw new Error("Use JPEG, PNG ou WebP.");
    const path = `${shop.organization_id}/banners/${store}/${crypto.randomUUID()}.${jpeg ? "jpg" : png ? "png" : "webp"}`;
    const { data: record, error: insertError } = await db
      .from("store_banners")
      .insert({
        organization_id: shop.organization_id,
        store_id: store,
        path,
        bytes: file.size,
        position: Date.now() % 2000000000,
      })
      .select("id,path")
      .single();
    if (insertError) throw insertError;
    const uploaded = await db.storage.from("catalogue").upload(path, buffer, {
      contentType: jpeg ? "image/jpeg" : png ? "image/png" : "image/webp",
      upsert: false,
    });
    if (uploaded.error) {
      await db.from("store_banners").delete().eq("id", record.id);
      throw uploaded.error;
    }
    return Response.json(record);
  } catch (e) {
    return failure(e);
  }
}
export async function DELETE(request: Request) {
  try {
    sameOrigin(request);
    const { db } = await authenticated(request);
    const input = await body(request);
    const { data: image, error } = await db
      .from("store_banners")
      .select("*")
      .eq("id", input.id)
      .eq("kind", "banner")
      .single();
    if (error || !image) throw new Error("Banner não encontrado.");
    const { userDb } = await import("../../server/db");
    const access = await userDb(request).rpc("can_access", {
      org: image.organization_id,
      permission: "settings",
      shop: image.store_id,
    });
    if (access.error || !access.data)
      throw new Error("Sem permissão para esta loja.");
    const removed = await db.storage.from("catalogue").remove([image.path]);
    if (removed.error) throw removed.error;
    const deleted = await db.from("store_banners").delete().eq("id", image.id);
    if (deleted.error) throw deleted.error;
    return Response.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
