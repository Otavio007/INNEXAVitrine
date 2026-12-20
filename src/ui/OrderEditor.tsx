import { usePanelCopy } from "../lib/panelCopy";
import React, { useState } from "react";
import { Modal, View, ScrollView, Pressable } from "react-native";
import { rpc } from "../lib/supabase";
import { Card, Txt, Row, Field, Button, Notice, useTheme } from "./theme";
type Data = Record<string, any>;
export function OrderEditor({
  order,
  products,
  onClose,
  onSaved,
}: {
  order: Data;
  products: Data[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const tr = usePanelCopy();
  const { c } = useTheme();
  const [lines, setLines] = useState<Data[]>(
    order.order_items.map((i: Data) => ({
      key: i.id,
      productId: i.product_id,
      variantId: i.variant_id,
      quantity: String(i.quantity),
      addonIds: i.order_item_addons.map((a: Data) => a.option_id),
      note: i.note,
    })),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [choosing, setChoosing] = useState(false);
  const [search, setSearch] = useState("");
  const term = search.trim().toLocaleLowerCase();
  const availableProducts = products.filter(
    (product) =>
      product.store_products?.some(
        (entry: Data) => entry.store_id === order.store_id && entry.available,
      ) &&
      [product.name, product.sku].some((value) =>
        value?.toLocaleLowerCase().includes(term),
      ),
  );
  function edit(index: number, key: string, value: unknown) {
    setLines((ls) =>
      ls.map((l, i) => (i === index ? { ...l, [key]: value } : l)),
    );
  }
  async function save() {
    setBusy(true);
    setError("");
    try {
      await rpc("edit_confirmed_order", {
        order_ref: order.id,
        expected_version: order.version,
        lines: lines.map((l) => ({ ...l, quantity: Number(l.quantity) })),
      });
      onSaved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: "#14213Daa",
          padding: 20,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <ScrollView
          style={{
            maxWidth: 760,
            width: "100%",
            maxHeight: "96%",
            backgroundColor: c.surface,
            borderRadius: 20,
          }}
          contentContainerStyle={{ padding: 24, gap: 18 }}
        >
          <Row style={{ justifyContent: "space-between" }}>
            <Txt bold size={23}>
              {tr("Editar")} {order.reference}
            </Txt>
            <Button secondary onPress={onClose}>
              {tr("Fechar")}
            </Button>
          </Row>
          <Notice
            message={tr(
              "O total será recalculado com os preços atuais. O estoque será ajustado apenas pela diferença. A alteração ficará no histórico.",
            )}
          />
          {lines.map((line, index) => {
            const p = products.find((p) => p.id === line.productId);
            return (
              <Card key={line.key}>
                <Row style={{ justifyContent: "space-between" }}>
                  <Txt bold>{p?.name ?? tr("Produto")}</Txt>
                  <Button
                    secondary
                    onPress={() =>
                      setLines(lines.filter((_, i) => i !== index))
                    }
                  >
                    {tr("Remover")}
                  </Button>
                </Row>
                <Field
                  label={tr("Quantidade")}
                  value={line.quantity}
                  onChangeText={(v) => edit(index, "quantity", v)}
                  keyboardType="number-pad"
                />
                {!!p?.product_variants.length && (
                  <Row>
                    {p.product_variants
                      .filter(
                        (v: Data) =>
                          line.variantId === v.id ||
                          p.store_products?.some(
                            (entry: Data) =>
                              entry.store_id === order.store_id &&
                              entry.store_variants?.some(
                                (sv: Data) =>
                                  sv.variant_id === v.id && sv.available,
                              ),
                          ),
                      )
                      .map((v: Data) => (
                        <Button
                          key={v.id}
                          secondary={line.variantId !== v.id}
                          onPress={() => edit(index, "variantId", v.id)}
                        >
                          {v.name}
                        </Button>
                      ))}
                  </Row>
                )}
                {p?.product_addon_groups.map((pg: Data) => {
                  const g = pg.addon_groups;
                  return (
                    <View key={g.id} style={{ gap: 8 }}>
                      <Txt bold>
                        {g.name} ({g.minimum}–{g.maximum})
                      </Txt>
                      <Row>
                        {g.addon_options
                          .filter((a: Data) => a.available)
                          .map((a: Data) => (
                            <Button
                              key={a.id}
                              secondary={!line.addonIds.includes(a.id)}
                              onPress={() =>
                                edit(
                                  index,
                                  "addonIds",
                                  line.addonIds.includes(a.id)
                                    ? line.addonIds.filter(
                                        (id: string) => id !== a.id,
                                      )
                                    : g.maximum === 1
                                      ? [
                                          ...line.addonIds.filter(
                                            (id: string) =>
                                              !g.addon_options.some(
                                                (o: Data) => o.id === id,
                                              ),
                                          ),
                                          a.id,
                                        ]
                                      : [...line.addonIds, a.id],
                                )
                              }
                            >
                              {a.name}
                            </Button>
                          ))}
                      </Row>
                    </View>
                  );
                })}
                <Field
                  label={tr("Observações")}
                  value={line.note}
                  onChangeText={(v) => edit(index, "note", v)}
                />
              </Card>
            );
          })}
          <Button secondary onPress={() => setChoosing(!choosing)}>
            {tr("＋ Adicionar produto")}
          </Button>
          {choosing && (
            <View style={{ gap: 8 }}>
              <Field
                label={tr("Buscar produto por nome ou SKU")}
                value={search}
                onChangeText={setSearch}
              />
              <ScrollView nestedScrollEnabled style={{ maxHeight: 240 }}>
                {availableProducts.map((p) => (
                  <Pressable
                    key={p.id}
                    accessibilityRole="button"
                    accessibilityLabel={tr("Adicionar ") + p.name}
                    style={{
                      paddingVertical: 10,
                      borderBottomWidth: 1,
                      borderColor: c.border,
                    }}
                    onPress={() => {
                      setLines((items) => [
                        ...items,
                        {
                          key: "new-" + p.id + "-" + Date.now(),
                          productId: p.id,
                          quantity: String(p.minimum_quantity),
                          addonIds: [],
                          note: "",
                        },
                      ]);
                      setSearch("");
                      setChoosing(false);
                    }}
                  >
                    <Txt bold>{p.name}</Txt>
                    {!!p.sku && (
                      <Txt size={12} muted>
                        {p.sku}
                      </Txt>
                    )}
                  </Pressable>
                ))}
                {!availableProducts.length && (
                  <Txt muted>{tr("Nenhum produto encontrado.")}</Txt>
                )}
              </ScrollView>
            </View>
          )}
          <Notice message={error} error />
          <Button disabled={busy || !lines.length} onPress={save}>
            {busy ? tr("Salvando…") : tr("Confirmar alteração")}
          </Button>
        </ScrollView>
      </View>
    </Modal>
  );
}
