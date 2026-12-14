import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { rpc } from "../lib/supabase";
import { Button, Card, Field, Notice, Row, Txt } from "./theme";
import { Reports } from "./Reports";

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

function Sales({ store, refresh }: { store: string; refresh: number }) {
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

export function InventoryPanel({
  store,
  currency,
  onAdjusted,
}: {
  store: string;
  currency?: string;
  onAdjusted: () => void;
}) {
  const [summary, setSummary] = useState<InventoryData | null>(null);
  const [page, setPage] = useState<"inventory" | "reports">("inventory");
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

  function renderActions(product: Product, variant?: Variant) {
    const target = { product, variant };
    const showAdjust =
      product.stock_mode !== "untracked" &&
      (variant ? variant.linked : !product.variants.length);
    const open =
      action?.target.product.id === product.id &&
      action.target.variant?.id === variant?.id;
    return (
      <View style={{ gap: 8 }}>
        <Row>
          {showAdjust && (
            <Button
              secondary
              disabled={busy}
              onPress={() => {
                setStatus("");
                setAction({ type: "adjust", target });
              }}
            >
              Ajustar
            </Button>
          )}
          <Button
            secondary
            onPress={() => setAction({ type: "history", target })}
          >
            Histórico
          </Button>
        </Row>
        {open && action?.type === "adjust" && (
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
        {open && action?.type === "history" && (
          <History target={target} close={() => setAction(null)} />
        )}
      </View>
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
  if (!summary.can_view && !summary.can_report)
    return (
      <Txt muted>
        Inventário e relatórios exigem permissão e plano compatível.
      </Txt>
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
      <Row>
        <Button
          secondary={page !== "inventory"}
          onPress={() => setPage("inventory")}
        >
          Inventário
        </Button>
        {summary.can_report && (
          <Button
            secondary={page !== "reports"}
            onPress={() => setPage("reports")}
          >
            Relatórios
          </Button>
        )}
      </Row>
      {page === "reports" && summary.can_report ? (
        <Reports store={store} currency={currency} />
      ) : (
        <>
          {summary.can_view && (
            <Card>
              <Row style={{ justifyContent: "space-between" }}>
                <Txt bold size={19}>
                  Estoque da loja
                </Txt>
                <Button
                  secondary
                  disabled={busy}
                  onPress={() => setRefresh((value) => value + 1)}
                >
                  {busy ? "Atualizando…" : "Atualizar"}
                </Button>
              </Row>
              <Row>
                <Field
                  label="Buscar produto, variação ou SKU"
                  value={search}
                  onChangeText={setSearch}
                />
                <Button
                  secondary={!onlyLow}
                  onPress={() => setOnlyLow(!onlyLow)}
                >
                  Estoque baixo
                </Button>
              </Row>
              <Notice message={status} />
              {products.map((p) => {
                const open = expanded.includes(p.id);
                const alerts = lowCount(p);
                return (
                  <View key={p.id} style={{ gap: 8, paddingVertical: 5 }}>
                    <Row style={{ justifyContent: "space-between" }}>
                      <View style={{ flex: 1, minWidth: 130 }}>
                        <Txt bold>{p.name}</Txt>
                        <Txt muted size={12}>
                          {p.variants.length && p.stock_mode !== "untracked"
                            ? p.variants.length +
                              " variações" +
                              (alerts
                                ? " · " +
                                  alerts +
                                  " com estoque baixo ou esgotadas"
                                : "")
                            : balanceLabel(p, p.stock)}
                        </Txt>
                      </View>
                      {!!p.variants.length && (
                        <Button
                          secondary
                          onPress={() =>
                            setExpanded((old) =>
                              open
                                ? old.filter((id) => id !== p.id)
                                : [...old, p.id],
                            )
                          }
                        >
                          {open ? "Recolher" : "Ver variações"}
                        </Button>
                      )}
                    </Row>
                    {summary.can_adjust && renderActions(p)}
                    {open &&
                      p.variants.map((v) => (
                        <View key={v.id} style={{ gap: 6, paddingLeft: 14 }}>
                          <Txt bold size={14}>
                            {v.name} · {balanceLabel(p, v.stock)}
                          </Txt>
                          {summary.can_adjust && renderActions(p, v)}
                        </View>
                      ))}
                  </View>
                );
              })}
              {!products.length && <Txt muted>Nenhum produto encontrado.</Txt>}
            </Card>
          )}
          {summary.can_report && <Sales store={store} refresh={refresh} />}
        </>
      )}
    </>
  );
}
