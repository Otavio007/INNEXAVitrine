import { usePanelCopy } from "../lib/panelCopy";
import { emptyReviews, validReviews } from "../domain/googleReviews";
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Pressable,
  Linking,
  Platform,
  Modal,
  ScrollView,
  useWindowDimensions,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import QRCode from "react-native-qrcode-svg";
import { publicStoreUrl } from "../domain/public-url";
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
import { PanelLanguage } from "../ui/PanelLanguage";
import { MobileNavigation } from "../ui/MobileNavigation";
import { useLocale, PanelLocale, type Language } from "../lib/i18n";
import { money } from "../domain/commerce";
import {
  Customers,
  CustomerReminders,
  CustomerPermissions,
  RemoveBuyerName,
} from "../ui/Customers";
import { ProductEditor } from "../ui/ProductEditor";
import { OrderEditor } from "../ui/OrderEditor";
import { InventoryPanel, Sales } from "../ui/Inventory";
import { OrderStatusSelect } from "../ui/OrderStatusSelect";
import { OverviewMetrics, Reports } from "../ui/Reports";
import { TableIcon, TableRow } from "../ui/CompactTable";
import {
  PlanAccessContext,
  hasPlanFeature,
  type DashboardPlan,
} from "../ui/PlanAccess";
import { DashboardIcon, type DashboardTab } from "../ui/DashboardIcon";
import { Categories } from "../ui/Categories";
import { OpeningHoursFields } from "../ui/OpeningHoursFields";
import { AddressFields } from "../ui/AddressFields";
import { Checkbox } from "../ui/Checkbox";
import { StoreAppearance } from "../ui/StoreAppearance";
import {
  emptyAddress,
  validateAddress,
  formatAddress,
  type StoreAddress,
} from "../domain/address";
import { Profile } from "../ui/Profile";
import { OrganizationSettings } from "../ui/OrganizationSettings";
import { LegalLinks } from "../ui/LegalLinks";
import {
  BILLING_NOTICE_VERSION,
  legalCopy,
  SUPPORT_PHONE,
} from "../domain/legal";
import { PlanAdministration } from "../ui/PlanAdministration";
type RecordData = Record<string, any>;
const stateLabels: Record<string, string> = {
  pending: "Pendente",
  confirmed: "Confirmado",
  preparing: "Em preparação",
  ready: "Pronto",
  completed: "Concluído",
  cancelled: "Cancelado",
};
const nextOrderStage: Record<string, string> = {
  pending: "confirmed",
  confirmed: "preparing",
  preparing: "ready",
  ready: "completed",
};
function displayOrderStage(status: string) {
  return status === "initiated" || status === "received" ? "pending" : status;
}
export default function Dashboard() {
  const [language, setLanguage] = useState<Language>();
  return (
    <PanelLocale language={language}>
      <DashboardContent setLanguage={setLanguage} />
    </PanelLocale>
  );
}

function DashboardContent({
  setLanguage,
}: {
  setLanguage: (value: Language | undefined) => void;
}) {
  const tr = usePanelCopy();
  const states = Object.fromEntries(
    Object.entries(stateLabels).map(([id, label]) => [id, tr(label)]),
  );
  const orderStageOptions = Object.entries(states).map(([value, label]) => ({
    value,
    label,
  }));
  const { t, lang } = useLocale();
  const formatMoney = (value: number, currency = "BRL") =>
    money(value, currency, lang === "pt" ? "pt-BR" : lang);
  const { c, toggle } = useTheme();
  const compact = useCompact();
  const [menuOpen, setMenuOpen] = useState(false);
  const pageRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    if (!compact) setMenuOpen(false);
  }, [compact]);
  const [loading, setLoading] = useState(true);
  const { plan: requestedPlan } = useLocalSearchParams<{ plan?: string }>();
  const selectedPlan =
    requestedPlan === "pro" || requestedPlan === "business"
      ? requestedPlan
      : undefined;
  const checkoutStarted = useRef(false);
  const [checkoutRedirecting, setCheckoutRedirecting] = useState(false);
  const [billingChoice, setBillingChoice] = useState<string | null>(null);
  const [renewalAccepted, setRenewalAccepted] = useState(false);
  const [billingReady, setBillingReady] = useState(false);
  const [billingEnabled, setBillingEnabled] = useState(false);
  const [billingSyncEnabled, setBillingSyncEnabled] = useState(false);
  const [tab, setTab] = useState(
    requestedPlan === "pro" || requestedPlan === "business"
      ? "billing"
      : "overview",
  );
  const [org, setOrg] = useState<RecordData | null>(null);
  const [shops, setShops] = useState<RecordData[]>([]);
  const [shop, setShop] = useState("");
  const [products, setProducts] = useState<RecordData[]>([]);
  const [orders, setOrders] = useState<RecordData[]>([]);
  const [diningBills, setDiningBills] = useState<RecordData[]>([]);
  const [plans, setPlans] = useState<RecordData[]>([]);
  const chosenPlan = plans.find((p) => p.id === billingChoice);
  const [members, setMembers] = useState<RecordData[]>([]);
  const [currentUser, setCurrentUser] = useState("");
  const [savingLanguage, setSavingLanguage] = useState(false);
  const languagePicker = (
    <PanelLanguage
      busy={savingLanguage || !currentUser}
      change={async (next) => {
        if (!currentUser || savingLanguage) return;
        setSavingLanguage(true);
        try {
          const { error } = await db()
            .from("profiles")
            .upsert({ id: currentUser, locale: next });
          if (error) throw error;
          setLanguage(next);
        } catch {
          setError(tr("Não foi possível salvar o idioma."));
        } finally {
          setSavingLanguage(false);
        }
      }}
    />
  );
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
  const { width: viewportWidth } = useWindowDimensions();
  const [nextOrderStatus, setNextOrderStatus] = useState("");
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
  const [color, setColor] = useState("#14213D");
  const [delivery, setDelivery] = useState(false);
  const [fee, setFee] = useState("0");
  const [stockVisible, setStockVisible] = useState(false);
  const [newStore, setNewStore] = useState(false);
  const [storeEditorOpen, setStoreEditorOpen] = useState(false);
  const [memberConfirm, setMemberConfirm] = useState<RecordData | null>(null);
  const [storeConfirm, setStoreConfirm] = useState<RecordData | null>(null);
  const [currency, setCurrency] = useState("BRL");
  const [storeLocale, setStoreLocale] = useState("pt-BR");
  const [instagram, setInstagram] = useState("");
  const [pickup, setPickup] = useState(true);
  const [google, setGoogle] = useState(emptyReviews);
  const [phoneRequired, setPhoneRequired] = useState(false);
  const [cartEnabled, setCartEnabled] = useState(true);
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
  const canAccessStore = (permission: string) =>
    Boolean(
      admin ||
      membership?.role === "owner" ||
      (membership?.active !== false &&
        membership?.permissions?.includes(permission) &&
        membership?.store_ids?.includes(shop)),
    );
  const googleEnabled =
    (org?.plan_id === "pro" || org?.plan_id === "business") &&
    shops.some(
      (s) => typeof s.store_settings?.google_show_profile === "boolean",
    );
  const contactsReady = shops.some(
    (s) => typeof s.store_settings?.phone_required === "boolean",
  );
  const canOrders = canAccessStore("orders"),
    canCustomers =
      contactsReady &&
      ["pro", "business"].includes(org?.plan_id) &&
      canAccessStore("customers");
  const canAccessReports = canAccessStore("reports");
  const canAccessStock = canAccessStore("stock") || canAccessReports;
  const nav: [DashboardTab, string][] = [
    ["overview", t.dashboard],
    ["inventory", tr("Inventário")],
    ...((canOrders ? [["orders", t.orders]] : []) as [DashboardTab, string][]),
    ...((canCustomers ? [["customers", tr("Clientes")]] : []) as [
      DashboardTab,
      string,
    ][]),
    ["stores", t.stores],
    ["products", t.products],
    ["categories", tr("Categorias")],
    ["team", t.team],
    ["billing", t.billing],
  ];
  const footerNav: [DashboardTab, string][] = [
    ["account", t.account],
    ["support", legalCopy[lang].support],
  ];
  if (admin) nav.push(["admin", tr("Admin INNEXA")]);
  async function load(preferred?: string) {
    if (!configured) {
      setLoading(false);
      return;
    }
    try {
      const client = db();
      const { data: session } = await client.auth.getSession();
      if (!session.session) {
        router.replace(
          selectedPlan
            ? { pathname: "/auth", params: { plan: selectedPlan } }
            : "/auth",
        );
        return;
      }
      const results = await Promise.all([
        client.from("organizations").select("*").order("created_at").limit(1),
        client
          .from("plans")
          .select("*,plan_features(feature,enabled)")
          .order("price_cents"),
        client.rpc("is_platform_admin"),
        currentUser === session.session.user.id
          ? null
          : client
              .from("profiles")
              .select("locale")
              .eq("id", session.session.user.id)
              .maybeSingle(),
      ]);
      if (results[0].error) throw results[0].error;
      if (results[1].error) throw results[1].error;
      if (results[3]) {
        // Legacy pt-BR is the database default. Explicit selections use pt/en/es.
        const preferred = results[3].data?.locale;
        setLanguage(
          preferred === "pt" || preferred === "en" || preferred === "es"
            ? preferred
            : undefined,
        );
      }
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
      const membersResult = await client
        .from("organization_members")
        .select("*")
        .eq("organization_id", organization.id);
      const canReadOrders =
        !!results[2].data ||
        organization.owner_id === session.session.user.id ||
        membersResult.data?.some(
          (m) =>
            m.user_id === session.session.user.id &&
            m.active &&
            m.permissions?.includes("orders") &&
            m.store_ids?.includes(storeId),
        );
      const ready = stores.data?.some(
        (s) => typeof s.store_settings?.phone_required === "boolean",
      );
      const data = await Promise.all([
        client
          .from("products")
          .select(
            "*,categories(name),product_images(*),product_variants(*),product_addon_groups(*,addon_groups(*,addon_options(*))),store_products(*,store_variants(*),product_quantity_prices(*))",
          )
          .eq("organization_id", organization.id)
          .order("created_at", { ascending: false }),
        canReadOrders
          ? client
              .from("orders")
              .select(
                "id,organization_id,store_id,reference,status,buyer_name,buyer_note,address,fulfillment,payment_preference,subtotal_cents,delivery_fee_cents,has_inquiry,version,confirmed_at,created_at,closed_at,table_number," +
                  (ready ? "buyer_cpf_masked,buyer_phone," : "") +
                  "order_items(*,order_item_addons(*))",
              )
              .eq("store_id", storeId || "00000000-0000-0000-0000-000000000000")
              .order("created_at", { ascending: false })
              .limit(100)
          : { data: [], error: null },
        membersResult,
        client
          .from("subscriptions")
          .select("*")
          .eq("organization_id", organization.id)
          .order("created_at", { ascending: false })
          .limit(1)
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
      if (
        stores.data?.find((s) => s.id === storeId)?.segment === "food" &&
        canReadOrders
      ) {
        const summary = await client.rpc("dining_bills", { shop: storeId });
        if (summary.error) throw summary.error;
        setDiningBills(summary.data ?? []);
      } else {
        setDiningBills([]);
      }
      if (organization.owner_id === session.session.user.id) {
        const response = await fetch(
          "/api/team?organizationId=" + encodeURIComponent(organization.id),
          {
            headers: {
              Authorization: "Bearer " + session.session.access_token,
            },
          },
        );
        const value = await response.json();
        if (!response.ok) throw new Error(value.error);
        setMembers(value.members);
      } else {
        setMembers(data[2].data ?? []);
      }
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
    if (!configured) return;
    db()
      .auth.getSession()
      .then(({ data }) =>
        fetch("/api/billing", {
          headers: { Authorization: "Bearer " + data.session?.access_token },
        }),
      )
      .then((response) => (response.ok ? response.json() : null))
      .then((value) => {
        setBillingEnabled(value?.enabled === true);
        setBillingSyncEnabled(value?.syncEnabled === true);
      })
      .catch(() => setBillingEnabled(false))
      .finally(() => setBillingReady(true));
  }, []);
  useEffect(() => {
    if (
      loading ||
      !org ||
      busy ||
      error ||
      !billingReady ||
      !selectedPlan ||
      checkoutStarted.current
    )
      return;
    checkoutStarted.current = true;
    setTab("billing");
    if (
      org.owner_id !== currentUser ||
      (subscription?.paid_until &&
        new Date(subscription.paid_until) > new Date())
    )
      return;
    if (!billingEnabled) {
      setError(
        tr(
          "Sua loja foi criada. A contratação está temporariamente indisponível; tente novamente em Planos.",
        ),
      );
      return;
    }
    setRenewalAccepted(false);
    setBillingChoice(selectedPlan);
  }, [
    loading,
    org?.id,
    currentUser,
    busy,
    error,
    billingReady,
    billingEnabled,
    selectedPlan,
  ]);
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
    setPhoneRequired(!!selected.store_settings?.phone_required);
    const cfg = selected.store_settings;
    setGoogle({
      profile: cfg?.google_profile_url ?? "",
      review: cfg?.google_review_url ?? "",
      showProfile: !!cfg?.google_show_profile,
      showReview: !!cfg?.google_show_review,
      afterOrder: !!cfg?.google_after_order,
    });
    setCartEnabled(selected.store_settings?.cart_enabled ?? true);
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
  async function act(fn: () => Promise<unknown>, success = tr("Salvo.")) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await fn();
      await load();
      setNotice(success);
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
          `${tr("A loja foi criada, mas o endereço não foi salvo: ")}${(e as Error).message}${tr(". Complete o endereço nas configurações.")}`,
        );
      }
    }, tr("Sua loja foi criada. Cadastre os produtos e publique quando estiver pronta."));
  }
  async function saveStore() {
    const reviewSettings = {
      ...google,
      profile: google.profile.trim(),
      review: google.review.trim(),
    };
    if (googleEnabled && !validReviews(reviewSettings)) {
      setError(
        tr(
          "Confira os links do Google e preencha os necessários para as opções marcadas.",
        ),
      );
      return;
    }
    if (segment !== "food" && !pickup && !delivery) {
      setError(tr("Ative entrega ou retirada."));
      return;
    }
    if (!/^#[0-9a-f]{6}$/i.test(color)) {
      setError(tr("Use uma cor no formato #2563EB."));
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
            phone_required: phoneRequired,
            ...(googleEnabled ? { google: reviewSettings } : {}),
            cart_enabled: cartEnabled,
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
    if (success) {
      setNewStore(false);
      setStoreEditorOpen(false);
    }
  }
  async function billing(
    action: string,
    plan?: string,
    acknowledgement?: { accepted: boolean; version: string; price: number },
  ) {
    let incompleteSync = false;
    const saved = await act(
      async () => {
        const { data } = await db().auth.getSession();
        const response = await fetch("/api/billing", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${data.session?.access_token}`,
          },
          body: JSON.stringify({
            organizationId: org!.id,
            action,
            plan,
            acknowledgement,
          }),
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        if (json.url) {
          if (Platform.OS === "web") window.location.assign(json.url);
          else await Linking.openURL(json.url);
        }
        incompleteSync = action === "sync" && json.complete === false;
      },
      action === "cancel"
        ? tr(
            "Renovação cancelada. O acesso permanece até o fim do período pago.",
          )
        : action === "sync"
          ? tr(
              "Situação consultada no Mercado Pago. O plano depende de pagamento confirmado.",
            )
          : tr(
              "Solicitação processada. O plano será atualizado conforme o pagamento e o período contratado.",
            ),
    );
    if (saved && incompleteSync)
      setNotice(
        tr(
          "Conferência em andamento. Atualize novamente para consultar as próximas cobranças.",
        ),
      );
  }
  const displayedOrderStage = order ? displayOrderStage(order.status) : "";
  const followingStage = nextOrderStage[displayedOrderStage];
  const canSaveOrderStage = Boolean(
    followingStage &&
    (nextOrderStatus === followingStage || nextOrderStatus === "cancelled"),
  );
  async function orderStatus(next: string) {
    if (!order || busy || !canSaveOrderStage || next !== nextOrderStatus)
      return;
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
      <Field label={tr("Nome da loja")} value={name} onChangeText={setName} />
      <Field
        label={tr("URL da vitrine (nome que vai aparecer no link)")}
        value={slug}
        onChangeText={(v) =>
          setSlug(v.toLowerCase().replace(/[^a-z0-9-]/g, ""))
        }
      />
      <Field
        label={tr("WhatsApp com país e DDD")}
        value={phone}
        onChangeText={setPhone}
        placeholder="5519999999999"
        keyboardType="phone-pad"
      />
      <AddressFields value={addressDetails} onChange={setAddressDetails} />
      <Txt bold>{tr("Modelo da vitrine")}</Txt>
      <Row>
        <Button
          secondary={segment !== "retail"}
          onPress={() => setSegment("retail")}
        >
          {tr("Comércio")}
        </Button>
        <Button
          secondary={segment !== "food"}
          onPress={() => setSegment("food")}
        >
          {tr("Alimentação")}
        </Button>
      </Row>
      <Txt muted size={12}>
        {tr(
          "Comércio: catálogo em grade. Alimentação: cardápio em lista, organizado por categorias. Os dois mantêm as cores escolhidas para a sua vitrine.",
        )}
      </Txt>
    </>
  );
  if (checkoutRedirecting)
    return (
      <Page>
        <Card>
          <Txt bold>{tr("Continuando para o pagamento...")}</Txt>
          <Txt muted>
            {tr("Seu plano será liberado após a confirmação do pagamento.")}
          </Txt>
        </Card>
      </Page>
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
            {tr("Painel INNEXA Vitrine")}
          </Txt>
          <Notice
            message={tr(
              "Configure as variáveis do Supabase e execute as migrações para habilitar o painel. Nenhum dado fictício é apresentado como dado da sua empresa.",
            )}
          />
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
          {languagePicker}
          <Badge>{tr("PRIMEIROS PASSOS")}</Badge>
          <Txt size={30} bold>
            {tr("Vamos criar sua primeira loja.")}
          </Txt>
          {selectedPlan && (
            <Txt muted>
              {tr("Plano")} {selectedPlan === "pro" ? "Pro" : "Business"}{" "}
              {tr(
                "selecionado. Após criar a loja, você continuará para o pagamento no Mercado Pago.",
              )}
            </Txt>
          )}
          {storeForm}
          <Notice message={error} error />
          <Button
            disabled={busy || !name || slug.length < 3 || !phone}
            onPress={setup}
          >
            {busy
              ? tr("Criando loja...")
              : selectedPlan
                ? tr("Criar loja e ir para pagamento")
                : tr("Criar loja gratuita")}
          </Button>
        </Card>
      </Page>
    );
  const navItem = ([id, label]: [DashboardTab, string]) => (
    <Pressable
      key={id}
      accessibilityRole="button"
      accessibilityState={{ selected: tab === id }}
      onPress={() => {
        setMenuOpen(false);
        if (id === "support") {
          void Linking.openURL(`https://wa.me/${SUPPORT_PHONE}`);
          return;
        }
        if (compact) pageRef.current?.scrollTo({ y: 0, animated: false });
        setTab(id);
        setStoreEditorOpen(false);
        setNewStore(false);
        setError("");
        setNotice("");
      }}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 9,
        paddingVertical: 10,
        minHeight: compact ? 44 : undefined,
        paddingHorizontal: 12,
        borderRadius: 10,
        backgroundColor: tab === id ? c.light : "transparent",
      }}
    >
      <DashboardIcon tab={id} color={tab === id ? c.accent : c.muted} />
      <Txt bold={tab === id} style={{ color: tab === id ? c.accent : c.muted }}>
        {label}
      </Txt>
    </Pressable>
  );
  const canViewOverviewStats =
    canAccessReports &&
    (!currentPlan?.plan_features ||
      hasPlanFeature(currentPlan as DashboardPlan, "statistics"));
  const overviewMetrics = [
    [t.products, products.length],
    [
      tr("Disponíveis nesta loja"),
      products.filter((p) =>
        p.store_products.some(
          (sp: RecordData) =>
            sp.store_id === shop && sp.available && sp.published,
        ),
      ).length,
    ],
  ] as const;
  const logo = (
    <Pressable
      accessibilityRole="link"
      onPress={() => {
        setMenuOpen(false);
        router.push("/");
      }}
    >
      <Txt size={compact ? 20 : 23} bold>
        innexa <Txt style={{ color: c.accent }}>vitrine</Txt>
      </Txt>
    </Pressable>
  );
  const accountActions = (
    <Row
      style={
        compact
          ? { justifyContent: "space-between", paddingHorizontal: 12 }
          : undefined
      }
    >
      <Pressable accessibilityRole="button" hitSlop={8} onPress={toggle}>
        <Txt muted>{tr("◐ Tema")}</Txt>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        hitSlop={8}
        onPress={() => {
          setMenuOpen(false);
          void db()
            .auth.signOut()
            .then(() => router.replace("/auth"));
        }}
      >
        <Txt muted>{t.logout}</Txt>
      </Pressable>
    </Row>
  );
  const dashboard = (
    <View
      style={{
        flex: 1,
        backgroundColor: c.bg,
        flexDirection: compact ? "column" : "row",
      }}
    >
      {compact ? (
        <MobileNavigation
          open={menuOpen}
          setOpen={setMenuOpen}
          logo={logo}
          plan={<Badge>{tr(currentPlan?.name ?? org.plan_id)}</Badge>}
        >
          {nav.map(navItem)}
          <View
            style={{
              borderTopWidth: 1,
              borderColor: c.border,
              paddingTop: 8,
              marginTop: 8,
              gap: 3,
            }}
          >
            {footerNav.map(navItem)}
          </View>
          <View
            style={{
              borderTopWidth: 1,
              borderColor: c.border,
              paddingTop: 14,
              marginTop: 10,
              gap: 22,
            }}
          >
            <View style={{ paddingHorizontal: 12 }}>{languagePicker}</View>
            {accountActions}
          </View>
        </MobileNavigation>
      ) : (
        <View
          style={{
            width: 238,
            backgroundColor: c.surface,
            borderRightWidth: 1,
            borderColor: c.border,
            padding: 20,
            gap: 18,
            minHeight: 0,
          }}
        >
          {logo}
          <Row style={{ justifyContent: "space-between" }}>
            <Badge>{tr(currentPlan?.name ?? org.plan_id)}</Badge>
            {languagePicker}
          </Row>
          <ScrollView style={{ flex: 1, minHeight: 0 }}>
            <View style={{ gap: 8 }}>{nav.map(navItem)}</View>
          </ScrollView>
          <View
            style={{ borderTopWidth: 1, borderColor: c.border, paddingTop: 8 }}
          >
            <View style={{ gap: 4 }}>{footerNav.map(navItem)}</View>
          </View>
          {accountActions}
        </View>
      )}
      <Page scrollRef={pageRef}>
        <Row style={{ justifyContent: "space-between" }}>
          <View>
            <Txt muted size={12}>
              {org.name.toUpperCase()}
            </Txt>
            <Txt size={32} bold>
              {[...nav, ...footerNav].find((n) => n[0] === tab)?.[1]}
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
        {tab !== "stores" && (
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
        )}
        <Notice message={error} error />
        <Notice message={notice} />
        {tab === "overview" && (
          <>
            {contactsReady && org.owner_id === currentUser && (
              <CustomerReminders key={org.id} company={org.id} />
            )}
            {canViewOverviewStats ? (
              <Reports
                key={shop}
                store={shop}
                currency={selected?.currency}
                metrics={overviewMetrics}
              />
            ) : (
              <>
                <OverviewMetrics metrics={overviewMetrics} />
                {canAccessReports && (
                  <Notice
                    message=""
                    error
                    requirement={{ feature: "statistics" }}
                  />
                )}
              </>
            )}
            {canViewOverviewStats && (
              <Sales key={shop + "-sales"} store={shop} refresh={0} />
            )}
            {canOrders && (
              <Card>
                <Txt bold>{tr("Solicitações recentes")}</Txt>
                {orders.slice(0, 5).map((o) => (
                  <Pressable
                    key={o.id}
                    onPress={() => {
                      setOrder(o);
                      setNextOrderStatus("");
                      setRestore([]);
                    }}
                  >
                    <Row style={{ justifyContent: "space-between" }}>
                      <View>
                        <Txt bold>{o.reference}</Txt>
                        <Txt muted>{o.buyer_name}</Txt>
                      </View>
                      <Badge>{states[displayOrderStage(o.status)]}</Badge>
                    </Row>
                  </Pressable>
                ))}
                {!orders.length && (
                  <Txt muted>{tr("Suas solicitações aparecerão aqui.")}</Txt>
                )}
              </Card>
            )}
            <Row>
              <Button
                onPress={() => {
                  setTab("products");
                  setEditor(null);
                }}
              >
                {t.newProduct} +
              </Button>
              <Button secondary onPress={() => setTab("stores")}>
                {tr("Personalizar loja")}
              </Button>
            </Row>
          </>
        )}
        {tab === "categories" && (
          <Categories
            organization={org.id}
            canEdit={Boolean(canEditCatalogue)}
          />
        )}
        {tab === "inventory" && (
          <InventoryPanel
            key={shop}
            store={shop}
            canAccessReports={canAccessReports}
            canAccessStock={canAccessStock}
            onAdjusted={() => {
              void load(shop);
            }}
          />
        )}
        {tab === "products" && (
          <>
            <Row style={{ justifyContent: "space-between" }}>
              <Txt muted>
                {products.length} / {currentPlan?.products_limit}{" "}
                {tr("produtos por assinatura")}
              </Txt>
              <Button onPress={() => setEditor(null)}>{t.newProduct} ＋</Button>
            </Row>
            <Field
              label={tr("Buscar por nome, SKU ou categoria")}
              value={productSearch}
              onChangeText={setProductSearch}
            />
            <View>
              <TableRow heading>
                <Txt bold size={12} style={{ flex: 1 }}>
                  {tr("Produto")}
                </Txt>
                <Txt
                  bold
                  size={12}
                  style={{ width: compact ? 85 : 130, textAlign: "right" }}
                >
                  {tr("Preço")}
                </Txt>
                <Txt bold size={12} style={{ width: 34, textAlign: "right" }}>
                  {tr("Editar")}
                </Txt>
              </TableRow>
              {products
                .filter((p) =>
                  (p.name + " " + p.sku + " " + (p.categories?.name ?? ""))
                    .toLocaleLowerCase()
                    .includes(productSearch.trim().toLocaleLowerCase()),
                )
                .map((p) => {
                  const sp = p.store_products.find(
                    (entry: RecordData) => entry.store_id === shop,
                  );
                  const stockSummary =
                    sp &&
                    (sp.stock_mode === "untracked"
                      ? tr("Sem controle")
                      : p.product_variants?.length
                        ? p.product_variants.length +
                          (p.product_variants.length === 1
                            ? tr(" variação")
                            : tr(" variações"))
                        : tr("Saldo: ") + sp.stock);
                  return (
                    <TableRow key={p.id}>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Txt bold size={13}>
                          {p.name}
                        </Txt>
                        <Txt muted size={11}>
                          {[
                            p.categories?.name,
                            sp
                              ? sp.published
                                ? tr("Publicado")
                                : tr("Oculto")
                              : tr("Não vinculado"),
                            stockSummary,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </Txt>
                      </View>
                      <Txt
                        size={12}
                        style={{
                          width: compact ? 85 : 130,
                          textAlign: "right",
                        }}
                      >
                        {sp
                          ? sp.inquiry
                            ? tr("Sob consulta")
                            : formatMoney(
                                sp.sale_price_cents ?? sp.price_cents,
                                selected?.currency,
                              )
                          : "—"}
                      </Txt>
                      <TableIcon
                        icon="edit"
                        label={tr("Editar ") + p.name}
                        onPress={() => setEditor(p)}
                      />
                    </TableRow>
                  );
                })}
            </View>
          </>
        )}
        {tab === "customers" && canCustomers && (
          <Customers
            key={org.id + shop}
            company={org.id}
            business={org.plan_id === "business"}
            owner={org.owner_id === currentUser}
            editable={canAccessStore("customers_edit")}
            orders={canOrders}
          />
        )}
        {tab === "orders" && canOrders && (
          <>
            {selected?.segment === "food" && (
              <>
                <Txt bold size={19}>
                  {tr("Comandas abertas")}
                </Txt>
                <Txt muted size={12}>
                  {tr(
                    "Total dos pedidos abertos do mesmo CPF e mesa. Pedidos concluídos e cancelados não entram nesta soma; cada pedido mantém seu histórico e confirmação individual.",
                  )}
                </Txt>
                {diningBills.map((bill) => (
                  <Card key={bill.key}>
                    <Row style={{ justifyContent: "space-between" }}>
                      <Txt bold>
                        {tr("Mesa")} {bill.table_number} · {bill.customer_name}
                      </Txt>
                      <Txt bold>
                        {formatMoney(
                          Number(bill.total_cents),
                          selected?.currency,
                        )}
                        {bill.has_inquiry ? tr(" + sob consulta") : ""}
                      </Txt>
                    </Row>
                    <Txt muted size={12}>
                      {bill.masked_cpf} · {bill.order_count} pedido(s)
                    </Txt>
                    <Txt muted size={12}>
                      {bill.references.join(" · ")}
                    </Txt>
                  </Card>
                ))}
                {!diningBills.length && (
                  <Txt muted>{tr("Nenhuma comanda aberta.")}</Txt>
                )}
              </>
            )}
            <Txt muted>
              {tr(
                "Últimas 100 solicitações desta loja. Clique para ver detalhes e atualizar.",
              )}
            </Txt>
            <Field
              label={tr("Buscar por referência, cliente ou mesa")}
              value={orderSearch}
              onChangeText={setOrderSearch}
            />
            <Row>
              <Button
                secondary={orderFilter !== ""}
                onPress={() => setOrderFilter("")}
              >
                {tr("Todos")}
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
            <Row style={{ gap: 10, alignItems: "stretch" }}>
              {orders
                .filter(
                  (o) =>
                    (!orderFilter ||
                      displayOrderStage(o.status) === orderFilter) &&
                    `${o.reference} ${o.buyer_name} ${o.table_number ? tr("Mesa ") + o.table_number : ""}`
                      .toLocaleLowerCase()
                      .includes(orderSearch.trim().toLocaleLowerCase()),
                )
                .map((o) => (
                  <Pressable
                    accessibilityRole="button"
                    style={{
                      width:
                        viewportWidth >= 1050
                          ? "32%"
                          : viewportWidth >= 650
                            ? "48%"
                            : "100%",
                    }}
                    key={o.id}
                    onPress={() => {
                      setOrder(o);
                      setRestore([]);
                    }}
                  >
                    <Card style={{ padding: 12, gap: 5, minHeight: 100 }}>
                      <Row style={{ justifyContent: "space-between", gap: 4 }}>
                        <View>
                          <Txt bold>{o.reference}</Txt>
                          <Txt muted>
                            {o.buyer_name}
                            {o.table_number
                              ? tr(" · Mesa ") + o.table_number
                              : ""}{" "}
                            ·{" "}
                            {new Date(o.created_at).toLocaleDateString(
                              lang === "pt" ? "pt-BR" : lang,
                            )}
                          </Txt>
                        </View>
                        <Badge>{states[displayOrderStage(o.status)]}</Badge>
                        <Txt bold>
                          {formatMoney(
                            o.subtotal_cents + o.delivery_fee_cents,
                            selected?.currency,
                          )}
                          {o.has_inquiry ? tr(" + sob consulta") : ""}
                        </Txt>
                      </Row>
                    </Card>
                  </Pressable>
                ))}
            </Row>
            {!orders.length && (
              <Card>
                <Txt muted>{tr("Nenhuma solicitação.")}</Txt>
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
                  setStoreEditorOpen(true);
                  setNewStore(true);
                  setDescription("");
                  setInstagram("");
                  setSegment("retail");
                  setCurrency("BRL");
                  setStoreLocale("pt-BR");
                  setHours({});
                  setDelivery(false);
                  setPickup(true);
                  setPhoneRequired(false);
                  setGoogle(emptyReviews);
                  setCartEnabled(true);
                  setShowPrices(true);
                  setStockVisible(false);
                  setFee("0");
                  setWhatsappMessage("");
                  setColor("#14213D");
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
            {!storeEditorOpen &&
              shops.map((store) => (
                <Card key={store.id}>
                  <Row style={{ justifyContent: "space-between" }}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Txt bold size={17}>
                        {store.name}
                      </Txt>
                      <Txt muted size={12}>
                        /{store.slug} ·{" "}
                        {store.segment === "food"
                          ? tr("Cardápio")
                          : tr("Catálogo")}
                      </Txt>
                    </View>
                    <Badge>
                      {store.blocked
                        ? tr("Bloqueada")
                        : store.published
                          ? tr("Ativa")
                          : tr("Desativada / oculta")}
                    </Badge>
                  </Row>
                  <Row>
                    <Button
                      secondary
                      onPress={() => {
                        setNewStore(false);
                        setStoreEditorOpen(true);
                        load(store.id);
                      }}
                    >
                      {tr("Editar loja")}
                    </Button>
                    {store.published && !store.blocked && (
                      <Button
                        secondary
                        onPress={() => router.push(`/s/${store.slug}`)}
                      >
                        {tr("Ver vitrine ↗")}
                      </Button>
                    )}
                    <Button
                      secondary
                      disabled={busy || store.blocked}
                      onPress={() => setStoreConfirm(store)}
                    >
                      {store.published
                        ? tr("Desativar loja")
                        : tr("Ativar loja")}
                    </Button>
                  </Row>
                  {storeConfirm?.id === store.id && (
                    <>
                      <Txt muted>
                        {store.published
                          ? tr(
                              "A vitrine ficará indisponível ao público. Produtos, pedidos e configurações serão preservados.",
                            )
                          : tr(
                              "A vitrine voltará a ficar disponível ao público, respeitando os limites do plano.",
                            )}
                      </Txt>
                      <Row>
                        <Button
                          disabled={busy}
                          onPress={() =>
                            act(
                              async () => {
                                const { data } = await db().auth.getSession();
                                const response = await fetch("/api/stores", {
                                  method: "PATCH",
                                  headers: {
                                    "Content-Type": "application/json",
                                    Authorization:
                                      "Bearer " + data.session?.access_token,
                                  },
                                  body: JSON.stringify({
                                    storeId: store.id,
                                    published: !store.published,
                                  }),
                                });
                                const result = await response.json();
                                if (!response.ok) throw new Error(result.error);
                                setStoreConfirm(null);
                              },
                              store.published
                                ? tr("Loja desativada. Dados preservados.")
                                : tr("Loja ativada."),
                            )
                          }
                        >
                          {tr("Confirmar")}{" "}
                          {store.published ? tr("desativação") : tr("ativação")}
                        </Button>
                        <Button
                          secondary
                          disabled={busy}
                          onPress={() => setStoreConfirm(null)}
                        >
                          {tr("Cancelar")}
                        </Button>
                      </Row>
                    </>
                  )}
                </Card>
              ))}
            {!storeEditorOpen && !shops.length && (
              <Card>
                <Txt muted>{tr("Nenhuma loja cadastrada.")}</Txt>
              </Card>
            )}
            {storeEditorOpen && (
              <>
                <Button
                  secondary
                  onPress={() => {
                    setStoreEditorOpen(false);
                    setNewStore(false);
                    load(shop);
                  }}
                >
                  {tr("← Voltar para lojas")}
                </Button>
                <Card>
                  <Txt size={23} bold>
                    {newStore ? t.newStore : tr("Configurar loja")}
                  </Txt>
                  {storeForm}
                  {googleEnabled && (
                    <View style={{ gap: 8 }}>
                      <Txt bold>{tr("Avaliações do Google")}</Txt>
                      <Txt muted size={12}>
                        {tr(
                          "Copie o link de compartilhamento do Google Maps e o link para pedir avaliações do Perfil da Empresa. Preencha apenas os links que for usar.",
                        )}
                      </Txt>
                      <Row>
                        <Field
                          label={tr("Link do perfil no Google Maps")}
                          autoCapitalize="none"
                          autoCorrect={false}
                          keyboardType="url"
                          maxLength={2048}
                          value={google.profile}
                          onChangeText={(profile) =>
                            setGoogle((g) => ({ ...g, profile }))
                          }
                        />
                        <Field
                          label={tr("Link para escrever uma avaliação")}
                          autoCapitalize="none"
                          autoCorrect={false}
                          keyboardType="url"
                          maxLength={2048}
                          value={google.review}
                          onChangeText={(review) =>
                            setGoogle((g) => ({ ...g, review }))
                          }
                        />
                      </Row>
                      <Row>
                        <Checkbox
                          label={tr("Mostrar “Ver avaliações”")}
                          checked={google.showProfile}
                          onChange={(showProfile) =>
                            setGoogle((g) => ({ ...g, showProfile }))
                          }
                        />
                        <Checkbox
                          label={tr("Mostrar “Avaliar no Google”")}
                          checked={google.showReview}
                          onChange={(showReview) =>
                            setGoogle((g) => ({ ...g, showReview }))
                          }
                        />
                        <Checkbox
                          label={tr("Convidar a avaliar após o pedido")}
                          checked={google.afterOrder}
                          onChange={(afterOrder) =>
                            setGoogle((g) => ({ ...g, afterOrder }))
                          }
                        />
                      </Row>
                      <Txt muted size={12}>
                        {tr(
                          "O convite aparece na confirmação do pedido quando o carrinho está habilitado.",
                        )}
                      </Txt>
                    </View>
                  )}
                  {!newStore && (
                    <>
                      <Field
                        label={tr("Descrição")}
                        value={description}
                        onChangeText={setDescription}
                        multiline
                      />

                      <Field
                        label={tr("Instagram (URL)")}
                        value={instagram}
                        onChangeText={setInstagram}
                        autoCapitalize="none"
                      />
                      <Txt bold>{tr("Moeda da vitrine")}</Txt>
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
                      <Txt bold>{tr("Idioma da vitrine")}</Txt>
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
                        label={tr(
                          "Introdução da mensagem de WhatsApp (opcional)",
                        )}
                        value={whatsappMessage}
                        onChangeText={setWhatsappMessage}
                        maxLength={500}
                        multiline
                      />
                      <Row style={{ columnGap: 24, rowGap: 2 }}>
                        {segment !== "food" && (
                          <Checkbox
                            label={tr("Retirada")}
                            checked={pickup}
                            onChange={setPickup}
                          />
                        )}
                        <Checkbox
                          label={tr("Mostrar Preços")}
                          checked={showPrices}
                          onChange={setShowPrices}
                        />
                        <Checkbox
                          label={tr("Loja Ativa")}
                          checked={published}
                          onChange={setPublished}
                        />
                        {segment !== "food" && (
                          <Checkbox
                            label={tr("Habilitar entrega")}
                            checked={delivery}
                            onChange={(enabled) => {
                              setDelivery(enabled);
                              if (!enabled) setPickup(true);
                            }}
                          />
                        )}
                        <Checkbox
                          label={tr("Mostrar saldo")}
                          checked={stockVisible}
                          onChange={setStockVisible}
                        />
                      </Row>
                      {contactsReady && (
                        <Checkbox
                          label={tr("Exigir telefone no pedido")}
                          checked={phoneRequired}
                          onChange={setPhoneRequired}
                        />
                      )}
                      <Txt bold>{tr("Pedidos pela vitrine")}</Txt>
                      <Row>
                        <Button
                          secondary={!cartEnabled}
                          onPress={() => setCartEnabled(true)}
                        >
                          {tr("Com carrinho")}
                        </Button>
                        <Button
                          secondary={cartEnabled}
                          onPress={() => setCartEnabled(false)}
                        >
                          {tr("Sem carrinho")}
                        </Button>
                      </Row>
                      <Txt muted size={12}>
                        {cartEnabled
                          ? segment === "food"
                            ? tr(
                                "Pedidos na mesa: nome, CPF e número da mesa obrigatórios; observação opcional. Sem retirada ou entrega.",
                              )
                            : tr(
                                "O cliente pode adicionar produtos e enviar uma solicitação.",
                              )
                          : tr(
                              "Somente consulta: produtos e informações visíveis, sem adicionar ao carrinho ou enviar pedidos.",
                            )}
                      </Txt>
                      {!newStore && selected && (
                        <StoreAppearance
                          key={selected.id}
                          store={selected}
                          onSaved={() => load(shop)}
                        />
                      )}
                      {segment !== "food" && delivery && (
                        <Field
                          label={`${tr("Taxa de entrega (")}${currency})`}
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
                {!newStore && selected && (
                  <Card>
                    <Txt bold>{tr("Compartilhe sua vitrine")}</Txt>
                    <QRCode
                      value={publicStoreUrl(
                        selected.slug,
                        process.env.EXPO_PUBLIC_APP_URL,
                      )}
                      size={160}
                    />
                    <Txt selectable>
                      {publicStoreUrl(
                        selected.slug,
                        process.env.EXPO_PUBLIC_APP_URL,
                      )}
                    </Txt>
                    <Txt muted size={12}>
                      {tr(
                        "Confira o endereço final de produção antes de imprimir o QR code.",
                      )}
                    </Txt>
                  </Card>
                )}
              </>
            )}
          </>
        )}
        {tab === "team" && (
          <>
            {org.owner_id === currentUser && (
              <Card>
                <Txt size={23} bold>
                  {tr("Acesso individual da equipe")}
                </Txt>
                <Txt muted>
                  {tr(
                    "Convide pelo email. Escolha as lojas e as funções. A permissão de catálogo altera informações compartilhadas entre lojas.",
                  )}
                </Txt>
                <Field
                  label={tr("Email do funcionário")}
                  value={staffEmail}
                  onChangeText={setStaffEmail}
                  autoCapitalize="none"
                />
                <Row>
                  {[
                    ["catalogue", tr("Cadastro compartilhado")],
                    ["products", tr("Preço e publicação")],
                    ["orders", tr("Pedidos")],
                    ...(contactsReady
                      ? [
                          ["customers", tr("Visualizar clientes")],
                          ["customers_edit", tr("Editar clientes")],
                        ]
                      : []),
                    ["stock", tr("Estoque")],
                    ["settings", tr("Configurações")],
                    ["reports", tr("Relatórios")],
                  ].map(([id, label]) => (
                    <Button
                      key={id}
                      secondary={!permissions.includes(id)}
                      onPress={() =>
                        setPermissions((p) =>
                          p.includes(id)
                            ? p.filter(
                                (v) =>
                                  v !== id &&
                                  (id !== "customers" ||
                                    v !== "customers_edit"),
                              )
                            : [
                                ...new Set([
                                  ...p,
                                  ...(id === "customers_edit"
                                    ? ["customers"]
                                    : []),
                                  id,
                                ]),
                              ],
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
                    }, tr("Convite enviado. Acesso concedido conforme as funções selecionadas."))
                  }
                >
                  {tr("Convidar funcionário")}
                </Button>
              </Card>
            )}
            {members.map((m) => (
              <Card key={m.id}>
                <Txt selectable bold>
                  {m.email ||
                    (m.user_id === currentUser
                      ? tr("Seu acesso")
                      : tr("Email não disponível"))}
                </Txt>
                <Badge>
                  {m.active === false ? tr("Inativo") : tr("Ativo")}
                </Badge>
                <Txt muted>
                  {m.role === "owner"
                    ? tr("Proprietário")
                    : m.permissions.join(", ")}
                </Txt>
                {m.role !== "owner" && org.owner_id === currentUser && (
                  <>
                    {contactsReady && m.active && (
                      <CustomerPermissions
                        member={m}
                        company={org.id}
                        refresh={() => void load()}
                      />
                    )}
                    <Button
                      secondary
                      disabled={busy}
                      onPress={() => setMemberConfirm(m)}
                    >
                      {m.active === false
                        ? tr("Reativar acesso")
                        : tr("Inativar acesso")}
                    </Button>
                    {memberConfirm?.id === m.id && (
                      <>
                        <Txt muted>
                          {m.active === false
                            ? tr(
                                "Restaurar o acesso com as lojas e permissões anteriores?",
                              )
                            : tr(
                                "Bloquear o acesso desta pessoa à empresa? A conta e o histórico serão preservados.",
                              )}
                        </Txt>
                        <Row>
                          <Button
                            disabled={busy}
                            onPress={() =>
                              act(
                                async () => {
                                  await rpc("set_member_active", {
                                    org: org.id,
                                    member_user: m.user_id,
                                    enabled: m.active === false,
                                  });
                                  setMemberConfirm(null);
                                },
                                m.active === false
                                  ? tr("Acesso reativado.")
                                  : tr("Acesso inativado."),
                              )
                            }
                          >
                            {tr("Confirmar")}{" "}
                            {m.active === false
                              ? tr("reativação")
                              : tr("inativação")}
                          </Button>
                          <Button
                            secondary
                            disabled={busy}
                            onPress={() => setMemberConfirm(null)}
                          >
                            {tr("Cancelar")}
                          </Button>
                        </Row>
                      </>
                    )}
                  </>
                )}
              </Card>
            ))}
          </>
        )}
        {tab === "billing" && billingChoice && chosenPlan && (
          <Card>
            <Txt size={22} bold>
              {tr("Confirmar assinatura")} {chosenPlan.name}
            </Txt>
            <Txt>
              {formatMoney(chosenPlan.price_cents)}{" "}
              {tr("/ mês. Renovação automática até o cancelamento.")}
            </Txt>
            <Txt muted>
              {tr(
                "Você pode cancelar a renovação no painel. O acesso ao período já pago permanece até o vencimento. Mudanças de plano seguem as condições dos termos.",
              )}
            </Txt>
            <Checkbox
              label={legalCopy[lang].renewal}
              checked={renewalAccepted}
              onChange={setRenewalAccepted}
            />
            <LegalLinks />
            <Row>
              <Button
                disabled={!renewalAccepted || busy || !billingEnabled}
                onPress={async () => {
                  await billing("change", chosenPlan.id, {
                    accepted: renewalAccepted,
                    version: BILLING_NOTICE_VERSION,
                    price: chosenPlan.price_cents,
                  });
                  setRenewalAccepted(false);
                }}
              >
                {tr("Continuar com a assinatura")}
              </Button>
              <Button
                secondary
                disabled={busy}
                onPress={() => {
                  setBillingChoice(null);
                  setRenewalAccepted(false);
                }}
              >
                {tr("Voltar")}
              </Button>
            </Row>
          </Card>
        )}
        {tab === "billing" && (
          <>
            {!billingEnabled && (
              <Notice
                message={tr(
                  "Cobrança desativada durante os testes. Nenhum pagamento será iniciado por esta tela. Você pode testar os recursos disponíveis no plano atual.",
                )}
              />
            )}
            <Card>
              <Txt size={24} bold>
                {tr("Plano")} {tr(currentPlan?.name ?? "")}
              </Txt>
              <Txt muted>
                {tr("Armazenamento:")} {(usage / 1024 ** 2).toFixed(1)} MB /{" "}
                {((currentPlan?.storage_bytes ?? 0) / 1024 ** 2).toFixed(0)} MB
              </Txt>
              {subscription && (
                <>
                  <Txt>
                    {tr("Status:")}{" "}
                    {(
                      {
                        pending: tr("Aguardando pagamento"),
                        active: tr("Ativa"),
                        past_due: tr("Pagamento em atraso"),
                        cancelled: tr("Renovação encerrada"),
                        expired: tr("Encerrada"),
                      } as Record<string, string>
                    )[subscription.status] || subscription.status}
                  </Txt>
                  <Txt>
                    {tr("Período pago até:")}{" "}
                    {subscription.paid_until
                      ? new Date(subscription.paid_until).toLocaleDateString(
                          lang === "pt" ? "pt-BR" : lang,
                        )
                      : tr("Pagamento pendente")}
                  </Txt>
                  {subscription.cancel_at_period_end && (
                    <Notice
                      message={tr(
                        "Cancelamento agendado para o fim do período pago.",
                      )}
                    />
                  )}
                </>
              )}
              {subscription?.provider_id &&
                billingSyncEnabled &&
                org.owner_id === currentUser && (
                  <Button
                    secondary
                    disabled={busy}
                    onPress={() => billing("sync")}
                  >
                    {tr("Atualizar situação da assinatura")}
                  </Button>
                )}
              <Txt muted>
                {tr(
                  "A redução preserva seus cadastros e limita a publicação. Falhas de renovação têm sete dias para regularização.",
                )}
              </Txt>
            </Card>
            <Row style={{ alignItems: "stretch" }}>
              {plans
                .filter((p) => p.active !== false || p.id === org.plan_id)
                .map((p) => (
                  <Card key={p.id} style={{ flex: 1, minWidth: 230 }}>
                    <Txt size={24} bold>
                      {tr(p.name)}
                    </Txt>
                    <Txt size={30} bold>
                      {formatMoney(p.price_cents)}
                      <Txt muted size={13}>
                        {tr("/mês")}
                      </Txt>
                    </Txt>
                    <Txt>
                      {p.stores_limit} {tr("lojas ·")} {p.products_limit}{" "}
                      {tr("produtos")}
                    </Txt>
                    <Txt>
                      {p.users_limit} {tr("usuários ·")} {p.photos_limit}{" "}
                      {tr("fotos/produto")}
                    </Txt>
                    {p.id !== org.plan_id && org.owner_id === currentUser && (
                      <Button
                        variant={p.id === "pro" ? "coral" : "outline"}
                        disabled={busy || !billingEnabled}
                        onPress={() =>
                          p.id === "free"
                            ? billing("cancel")
                            : (setRenewalAccepted(false),
                              setBillingChoice(p.id))
                        }
                      >
                        {p.price_cents > (currentPlan?.price_cents ?? 0)
                          ? tr("Escolher plano")
                          : tr("Reduzir na renovação")}
                      </Button>
                    )}
                  </Card>
                ))}
            </Row>
            {subscription &&
              !subscription.cancel_at_period_end &&
              org.owner_id === currentUser && (
                <Button
                  danger
                  disabled={busy}
                  onPress={() => billing("cancel")}
                >
                  {tr("Cancelar renovação ao fim do período pago")}
                </Button>
              )}
          </>
        )}
        {tab === "account" && org.owner_id === currentUser && (
          <OrganizationSettings
            organization={{ id: org.id, name: org.name }}
            onSaved={(name) =>
              setOrg((current) => (current ? { ...current, name } : current))
            }
          />
        )}
        {tab === "account" && <Profile languagePicker={languagePicker} />}
        {tab === "account" && (
          <Card>
            <Txt size={24} bold>
              {t.account}
            </Txt>
            <Txt muted>
              {tr(
                "A desativação encerra seu acesso e interrompe as próximas renovações. Se você for proprietário, a empresa ficará indisponível para os clientes e para a equipe. Lojas, produtos, pedidos e histórico poderão ser recuperados por 90 dias pelo administrador. Depois, dados dispensáveis serão removidos; registros com obrigação de conservação terão tratamento separado.",
              )}
            </Txt>
            <Field
              label={tr("Digite DESATIVAR para confirmar")}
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
              {tr("Desativar minha conta")}
            </Button>
          </Card>
        )}
        {tab === "admin" && <PlanAdministration />}
        {tab === "admin" && (
          <Card>
            <Txt size={24} bold>
              {tr("Administração INNEXA")}
            </Txt>
            <Button
              onPress={() =>
                act(async () => setAdminData(await rpc("platform_overview")))
              }
            >
              {tr("Atualizar indicadores gerais")}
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
                          }, tr("Conta reativada. A recorrência cancelada não foi reiniciada."))
                        }
                      >
                        {tr("Reativar conta e empresa")}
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
                        {o.blocked ? tr("Desbloquear") : tr("Bloquear")}
                      </Button>
                    )}
                  </Row>
                ))}
              </>
            )}
          </Card>
        )}
        <LegalLinks credit />
      </Page>
      {editor !== undefined && (
        <ProductEditor
          organization={org.id}
          store={shop}
          product={editor}
          canAdjustStock={Boolean(
            admin ||
            membership?.role === "owner" ||
            (membership?.permissions?.includes("stock") &&
              membership?.store_ids?.includes(shop)),
          )}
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
        visible={!!order && canOrders && order.store_id === shop}
        onRequestClose={() => setOrder(null)}
        animationType="fade"
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "#14213D99",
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
                    {tr("Fechar")}
                  </Button>
                </Row>
                <Badge>{states[displayedOrderStage]}</Badge>
                <Txt>{order.buyer_name}</Txt>
                {order.buyer_phone && (
                  <Button
                    secondary
                    onPress={() =>
                      Linking.openURL("https://wa.me/" + order.buyer_phone)
                    }
                  >
                    {tr("Chamar no WhatsApp") + " · +" + order.buyer_phone}
                  </Button>
                )}
                {org.owner_id === currentUser &&
                  contactsReady &&
                  order.closed_at && (
                    <RemoveBuyerName
                      company={org.id}
                      id={order.id}
                      refresh={() => {
                        setOrder(null);
                        void load();
                      }}
                    />
                  )}
                {order.fulfillment === "dine_in" && (
                  <Txt muted>
                    {tr("Mesa")} {order.table_number} ·{" "}
                    {order.buyer_cpf_masked || "—"}
                  </Txt>
                )}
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
                        ? tr("Sob consulta")
                        : formatMoney(
                            i.unit_price_cents * i.quantity,
                            selected?.currency,
                          )}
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
                          ? tr("✓ Devolver ao cancelar")
                          : tr("Não devolver ao cancelar")}
                      </Button>
                    )}
                  </Card>
                ))}
                <Txt bold>
                  {tr("Total estimado:")}{" "}
                  {formatMoney(
                    order.subtotal_cents + order.delivery_fee_cents,
                    selected?.currency,
                  )}
                  {order.has_inquiry ? tr(" + sob consulta") : ""}
                </Txt>
                <Row style={{ alignItems: "flex-end" }}>
                  <View style={{ flex: 1, minWidth: 170 }}>
                    <OrderStatusSelect
                      label={tr("Fase do pedido")}
                      value={nextOrderStatus || displayedOrderStage}
                      options={orderStageOptions}
                      disabled={busy}
                      onChange={setNextOrderStatus}
                    />
                  </View>
                  {followingStage && (
                    <Button
                      disabled={busy || !canSaveOrderStage}
                      danger={nextOrderStatus === "cancelled"}
                      onPress={() => orderStatus(nextOrderStatus)}
                    >
                      {tr("Salvar fase")}
                    </Button>
                  )}
                </Row>
                {!followingStage ? (
                  <Txt muted size={12}>
                    {tr(
                      "Pedido encerrado. As fases estão disponíveis para consulta.",
                    )}
                  </Txt>
                ) : nextOrderStatus &&
                  nextOrderStatus !== displayedOrderStage &&
                  !canSaveOrderStage ? (
                  <Txt muted size={12}>
                    {tr("A partir de")} {states[displayedOrderStage]}
                    {tr(", você pode avançar para")} {states[followingStage]}{" "}
                    {tr("ou cancelar o pedido.")}
                  </Txt>
                ) : null}
                <Txt muted size={12}>
                  {tr(
                    "Ao cancelar, apenas os itens marcados serão devolvidos ao estoque.",
                  )}
                </Txt>
                {["confirmed", "preparing", "ready"].includes(order.status) && (
                  <Button secondary onPress={() => setEditingOrder(true)}>
                    {tr("Editar itens e quantidades")}
                  </Button>
                )}
                <Notice message={error} error />
              </>
            )}
          </ScrollView>
        </View>
      </Modal>
      {editingOrder && order && canOrders && order.store_id === shop && (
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
  return (
    <PlanAccessContext.Provider
      value={{
        plans: plans as DashboardPlan[],
        current: currentPlan as DashboardPlan | undefined,
        usage: {
          stores_limit: shops.length,
          products_limit: products.length,
          users_limit: members.filter((member) => member.active !== false)
            .length,
          storage_bytes: usage,
        },
        canChange: org.owner_id === currentUser,
        onChange: (plan) => {
          setEditor(undefined);
          setOrder(null);
          setEditingOrder(false);
          setError("");
          setNotice("");
          setRenewalAccepted(false);
          setBillingChoice(billingEnabled ? plan.id : null);
          setTab("billing");
        },
      }}
    >
      {dashboard}
    </PlanAccessContext.Provider>
  );
}
