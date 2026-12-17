import { db } from "../lib/supabase";
import React, { useEffect, useState } from "react";
import { Linking } from "react-native";
import { Button, Field, Card, Row, Txt } from "./theme";
import { Checkbox } from "./Checkbox";
import { rpc } from "../lib/supabase";
import { useLocale } from "../lib/i18n";
import { usePanelCopy } from "../lib/panelCopy";
function useLabels() {
  const { lang } = useLocale();
  const t = (pt: string, en: string, es: string) =>
    lang === "pt" ? pt : lang === "en" ? en : es;
  const date = (v: string) =>
    v ? new Date(v).toLocaleDateString(t("pt-BR", "en-GB", "es-ES")) : "—";
  const error = t(
    "Não foi possível concluir. Tente novamente.",
    "Please try again.",
    "Inténtalo de nuevo.",
  );
  return { t, date, error, lang };
}
type Props = { company: string };
const action = (
  company: string,
  contact: string | null,
  action: string,
  value = "",
) => rpc("customer_action", { company, contact, action, value });
function Confirm({
  label,
  onPress,
}: {
  label: string;
  onPress: () => Promise<void>;
}) {
  const [stage, set] = useState(0),
    { t, error } = useLabels();
  return (
    <Row>
      {stage === 3 && <Txt>{error}</Txt>}
      <Button
        secondary
        disabled={stage === 2}
        onPress={() => {
          if (stage !== 1) return set(1);
          set(2);
          onPress().then(
            () => set(0),
            () => set(3),
          );
        }}
      >
        {stage === 1
          ? t("Confirmar", "Confirm", "Confirmar") + " · " + label
          : label}
      </Button>
      {stage === 1 && (
        <Button secondary onPress={() => set(0)}>
          {t("Voltar", "Back", "Volver")}
        </Button>
      )}
    </Row>
  );
}
export function RemoveBuyerName({
  company,
  id,
  refresh,
}: Props & { id: string; refresh: () => void }) {
  const { t } = useLabels();
  return (
    <Confirm
      key={id}
      label={t(
        "Remover nome do pedido",
        "Remove order name",
        "Eliminar nombre del pedido",
      )}
      onPress={async () => {
        await action(company, id, "remove_name");
        refresh();
      }}
    />
  );
}
export function CustomerPermissions({
  company,
  member,
  refresh,
}: Props & { member: any; refresh: () => void }) {
  const tr = usePanelCopy(),
    { error } = useLabels(),
    [status, set] = useState("");
  const perms: string[] = member.permissions || [];
  return (
    <Row>
      {["customers", "customers_edit"].map((p, i) => (
        <Checkbox
          key={p}
          label={tr(i ? "Editar clientes" : "Visualizar clientes")}
          checked={perms.includes(p)}
          onChange={async (checked) => {
            if (status === "busy") return;
            set("busy");
            const allowed = checked
              ? [...new Set([...perms, "customers", p])]
              : perms.filter((x) => x !== p && (i || x !== "customers_edit"));
            try {
              await rpc("set_member", {
                org: company,
                member_user: member.user_id,
                allowed,
                shops: member.store_ids,
              });
              refresh();
              set("");
            } catch {
              set(error);
            }
          }}
        />
      ))}
      {status === error && <Txt>{error}</Txt>}
    </Row>
  );
}

function ReviewOrders({ company }: Props) {
  const { t, date, error } = useLabels();
  const [page, setPage] = useState(0),
    [rows, setRows] = useState<
      {
        id: string;
        reference: string;
        buyer_name: string;
        created_at: string;
      }[]
    >([]),
    [open, toggle] = useState(false),
    [failed, fail] = useState(false),
    [revision, refresh] = useState(0);
  useEffect(() => {
    if (!open) return;
    let current = true;
    db()
      .from("orders")
      .select("id,reference,buyer_name,created_at")
      .eq("organization_id", company)
      .in("status", ["completed", "cancelled"])
      .order("created_at", { ascending: true })
      .order("id")
      .range(page * 20, page * 20 + 20)
      .then(({ data, error }) => {
        if (current) {
          setRows(data ?? []);
          fail(!!error);
        }
      });
    return () => {
      current = false;
    };
  }, [open, company, page, revision]);
  return (
    <>
      <Button secondary onPress={() => toggle(!open)}>
        {open
          ? t("Fechar", "Close", "Cerrar")
          : t(
              "Revisar pedidos encerrados",
              "Review closed orders",
              "Revisar pedidos cerrados",
            )}
      </Button>
      {open && (
        <>
          {failed && <Txt>{error}</Txt>}
          {rows.slice(0, 20).map((o) => (
            <Row key={o.id}>
              <Txt>
                {date(o.created_at)} · {o.reference} · {o.buyer_name}
              </Txt>
              {o.buyer_name !== "—" && (
                <RemoveBuyerName
                  id={o.id}
                  company={company}
                  refresh={() => refresh((v) => v + 1)}
                />
              )}
            </Row>
          ))}
          <Row>
            {page > 0 && (
              <Button secondary onPress={() => setPage(page - 1)}>
                {t("Anterior", "Previous", "Anterior")}
              </Button>
            )}
            {rows.length > 20 && (
              <Button secondary onPress={() => setPage(page + 1)}>
                {t("Próxima", "Next", "Siguiente")}
              </Button>
            )}
          </Row>
        </>
      )}
    </>
  );
}
export function CustomerReminders({ company }: Props) {
  const [r, set] = useState<any>(null),
    { t, date, error } = useLabels();
  useEffect(() => {
    rpc("customer_reminders", { company }).then(set, () =>
      set({ error: true }),
    );
  }, [company]);
  if (!r || !(r.error || r.names || r.pending || r.deadline)) return null;
  return (
    <Card>
      <Txt bold>
        {t("Revisão de dados", "Data review", "Revisión de datos")}
      </Txt>
      {r.error && <Txt>{error}</Txt>}
      {r.names && (
        <>
          <Txt>
            {t(
              "Revisão anual • Confira os nomes nos pedidos encerrados e remova os que já não precisam ser mantidos.",
              "Annual review • Remove unnecessary names from closed orders.",
              "Revisión anual • Elimina nombres innecesarios en pedidos cerrados.",
            )}
          </Txt>
          <ReviewOrders company={company} />
          <Confirm
            label={t(
              "Concluir revisão anual",
              "Complete annual review",
              "Completar revisión anual",
            )}
            onPress={async () => {
              await action(company, null, "names");
              set({ ...r, names: false });
            }}
          />
        </>
      )}
      {!!r.pending && (
        <Txt>
          {t(
            "Clientes aguardando revisão",
            "Customers awaiting review",
            "Clientes pendientes de revisión",
          )}{" "}
          · {r.pending} ·{" "}
          {t(
            "Vencem em até 7 dias",
            "Due within 7 days",
            "Vencen en 7 días o menos",
          )}{" "}
          · {r.urgent}
        </Txt>
      )}
      {!!r.deadline && (
        <Txt>
          {t(
            "No Gratuito, telefones inativos há 12 meses serão excluídos a partir de",
            "On Free, phones inactive for 12 months will be removed from",
            "En Gratis se eliminarán teléfonos inactivos durante 12 meses desde",
          )}{" "}
          {date(r.deadline)}
        </Txt>
      )}
    </Card>
  );
}
type Customer = {
  cid: string;
  display_name: string;
  currency: string;
  phone: string;
  purchases: number;
  total: number;
  first_sale: string;
  last_sale: string;
  review_at: string;
  history?: {
    reference: string;
    shop: string;
    date: string;
    amount: number;
    status: string;
  }[];
  favorites?: { name: string; quantity: number }[];
};
export function Customers({
  company,
  business,
  owner,
  editable,
  orders,
}: Props & {
  business: boolean;
  owner: boolean;
  editable: boolean;
  orders: boolean;
}) {
  const { t, date, error, lang } = useLabels(),
    tr = usePanelCopy();
  const [list, setList] = useState<Customer[]>([]),
    [query, search] = useState(""),
    [rank, sort] = useState(0),
    [detail, select] = useState<Customer>(),
    [name, rename] = useState(""),
    [reason, justify] = useState(""),
    [message, notify] = useState(""),
    [loading, setLoading] = useState(true);
  async function load(c?: Customer) {
    setLoading(true);
    notify("");
    justify("");
    try {
      const rows =
        (await rpc<Customer[]>("customer_list", {
          company,
          detail: c?.cid ?? null,
        })) || [];
      if (c) {
        const found = rows.find((x) => x.currency === c.currency);
        select(found);
        rename(found?.display_name || "");
      } else {
        setList(rows);
        select(undefined);
      }
    } catch {
      notify(error);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, [company]);
  const metrics = [
    t("Total gasto", "Total spent", "Total gastado"),
    t("Compras", "Purchases", "Compras"),
    t("Ticket médio", "Average order", "Ticket medio"),
  ];
  const score = (c: Customer) =>
    [c.total, c.purchases, c.total / (c.purchases || 1)][rank];
  const digits = query.replace(/\D/g, "");
  const rows = list
    .filter(
      (c) =>
        c.display_name.toLowerCase().includes(query.trim().toLowerCase()) ||
        (digits && c.phone.includes(digits)),
    )
    .sort(
      (a, b) =>
        a.currency.localeCompare(b.currency) ||
        (business
          ? score(b) - score(a)
          : a.display_name.localeCompare(b.display_name)),
    );
  return (
    <>
      <Card>
        <Txt bold size={20}>
          {tr("Clientes")}
        </Txt>
        {detail ? (
          <Button secondary onPress={() => void load()}>
            {t("Voltar", "Back", "Volver")}
          </Button>
        ) : (
          <>
            <Field
              label={t(
                "Nome ou telefone",
                "Name or phone",
                "Nombre o teléfono",
              )}
              value={query}
              onChangeText={search}
            />
            {business && (
              <Row>
                <Txt bold>Ranking</Txt>
                {metrics.map((m, i) => (
                  <Button
                    key={m}
                    secondary={rank !== i}
                    onPress={() => sort(i)}
                  >
                    {m}
                  </Button>
                ))}
              </Row>
            )}
          </>
        )}
        {message && <Txt>{message}</Txt>}
        {loading ? (
          <Txt>…</Txt>
        ) : (
          !detail &&
          !rows.length && (
            <Txt>
              {t(
                "Nenhum cliente encontrado.",
                "No customers found.",
                "No hay clientes.",
              )}
            </Txt>
          )
        )}
      </Card>
      {(detail ? [detail] : rows).map((c) => {
        const money = (n: number) =>
          new Intl.NumberFormat(lang, {
            style: "currency",
            currency: c.currency,
          }).format(n / 100);
        return (
          <Card key={c.cid + c.currency}>
            <Txt bold size={17}>
              {c.display_name} · +{c.phone}
            </Txt>
            <Row>
              <Txt>
                {metrics[0]} · {money(c.total)}
              </Txt>
              <Txt>
                {metrics[1]} · {c.purchases}
              </Txt>
              <Txt>
                {metrics[2]} · {money(c.total / (c.purchases || 1))}
              </Txt>
            </Row>
            <Txt muted>
              {t("Primeira compra", "First purchase", "Primera compra")} ·{" "}
              {date(c.first_sale)}{" "}
              {t("Última compra", "Last purchase", "Última compra")} ·{" "}
              {date(c.last_sale)}
            </Txt>
            {owner && c.review_at && (
              <Txt bold>
                {t("Revisar até", "Review by", "Revisar antes de")}{" "}
                {date(
                  new Date(
                    Date.parse(c.review_at) + 30 * 86400000,
                  ).toISOString(),
                )}
              </Txt>
            )}
            {!detail ? (
              <Button disabled={loading} secondary onPress={() => void load(c)}>
                {t("Detalhes", "Details", "Detalles")}
              </Button>
            ) : (
              <>
                <Button
                  secondary
                  onPress={() => Linking.openURL("https://wa.me/" + c.phone)}
                >
                  {tr("Chamar no WhatsApp")}
                </Button>
                {editable && (
                  <>
                    <Field
                      label={t(
                        "Nome compartilhado",
                        "Shared name",
                        "Nombre compartido",
                      )}
                      value={name}
                      onChangeText={rename}
                      maxLength={120}
                    />
                    <Button
                      disabled={!name.trim() || name === c.display_name}
                      onPress={async () => {
                        try {
                          await action(company, c.cid, "rename", name);
                          await load(c);
                        } catch {
                          notify(error);
                        }
                      }}
                    >
                      {t("Salvar nome", "Save name", "Guardar nombre")}
                    </Button>
                  </>
                )}
                {owner && c.review_at && (
                  <>
                    <Field
                      label={t(
                        "Justificativa para manter",
                        "Reason for keeping",
                        "Motivo para conservar",
                      )}
                      value={reason}
                      onChangeText={justify}
                      maxLength={500}
                    />
                    {!!reason.trim() && (
                      <Confirm
                        label={t(
                          "Manter cadastro",
                          "Retain contact",
                          "Conservar contacto",
                        )}
                        onPress={async () => {
                          await action(company, c.cid, "retain", reason);
                          await load();
                        }}
                      />
                    )}
                  </>
                )}
                {owner && (
                  <Confirm
                    label={t(
                      "Excluir cadastro, telefone, endereço e notas",
                      "Delete contact, phone, address and notes",
                      "Eliminar contacto, teléfono, dirección y notas",
                    )}
                    onPress={async () => {
                      await action(company, c.cid, "erase");
                      await load();
                    }}
                  />
                )}
                {business && !!c.favorites?.length && (
                  <>
                    <Txt bold>
                      {t("Mais comprados", "Most purchased", "Más comprados")}
                    </Txt>
                    {c.favorites.map((p) => (
                      <Txt key={p.name}>
                        {p.quantity} × {p.name}
                      </Txt>
                    ))}
                  </>
                )}
                {orders &&
                  c.history?.map((o, i) => (
                    <Txt key={i}>
                      {date(o.date)} · {o.shop} · #{o.reference} ·{" "}
                      {tr(
                        (
                          {
                            initiated: "Iniciado",
                            received: "Recebido",
                            confirmed: "Confirmado",
                            preparing: "Em preparo",
                            ready: "Pronto",
                            completed: "Concluído",
                            cancelled: "Cancelado",
                          } as Record<string, string>
                        )[o.status] || o.status,
                      )}{" "}
                      · {money(o.amount)}
                    </Txt>
                  ))}
              </>
            )}
          </Card>
        );
      })}
    </>
  );
}
