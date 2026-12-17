import { checkUploadLength } from "../../server/db";
import {
  authenticated,
  serverDb,
  failure,
  sameOrigin,
  body,
  requireOrgAccess,
} from "../../server/db";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    checkUploadLength(request);
    const { db, user } = await authenticated(request);
    const form = (await request.formData()) as unknown as {
      get: (name: string) => unknown;
    };
    const file = form.get("image");
    const productId = String(form.get("productId"));
    const org = String(form.get("organizationId"));
    await requireOrgAccess(request, org, "catalogue");
    if (
      !(file instanceof File) ||
      file.size > 2 * 1024 * 1024 ||
      file.size < 12
    )
      throw new Error("Escolha uma imagem de até 2 MB.");
    const { data: member } = await db
      .from("organization_members")
      .select("*")
      .eq("organization_id", org)
      .eq("user_id", user.id)
      .single();
    if (
      !member ||
      (member.role !== "owner" && !member.permissions.includes("catalogue"))
    )
      return Response.json(
        { error: "Sem permissão de catálogo." },
        { status: 403 },
      );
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
    if (!jpeg && !png && !webp)
      throw new Error("Formato não permitido. Use JPEG, PNG ou WebP.");
    const ext = jpeg ? "jpg" : png ? "png" : "webp";
    const path = `${org}/${productId}/${crypto.randomUUID()}.${ext}`;
    const { data: images } = await db
      .from("product_images")
      .select("position")
      .eq("product_id", productId)
      .order("position", { ascending: false })
      .limit(1);
    const { data: record, error: insertError } = await db
      .from("product_images")
      .insert({
        organization_id: org,
        product_id: productId,
        path,
        bytes: file.size,
        position: (images?.[0]?.position ?? -1) + 1,
      })
      .select("id")
      .single();
    if (insertError) throw insertError;
    const { error } = await db.storage.from("catalogue").upload(path, buffer, {
      contentType: jpeg ? "image/jpeg" : png ? "image/png" : "image/webp",
      upsert: false,
    });
    if (error) {
      await db.from("product_images").delete().eq("id", record.id);
      throw error;
    }
    return Response.json({ path });
  } catch (e) {
    return failure(e);
  }
}
export async function GET(request: Request) {
  try {
    const path = new URL(request.url).searchParams.get("path");
    if (!path) return new Response(null, { status: 404 });
    const db = serverDb();
    const { data: image } = await db
      .from("product_images")
      .select("product_id")
      .eq("path", path)
      .single();
    if (!image) {
      const banner = await db
        .from("store_banners")
        .select("stores(slug)")
        .eq("path", path)
        .maybeSingle();
      const slug = (banner.data?.stores as any)?.slug;
      if (!slug) return new Response(null, { status: 404 });
      const shop = await db.rpc("public_store", { shop_slug: slug });
      if (!shop.data?.banners?.includes(path) && shop.data?.logo !== path)
        return new Response(null, { status: 404 });
      const file = await db.storage.from("catalogue").download(path);
      if (file.error || !file.data) return new Response(null, { status: 404 });
      return new Response(file.data, {
        headers: {
          "Content-Type": file.data.type,
          "Cache-Control": "public, max-age=60",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
    const { data: links } = await db
      .from("store_products")
      .select("stores(slug)")
      .eq("product_id", image.product_id)
      .eq("published", true);
    let allowed = false;
    for (const link of links ?? []) {
      const shop = (link.stores as any)?.slug;
      const { data } = await db.rpc("public_store", { shop_slug: shop });
      if (data?.products?.some((p: any) => p.id === image.product_id)) {
        allowed = true;
        break;
      }
    }
    if (!allowed) return new Response(null, { status: 404 });
    const { data, error } = await db.storage.from("catalogue").download(path);
    if (error) throw error;
    return new Response(data, {
      headers: {
        "Content-Type": data.type,
        "Cache-Control": "public, max-age=60",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
export async function DELETE(request: Request) {
  try {
    sameOrigin(request);
    const { db, user } = await authenticated(request);
    const input = await body(request);
    const { data: image, error } = await db
      .from("product_images")
      .select("id,organization_id,path")
      .eq("id", input.imageId)
      .single();
    if (error || !image) throw new Error("Imagem não encontrada.");
    await requireOrgAccess(request, image.organization_id, "catalogue");
    const { data: member } = await db
      .from("organization_members")
      .select("role,permissions")
      .eq("organization_id", image.organization_id)
      .eq("user_id", user.id)
      .single();
    if (
      !member ||
      (member.role !== "owner" && !member.permissions.includes("catalogue"))
    )
      return Response.json(
        { error: "Sem permissão de catálogo." },
        { status: 403 },
      );
    const removed = await db.storage.from("catalogue").remove([image.path]);
    if (removed.error) throw removed.error;
    const deleted = await db.from("product_images").delete().eq("id", image.id);
    if (deleted.error) throw deleted.error;
    return Response.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
