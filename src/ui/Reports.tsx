import { useLocale } from "../lib/i18n";
import { usePanelCopy } from "../lib/panelCopy";
import React, { useEffect, useState } from "react";
import { Card, Row, Txt, Button, Notice } from "./theme";
import { rpc } from "../lib/supabase";
import { money } from "../domain/commerce";

type Report = {
  views: number;
  requests: number;
  confirmed: number;
  top_products: { name: string; views: number }[];
  low_stock: {
    id: string;
    name: string;
    variant_name: string | null;
    stock: number;
    low_stock: number;
  }[];
  advanced: null | {
    completed_value_cents: number;
    by_status: Record<string, number> | null;
  };
};
type OverviewMetric = readonly [label: string, value: number];

export function OverviewMetrics({
  metrics,
}: {
  metrics: readonly OverviewMetric[];
}) {
  return (
    <Row style={{ alignItems: "stretch", gap: 8 }}>
      {metrics.map(([label, value]) => (
        <Card
          key={label}
          style={{ flex: 1, minWidth: 135, padding: 12, gap: 4 }}
        >
          <Txt muted size={12}>
            {label}
          </Txt>
          <Txt size={27} bold>
            {value}
          </Txt>
        </Card>
      ))}
    </Row>
  );
}

export function Reports({
  store,
  currency = "BRL",
  metrics,
}: {
  store: string;
  currency?: string;
  metrics: readonly OverviewMetric[];
}) {
  const { lang } = useLocale();
  const tr = usePanelCopy();
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const byStatus = report?.advanced?.by_status ?? {};
  const { initiated = 0, received = 0, ...otherStatuses } = byStatus;
  const counts = { pending: initiated + received, ...otherStatuses };
  async function load() {
    setLoading(true);
    setError("");
    setReport(null);
    try {
      setReport(await rpc<Report>("store_report", { shop: store }));
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, [store]);
  return (
    <>
      <OverviewMetrics
        metrics={
          report
            ? [
                ...metrics,
                [tr("Acessos à vitrine"), report.views],
                [tr("Total de solicitações"), report.requests],
                [tr("Pedidos confirmados"), report.confirmed],
              ]
            : metrics
        }
      />
      <Row style={{ justifyContent: "flex-end" }}>
        <Button secondary disabled={loading} onPress={load}>
          {loading ? tr("Atualizando…") : tr("Atualizar indicadores")}
        </Button>
      </Row>
      <Notice message={error} error />
      {report && (
        <>
          <Card>
            <Txt bold size={22}>
              {tr("Produtos mais visualizados")}
            </Txt>
            {report.top_products.length ? (
              report.top_products.map((p) => (
                <Row key={p.name} style={{ justifyContent: "space-between" }}>
                  <Txt>{p.name}</Txt>
                  <Txt bold>{p.views}</Txt>
                </Row>
              ))
            ) : (
              <Txt muted>
                {tr("As visualizações dos produtos aparecerão aqui.")}
              </Txt>
            )}
          </Card>
          <Card>
            <Txt bold size={22}>
              {tr("Alertas de estoque")}
            </Txt>
            {report.low_stock.length ? (
              report.low_stock.map((p) => (
                <Row key={p.id} style={{ justifyContent: "space-between" }}>
                  <Txt>
                    {p.name}
                    {p.variant_name ? " · " + p.variant_name : ""}
                  </Txt>
                  <Txt bold>
                    {p.stock} {tr("/ alerta")} {p.low_stock}
                  </Txt>
                </Row>
              ))
            ) : (
              <Txt muted>{tr("Nenhum alerta no momento.")}</Txt>
            )}
          </Card>
          {!report.advanced && (
            <Notice
              message=""
              error
              requirement={{ feature: "advanced_reports" }}
            />
          )}
          {report.advanced && (
            <Card>
              <Txt bold size={22}>
                {tr("Desempenho dos pedidos")}
              </Txt>
              <Txt muted>
                {tr(
                  "Valor registrado em pedidos concluídos com preço definido. Não comprova recebimento de pagamento.",
                )}
              </Txt>
              <Txt bold size={30}>
                {money(
                  report.advanced.completed_value_cents,
                  currency,
                  lang === "pt" ? "pt-BR" : lang,
                )}
              </Txt>
              {Object.entries(counts).map(([status, count]) => (
                <Row key={status} style={{ justifyContent: "space-between" }}>
                  <Txt>
                    {(
                      {
                        pending: tr("Pendentes"),
                        confirmed: tr("Confirmados"),
                        preparing: tr("Em preparação"),
                        ready: tr("Prontos"),
                        completed: tr("Concluídos"),
                        cancelled: tr("Cancelados"),
                      } as Record<string, string>
                    )[status] ?? status}
                  </Txt>
                  <Txt bold>{count}</Txt>
                </Row>
              ))}
            </Card>
          )}
        </>
      )}
    </>
  );
}
