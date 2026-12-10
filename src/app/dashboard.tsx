import React, { useEffect, useState } from "react";
import { View, Pressable, Linking, Modal, ScrollView } from "react-native";
import { router } from "expo-router";
import QRCode from "react-native-qrcode-svg";
import { db, rpc, configured } from "../lib/supabase";
import {
  Page,
  Card,
  Row,
  Txt,
  Button,
  Field,
  Badge,
  Notice,
  useCompact,
  useTheme,
} from "../ui/theme";
import { useLocale } from "../lib/i18n";
import { money } from "../domain/commerce";
import { ProductEditor } from "../ui/ProductEditor";
import { OrderEditor } from "../ui/OrderEditor";
import { Reports } from "../ui/Reports";
import { Categories } from "../ui/Categories";
import { OpeningHoursFields } from "../ui/OpeningHoursFields";
import { AddressFields } from "../ui/AddressFields";
import { StoreAppearance } from "../ui/StoreAppearance";
import {
  emptyAddress,
  validateAddress,
  formatAddress,
  type StoreAddress,
} from "../domain/address";
import { Profile } from "../ui/Profile";
import { PlanAdministration } from "../ui/PlanAdministration";
type RecordData = Record<string, any>;
const states: Record<string, string> = {
  initiated: "Iniciada na vitrine",
  received: "Recebida",
  confirmed: "Confirmado",
  preparing: "Em preparação",
  ready: "Pronto",
  completed: "Concluído",
  cancelled: "Cancelado",
};
export default function Dashboard() {
  const { t } = useLocale();
  const { c, toggle } = useTheme();
  const compact = useCompact();
  const [loading, setLoading] = useState(true);
  const [billingEnabled, setBillingEnabled] = useState(false);
  const [tab, setTab] = useState("overview");
  const [org, setOrg] = useState<RecordData | null>(null);
  const [shops, setShops] = useState<RecordData[]>([]);
  const [shop, setShop] = useState("");
  const [products, setProducts] = useState<RecordData[]>([]);
  const [orders, setOrders] = useState<RecordData[]>([]);
  const [plans, setPlans] = useState<RecordData[]>([]);
  const [members, setMembers] = useState<RecordData[]>([]);
  const [currentUser, setCurrentUser] = useState("");
  const [subscription, setSubscription] = useState<RecordData | null>(null);
  const [usage, setUsage] = useState(0);
  const [admin, setAdmin] = useState(false);
  const [adminData, setAdminData] = useState<RecordData | null>(null);
  const [notice, setNotice] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editor, setEditor] = useState<RecordData | null | undefined>(
    undefined,
  );
  const [order, setOrder] = useState<RecordData | null>(null);
  const [restore, setRestore] = useState<string[]>([]);
  const [editingOrder, setEditingOrder] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [phone, setPhone] = useState("");
  const [segment, setSegment] = useState("retail");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [addressDetails, setAddressDetails] = useState<StoreAddress>({
    ...emptyAddress,
  });
  const [published, setPublished] = useState(false);
  const [color, setColor] = useState("#1765f3");
  const [delivery, setDelivery] = useState(false);
  const [fee, setFee] = useState("0");
  const [stockVisible, setStockVisible] = useState(false);
  const [newStore, setNewStore] = useState(false);
  const [currency, setCurrency] = useState("BRL");
  const [storeLocale, setStoreLocale] = useState("pt-BR");
  const [instagram, setInstagram] = useState("");
  const [pickup, setPickup] = useState(true);
  const [showPrices, setShowPrices] = useState(true);
  const [hours, setHours] = useState<Record<string, string>>({});
  const [whatsappMessage, setWhatsappMessage] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [permissions, setPermissions] = useState<string[]>([]);
  const [staffShops, setStaffShops] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState("");
  const selected = shops.find((s) => s.id === shop);
  const membership = members.find((m) => m.user_id === currentUser);
  const canEditCatalogue =
    membership?.role === "owner" ||
    membership?.permissions?.includes("catalogue");
  const currentPlan = plans.find((p) => p.id === org?.plan_id);
  const nav = [
    ["overview", t.dashboard],
    ["products", t.products],
    ["categories", "Categorias"],
    ["reports", "Relatórios"],
    ["orders", t.orders],
    ["stores", t.stores],
    ["team", t.team],
    ["billing", t.billing],
    ["account", t.account],
    ...(admin ? [["admin", "Admin INNEXA"]] : []),
  ];
  async function load(preferred?: string) {
    if (!configured) {
      setLoading(false);
      return;
    }
    try {
      const client = db();
      const { data: session } = await client.auth.getSession();
      if (!session.session) {
        router.replace("/auth");
        return;
      }
      const results = await Promise.all([
        client.from("organizations").select("*").order("created_at").limit(1),
        client.from("plans").select("*").order("price_cents"),
        client.rpc("is_platform_admin"),
      ]);
      if (results[0].error) throw results[0].error;
      setCurrentUser(session.session.user.id);
      const organization = results[0].data?.[0];
      setOrg(organization ?? null);
      setPlans(results[1].data ?? []);
      setAdmin(!!results[2].data);
      if (!organization) {
        setPhone(session.session.user.user_metadata?.whatsapp ?? "");
        return;
      }
      const stores = await client
        .from("stores")
        .select("*,store_settings!store_settings_id_fkey(*)")
        .eq("organization_id", organization.id)
        .order("created_at");
      if (stores.error) throw stores.error;
      const storeId = preferred || shop || stores.data?.[0]?.id;
      setShops(stores.data ?? []);
      setShop(storeId ?? "");
      const data = await Promise.all([
        client
          .from("products")
          .select(
            "*,categories(name),product_images(*),product_variants(*),product_addon_groups(*,addon_groups(*,addon_options(*))),store_products(*,store_variants(*),product_quantity_prices(*))",
          )
          .eq("organization_id", organization.id)
          .order("created_at", { ascending: false }),
        client
          .from("orders")
          .select("*,order_items(*,order_item_addons(*))")
          .eq("store_id", storeId || "00000000-0000-0000-0000-000000000000")
          .order("created_at", { ascending: false })
          .limit(100),
        client
          .from("organization_members")
          .select("*")
          .eq("organization_id", organization.id),
        client
          .from("subscriptions")
          .select("*")
          .eq("organization_id", organization.id)
          .neq("status", "expired")
          .maybeSingle(),
        client
          .from("product_images")
          .select("bytes")
          .eq("organization_id", organization.id),
        client
          .from("store_banners")
          .select("bytes")
          .eq("organization_id", organization.id),
      ]);
      for (const result of data) if (result.error) throw result.error;
      setProducts(data[0].data ?? []);
      setOrders(data[1].data ?? []);
      setMembers(data[2].data ?? []);
      setSubscription(data[3].data);
      setUsage(
        [...(data[4].data ?? []), ...(data[5].data ?? [])].reduce(
          (s: number, i: any) => s + i.bytes,
          0,
        ),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
    fetch("/api/billing")
      .then((response) => (response.ok ? response.json() : null))
      .then((value) => setBillingEnabled(value?.enabled === true))
      .catch(() => setBillingEnabled(false));
  }, []);
  useEffect(() => {
    if (!selected) return;
    setName(selected.name);
    setSlug(selected.slug);
    setPhone(selected.whatsapp);
    setSegment(selected.segment);
    setCurrency(selected.currency);
    setStoreLocale(selected.locale);
    setInstagram(selected.instagram ?? "");
    setPickup(selected.store_settings?.pickup ?? true);
    setShowPrices(selected.store_settings?.show_prices ?? true);
    setHours(selected.store_settings?.hours ?? {});
    setWhatsappMessage(selected.store_settings?.whatsapp_message ?? "");
    setDescription(selected.description);
    setAddress(selected.address);
    setAddressDetails({
      ...emptyAddress,
      ...selected.store_settings?.address_details,
    });
    setPublished(selected.published);
    setColor(selected.primary_color);
    setDelivery(selected.store_settings?.delivery ?? false);
    setFee(String((selected.store_settings?.delivery_fee ?? 0) / 100));
    setStockVisible(selected.store_settings?.show_stock ?? false);
  }, [shop, shops]);
  async function act(fn: () => Promise<unknown>, success = "Salvo.") {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await fn();
      setNotice(success);
      await load();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function setup() {
    await act(async () => {
      const details = validateAddress(addressDetails);
      const organization = await rpc<string>("create_organization", {
        org_name: name,
        shop_name: name,
        shop_slug: slug,
        phone: phone.replace(/\D/g, ""),
        segment_name: segment,
      });
      try {
        const result = await db()
          .from("stores")
          .select("id")
          .eq("organization_id", organization)
          .single();
        if (result.error) throw result.error;
        await rpc("save_store", {
          shop: result.data.id,
          data: {
            organization_id: organization,
            name,
            slug,
            whatsapp: phone.replace(/\D/g, ""),
            segment,
            address: formatAddress(details),
            address_details: details,
          },
        });
      } catch (e) {
        await load();
        throw new Error(
          `A loja foi criada, mas o endereço não foi salvo: ${(e as Error).message}. Complete o endereço nas configurações.`,
        );
      }
    }, "Sua loja foi criada. Cadastre os produtos e publique quando estiver pronta.");
  }
  async function saveStore() {
    if (!pickup && !delivery) {
      setError("Ative entrega ou retirada.");
      return;
    }
    if (!/^#[0-9a-f]{6}$/i.test(color)) {
      setError("Use uma cor no formato #1765f3.");
      return;
    }
    let details: StoreAddress;
    try {
      details = validateAddress(addressDetails);
    } catch (e) {
      setError((e as Error).message);
      return;
    }
    const success = await act(() =>
      rpc("save_store", {
        shop: newStore ? null : shop,
        data: {
          organization_id: org!.id,
          name,
          slug,
          whatsapp: phone.replace(/\D/g, ""),
          segment,
          description,
          address: formatAddress(details),
          address_details: details,
          published,
          primary_color: color,
          currency,
          locale: storeLocale,
          instagram,
          settings: {
            show_prices: showPrices,
            show_stock: stockVisible,
            delivery,
            pickup,
            hours,
            whatsapp_message: whatsappMessage,
            delivery_fee: Math.round(Number(fee.replace(",", ".")) * 100),
          },
        },
      }),
    );
    if (success) setNewStore(false);
  }
  async function billing(action: string, plan?: string) {
    await act(async () => {
      const { data } = await db().auth.getSession();
      const response = await fetch("/api/billing", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${data.session?.access_token}`,
        },
        body: JSON.stringify({ organizationId: org!.id, action, plan }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error);
      if (json.url) await Linking.openURL(json.url);
    }, "Solicitação processada. O plano será atualizado conforme o pagamento e o período contratado.");
  }
  async function orderStatus(next: string) {
    if (!order) return;
    const success = await act(() =>
      rpc("change_order", {
        order_ref: order.id,
        next_status: next,
        restore_items: restore,
      }),
    );
    if (success) {
      setOrder(null);
      setRestore([]);
    }
  }
  const storeForm = (
    <>
      <Field label="Nome da loja" value={name} onChangeText={setName} />
      <Field
        label="Endereço da vitrine (ex.: minha-loja)"
        value={slug}
        onChangeText={(v) =>
          setSlug(v.toLowerCase().replace(/[^a-z0-9-]/g, ""))
        }
      />
      <Field
        label="WhatsApp com país e DDD"
        value={phone}
        onChangeText={setPhone}
        placeholder="5519999999999"
        keyboardType="phone-pad"
      />
      <AddressFields value={addressDetails} onChange={setAddressDetails} />
      <Txt bold>Modelo da vitrine</Txt>
      <Row>
        <Button
          secondary={segment !== "retail"}
          onPress={() => setSegment("retail")}
        >
          Comércio
        </Button>
        <Button
          secondary={segment !== "food"}
          onPress={() => setSegment("food")}
        >
          Alimentação
        </Button>
      </Row>
      <Txt muted size={12}>
        Comércio: catálogo em grade. Alimentação: cardápio em lista, organizado
        por categorias. Os dois mantêm as cores escolhidas para a sua vitrine.
      </Txt>
    </>
  );
  if (loading)
    return (
      <Page>
        <Txt>{t.loading}</Txt>
      </Page>
    );
  if (!configured)
    return (
      <Page>
        <Card>
          <Txt size={28} bold>
            Painel INNEXA Vitrine
          </Txt>
          <Notice message="Configure as variáveis do Supabase e execute as migrações para habilitar o painel. Nenhum dado fictício é apresentado como dado da sua empresa." />
          <Button onPress={() => router.push("/s/casa-do-cafe")}>
            {t.demo}
          </Button>
        </Card>
      </Page>
    );
  if (!org)
    return (
      <Page>
        <Card style={{ maxWidth: 560, alignSelf: "center", width: "100%" }}>
          <Badge>PRIMEIROS PASSOS</Badge>
          <Txt size={30} bold>
            Vamos criar sua primeira loja.
          </Txt>
          {storeForm}
          <Notice message={error} error />
          <Button
            disabled={busy || !name || slug.length < 3 || !phone}
            onPress={setup}
          >
            Criar loja gratuita
          </Button>
        </Card>
      </Page>
    );
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: c.bg,
        flexDirection: compact ? "column" : "row",
      }}
    >
      <View
        style={{
          width: compact ? "100%" : 238,
          backgroundColor: c.surface,
          borderRightWidth: 1,
          borderColor: c.border,
          padding: 20,
          gap: 24,
        }}
      >
        <Pressable onPress={() => router.push("/")}>
          <Txt size={23} bold>
            innexa <Txt style={{ color: c.primary }}>vitrine</Txt>
          </Txt>
        </Pressable>
        <Badge>{currentPlan?.name ?? org.plan_id}</Badge>
        <ScrollView horizontal={compact} showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: compact ? "row" : "column", gap: 8 }}>
            {nav.map(([id, label]) => (
              <Pressable
                key={id}
                onPress={() => {
                  setTab(id);
                  setError("");
                  setNotice("");
                }}
                style={{
                  padding: 13,
                  borderRadius: 10,
                  backgroundColor: tab === id ? c.light : "transparent",
                }}
              >
                <Txt
                  bold={tab === id}
                  style={{ color: tab === id ? c.primary : c.muted }}
                >
                  {label}
                </Txt>
              </Pressable>
            ))}
          </View>
        </ScrollView>
        <Row>
          <Pressable onPress={toggle}>
            <Txt muted>◐ Tema</Txt>
          </Pressable>
          <Pressable
            onPress={() =>
              db()
                .auth.signOut()
                .then(() => router.replace("/auth"))
            }
          >
            <Txt muted>{t.logout}</Txt>
          </Pressable>
        </Row>
      </View>
      <Page>
        <Row style={{ justifyContent: "space-between" }}>
          <View>
            <Txt muted size={12}>
              {org.name.toUpperCase()}
            </Txt>
            <Txt size={32} bold>
              {nav.find((n) => n[0] === tab)?.[1]}
            </Txt>
          </View>
          {selected && (
            <Button
              secondary
              onPress={() => router.push(`/s/${selected.slug}`)}
            >
              {t.viewStore} ↗
            </Button>
          )}
        </Row>
        <Row>
          {shops.map((s) => (
            <Button
              key={s.id}
              secondary={s.id !== shop}
              onPress={() => load(s.id)}
            >
              {s.name}
            </Button>
          ))}
        </Row>
        <Notice message={error} error />
        <Notice message={notice} />
        {tab === "overview" && (
          <>
            <Row style={{ alignItems: "stretch" }}>
              {[
                [t.products, String(products.length)],
                [
                  "Disponíveis",
                  String(
                    products.filter((p) =>
                      p.store_products.some(
                        (sp: any) =>
                          sp.store_id === shop && sp.available && sp.published,
                      ),
                    ).length,
                  ),
                ],
                [
                  "Solicitações iniciadas",
                  String(orders.filter((o) => o.status === "initiated").length),
                ],
                [
                  "Pedidos confirmados",
                  String(
                    orders.filter((o) =>
                      ["confirmed", "preparing", "ready", "completed"].includes(
                        o.status,
                      ),
                    ).length,
                  ),
                ],
              ].map(([label, value]) => (
                <Card key={label} style={{ flex: 1, minWidth: 180 }}>
                  <Txt muted>{label}</Txt>
                  <Txt size={35} bold>
                    {value}
                  </Txt>
                </Card>
              ))}
            </Row>
            <Card>
              <Txt size={22} bold>
                Seu próximo passo
              </Txt>
              <Txt muted>
                Cadastre seus produtos, confira a vitrine e compartilhe o link.
                Solicitações iniciadas não representam vendas.
              </Txt>
              <Row>
                <Button
                  onPress={() => {
                    setTab("products");
                    setEditor(null);
                  }}
                >
                  {t.newProduct} ＋
                </Button>
                <Button secondary onPress={() => setTab("stores")}>
                  Personalizar loja
                </Button>
              </Row>
            </Card>
            <Card>
              <Txt bold>Solicitações recentes</Txt>
              {orders.slice(0, 5).map((o) => (
                <Pressable
                  key={o.id}
                  onPress={() => {
                    setOrder(o);
                    setRestore([]);
                  }}
                >
                  <Row style={{ justifyContent: "space-between" }}>
                    <View>
                      <Txt bold>{o.reference}</Txt>
                      <Txt muted>{o.buyer_name}</Txt>
                    </View>
                    <Badge>{states[o.status]}</Badge>
                  </Row>
                </Pressable>
              ))}
              {!orders.length && (
                <Txt muted>Suas solicitações aparecerão aqui.</Txt>
              )}
            </Card>
          </>
        )}
        {tab === "categories" && (
          <Categories
            organization={org.id}
            canEdit={Boolean(canEditCatalogue)}
          />
        )}
        {tab === "reports" && (
          <Reports store={shop} currency={selected?.currency} />
        )}
        {tab === "products" && (
          <>
            <Row style={{ justifyContent: "space-between" }}>
              <Txt muted>
                {products.length} / {currentPlan?.products_limit} produtos por
                assinatura
              </Txt>
              <Button onPress={() => setEditor(null)}>{t.newProduct} ＋</Button>
            </Row>
            <Field
              label="Buscar por nome, SKU ou categoria"
              value={productSearch}
              onChangeText={setProductSearch}
            />
            {products
              .filter((p) =>
                `${p.name} ${p.sku} ${p.categories?.name ?? ""}`
                  .toLocaleLowerCase()
                  .includes(productSearch.trim().toLocaleLowerCase()),
              )
              .map((p) => {
                const sp = p.store_products.find(
                  (s: any) => s.store_id === shop,
                );
                return (
                  <Card key={p.id}>
                    <Row style={{ justifyContent: "space-between" }}>
                      <View style={{ flex: 1, gap: 5 }}>
                        <Txt size={19} bold>
                          {p.name}
                        </Txt>
                        <Txt muted>
                          {p.categories?.name || "Sem categoria"} ·{" "}
                          {sp
                            ? sp.inquiry
                              ? "Sob consulta"
                              : money(
                                  sp.sale_price_cents ?? sp.price_cents,
                                  selected?.currency,
                                )
                            : "Não vinculado a esta loja"}
                        </Txt>
                        {sp && (
                          <Txt size={12} muted>
                            {sp.published ? "Publicado" : "Oculto"} ·{" "}
                            {sp.stock_mode === "untracked"
                              ? "Sem controle de estoque"
                              : `Estoque: ${sp.stock}`}
                          </Txt>
                        )}
                      </View>
                      <Button secondary onPress={() => setEditor(p)}>
                        Editar
                      </Button>
                    </Row>
                  </Card>
                );
              })}
          </>
        )}
        {tab === "orders" && (
          <>
            <Txt muted>
              Últimas 100 solicitações desta loja. Clique para ver detalhes e
              atualizar.
            </Txt>
            <Field
              label="Buscar por referência ou cliente"
              value={orderSearch}
              onChangeText={setOrderSearch}
            />
            <Row>
              <Button
                secondary={orderFilter !== ""}
                onPress={() => setOrderFilter("")}
              >
                Todos
              </Button>
              {Object.entries(states).map(([value, label]) => (
                <Button
                  key={value}
                  secondary={orderFilter !== value}
                  onPress={() => setOrderFilter(value)}
                >
                  {label}
                </Button>
              ))}
            </Row>
            {orders
              .filter(
                (o) =>
                  (!orderFilter || o.status === orderFilter) &&
                  `${o.reference} ${o.buyer_name}`
                    .toLocaleLowerCase()
                    .includes(orderSearch.trim().toLocaleLowerCase()),
              )
              .map((o) => (
                <Pressable
                  key={o.id}
                  onPress={() => {
                    setOrder(o);
                    setRestore([]);
                  }}
                >
                  <Card>
                    <Row style={{ justifyContent: "space-between" }}>
                      <View>
                        <Txt bold>{o.reference}</Txt>
                        <Txt muted>
                          {o.buyer_name} ·{" "}
                          {new Date(o.created_at).toLocaleDateString()}
                        </Txt>
                      </View>
                      <Badge>{states[o.status]}</Badge>
                      <Txt bold>
                        {money(
                          o.subtotal_cents + o.delivery_fee_cents,
                          selected?.currency,
                        )}
                        {o.has_inquiry ? " + sob consulta" : ""}
                      </Txt>
                    </Row>
                  </Card>
                </Pressable>
              ))}
            {!orders.length && (
              <Card>
                <Txt muted>Nenhuma solicitação.</Txt>
              </Card>
            )}
          </>
        )}
        {tab === "stores" && (
          <>
            <Row>
              <Button
                secondary
                onPress={() => {
                  setNewStore(true);
                  setName("");
                  setSlug("");
                  setPhone("");
                  setAddressDetails({ ...emptyAddress });
                  setPublished(false);
                }}
              >
                {t.newStore} ＋
              </Button>
            </Row>
            <Card>
              <Txt size={23} bold>
                {newStore ? t.newStore : "Configurar loja"}
              </Txt>
              {storeForm}
              {!newStore && (
                <>
                  <Field
                    label="Descrição"
                    value={description}
                    onChangeText={setDescription}
                    multiline
                  />

                  <Field
                    label="Instagram (URL)"
                    value={instagram}
                    onChangeText={setInstagram}
                    autoCapitalize="none"
                  />
                  <Txt bold>Moeda da vitrine</Txt>
                  <Row>
                    {["BRL", "EUR", "USD", "GBP"].map((id) => (
                      <Button
                        key={id}
                        secondary={currency !== id}
                        onPress={() => setCurrency(id)}
                      >
                        {id}
                      </Button>
                    ))}
                  </Row>
                  <Txt bold>Idioma da vitrine</Txt>
                  <Row>
                    {[
                      ["pt-BR", "Português"],
                      ["en", "English"],
                      ["es", "Español"],
                    ].map(([id, label]) => (
                      <Button
                        key={id}
                        secondary={storeLocale !== id}
                        onPress={() => setStoreLocale(id)}
                      >
                        {label}
                      </Button>
                    ))}
                  </Row>
                  <OpeningHoursFields value={hours} onChange={setHours} />
                  <Field
                    label="Introdução da mensagem de WhatsApp (opcional)"
                    value={whatsappMessage}
                    onChangeText={setWhatsappMessage}
                    maxLength={500}
                    multiline
                  />
                  <Row>
                    <Button
                      secondary={!pickup}
                      onPress={() => setPickup(!pickup)}
                    >
                      {pickup
                        ? "✓ Retirada habilitada"
                        : "Retirada desabilitada"}
                    </Button>
                    <Button
                      secondary={!showPrices}
                      onPress={() => setShowPrices(!showPrices)}
                    >
                      {showPrices ? "✓ Mostrar preços" : "Preços sob consulta"}
                    </Button>
                  </Row>
                  {!newStore && selected && (
                    <StoreAppearance
                      key={selected.id}
                      store={selected}
                      onSaved={() => load(shop)}
                    />
                  )}
                  <Row>
                    <Button
                      secondary={!published}
                      onPress={() => setPublished(!published)}
                    >
                      {published ? "✓ Loja publicada" : "Loja oculta"}
                    </Button>
                    <Button
                      secondary={!delivery}
                      onPress={() => setDelivery(!delivery)}
                    >
                      {delivery ? "✓ Entrega habilitada" : "Somente retirada"}
                    </Button>
                    <Button
                      secondary={!stockVisible}
                      onPress={() => setStockVisible(!stockVisible)}
                    >
                      {stockVisible
                        ? "✓ Mostrar saldo permitido"
                        : "Ocultar saldo"}
                    </Button>
                  </Row>
                  {delivery && (
                    <Field
                      label={`Taxa de entrega (${currency})`}
                      value={fee}
                      onChangeText={setFee}
                      keyboardType="decimal-pad"
                    />
                  )}
                </>
              )}
              <Button disabled={busy} onPress={saveStore}>
                {t.save}
              </Button>
            </Card>
            {selected && (
              <Card>
                <Txt bold>Compartilhe sua vitrine</Txt>
                <QRCode
                  value={`${process.env.EXPO_PUBLIC_APP_URL || "http://localhost:8088"}/s/${selected.slug}`}
                  size={160}
                />
                <Txt
                  selectable
                >{`${process.env.EXPO_PUBLIC_APP_URL || "http://localhost:8088"}/s/${selected.slug}`}</Txt>
                <Txt muted size={12}>
                  Confira o endereço final de produção antes de imprimir o QR
                  code.
                </Txt>
              </Card>
            )}
          </>
        )}
        {tab === "team" && (
          <>
            <Card>
              <Txt size={23} bold>
                Acesso individual da equipe
              </Txt>
              <Txt muted>
                Convide pelo email. Escolha as lojas e as funções. A permissão
                de catálogo altera informações compartilhadas entre lojas.
              </Txt>
              <Field
                label="Email do funcionário"
                value={staffEmail}
                onChangeText={setStaffEmail}
                autoCapitalize="none"
              />
              <Row>
                {[
                  ["catalogue", "Cadastro compartilhado"],
                  ["products", "Preço e publicação"],
                  ["orders", "Pedidos"],
                  ["stock", "Estoque"],
                  ["settings", "Configurações"],
                  ["reports", "Relatórios"],
                ].map(([id, label]) => (
                  <Button
                    key={id}
                    secondary={!permissions.includes(id)}
                    onPress={() =>
                      setPermissions((p) =>
                        p.includes(id) ? p.filter((v) => v !== id) : [...p, id],
                      )
                    }
                  >
                    {label}
                  </Button>
                ))}
              </Row>
              <Row>
                {shops.map((s) => (
                  <Button
                    key={s.id}
                    secondary={!staffShops.includes(s.id)}
                    onPress={() =>
                      setStaffShops((p) =>
                        p.includes(s.id)
                          ? p.filter((v) => v !== s.id)
                          : [...p, s.id],
                      )
                    }
                  >
                    {s.name}
                  </Button>
                ))}
              </Row>
              <Button
                disabled={busy || !staffEmail}
                onPress={() =>
                  act(async () => {
                    const { data } = await db().auth.getSession();
                    const response = await fetch("/api/team", {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${data.session?.access_token}`,
                      },
                      body: JSON.stringify({
                        organizationId: org.id,
                        email: staffEmail,
                        permissions,
                        stores: staffShops,
                      }),
                    });
                    const json = await response.json();
                    if (!response.ok) throw new Error(json.error);
                  }, "Convite enviado. Acesso concedido conforme as funções selecionadas.")
                }
              >
                Convidar funcionário
              </Button>
            </Card>
            {members.map((m) => (
              <Card key={m.id}>
                <Txt selectable>{m.user_id}</Txt>
                <Txt muted>
                  {m.role === "owner"
                    ? "Proprietário"
                    : m.permissions.join(", ")}
                </Txt>
                {m.role !== "owner" && (
                  <Button
                    secondary
                    onPress={() =>
                      act(() =>
                        rpc("set_member", {
                          org: org.id,
                          member_user: m.user_id,
                          allowed: [],
                          shops: [],
                          remove_member: true,
                        }),
                      )
                    }
                  >
                    Revogar acesso
                  </Button>
                )}
              </Card>
            ))}
          </>
        )}
        {tab === "billing" && (
          <>
            {!billingEnabled && (
              <Notice message="Cobrança desativada durante os testes. Nenhum pagamento será iniciado por esta tela. Você pode testar os recursos disponíveis no plano atual." />
            )}
            <Card>
              <Txt size={24} bold>
                Plano {currentPlan?.name}
              </Txt>
              <Txt muted>
                Armazenamento: {(usage / 1024 ** 2).toFixed(1)} MB /{" "}
                {((currentPlan?.storage_bytes ?? 0) / 1024 ** 2).toFixed(0)} MB
              </Txt>
              {subscription && (
                <>
                  <Txt>Status: {subscription.status}</Txt>
                  <Txt>
                    Período pago até:{" "}
                    {subscription.paid_until
                      ? new Date(subscription.paid_until).toLocaleDateString()
                      : "Pagamento pendente"}
                  </Txt>
                  {subscription.cancel_at_period_end && (
                    <Notice message="Cancelamento agendado para o fim do período pago." />
                  )}
                </>
              )}
              <Txt muted>
                A redução preserva seus cadastros e limita a publicação. Falhas
                de renovação têm sete dias para regularização.
              </Txt>
            </Card>
            <Row style={{ alignItems: "stretch" }}>
              {plans.map((p) => (
                <Card key={p.id} style={{ flex: 1, minWidth: 230 }}>
                  <Txt size={24} bold>
                    {p.name}
                  </Txt>
                  <Txt size={30} bold>
                    {money(p.price_cents)}
                    <Txt muted size={13}>
                      /mês
                    </Txt>
                  </Txt>
                  <Txt>
                    {p.stores_limit} lojas · {p.products_limit} produtos
                  </Txt>
                  <Txt>
                    {p.users_limit} usuários · {p.photos_limit} fotos/produto
                  </Txt>
                  {p.id !== org.plan_id && (
                    <Button
                      disabled={busy || !billingEnabled}
                      onPress={() =>
                        billing(p.id === "free" ? "cancel" : "change", p.id)
                      }
                    >
                      {p.price_cents > (currentPlan?.price_cents ?? 0)
                        ? "Escolher plano"
                        : "Reduzir na renovação"}
                    </Button>
                  )}
                </Card>
              ))}
            </Row>
            {org.plan_id !== "free" && (
              <Button
                secondary
                disabled={busy || !billingEnabled}
                onPress={() => billing("cancel")}
              >
                Cancelar renovação ao fim do período pago
              </Button>
            )}
          </>
        )}
        {tab === "account" && <Profile />}
        {tab === "account" && (
          <Card>
            <Txt size={24} bold>
              {t.account}
            </Txt>
            <Txt muted>
              A desativação encerra seu acesso e interrompe as próximas
              renovações. Se você for proprietário, a empresa ficará
              indisponível para os clientes e para a equipe. Lojas, produtos,
              pedidos e histórico serão preservados para possível recuperação
              pelo administrador.
            </Txt>
            <Field
              label="Digite DESATIVAR para confirmar"
              value={confirmDelete}
              onChangeText={setConfirmDelete}
            />
            <Button
              disabled={confirmDelete !== "DESATIVAR" || busy}
              secondary
              onPress={() =>
                act(async () => {
                  const { data } = await db().auth.getSession();
                  const res = await fetch("/api/account", {
                    method: "DELETE",
                    headers: {
                      Authorization: `Bearer ${data.session?.access_token}`,
                    },
                  });
                  const json = await res.json();
                  if (!res.ok) throw new Error(json.error);
                  await db().auth.signOut();
                  router.replace("/");
                })
              }
            >
              Desativar minha conta
            </Button>
          </Card>
        )}
        {tab === "admin" && <PlanAdministration />}
        {tab === "admin" && (
          <Card>
            <Txt size={24} bold>
              Administração INNEXA
            </Txt>
            <Button
              onPress={() =>
                act(async () => setAdminData(await rpc("platform_overview")))
              }
            >
              Atualizar indicadores gerais
            </Button>
            {adminData && (
              <>
                <Row>
                  {Object.entries(adminData.metrics ?? {}).map(([k, v]) => (
                    <Card key={k}>
                      <Txt muted>{k}</Txt>
                      <Txt bold size={25}>
                        {String(v)}
                      </Txt>
                    </Card>
                  ))}
                </Row>
                {adminData.organizations?.map((o: any) => (
                  <Row key={o.id} style={{ justifyContent: "space-between" }}>
                    <Txt>
                      {o.name} · {o.plan_id}
                    </Txt>
                    {o.deactivated_at ? (
                      <Button
                        secondary
                        disabled={busy}
                        onPress={() =>
                          act(async () => {
                            const { data } = await db().auth.getSession();
                            const response = await fetch("/api/account", {
                              method: "POST",
                              headers: {
                                "Content-Type": "application/json",
                                Authorization: `Bearer ${data.session?.access_token}`,
                              },
                              body: JSON.stringify({
                                action: "reactivate",
                                userId: o.owner_id,
                              }),
                            });
                            const result = await response.json();
                            if (!response.ok) throw new Error(result.error);
                            setAdminData(await rpc("platform_overview"));
                          }, "Conta reativada. A recorrência cancelada não foi reiniciada.")
                        }
                      >
                        Reativar conta e empresa
                      </Button>
                    ) : (
                      <Button
                        secondary
                        onPress={() =>
                          act(() =>
                            rpc("platform_block", {
                              org: o.id,
                              blocked_value: !o.blocked,
                            }),
                          )
                        }
                      >
                        {o.blocked ? "Desbloquear" : "Bloquear"}
                      </Button>
                    )}
                  </Row>
                ))}
              </>
            )}
          </Card>
        )}
      </Page>
      {editor !== undefined && (
        <ProductEditor
          organization={org.id}
          store={shop}
          product={editor}
          currency={selected?.currency}
          onClose={() => setEditor(undefined)}
          onSaved={(warning) => {
            setEditor(undefined);
            setError(warning ?? "");
            load();
          }}
        />
      )}
      <Modal
        transparent
        visible={!!order}
        onRequestClose={() => setOrder(null)}
        animationType="fade"
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "#09152899",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <ScrollView
            style={{
              maxWidth: 700,
              width: "100%",
              maxHeight: "95%",
              backgroundColor: c.surface,
              borderRadius: 20,
            }}
            contentContainerStyle={{ padding: 24, gap: 18 }}
          >
            {order && (
              <>
                <Row style={{ justifyContent: "space-between" }}>
                  <Txt bold size={24}>
                    {order.reference}
                  </Txt>
                  <Button secondary onPress={() => setOrder(null)}>
                    Fechar
                  </Button>
                </Row>
                <Badge>{states[order.status]}</Badge>
                <Txt>{order.buyer_name}</Txt>
                <Txt muted>
                  {order.address} {order.buyer_note}
                </Txt>
                {order.order_items.map((i: any) => (
                  <Card key={i.id}>
                    <Txt bold>
                      {i.quantity}× {i.name} {i.variant_name}
                    </Txt>
                    <Txt muted>
                      {i.order_item_addons.map((a: any) => a.name).join(", ")}
                    </Txt>
                    <Txt>
                      {i.unit_price_cents == null
                        ? "Sob consulta"
                        : money(i.unit_price_cents * i.quantity)}
                    </Txt>
                    <Txt muted>{i.note}</Txt>
                    {i.stock_deducted > i.stock_restored && (
                      <Button
                        secondary={!restore.includes(i.id)}
                        onPress={() =>
                          setRestore((r) =>
                            r.includes(i.id)
                              ? r.filter((id) => id !== i.id)
                              : [...r, i.id],
                          )
                        }
                      >
                        {restore.includes(i.id)
                          ? "✓ Devolver ao cancelar"
                          : "Não devolver ao cancelar"}
                      </Button>
                    )}
                  </Card>
                ))}
                <Txt bold>
                  Total estimado:{" "}
                  {money(order.subtotal_cents + order.delivery_fee_cents)}
                  {order.has_inquiry ? " + sob consulta" : ""}
                </Txt>
                <Row>
                  {(order.status === "initiated"
                    ? ["received"]
                    : order.status === "received"
                      ? ["confirmed"]
                      : order.status === "confirmed"
                        ? ["preparing"]
                        : order.status === "preparing"
                          ? ["ready"]
                          : order.status === "ready"
                            ? ["completed"]
                            : []
                  ).map((next) => (
                    <Button
                      key={next}
                      disabled={busy}
                      onPress={() => orderStatus(next)}
                    >
                      {states[next]}
                    </Button>
                  ))}
                  {!["completed", "cancelled"].includes(order.status) && (
                    <Button
                      secondary
                      disabled={busy}
                      onPress={() => orderStatus("cancelled")}
                    >
                      Cancelar pedido
                    </Button>
                  )}
                </Row>
                <Txt muted size={12}>
                  Ao cancelar, apenas os itens marcados serão devolvidos ao
                  estoque.
                </Txt>
                {["confirmed", "preparing", "ready"].includes(order.status) && (
                  <Button secondary onPress={() => setEditingOrder(true)}>
                    Editar itens e quantidades
                  </Button>
                )}
                <Notice message={error} error />
              </>
            )}
          </ScrollView>
        </View>
      </Modal>
      {editingOrder && order && (
        <OrderEditor
          order={order}
          products={products}
          onClose={() => setEditingOrder(false)}
          onSaved={() => {
            setEditingOrder(false);
            setOrder(null);
            load();
          }}
        />
      )}
    </View>
  );
}
