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
export function Reports({
  store,
  currency = "BRL",
}: {
  store: string;
  currency?: string;
}) {
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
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
      <Row style={{ justifyContent: "space-between" }}>
        <Txt muted>
          Dados acumulados desta loja. Visualizações são acessos, não pessoas
          únicas.
        </Txt>
        <Button secondary disabled={loading} onPress={load}>
          {loading ? "Carregando…" : "Atualizar"}
        </Button>
      </Row>
      <Notice message={error} error />
      {report && (
        <>
          <Row style={{ alignItems: "stretch" }}>
            {[
              ["Visualizações da vitrine", report.views],
              ["Solicitações iniciadas", report.requests],
              ["Pedidos confirmados", report.confirmed],
            ].map(([label, value]) => (
              <Card key={label} style={{ flex: 1, minWidth: 190 }}>
                <Txt muted>{label}</Txt>
                <Txt size={32} bold>
                  {value}
                </Txt>
              </Card>
            ))}
          </Row>
          <Card>
            <Txt bold size={22}>
              Produtos mais visualizados
            </Txt>
            {report.top_products.length ? (
              report.top_products.map((p) => (
                <Row key={p.name} style={{ justifyContent: "space-between" }}>
                  <Txt>{p.name}</Txt>
                  <Txt bold>{p.views}</Txt>
                </Row>
              ))
            ) : (
              <Txt muted>As visualizações dos produtos aparecerão aqui.</Txt>
            )}
          </Card>
          <Card>
            <Txt bold size={22}>
              Alertas de estoque
            </Txt>
            {report.low_stock.length ? (
              report.low_stock.map((p) => (
                <Row key={p.id} style={{ justifyContent: "space-between" }}>
                  <Txt>
                    {p.name}
                    {p.variant_name ? " · " + p.variant_name : ""}
                  </Txt>
                  <Txt bold>
                    {p.stock} / alerta {p.low_stock}
                  </Txt>
                </Row>
              ))
            ) : (
              <Txt muted>Nenhum alerta no momento.</Txt>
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
                Relatório Business
              </Txt>
              <Txt muted>
                Valor registrado em pedidos concluídos com preço definido. Não
                comprova recebimento de pagamento.
              </Txt>
              <Txt bold size={30}>
                {money(report.advanced.completed_value_cents, currency)}
              </Txt>
              {Object.entries(report.advanced.by_status ?? {}).map(
                ([status, count]) => (
                  <Row key={status} style={{ justifyContent: "space-between" }}>
                    <Txt>
                      {(
                        {
                          initiated: "Iniciados",
                          received: "Recebidos",
                          confirmed: "Confirmados",
                          preparing: "Em preparação",
                          ready: "Prontos",
                          completed: "Concluídos",
                          cancelled: "Cancelados",
                        } as Record<string, string>
                      )[status] ?? status}
                    </Txt>
                    <Txt bold>{count}</Txt>
                  </Row>
                ),
              )}
            </Card>
          )}
        </>
      )}
    </>
  );
}
