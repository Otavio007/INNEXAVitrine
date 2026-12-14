import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { rpc } from "../lib/supabase";
import { Button, Card, Field, Notice, Row, Txt } from "./theme";
import { StockQuantityInput, TableIcon, TableRow } from "./CompactTable";

type Variant = {
  id: string;
  name: string;
  sku: string;
  linked: boolean;
  stock: number | null;
};
type Product = {
  id: string;
  name: string;
  sku: string;
  stock: number | null;
  stock_mode: string;
  low_stock: number;
  variants: Variant[];
};
type InventoryData = {
  can_view: boolean;
  can_adjust: boolean;
  can_report: boolean;
  products: Product[];
};
type Target = { product: Product; variant?: Variant };
type Movement = {
  id: string;
  created_at: string;
  delta: number;
  reason: string;
  balance_before: number | null;
  balance_after: number | null;
  actor: string | null;
  order_reference: string | null;
  variant_name: string | null;
};
type Sale = {
  product_id: string;
  name: string;
  units: number;
  variants: { id: string; name: string; units: number }[];
};

const reasonLabels: Record<string, string> = {
  order_confirmed: "Confirmação de pedido",
  order_edit: "Edição de pedido",
  cancel_restore: "Devolução no cancelamento",
  variant_adjustment: "Ajuste de variação no cadastro",
};

function balanceLabel(item: Product, stock: number | null) {
  if (item.stock_mode === "untracked") return "Sem controle";
  if (stock === null) return "Variação não vinculada nesta loja";
  if (stock <= 0) return stock + " un. · Esgotado";
  if (stock <= item.low_stock) return stock + " un. · Estoque baixo";
  return stock + " un.";
}

function Adjustment({
  target,
  close,
  refresh,
}: {
  target: Target;
  close: () => void;
  refresh: () => void;
}) {
  const [delta, setDelta] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const quantity = Number(delta);
  const valid =
    /^[+-]?\d+$/.test(delta.trim()) &&
    Number.isInteger(quantity) &&
    quantity !== 0 &&
    quantity >= -2147483648 &&
    quantity <= 2147483647 &&
    reason.trim().length >= 3;

  async function save() {
    if (busy || !valid) return;
    setBusy(true);
    setError("");
    try {
      await rpc("adjust_stock", {
        shop_product: target.product.id,
        variant: target.variant?.id ?? null,
        delta: quantity,
        reason_text: reason.trim(),
      });
      close();
      refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: 8 }}>
      <Row>
        <Field
          label="Quantidade (+ entrada / − saída)"
          value={delta}
          onChangeText={setDelta}
          keyboardType="numbers-and-punctuation"
          editable={!busy}
        />
        <Field
          label="Motivo"
          value={reason}
          onChangeText={setReason}
          maxLength={500}
          editable={!busy}
        />
      </Row>
      <Notice message={error} error />
      <Row>
        <Button disabled={!valid || busy} onPress={save}>
          {busy ? "Salvando…" : "Salvar ajuste"}
        </Button>
        <Button secondary disabled={busy} onPress={close}>
          Voltar
        </Button>
      </Row>
    </View>
  );
}

function History({ target, close }: { target: Target; close: () => void }) {
  const [manual, setManual] = useState(false);
  const [items, setItems] = useState<Movement[]>([]);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  async function load(onlyManual: boolean, cursor?: Movement) {
    setBusy(true);
    setError("");
    try {
      const rows = await rpc<Movement[]>("inventory_history", {
        shop_product: target.product.id,
        selected_variant: target.variant?.id ?? null,
        manual_only: onlyManual,
        before_time: cursor?.created_at ?? null,
        before_id: cursor?.id ?? null,
      });
      setItems((old) => [...(cursor ? old : []), ...rows.slice(0, 30)]);
      setMore(rows.length > 30);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load(false);
  }, []);

  function changeFilter(value: boolean) {
    setManual(value);
    setItems([]);
    setMore(false);
    void load(value);
  }

  return (
    <View style={{ gap: 10 }}>
      <Row>
        <Button
          secondary={manual}
          disabled={busy}
          onPress={() => changeFilter(false)}
        >
          Todos
        </Button>
        <Button
          secondary={!manual}
          disabled={busy}
          onPress={() => changeFilter(true)}
        >
          Só ajustes manuais
        </Button>
        <Button secondary onPress={close}>
          Fechar histórico
        </Button>
      </Row>
      <Notice message={error} error />
      {items.map((item) => (
        <View key={item.id} style={{ gap: 3 }}>
          <Txt bold>
            {item.delta > 0 ? "+" : ""}
            {item.delta} un. · {reasonLabels[item.reason] ?? item.reason}
          </Txt>
          <Txt muted size={12}>
            {new Date(item.created_at).toLocaleString("pt-BR")} ·{" "}
            {item.actor ?? "Responsável indisponível"}
            {item.variant_name ? " · " + item.variant_name : ""}
            {item.order_reference ? " · Pedido " + item.order_reference : ""}
          </Txt>
          {item.balance_before !== null && item.balance_after !== null ? (
            <Txt size={12}>
              Saldo de {item.balance_before} para {item.balance_after} un.
            </Txt>
          ) : (
            <Txt muted size={12}>
              Registro sem saldos anterior e posterior.
            </Txt>
          )}
        </View>
      ))}
      {busy && <Txt muted>Carregando histórico…</Txt>}
      {!busy && !error && !items.length && (
        <Txt muted>Nenhum movimento encontrado.</Txt>
      )}
      {more && (
        <Button
          secondary
          disabled={busy}
          onPress={() => load(manual, items.at(-1))}
        >
          Ver mais
        </Button>
      )}
      {error && !more && (
        <Button secondary onPress={() => load(manual)}>
          Tentar novamente
        </Button>
      )}
    </View>
  );
}

export function Sales({ store, refresh }: { store: string; refresh: number }) {
  const [days, setDays] = useState(30);
  const [sales, setSales] = useState<Sale[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const end = new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - days + 1);
    start.setHours(0, 0, 0, 0);
    setError("");
    setSales([]);
    setBusy(true);
    rpc<Sale[]>("store_inventory_sales", {
      shop: store,
      period_start: start.toISOString(),
      period_end: end.toISOString(),
    })
      .then((rows) => {
        if (active) setSales(rows);
      })
      .catch((err: Error) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [store, days, refresh]);

  return (
    <Card>
      <Txt bold size={19}>
        Mais vendidos
      </Txt>
      <Txt muted>
        Até 20 produtos por unidades vendidas, pela data de confirmação.
      </Txt>
      <Row>
        {[7, 30, 90].map((value) => (
          <Button
            key={value}
            secondary={value !== days}
            onPress={() => setDays(value)}
          >
            {value} dias
          </Button>
        ))}
      </Row>
      <Notice message={error} error />
      {busy && <Txt muted>Carregando vendas…</Txt>}
      {!busy && !error && !sales.length && (
        <Txt muted>Nenhuma venda no período.</Txt>
      )}
      {sales.map((item) => (
        <Row key={item.product_id} style={{ justifyContent: "space-between" }}>
          <View style={{ flex: 1, gap: 3 }}>
            <Txt>{item.name}</Txt>
            {item.variants.map((variant) => (
              <Txt muted size={12} key={variant.id}>
                {variant.name} · {variant.units} un.
              </Txt>
            ))}
          </View>
          <Txt bold>{item.units} un.</Txt>
        </Row>
      ))}
    </Card>
  );
}

type StockRow = {
  key: string;
  product: string;
  variant: string | null;
  label: string;
  productName: string;
  stock: number;
};

function BulkStock({
  store,
  products,
  onClose,
  onSaved,
}: {
  store: string;
  products: Product[];
  onClose: () => void;
  onSaved: (count: number) => void;
}) {
  const [changes, setChanges] = useState<Record<string, string>>({});
  const [reason, setReason] = useState("");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const rows = products.flatMap<StockRow>((p) => {
    if (p.stock_mode === "untracked") return [];
    return p.variants.length
      ? p.variants.flatMap((v) =>
          v.linked && v.stock !== null
            ? [
                {
                  key: p.id + ":" + v.id,
                  product: p.id,
                  variant: v.id,
                  label: v.name,
                  productName: p.name,
                  stock: v.stock,
                },
              ]
            : [],
        )
      : p.stock !== null
        ? [
            {
              key: p.id,
              product: p.id,
              variant: null,
              label: p.name,
              productName: p.name,
              stock: p.stock,
            },
          ]
        : [];
  });
  const edited = rows.filter(
    (row) =>
      changes[row.key] !== undefined && changes[row.key] !== String(row.stock),
  );
  const term = search.trim().toLocaleLowerCase();

  async function save() {
    if (busy || !edited.length) return;
    if (
      edited.some((row) => {
        const value = changes[row.key];
        return (
          !/^-?[0-9]+$/.test(value) ||
          Number(value) < -2147483648 ||
          Number(value) > 2147483647
        );
      })
    ) {
      setError(
        "Informe uma quantidade inteira válida para cada saldo alterado.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      const count = await rpc<number>("adjust_inventory_batch", {
        shop: store,
        reason_text: reason.trim(),
        changes: edited.map((row) => ({
          product: row.product,
          variant: row.variant,
          expected: row.stock,
          quantity: Number(changes[row.key]),
        })),
      });
      onSaved(count);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: 10 }}>
      <Txt muted>
        Informe o saldo final de cada item. O motivo será registrado no
        histórico de todos os ajustes.
      </Txt>
      <Field
        label="Buscar item ou variação"
        value={search}
        onChangeText={setSearch}
      />
      <View>
        <TableRow heading>
          <Txt bold size={12} style={{ flex: 1 }}>
            Produto / variação
          </Txt>
          <Txt bold size={12} style={{ width: 45, textAlign: "right" }}>
            Atual
          </Txt>
          <Txt bold size={12} style={{ width: 72, textAlign: "right" }}>
            Novo saldo
          </Txt>
        </TableRow>
        {rows
          .filter((row) =>
            (row.productName + " " + row.label)
              .toLocaleLowerCase()
              .includes(term),
          )
          .map((row, index, visibleRows) => (
            <React.Fragment key={row.key}>
              {row.variant &&
                visibleRows[index - 1]?.product !== row.product && (
                  <TableRow heading>
                    <Txt bold size={13}>
                      {row.productName}
                    </Txt>
                  </TableRow>
                )}
              <TableRow style={row.variant ? { paddingLeft: 20 } : undefined}>
                <Txt size={13} style={{ flex: 1, minWidth: 0 }}>
                  {row.label}
                </Txt>
                <Txt muted size={12} style={{ width: 45, textAlign: "right" }}>
                  {row.stock}
                </Txt>
                <StockQuantityInput
                  accessibilityLabel={
                    "Novo saldo de " +
                    row.productName +
                    (row.variant ? " · " + row.label : "")
                  }
                  value={changes[row.key] ?? String(row.stock)}
                  editable={!busy}
                  onChangeText={(value) => {
                    if (/^-?[0-9]*$/.test(value))
                      setChanges((old) => ({ ...old, [row.key]: value }));
                  }}
                />
              </TableRow>
            </React.Fragment>
          ))}
      </View>
      {!rows.some((row) =>
        (row.productName + " " + row.label).toLocaleLowerCase().includes(term),
      ) && <Txt muted>Nenhum item de estoque encontrado.</Txt>}
      <Field
        label="Motivo dos ajustes"
        value={reason}
        onChangeText={setReason}
        maxLength={500}
        editable={!busy}
      />
      <Notice message={error} error />
      <Row>
        <Button
          disabled={busy || !edited.length || reason.trim().length < 3}
          onPress={save}
        >
          {busy ? "Salvando…" : "Salvar saldos (" + edited.length + ")"}
        </Button>
        <Button secondary disabled={busy} onPress={onClose}>
          Cancelar edição
        </Button>
      </Row>
    </View>
  );
}

export function InventoryPanel({
  store,
  canAccessReports,
  canAccessStock,
  onAdjusted,
}: {
  store: string;
  canAccessReports: boolean;
  canAccessStock: boolean;
  onAdjusted: () => void;
}) {
  const [summary, setSummary] = useState<InventoryData | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [onlyLow, setOnlyLow] = useState(false);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [action, setAction] = useState<{
    type: "adjust" | "history";
    target: Target;
  } | null>(null);
  const [status, setStatus] = useState("");
  const [bulk, setBulk] = useState(false);

  useEffect(() => {
    let active = true;
    setBusy(true);
    setError("");
    rpc<InventoryData>("store_inventory", { shop: store })
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch((err: Error) => {
        if (active) {
          setSummary(null);
          setError(err.message);
        }
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [store, refresh]);

  function renderStockRow(product: Product, variant?: Variant) {
    const target = { product, variant };
    const expandedProduct = expanded.includes(product.id);
    const group = !variant && product.variants.length > 0;
    const canAdjust =
      product.stock_mode !== "untracked" && (variant ? variant.linked : !group);
    const isActive =
      action?.target.product.id === product.id &&
      action.target.variant?.id === variant?.id;
    const lowVariants = product.variants.filter(
      (item) => item.stock !== null && item.stock <= product.low_stock,
    ).length;
    const title = variant?.name ?? product.name;
    const accessibleTitle = variant
      ? product.name + " · " + variant.name
      : product.name;
    const balance =
      group && product.stock_mode !== "untracked"
        ? product.variants.length +
          (product.variants.length === 1 ? " variação" : " variações")
        : balanceLabel(product, variant ? variant.stock : product.stock);

    function toggleAction(type: "adjust" | "history") {
      setStatus("");
      setAction(isActive && action?.type === type ? null : { type, target });
    }

    return (
      <React.Fragment key={variant?.id ?? product.id}>
        <TableRow style={variant ? { paddingLeft: 35 } : undefined}>
          <View
            style={{
              flex: 1,
              minWidth: 0,
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
            }}
          >
            {group ? (
              <TableIcon
                icon={expandedProduct ? "collapse" : "expand"}
                label={
                  (expandedProduct ? "Recolher " : "Expandir ") + product.name
                }
                expanded={expandedProduct}
                onPress={() =>
                  setExpanded((old) =>
                    expandedProduct
                      ? old.filter((id) => id !== product.id)
                      : [...old, product.id],
                  )
                }
              />
            ) : !variant ? (
              <View style={{ width: 34 }} />
            ) : null}
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt size={13} bold={!variant}>
                {title}
              </Txt>
              {!!(variant?.sku ?? product.sku) && (
                <Txt muted size={11}>
                  {variant?.sku ?? product.sku}
                </Txt>
              )}
            </View>
          </View>
          <View style={{ width: 87 }}>
            <Txt size={12}>{balance}</Txt>
            {group && product.stock_mode !== "untracked" && lowVariants > 0 && (
              <Txt size={11} muted>
                {lowVariants} em alerta
              </Txt>
            )}
          </View>
          {summary?.can_adjust && (
            <View
              style={{
                width: 68,
                flexDirection: "row",
                justifyContent: "flex-end",
              }}
            >
              {canAdjust && (
                <TableIcon
                  icon="edit"
                  label={"Ajustar estoque de " + accessibleTitle}
                  disabled={busy}
                  onPress={() => toggleAction("adjust")}
                />
              )}
              <TableIcon
                icon="history"
                label={"Histórico de " + accessibleTitle}
                onPress={() => toggleAction("history")}
              />
            </View>
          )}
        </TableRow>
        {isActive && (
          <View style={{ paddingVertical: 8, paddingHorizontal: 9 }}>
            {action?.type === "adjust" && (
              <Adjustment
                target={target}
                close={() => setAction(null)}
                refresh={() => {
                  setStatus("Ajuste registrado.");
                  setRefresh((value) => value + 1);
                  onAdjusted();
                }}
              />
            )}
            {action?.type === "history" && (
              <History
                key={variant?.id ?? product.id}
                target={target}
                close={() => setAction(null)}
              />
            )}
          </View>
        )}
      </React.Fragment>
    );
  }

  if (!summary)
    return (
      <View style={{ gap: 8 }}>
        <Notice message={error} error />
        {busy && <Txt muted>Carregando inventário…</Txt>}
        {error && (
          <Button secondary onPress={() => setRefresh((value) => value + 1)}>
            Tentar novamente
          </Button>
        )}
      </View>
    );
  if (!canAccessStock && !canAccessReports)
    return (
      <Notice
        message="Você não tem permissão para consultar o inventário desta loja."
        error
      />
    );

  const term = search.trim().toLocaleLowerCase();
  const low = (stock: number | null, threshold: number) =>
    stock !== null && stock <= threshold;
  const lowCount = (p: Product) =>
    p.variants.filter((v) => low(v.stock, p.low_stock)).length;
  const products = summary.products.filter(
    (p) =>
      (!onlyLow ||
        (p.variants.length ? lowCount(p) > 0 : low(p.stock, p.low_stock))) &&
      [p.name, p.sku, ...p.variants.flatMap((v) => [v.name, v.sku])].some(
        (value) => value?.toLocaleLowerCase().includes(term),
      ),
  );

  return (
    <>
      {canAccessStock && !summary.can_view && (
        <Notice message="" error requirement={{ feature: "stock" }} />
      )}
      {summary.can_view && (
        <Card>
          <Row
            style={{ justifyContent: "space-between", alignItems: "center" }}
          >
            <Txt bold size={19}>
              Estoque da loja
            </Txt>
            <Row style={{ gap: 6 }}>
              {!bulk && summary.can_adjust && (
                <Button
                  secondary
                  disabled={busy}
                  onPress={() => {
                    setAction(null);
                    setBulk(true);
                  }}
                >
                  Editar em lote
                </Button>
              )}
              {!bulk && (
                <Button
                  secondary={!onlyLow}
                  onPress={() => setOnlyLow(!onlyLow)}
                >
                  Estoque baixo
                </Button>
              )}
              <Button
                secondary
                disabled={busy || bulk}
                onPress={() => setRefresh((value) => value + 1)}
              >
                {busy ? "Atualizando…" : "Atualizar"}
              </Button>
            </Row>
          </Row>
          {bulk ? (
            <BulkStock
              store={store}
              products={summary.products}
              onClose={() => setBulk(false)}
              onSaved={(count) => {
                setBulk(false);
                setStatus(count + " saldo(s) atualizado(s).");
                setRefresh((value) => value + 1);
                onAdjusted();
              }}
            />
          ) : (
            <>
              <Row>
                <Field
                  label="Buscar produto, variação ou SKU"
                  value={search}
                  onChangeText={setSearch}
                />
              </Row>
              <Notice message={status} />
              <View>
                <TableRow heading>
                  <Txt bold size={12} style={{ flex: 1 }}>
                    Produto
                  </Txt>
                  <Txt bold size={12} style={{ width: 87 }}>
                    Saldo
                  </Txt>
                  {summary.can_adjust && (
                    <Txt
                      bold
                      size={12}
                      style={{ width: 68, textAlign: "right" }}
                    >
                      Ações
                    </Txt>
                  )}
                </TableRow>
                {products.map((p) => (
                  <React.Fragment key={p.id}>
                    {renderStockRow(p)}
                    {expanded.includes(p.id) &&
                      p.variants.map((v) => renderStockRow(p, v))}
                  </React.Fragment>
                ))}
              </View>
              {!products.length && <Txt muted>Nenhum produto encontrado.</Txt>}
            </>
          )}
        </Card>
      )}
    </>
  );
}
