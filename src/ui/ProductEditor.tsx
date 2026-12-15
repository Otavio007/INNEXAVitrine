import { usePanelCopy } from "../lib/panelCopy";
import { usePlanBlocked } from "./PlanAccess";
import React, { useState, useEffect } from "react";
import { Modal, View, ScrollView, Pressable } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { db, rpc } from "../lib/supabase";
import { Field, Button, Txt, Row, Card, Notice, useTheme } from "./theme";
import { ProductPhoto } from "./ProductPhoto";
type Data = Record<string, any>;
export function ProductEditor({
  organization,
  store,
  product,
  currency = "BRL",
  canAdjustStock,
  onClose,
  onSaved,
}: {
  organization: string;
  store: string;
  product: Data | null;
  currency?: string;
  canAdjustStock: boolean;
  onClose: () => void;
  onSaved: (warning?: string) => void;
}) {
  const tr = usePanelCopy();
  const { c } = useTheme();
  const stockBlocked = usePlanBlocked("stock");
  const variantsBlocked = usePlanBlocked("variants");
  const addonsBlocked = usePlanBlocked("addons");
  const tiersBlocked = usePlanBlocked("quantity_prices");
  const sp = product?.store_products?.find((s: Data) => s.store_id === store);
  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [category, setCategory] = useState(product?.categories?.name ?? "");
  const [sku, setSku] = useState(product?.sku ?? "");
  const [unit, setUnit] = useState(product?.unit ?? "un");
  const [minimum, setMinimum] = useState(
    String(product?.minimum_quantity ?? 1),
  );
  const [lead, setLead] = useState(product?.lead_time ?? "");
  const [price, setPrice] = useState(String((sp?.price_cents ?? 0) / 100));
  const [sale, setSale] = useState(
    sp?.sale_price_cents == null ? "" : String(sp.sale_price_cents / 100),
  );
  const [inquiry, setInquiry] = useState(sp?.inquiry ?? false);
  const [available, setAvailable] = useState(sp?.available ?? true);
  const [published, setPublished] = useState(sp?.published ?? true);
  const [featured, setFeatured] = useState(sp?.featured ?? false);
  const [stockMode, setStockMode] = useState(sp?.stock_mode ?? "untracked");
  const [lowStock, setLowStock] = useState(String(sp?.low_stock ?? 3));
  const [delta, setDelta] = useState("");
  const [stockReason, setStockReason] = useState("");
  const [photos, setPhotos] = useState<
    { uri: string; mimeType?: string; fileName?: string }[]
  >([]);
  const [variants, setVariants] = useState<Data[]>(
    product?.product_variants?.map((v: Data) => ({
      id: v.id,
      name: v.name,
      sku: v.sku,
      stock: sp?.store_variants?.find((sv: Data) => sv.variant_id === v.id)
        ?.stock,
      available:
        sp?.store_variants?.find((sv: Data) => sv.variant_id === v.id)
          ?.available ?? true,
      price:
        sp?.store_variants?.find((sv: Data) => sv.variant_id === v.id)
          ?.price_cents == null
          ? ""
          : String(
              sp.store_variants.find((sv: Data) => sv.variant_id === v.id)
                .price_cents / 100,
            ),
    })) ?? [],
  );
  const [groups, setGroups] = useState<Data[]>(
    product?.product_addon_groups?.map((pg: Data) => ({
      ...pg.addon_groups,
      options: pg.addon_groups.addon_options.map((a: Data) => ({
        id: a.id,
        name: a.name,
        price: String(a.price_cents / 100),
        available: a.available,
      })),
    })) ?? [],
  );
  const [tiers, setTiers] = useState<Data[]>(
    sp?.product_quantity_prices?.map((t: Data) => ({
      minimum: String(t.minimum),
      price: String(t.price_cents / 100),
    })) ?? [],
  );
  const [removedGroups, setRemovedGroups] = useState<string[]>([]);
  const [clearTiers, setClearTiers] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [existingImages, setExistingImages] = useState<Data[]>(
    [...(product?.product_images ?? [])].sort(
      (a: Data, b: Data) => a.position - b.position,
    ),
  );
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [confirmImage, setConfirmImage] = useState("");
  useEffect(() => {
    let mounted = true;
    void (async () => {
      if (!existingImages.length) return;
      const { data, error } = await db()
        .storage.from("catalogue")
        .createSignedUrls(
          existingImages.map((i) => i.path),
          600,
        );
      if (error) {
        if (mounted) setError(error.message);
        return;
      }
      if (mounted)
        setImageUrls(
          Object.fromEntries(
            (data ?? [])
              .filter((i) => i.path && i.signedUrl)
              .map((i) => [i.path!, i.signedUrl!]),
          ),
        );
    })();
    return () => {
      mounted = false;
    };
  }, [existingImages]);
  async function removeImage(id: string) {
    setBusy(true);
    setError("");
    try {
      const { data } = await db().auth.getSession();
      const response = await fetch("/api/image", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${data.session?.access_token}`,
        },
        body: JSON.stringify({ imageId: id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setExistingImages((imgs) => imgs.filter((i) => i.id !== id));
      setConfirmImage("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const cents = (v: string) => {
    const n = Number(v.replace(",", "."));
    if (!Number.isFinite(n) || n < 0) throw new Error(tr("Preço inválido."));
    return Math.round(n * 100);
  };
  async function pick() {
    try {
      const r = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.65,
        allowsMultipleSelection: true,
      });
      if (!r.canceled)
        setPhotos([
          ...photos,
          ...r.assets.map((a) => ({
            uri: a.uri,
            mimeType: a.mimeType,
            fileName: a.fileName ?? undefined,
          })),
        ]);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function save() {
    setBusy(true);
    setError("");
    let written = false;
    let stage = tr("cadastro");
    try {
      const id = await rpc<string>("save_catalogue_product", {
        org: organization,
        shop: store,
        item: product?.id ?? null,
        data: {
          name,
          description,
          category,
          sku,
          unit,
          minimum_quantity: Number(minimum),
          lead_time: lead,
          price_cents: cents(price),
          sale_price_cents: sale ? cents(sale) : null,
          inquiry,
          available,
          published,
          featured,
          stock_mode: stockMode,
          ...(canAdjustStock &&
          stockMode !== "untracked" &&
          lowStock !== String(sp?.low_stock ?? 3)
            ? { low_stock: lowStock.trim() }
            : {}),
          stock_delta:
            stockMode !== "untracked" && !variants.length ? delta : "",
          stock_reason: stockReason,
          variants: variants.map(({ stock, ...variant }) => ({
            ...variant,
            delta: stockMode === "untracked" ? "" : variant.delta,
          })),
          removed_group_ids: removedGroups,
          image_order: existingImages.map((image) => image.id),
          clear_tiers: clearTiers,
          groups: groups.map((g) => ({
            ...g,
            minimum: Number(g.minimum),
            maximum: Number(g.maximum),
            options: g.options.map((a: Data) => ({
              ...a,
              price_cents: cents(a.price),
            })),
          })),
          tiers: tiers.map((t) => ({
            minimum: Number(t.minimum),
            price_cents: cents(t.price),
          })),
        },
      });
      written = true;
      stage = tr("fotos");
      const { data: session } = await db().auth.getSession();
      for (const image of photos) {
        const blob = await (await fetch(image.uri)).blob();
        if (blob.size > 2 * 1024 * 1024)
          throw new Error(tr("Produto salvo. Escolha fotos menores que 2 MB."));
        const form = new FormData();
        form.append("image", blob, image.fileName || "photo.jpg");
        form.append("productId", id);
        form.append("organizationId", organization);
        const response = await fetch("/api/image", {
          method: "POST",
          headers: { Authorization: `Bearer ${session.session?.access_token}` },
          body: form,
        });
        const result = await response.json();
        if (!response.ok)
          throw new Error(`${tr("Produto salvo. ")}${result.error}`);
      }
      onSaved();
    } catch (e) {
      if (written)
        onSaved(
          `${tr("O cadastro foi salvo. A etapa de ")}${stage}${tr(" não foi concluída: ")}${(e as Error).message}${tr(". Abra o produto para conferir antes de tentar novamente.")}`,
        );
      else setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const updateVariant = (index: number, key: string, value: string) =>
    setVariants((v) =>
      v.map((r, i) => (i === index ? { ...r, [key]: value } : r)),
    );
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: "#0F294299",
          alignItems: "center",
          justifyContent: "center",
          padding: 20,
        }}
      >
        <ScrollView
          style={{
            maxWidth: 820,
            width: "100%",
            maxHeight: "96%",
            backgroundColor: c.surface,
            borderRadius: 22,
          }}
          contentContainerStyle={{ padding: 28, gap: 18 }}
        >
          <Row style={{ justifyContent: "space-between" }}>
            <Txt size={27} bold>
              {product ? tr("Editar produto") : tr("Novo produto")}
            </Txt>
            <Button secondary onPress={onClose}>
              {tr("Fechar")}
            </Button>
          </Row>
          <Notice
            message={tr(
              "Nome, descrição, fotos e opções são compartilhados entre as lojas. Preços e estoque pertencem à loja selecionada.",
            )}
          />
          <Field label={tr("Nome")} value={name} onChangeText={setName} />
          <Field
            label={tr("Descrição")}
            value={description}
            onChangeText={setDescription}
            multiline
          />
          <Row>
            <Field
              label={tr("Categoria")}
              value={category}
              onChangeText={setCategory}
            />
            <Field
              label={tr("Código interno (SKU)")}
              value={sku}
              onChangeText={setSku}
            />
          </Row>
          <Row>
            <Field label={tr("Unidade")} value={unit} onChangeText={setUnit} />
            <Field
              label={tr("Quantidade mínima")}
              value={minimum}
              onChangeText={setMinimum}
              keyboardType="number-pad"
            />
          </Row>
          <Field
            label={tr("Prazo de produção, se houver")}
            value={lead}
            onChangeText={setLead}
          />
          <Row>
            <Field
              label={`${tr("Preço (")}${currency})`}
              value={price}
              onChangeText={setPrice}
              keyboardType="decimal-pad"
            />
            <Field
              label={`${tr("Preço promocional (")}${currency}${tr(", opcional)")}`}
              value={sale}
              onChangeText={setSale}
              keyboardType="decimal-pad"
            />
          </Row>
          <Row>
            {[
              [tr("Sob consulta"), inquiry, setInquiry],
              [tr("Disponível"), available, setAvailable],
              [tr("Publicado"), published, setPublished],
              [tr("Destaque"), featured, setFeatured],
            ].map(([label, checked, setter]) => (
              <Button
                key={String(label)}
                secondary={!checked}
                onPress={() =>
                  (setter as React.Dispatch<React.SetStateAction<boolean>>)(
                    !checked,
                  )
                }
              >
                {checked ? "✓ " : ""}
                {String(label)}
              </Button>
            ))}
          </Row>
          <Txt bold>{tr("Fotos")}</Txt>
          <Txt muted>
            {existingImages.length} {tr("fotos cadastradas ·")} {photos.length}{" "}
            {tr("novas")}
          </Txt>
          <Row>
            {existingImages.map((image, index) => (
              <Card key={image.id} style={{ padding: 10 }}>
                <ProductPhoto
                  uri={imageUrls[image.path]}
                  label={name}
                  style={{ width: 110, height: 100, borderRadius: 8 }}
                />
                <Txt size={12}>
                  {index === 0
                    ? tr("Capa do produto")
                    : `${tr("Foto ")}${index + 1}`}
                </Txt>
                <Row>
                  {[-1, 1].map((direction) => (
                    <Button
                      key={direction}
                      secondary
                      disabled={
                        busy ||
                        index + direction < 0 ||
                        index + direction >= existingImages.length
                      }
                      onPress={() =>
                        setExistingImages((images) => {
                          const next = [...images];
                          [next[index], next[index + direction]] = [
                            next[index + direction],
                            next[index],
                          ];
                          return next;
                        })
                      }
                    >
                      {direction < 0 ? tr("← Anterior") : tr("Próxima →")}
                    </Button>
                  ))}
                </Row>
                {confirmImage === image.id ? (
                  <>
                    <Txt size={12} muted>
                      {tr("Remover de todas as lojas?")}
                    </Txt>
                    <Button
                      disabled={busy}
                      onPress={() => removeImage(image.id)}
                    >
                      {tr("Confirmar remoção")}
                    </Button>
                    <Button secondary onPress={() => setConfirmImage("")}>
                      {tr("Manter foto")}
                    </Button>
                  </>
                ) : (
                  <Button secondary onPress={() => setConfirmImage(image.id)}>
                    {tr("Remover foto")}
                  </Button>
                )}
              </Card>
            ))}
          </Row>
          <Row>
            {photos.map((image, index) => (
              <Card key={`${image.uri}-${index}`} style={{ padding: 10 }}>
                <ProductPhoto
                  uri={image.uri}
                  label={name}
                  style={{ width: 110, height: 100, borderRadius: 8 }}
                />
                <Button
                  secondary
                  onPress={() =>
                    setPhotos((imgs) => imgs.filter((_, i) => i !== index))
                  }
                >
                  {tr("Remover seleção")}
                </Button>
              </Card>
            ))}
          </Row>
          <Button secondary onPress={pick}>
            {tr("Selecionar fotos")}
          </Button>
          <Txt size={21} bold>
            {tr("Estoque desta loja")}
          </Txt>
          {stockBlocked ? (
            <Notice message="" error requirement={{ feature: "stock" }} />
          ) : (
            <Row>
              {[
                ["untracked", tr("Sem controle")],
                ["block", tr("Bloquear sem saldo")],
                ["allow_negative", tr("Permitir saldo negativo")],
              ].map(([id, label]) => (
                <Button
                  key={id}
                  secondary={stockMode !== id}
                  onPress={() => setStockMode(id)}
                >
                  {label}
                </Button>
              ))}
            </Row>
          )}
          {stockMode !== "untracked" && canAdjustStock && (
            <Field
              label={
                variants.length
                  ? tr("Limite de estoque baixo para cada variação")
                  : tr("Limite de estoque baixo")
              }
              value={lowStock}
              onChangeText={setLowStock}
              keyboardType="numeric"
            />
          )}
          {stockMode !== "untracked" && !variants.length && (
            <>
              <Txt muted>
                {tr("Saldo atual:")} {sp?.stock ?? 0}
                {tr(". Use um movimento para registrar entrada ou saída.")}
              </Txt>
              {canAdjustStock && (
                <Row>
                  <Field
                    label={tr("Movimento (+ entrada / − saída)")}
                    value={delta}
                    onChangeText={setDelta}
                    keyboardType="numbers-and-punctuation"
                  />
                  <Field
                    label={tr("Motivo")}
                    value={stockReason}
                    onChangeText={setStockReason}
                    maxLength={500}
                  />
                </Row>
              )}
            </>
          )}
          <Txt size={21} bold>
            {tr("Variações")}
          </Txt>
          <Txt muted>
            {tr(
              "Uma linha por combinação final, como “Preta / M”. Estoque e preços das combinações são independentes por loja.",
            )}
          </Txt>
          {variants.map((v, i) => (
            <Card key={v.id || i} style={{ padding: 14 }}>
              <Row>
                <Field
                  label={tr("Combinação")}
                  value={v.name}
                  onChangeText={(s) => updateVariant(i, "name", s)}
                />
                <Field
                  label="SKU"
                  value={v.sku}
                  onChangeText={(s) => updateVariant(i, "sku", s)}
                />
              </Row>
              <Row>
                <Field
                  label={`${tr("Preço específico (")}${currency}${tr(", opcional)")}`}
                  value={v.price ?? ""}
                  onChangeText={(s) => updateVariant(i, "price", s)}
                />
              </Row>
              {stockMode !== "untracked" && (
                <>
                  <Txt muted>
                    {tr("Saldo atual:")}{" "}
                    {v.stock ?? tr("Ainda sem saldo nesta loja")}
                  </Txt>
                  {canAdjustStock && (
                    <Row>
                      <Field
                        label={tr("Movimento (+ entrada / - saída)")}
                        value={v.delta ?? ""}
                        onChangeText={(s) => updateVariant(i, "delta", s)}
                      />
                      <Field
                        label={tr("Motivo")}
                        value={v.stock_reason ?? ""}
                        onChangeText={(s) =>
                          updateVariant(i, "stock_reason", s)
                        }
                        maxLength={500}
                      />
                    </Row>
                  )}
                </>
              )}
              <Button
                secondary={v.available !== false}
                onPress={() =>
                  setVariants((rows) =>
                    rows.map((row, index) =>
                      index === i
                        ? { ...row, available: row.available === false }
                        : row,
                    ),
                  )
                }
              >
                {v.available === false
                  ? tr("Indisponível nesta loja")
                  : tr("Disponível nesta loja")}
              </Button>
            </Card>
          ))}
          {variantsBlocked ? (
            <Notice message="" error requirement={{ feature: "variants" }} />
          ) : (
            <Button
              secondary
              onPress={() =>
                setVariants([
                  ...variants,
                  { name: "", sku: "", price: "", delta: "" },
                ])
              }
            >
              {tr("＋ Adicionar combinação")}
            </Button>
          )}
          <Txt size={21} bold>
            {tr("Adicionais e escolhas")}
          </Txt>
          {groups.map((g, index) => (
            <Card key={g.id || index}>
              <Field
                label={tr("Nome do grupo")}
                value={g.name}
                onChangeText={(v) =>
                  setGroups((gs) =>
                    gs.map((r, i) => (i === index ? { ...r, name: v } : r)),
                  )
                }
              />
              <Row>
                <Field
                  label={tr("Mínimo de escolhas")}
                  value={String(g.minimum)}
                  onChangeText={(v) =>
                    setGroups((gs) =>
                      gs.map((r, i) =>
                        i === index ? { ...r, minimum: v } : r,
                      ),
                    )
                  }
                />
                <Field
                  label={tr("Máximo de escolhas")}
                  value={String(g.maximum)}
                  onChangeText={(v) =>
                    setGroups((gs) =>
                      gs.map((r, i) =>
                        i === index ? { ...r, maximum: v } : r,
                      ),
                    )
                  }
                />
              </Row>
              {g.options.map((a: Data, option: number) => (
                <Row key={a.id || option}>
                  <Field
                    label={tr("Opção")}
                    value={a.name}
                    onChangeText={(v) =>
                      setGroups((gs) =>
                        gs.map((r, i) =>
                          i === index
                            ? {
                                ...r,
                                options: r.options.map((o: Data, j: number) =>
                                  j === option ? { ...o, name: v } : o,
                                ),
                              }
                            : r,
                        ),
                      )
                    }
                  />
                  <Field
                    label={`${tr("Valor adicional (")}${currency})`}
                    value={a.price}
                    onChangeText={(v) =>
                      setGroups((gs) =>
                        gs.map((r, i) =>
                          i === index
                            ? {
                                ...r,
                                options: r.options.map((o: Data, j: number) =>
                                  j === option ? { ...o, price: v } : o,
                                ),
                              }
                            : r,
                        ),
                      )
                    }
                  />
                  <Button
                    secondary={a.available !== false}
                    onPress={() =>
                      setGroups((rows) =>
                        rows.map((row, i) =>
                          i === index
                            ? {
                                ...row,
                                options: row.options.map(
                                  (optionRow: Data, j: number) =>
                                    j === option
                                      ? {
                                          ...optionRow,
                                          available:
                                            optionRow.available === false,
                                        }
                                      : optionRow,
                                ),
                              }
                            : row,
                        ),
                      )
                    }
                  >
                    {a.available === false
                      ? tr("Opção indisponível")
                      : tr("Opção disponível")}
                  </Button>
                </Row>
              ))}
              <Button
                secondary
                onPress={() =>
                  setGroups((gs) =>
                    gs.map((r, i) =>
                      i === index
                        ? {
                            ...r,
                            options: [
                              ...r.options,
                              { name: "", price: "0", available: true },
                            ],
                          }
                        : r,
                    ),
                  )
                }
              >
                {tr("＋ Opção")}
              </Button>
              <Button
                secondary
                onPress={() => {
                  if (g.id) setRemovedGroups((ids) => [...ids, g.id]);
                  setGroups((rows) => rows.filter((_, i) => i !== index));
                }}
              >
                {tr("Retirar grupo deste produto")}
              </Button>
            </Card>
          ))}
          {addonsBlocked ? (
            <Notice message="" error requirement={{ feature: "addons" }} />
          ) : (
            <Button
              secondary
              onPress={() =>
                setGroups([
                  ...groups,
                  { name: "", minimum: 0, maximum: 1, options: [] },
                ])
              }
            >
              {tr("＋ Grupo de adicionais")}
            </Button>
          )}
          <Txt size={21} bold>
            {tr("Preços por quantidade")}
          </Txt>
          {tiers.map((tier, index) => (
            <Row key={index}>
              <Field
                label={tr("A partir de quantas unidades")}
                value={tier.minimum}
                onChangeText={(v) =>
                  setTiers((ts) =>
                    ts.map((r, i) => (i === index ? { ...r, minimum: v } : r)),
                  )
                }
              />
              <Field
                label={`${tr("Preço unitário (")}${currency})`}
                value={tier.price}
                onChangeText={(v) =>
                  setTiers((ts) =>
                    ts.map((r, i) => (i === index ? { ...r, price: v } : r)),
                  )
                }
              />
              <Button
                secondary
                onPress={() => {
                  setTiers((rows) => rows.filter((_, i) => i !== index));
                  setClearTiers(true);
                }}
              >
                {tr("Remover faixa")}
              </Button>
            </Row>
          ))}
          {tiersBlocked ? (
            <Notice
              message=""
              error
              requirement={{ feature: "quantity_prices" }}
            />
          ) : (
            <Button
              secondary
              onPress={() => setTiers([...tiers, { minimum: "10", price: "" }])}
            >
              {tr("＋ Faixa de quantidade")}
            </Button>
          )}
          <Notice message={error} error />
          <Button disabled={busy || !name.trim()} onPress={save}>
            {busy ? tr("Salvando…") : tr("Salvar produto")}
          </Button>
        </ScrollView>
      </View>
    </Modal>
  );
}
