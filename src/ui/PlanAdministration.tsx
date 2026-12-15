import { usePanelCopy } from "../lib/panelCopy";
import React, { useEffect, useState } from "react";
import { db, rpc } from "../lib/supabase";
import { Card, Txt, Row, Field, Button, Notice } from "./theme";
type Data = Record<string, any>;
const featureNames: Record<string, string> = {
  variants: "Variações",
  addons: "Adicionais",
  stock: "Estoque",
  customization: "Personalização",
  statistics: "Estatísticas",
  remove_brand: "Remover marca INNEXA",
  quantity_prices: "Preços por quantidade",
  advanced_reports: "Relatórios avançados",
};
export function PlanAdministration() {
  const tr = usePanelCopy();
  const [plans, setPlans] = useState<Data[]>([]);
  const [selected, setSelected] = useState<Data | null>(null);
  const [features, setFeatures] = useState<Data[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  async function load() {
    const { data, error } = await db()
      .from("plans")
      .select("*,plan_features(*)")
      .order("price_cents");
    if (error) throw error;
    setPlans(data ?? []);
  }
  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, []);
  function choose(plan: Data) {
    setSelected({
      ...plan,
      price: String(plan.price_cents / 100),
      storage_mb: String(plan.storage_bytes / 1024 ** 2),
    });
    setFeatures(plan.plan_features.map((f: Data) => ({ ...f })));
    setNotice("");
    setError("");
  }
  function field(key: string, value: string) {
    setSelected((p) => (p ? { ...p, [key]: value } : null));
  }
  async function save() {
    if (!selected) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const price = Number(String(selected.price).replace(",", "."));
      const storage = Number(selected.storage_mb);
      if (
        !Number.isFinite(price) ||
        price < 0 ||
        !Number.isFinite(storage) ||
        storage <= 0
      )
        throw new Error(tr("Confira preço e armazenamento."));
      await rpc("save_platform_plan", {
        target: selected.id,
        data: {
          ...selected,
          price_cents: Math.round(price * 100),
          storage_bytes: Math.round(storage * 1024 ** 2),
          features,
        },
      });
      await load();
      setSelected(null);
      setNotice(
        tr(
          "Plano atualizado. Contratos existentes no provedor não foram reajustados automaticamente.",
        ),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card>
      <Txt size={24} bold>
        {tr("Planos e limites")}
      </Txt>
      <Txt muted>
        {tr(
          "Os limites valem por assinatura. Alterações de preço aqui não modificam automaticamente a recorrência já contratada no Mercado Pago.",
        )}
      </Txt>
      <Row>
        {plans.map((p) => (
          <Button
            key={p.id}
            secondary={selected?.id !== p.id}
            onPress={() => choose(p)}
          >
            {p.name}
          </Button>
        ))}
      </Row>
      {selected && (
        <>
          <Field
            label={tr("Nome do plano")}
            value={selected.name}
            onChangeText={(v) => field("name", v)}
          />
          <Row>
            <Field
              label={tr("Preço mensal (R$)")}
              value={selected.price}
              onChangeText={(v) => field("price", v)}
              keyboardType="decimal-pad"
            />
            <Field
              label={tr("Armazenamento (MB)")}
              value={selected.storage_mb}
              onChangeText={(v) => field("storage_mb", v)}
              keyboardType="number-pad"
            />
          </Row>
          {[
            ["stores_limit", tr("Lojas")],
            ["products_limit", tr("Produtos")],
            ["photos_limit", tr("Fotos por produto")],
            ["variants_limit", tr("Combinações por produto")],
            ["users_limit", tr("Usuários incluindo proprietário")],
          ].map(([key, label]) => (
            <Field
              key={key}
              label={label}
              value={String(selected[key])}
              onChangeText={(v) => field(key, v)}
              keyboardType="number-pad"
            />
          ))}
          <Row>
            {features.map((f) => (
              <Button
                key={f.feature}
                secondary={!f.enabled}
                onPress={() =>
                  setFeatures((fs) =>
                    fs.map((v) =>
                      v.feature === f.feature
                        ? { ...v, enabled: !v.enabled }
                        : v,
                    ),
                  )
                }
              >
                {f.enabled ? "✓ " : ""}
                {tr(featureNames[f.feature] ?? f.feature)}
              </Button>
            ))}
          </Row>
          <Button
            secondary={!selected.active}
            onPress={() =>
              setSelected((p) => (p ? { ...p, active: !p.active } : p))
            }
          >
            {selected.active
              ? tr("✓ Disponível para contratação")
              : tr("Oculto para novas contratações")}
          </Button>
          <Button disabled={busy} onPress={save}>
            {tr("Salvar plano")}
          </Button>
        </>
      )}
      <Notice message={error} error />
      <Notice message={notice} />
    </Card>
  );
}
