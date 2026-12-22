import { Platform } from "react-native";
import { validGoogleLink } from "../../domain/googleReviews";
import { StorefrontWeb } from "../../ui/StorefrontWeb";
import { LegalLinks } from "../../ui/LegalLinks";
import React, { useEffect, useState } from "react";
import {
  Image,
  View,
  Pressable,
  Modal,
  ScrollView,
  Linking,
} from "react-native";
import Head from "expo-router/head";
import Svg, { Path, Circle } from "react-native-svg";
import { formatCpf, validateDiningBuyer } from "../../domain/dining";
import { useLoaderData, router, type ErrorBoundaryProps } from "expo-router";
import { fetchShop } from "../../lib/supabase";
import { useLocale, LocaleProvider } from "../../lib/i18n";
import {
  Page,
  Row,
  Txt,
  Button as BaseButton,
  Card,
  Field as BaseField,
  Badge,
  Notice,
  useCompact,
  useTheme,
  StoreTheme,
} from "../../ui/theme";
import {
  money,
  quoteCart,
  quoteLine,
  whatsappLink,
  type Product,
  type CartLine,
} from "../../domain/commerce";
import { localiseDemo, orderError } from "../../data/demoLocale";
import type { Shop } from "../../data/demo";
import { paletteFor, readableOn } from "../../domain/appearance";
import { StoreProducts } from "../../ui/StoreProducts";
import { StoreBanner } from "../../ui/StoreBanner";
import { ProductPhoto } from "../../ui/ProductPhoto";

function Button({ style, ...props }: React.ComponentProps<typeof BaseButton>) {
  return (
    <BaseButton
      {...props}
      style={{
        paddingVertical: 6,
        paddingHorizontal: 12,
        minHeight: 35,
        ...style,
      }}
    />
  );
}
function Field({ style, ...props }: React.ComponentProps<typeof BaseField>) {
  const compact = useCompact();
  return (
    <BaseField
      {...props}
      style={[
        {
          minHeight: props.multiline ? 54 : 35,
          paddingVertical: 6,
          paddingHorizontal: 9,
          fontSize: compact ? 16 : 14,
        },
        style,
      ]}
    />
  );
}
export async function loader(
  _request: unknown,
  params: Record<string, string | string[]>,
) {
  return { shop: await fetchShop(String(params.slug)) };
}
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <Page>
      <Card>
        <Txt>Não foi possível carregar a vitrine.</Txt>
        <Button onPress={retry}>Tentar novamente</Button>
      </Card>
    </Page>
  );
}
export default function StoreRoute() {
  const { shop } = useLoaderData<typeof loader>();
  const { lang } = useLocale();
  if (!shop)
    return (
      <Page>
        <Txt size={30} bold>
          {lang === "pt"
            ? "Vitrine indisponível"
            : lang === "en"
              ? "Store unavailable"
              : "Tienda no disponible"}
        </Txt>
        <Button onPress={() => router.push("/")}>INNEXA Vitrine</Button>
      </Page>
    );
  const storefront = (
    <StoreTheme palette={paletteFor(shop.palette, shop.color)}>
      <Storefront key={shop.id} shop={localiseDemo(shop, lang)} />
    </StoreTheme>
  );
  if (shop.demo) return storefront;
  return (
    <LocaleProvider
      key={shop.id}
      initialLanguage={
        shop.locale === "en" ? "en" : shop.locale === "es" ? "es" : "pt"
      }
    >
      {storefront}
    </LocaleProvider>
  );
}
function Storefront({ shop }: { shop: Shop }) {
  const { t, lang, setLang } = useLocale();
  const { c } = useTheme();
  const compact = useCompact();
  const food = shop.segment === "food";
  const web = Platform.OS === "web";
  const Frame = web ? React.Fragment : Page;
  const cartEnabled = shop.cartEnabled !== false;
  const links = shop.demo ? null : shop.google;
  const trReview = (pt: string, en: string, es: string) =>
    lang === "pt" ? pt : lang === "es" ? es : en;
  function reviewButton(url: string | undefined, label: string) {
    return validGoogleLink(url) ? (
      <Button secondary onPress={() => Linking.openURL(url)}>
        {label} ↗
      </Button>
    ) : null;
  }
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = shop.products.find((p) => p.id === selectedId);
  const [quantity, setQuantity] = useState("1");
  const [photoIndex, setPhotoIndex] = useState(0);
  const [variant, setVariant] = useState("");
  const [addons, setAddons] = useState<string[]>([]);
  const [itemNote, setItemNote] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [basket, setBasket] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [buyer, setBuyer] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [cpf, setCpf] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [address, setAddress] = useState("");
  const [fulfillment, setFulfillment] = useState(
    shop.pickup ? "pickup" : "delivery",
  );
  const [note, setNote] = useState("");
  const [payment, setPayment] = useState("");
  const [requestKey, setRequestKey] = useState("");
  const [wa, setWa] = useState("");
  useEffect(() => {
    if (!shop.demo)
      fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storeId: shop.id, event: "store_view" }),
      }).catch(() => {});
  }, [shop.id]);
  useEffect(() => {
    if (shop.demo) {
      setCategory("");
      setSearch("");
      setError("");
      setNotice("");
    }
  }, [lang, shop.demo]);
  const categories = [...new Set(shop.products.map((p) => p.category))];
  const visible = shop.products.filter(
    (p) =>
      (!category || p.category === category) &&
      `${p.name} ${p.description}`.toLowerCase().includes(search.toLowerCase()),
  );
  let quote: ReturnType<typeof quoteCart> | null = null;
  try {
    if (cart.length) quote = quoteCart(shop.products, cart);
  } catch {}
  const fmt = (v: number) => money(v, shop.currency, shop.locale);
  function open(p: Product) {
    if (!shop.demo)
      fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeId: shop.id,
          event: "product_view",
          productId: p.id,
        }),
      }).catch(() => {});
    setSelectedId(p.id);
    setPhotoIndex(0);
    setQuantity(String(p.minimum));
    setVariant("");
    setAddons([]);
    setItemNote("");
    setError("");
  }
  function add() {
    if (!selected || !cartEnabled) return;
    try {
      const line: CartLine = {
        key: `${Date.now()}-${Math.random()}`,
        productId: selected.id,
        quantity: Number(quantity),
        variantId: variant || undefined,
        addonIds: addons,
        note: itemNote,
      };
      const matching = cart.find(
        (item) =>
          item.productId === line.productId &&
          item.variantId === line.variantId &&
          item.note === line.note &&
          [...item.addonIds].sort().join(",") ===
            [...line.addonIds].sort().join(","),
      );
      const next = matching
        ? cart.map((item) =>
            item.key === matching.key
              ? { ...item, quantity: item.quantity + line.quantity }
              : item,
          )
        : [...cart, line];
      quoteCart(shop.products, next);
      setCart(next);
      setSelectedId(null);
      setWa("");
      setRequestKey("");
      setNotice("");
    } catch (e) {
      setError(orderError((e as Error).message, lang));
    }
  }
  async function submit() {
    setError("");
    setNotice("");
    if (!cartEnabled) return;
    const raw = phoneInput.trim(),
      digits = raw.replace(/\D/g, "");
    const phone =
      !raw.startsWith("+") && /^\d{10,11}$/.test(digits)
        ? "55" + digits
        : digits;
    if (
      (shop.phoneRequired || raw) &&
      (!/^[1-9]\d{9,14}$/.test(phone) || !/^\+?[\d() .-]+$/.test(raw))
    ) {
      setError(
        lang === "pt"
          ? "Informe um telefone válido com DDD."
          : lang === "en"
            ? "Enter a valid phone number with area code."
            : "Ingresa un teléfono válido con código de área.",
      );
      return;
    }
    if (food) {
      try {
        validateDiningBuyer(buyer, cpf, tableNumber);
      } catch (e) {
        setError(orderError((e as Error).message, lang));
        return;
      }
    } else if (!buyer.trim()) {
      setError(t.buyer);
      return;
    }
    if (shop.demo) {
      setNotice(t.demoDone);
      return;
    }
    if (!buyer.trim()) {
      setError(t.buyer);
      return;
    }
    setBusy(true);
    try {
      const key = requestKey || crypto.randomUUID();
      setRequestKey(key);
      const response = await fetch("/api/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeId: shop.id,
          key,
          buyer: food
            ? {
                ...validateDiningBuyer(buyer, cpf, tableNumber),
                phone,
                note,
                fulfillment: "dine_in",
              }
            : { name: buyer, note, address, fulfillment, payment, phone },
          lines: cart,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t.error);
      setWa(data.whatsappUrl);
      setNotice(t.sent);
    } catch (e) {
      setError(orderError((e as Error).message, lang));
    } finally {
      setBusy(false);
    }
  }
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Frame>
        <Head>
          <title>
            {shop.name} — {shop.segment === "food" ? t.menu : t.catalogue}
          </title>
          <meta name="description" content={shop.description} />
          {(!shop.seo || shop.demo) && (
            <meta name="robots" content="noindex,nofollow" />
          )}
        </Head>
        {web ? (
          <StorefrontWeb
            total={
              quote
                ? fmt(quote.subtotal) + (quote.hasInquiry ? " + ?" : "")
                : undefined
            }
            shop={shop}
            products={visible}
            categories={categories}
            category={category}
            choose={setCategory}
            search={search}
            find={setSearch}
            open={open}
            fmt={fmt}
            count={cart.reduce((n, l) => n + l.quantity, 0)}
            basket={() => {
              setBasket(true);
              setError("");
            }}
          />
        ) : (
          <>
            <Row style={{ justifyContent: "space-between" }}>
              <Pressable
                accessibilityRole="link"
                onPress={() => router.push("/")}
              >
                <Txt bold size={17}>
                  innexa{" "}
                  <Txt muted size={14}>
                    / {shop.segment === "food" ? t.menu : t.catalogue}
                  </Txt>
                </Txt>
              </Pressable>
              <Row style={{ marginRight: 85 }}>
                <Pressable
                  onPress={() =>
                    setLang(lang === "pt" ? "en" : lang === "en" ? "es" : "pt")
                  }
                >
                  <Txt size={12} bold>
                    {lang.toUpperCase()} ↻
                  </Txt>
                </Pressable>
              </Row>
            </Row>
            {shop.demo && <Badge>{t.demoLabel}</Badge>}
            <StoreBanner shop={shop} />
            {(links?.profile || links?.review) && (
              <Row>
                {reviewButton(
                  links.profile,
                  trReview("Ver avaliações", "View reviews", "Ver reseñas"),
                )}
                {reviewButton(
                  links.review,
                  trReview(
                    "Avaliar no Google",
                    "Review on Google",
                    "Valorar en Google",
                  ),
                )}
              </Row>
            )}
            <Field
              label={
                shop.segment === "food"
                  ? lang === "pt"
                    ? "Buscar no cardápio"
                    : lang === "es"
                      ? "Buscar en el menú"
                      : "Search the menu"
                  : t.search
              }
              value={search}
              onChangeText={setSearch}
              placeholder="⌕"
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <Row style={{ flexWrap: "nowrap" }}>
                {["", ...categories].map((name) =>
                  shop.segment === "food" ? (
                    <Pressable
                      key={name}
                      accessibilityRole="button"
                      accessibilityState={{ selected: category === name }}
                      onPress={() => setCategory(name)}
                      style={{
                        paddingHorizontal: 13,
                        paddingVertical: 10,
                        borderBottomWidth: 2,
                        borderBottomColor:
                          category === name ? c.primary : "transparent",
                      }}
                    >
                      <Txt
                        size={13}
                        bold={category === name}
                        style={{
                          color: category === name ? c.primary : c.muted,
                        }}
                      >
                        {name || t.all}
                      </Txt>
                    </Pressable>
                  ) : (
                    <Button
                      key={name}
                      secondary={category !== name}
                      onPress={() => setCategory(name)}
                    >
                      {name || t.all}
                    </Button>
                  ),
                )}
              </Row>
            </ScrollView>
            <StoreProducts
              products={visible}
              food={shop.segment === "food"}
              cartEnabled={cartEnabled}
              formatPrice={fmt}
              onOpen={open}
            />
            {!visible.length && <Txt muted>{t.empty}</Txt>}
            <LegalLinks
              credit
              shopWhatsApp={
                shop.demo
                  ? undefined
                  : whatsappLink(
                      shop.whatsapp,
                      "Olá! Gostaria de mais informações.",
                    )
              }
            />
            {shop.brand && (
              <Pressable onPress={() => router.push("/")}>
                <Txt muted size={12} style={{ textAlign: "center" }}>
                  {t.powered} ↗
                </Txt>
              </Pressable>
            )}
          </>
        )}
        <Modal
          transparent
          visible={!!selected}
          animationType="fade"
          onRequestClose={() => setSelectedId(null)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: "#09152899",
              alignItems: "center",
              justifyContent: "center",
              padding: compact ? 12 : 32,
            }}
          >
            <ScrollView
              style={{
                maxWidth: 560,
                width: "100%",
                maxHeight: "94%",
                backgroundColor: c.surface,
                borderRadius: 22,
              }}
              contentContainerStyle={{ padding: compact ? 14 : 18, gap: 12 }}
            >
              {selected && (
                <>
                  <Row style={{ justifyContent: "space-between" }}>
                    <Badge>{selected.category}</Badge>
                    <Button secondary onPress={() => setSelectedId(null)}>
                      {t.close} ×
                    </Button>
                  </Row>
                  <ProductPhoto
                    uri={selected.images[photoIndex]}
                    label={selected.name}
                    style={{
                      height: compact ? 178 : 250,
                      width: "100%",
                      borderRadius: 14,
                    }}
                  />
                  {selected.images.length > 1 && (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                    >
                      <Row>
                        {selected.images.map((uri, index) => (
                          <Pressable
                            key={uri}
                            accessibilityRole="button"
                            accessibilityLabel={`Foto ${index + 1}: ${selected.name}`}
                            onPress={() => setPhotoIndex(index)}
                            style={{
                              borderWidth: 2,
                              borderColor:
                                index === photoIndex
                                  ? c.primary
                                  : "transparent",
                              borderRadius: 10,
                              padding: 2,
                            }}
                          >
                            <ProductPhoto
                              uri={uri}
                              label={`${selected.name} ${index + 1}`}
                              style={{ width: 65, height: 65, borderRadius: 6 }}
                            />
                          </Pressable>
                        ))}
                      </Row>
                    </ScrollView>
                  )}
                  <Txt size={30} bold>
                    {selected.name}
                  </Txt>
                  <Txt muted>{selected.description}</Txt>
                  <Txt size={20} bold>
                    {selected.inquiry
                      ? t.inquiry
                      : fmt(selected.salePrice ?? selected.price)}
                  </Txt>
                  {selected.leadTime && <Txt muted>{selected.leadTime}</Txt>}
                  {selected.stockMode === "block" && shop.showStock && (
                    <Txt muted>
                      {t.stock}:{" "}
                      {selected.variants.length
                        ? (selected.variants.find((v) => v.id === variant)
                            ?.stock ?? "—")
                        : selected.stock}
                    </Txt>
                  )}
                  {!!selected.variants.length && (
                    <>
                      <Txt bold>{t.choose}</Txt>
                      <Row>
                        {selected.variants.map((v) => (
                          <Button
                            key={v.id}
                            secondary={variant !== v.id}
                            disabled={!v.available || v.stock === 0}
                            onPress={() => setVariant(v.id)}
                          >
                            {v.name}
                            {v.price !== null ? ` · ${fmt(v.price)}` : ""}
                          </Button>
                        ))}
                      </Row>
                    </>
                  )}
                  {selected.groups.map((g) => (
                    <View key={g.id} style={{ gap: 10 }}>
                      <Txt bold>
                        {g.name} {g.minimum > 0 ? `· ${t.required}` : ""} (
                        {g.minimum}–{g.maximum})
                      </Txt>
                      {g.options.map((a) => (
                        <Pressable
                          key={a.id}
                          accessibilityRole="checkbox"
                          accessibilityState={{
                            checked: addons.includes(a.id),
                            disabled: !a.available,
                          }}
                          disabled={!a.available}
                          onPress={() =>
                            setAddons((prev) =>
                              prev.includes(a.id)
                                ? prev.filter((id) => id !== a.id)
                                : g.maximum === 1
                                  ? [
                                      ...prev.filter(
                                        (id) =>
                                          !g.options.some((o) => o.id === id),
                                      ),
                                      a.id,
                                    ]
                                  : [...prev, a.id],
                            )
                          }
                          style={{
                            padding: 10,
                            borderRadius: 10,
                            borderWidth: 1,
                            borderColor: addons.includes(a.id)
                              ? c.primary
                              : c.border,
                          }}
                        >
                          <Row style={{ justifyContent: "space-between" }}>
                            <Txt>
                              {addons.includes(a.id) ? "☑" : "□"} {a.name}
                            </Txt>
                            <Txt muted>
                              {a.price ? `+ ${fmt(a.price)}` : ""}
                            </Txt>
                          </Row>
                        </Pressable>
                      ))}
                    </View>
                  ))}
                  {cartEnabled && (
                    <>
                      <Field
                        label={t.quantity}
                        value={quantity}
                        onChangeText={setQuantity}
                        keyboardType="number-pad"
                      />
                      <Field
                        label={t.note}
                        value={itemNote}
                        onChangeText={setItemNote}
                        maxLength={500}
                      />
                      <Notice message={error} error />
                      <Button disabled={!selected.available} onPress={add}>
                        {t.add} →
                      </Button>
                    </>
                  )}
                </>
              )}
            </ScrollView>
          </View>
        </Modal>
        <Modal
          transparent
          visible={basket}
          animationType="slide"
          onRequestClose={() => setBasket(false)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: "#09152899",
              alignItems: "flex-end",
            }}
          >
            <ScrollView
              style={{
                width: "100%",
                maxWidth: 480,
                backgroundColor: c.surface,
              }}
              contentContainerStyle={{
                padding: compact ? 14 : 18,
                gap: 13,
                paddingBottom: 60,
              }}
            >
              <Row style={{ justifyContent: "space-between" }}>
                <Txt size={21} bold>
                  {t.cart}
                </Txt>
                <Button secondary onPress={() => setBasket(false)}>
                  {t.close} ×
                </Button>
              </Row>
              {!cart.length && <Txt muted>{t.empty}</Txt>}
              {cart.map((line) => {
                const p = shop.products.find((p) => p.id === line.productId)!;
                let q;
                try {
                  q = quoteLine(p, line);
                } catch {}
                return (
                  <Card key={line.key} style={{ padding: 12 }}>
                    <Row style={{ alignItems: "flex-start" }}>
                      <ProductPhoto
                        uri={p.images[0]}
                        label={p.name}
                        style={{ width: 58, height: 58, borderRadius: 8 }}
                      />
                      <View style={{ flex: 1, gap: 5 }}>
                        <Txt bold>{p.name}</Txt>
                        <Txt muted size={12}>
                          {q?.variantName}{" "}
                          {q?.addons.map((a) => a.name).join(", ")}
                        </Txt>
                        <Txt bold>
                          {q?.total == null ? t.inquiry : fmt(q.total)}
                        </Txt>
                        <Row>
                          <Button
                            secondary
                            onPress={() => {
                              setCart(
                                cart.map((l) =>
                                  l.key === line.key
                                    ? {
                                        ...l,
                                        quantity: Math.max(
                                          p.minimum,
                                          l.quantity - 1,
                                        ),
                                      }
                                    : l,
                                ),
                              );
                              setWa("");
                              setRequestKey("");
                            }}
                          >
                            −
                          </Button>
                          <Txt>{line.quantity}</Txt>
                          <Button
                            secondary
                            onPress={() => {
                              try {
                                const next = cart.map((l) =>
                                  l.key === line.key
                                    ? { ...l, quantity: l.quantity + 1 }
                                    : l,
                                );
                                quoteCart(shop.products, next);
                                setCart(next);
                                setWa("");
                                setRequestKey("");
                              } catch (e) {
                                setError(
                                  orderError((e as Error).message, lang),
                                );
                              }
                            }}
                          >
                            ＋
                          </Button>
                          <Pressable
                            onPress={() => {
                              setCart(cart.filter((l) => l.key !== line.key));
                              setWa("");
                              setRequestKey("");
                            }}
                          >
                            <Txt muted size={12}>
                              {t.remove}
                            </Txt>
                          </Pressable>
                        </Row>
                      </View>
                    </Row>
                  </Card>
                );
              })}
              {!!cart.length && (
                <>
                  <Row style={{ justifyContent: "space-between" }}>
                    <Txt>{t.subtotal}</Txt>
                    <Txt bold>
                      {fmt(quote?.subtotal ?? 0)}
                      {quote?.hasInquiry ? " + ?" : ""}
                    </Txt>
                  </Row>
                  <Field
                    label={t.buyer}
                    value={buyer}
                    onChangeText={(v) => {
                      setBuyer(v);
                      setWa("");
                      setRequestKey("");
                    }}
                    maxLength={120}
                  />
                  {(shop.phoneRequired !== undefined ||
                    shop.id.startsWith("demo-")) && (
                    <>
                      <Field
                        label={
                          (lang === "pt"
                            ? "Telefone"
                            : lang === "en"
                              ? "Phone"
                              : "Teléfono") +
                          (shop.phoneRequired
                            ? " *"
                            : lang === "en"
                              ? " (optional)"
                              : " (opcional)")
                        }
                        value={phoneInput}
                        onChangeText={(v) => {
                          setPhoneInput(v);
                          setWa("");
                          setRequestKey("");
                        }}
                        maxLength={24}
                        placeholder="+55 (19) 99999-9999"
                      />
                      <Txt muted>
                        {lang === "pt"
                          ? "Usado para organizar pedidos, histórico e pós-venda. Incluído na mensagem do WhatsApp."
                          : lang === "en"
                            ? "For orders, purchase history and after-sales service. Included in the WhatsApp message."
                            : "Para pedidos, historial y posventa. Se incluye en el mensaje de WhatsApp."}
                      </Txt>
                    </>
                  )}
                  {food ? (
                    <>
                      <Field
                        label={
                          lang === "pt"
                            ? "CPF (obrigatório)"
                            : lang === "en"
                              ? "CPF (required)"
                              : "CPF (obligatorio)"
                        }
                        value={cpf}
                        onChangeText={(v) => {
                          setCpf(formatCpf(v));
                          setWa("");
                          setRequestKey("");
                        }}
                        keyboardType="number-pad"
                        maxLength={14}
                        autoComplete="off"
                      />
                      <Field
                        label={
                          lang === "en"
                            ? "Table number (required)"
                            : lang === "es"
                              ? "Número de mesa (obligatorio)"
                              : "Número da mesa (obrigatório)"
                        }
                        value={tableNumber}
                        onChangeText={(v) => {
                          setTableNumber(v.replace(/\D/g, "").slice(0, 4));
                          setWa("");
                          setRequestKey("");
                        }}
                        keyboardType="number-pad"
                        maxLength={4}
                      />
                      <Txt muted size={12}>
                        {lang === "en"
                          ? "Your CPF groups orders at this table. It is removed 30 days after completion or cancellation and is not shown publicly."
                          : lang === "es"
                            ? "El CPF agrupa pedidos de esta mesa. Se elimina 30 días después de finalizar o cancelar el pedido y no se muestra públicamente."
                            : "Seu CPF identifica e agrupa os pedidos desta mesa. Será removido 30 dias após concluir ou cancelar o pedido. Não aparece no cardápio público."}
                      </Txt>
                    </>
                  ) : (
                    <>
                      <Row>
                        {shop.pickup && (
                          <Button
                            secondary={fulfillment !== "pickup"}
                            onPress={() => {
                              setFulfillment("pickup");
                              setWa("");
                              setRequestKey("");
                            }}
                          >
                            {t.pickup}
                          </Button>
                        )}
                        {shop.delivery && (
                          <Button
                            secondary={fulfillment !== "delivery"}
                            onPress={() => {
                              setFulfillment("delivery");
                              setWa("");
                              setRequestKey("");
                            }}
                          >
                            {t.delivery} · {fmt(shop.deliveryFee)}
                          </Button>
                        )}
                      </Row>
                      {fulfillment === "delivery" && (
                        <Field
                          label={t.address}
                          value={address}
                          onChangeText={(v) => {
                            setAddress(v);
                            setWa("");
                            setRequestKey("");
                          }}
                        />
                      )}
                      <Field
                        label={t.payment}
                        value={payment}
                        onChangeText={(v) => {
                          setPayment(v);
                          setWa("");
                          setRequestKey("");
                        }}
                      />
                    </>
                  )}
                  <Field
                    label={t.note}
                    value={note}
                    onChangeText={(v) => {
                      setNote(v);
                      setWa("");
                      setRequestKey("");
                    }}
                    multiline
                  />
                  <Row style={{ justifyContent: "space-between" }}>
                    <Txt size={20} bold>
                      {t.total}
                    </Txt>
                    <Txt size={20} bold>
                      {fmt(
                        (quote?.subtotal ?? 0) +
                          (!food && fulfillment === "delivery"
                            ? shop.deliveryFee
                            : 0),
                      )}
                      {quote?.hasInquiry ? " + ?" : ""}
                    </Txt>
                  </Row>
                  {shop.demo && (
                    <Txt muted size={12}>
                      {t.demoNotice}
                    </Txt>
                  )}
                  <Notice message={error} error />
                  <Notice message={notice} />
                  {wa ? (
                    <>
                      <Button onPress={() => Linking.openURL(wa)}>
                        {t.openWhatsapp} ↗
                      </Button>
                      {validGoogleLink(links?.afterOrder) && (
                        <View style={{ gap: 6 }}>
                          <Txt muted size={13}>
                            {trReview(
                              "Como foi sua experiência? Se quiser, deixe uma avaliação no Google.",
                              "How was your experience? You can leave a review on Google.",
                              "¿Cómo fue tu experiencia? Si quieres, deja una reseña en Google.",
                            )}
                          </Txt>
                          {reviewButton(
                            links.afterOrder,
                            trReview(
                              "Avaliar no Google",
                              "Review on Google",
                              "Valorar en Google",
                            ),
                          )}
                        </View>
                      )}
                    </>
                  ) : (
                    <Button disabled={busy} onPress={submit}>
                      {busy ? t.loading : shop.demo ? t.simulate : t.continue} →
                    </Button>
                  )}
                </>
              )}
            </ScrollView>
          </View>
        </Modal>
        {!web && <View style={{ height: 40 }} />}
      </Frame>
      {!web && cartEnabled && (
        <View
          testID="floating-cart"
          style={{
            position: "absolute",
            top: compact ? 12 : 22,
            right: compact ? 16 : 28,
            zIndex: 10,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t.cart} · ${cart.reduce((sum, line) => sum + line.quantity, 0)}`}
            style={{
              borderRadius: 24,
              paddingHorizontal: 12,
              paddingVertical: 9,
              minHeight: 40,
              flexDirection: "row",
              alignItems: "center",
              gap: 7,
              backgroundColor: c.primary,
              boxShadow: "0 4px 18px #00000024",
            }}
            onPress={() => {
              setBasket(true);
              setError("");
            }}
          >
            <Svg
              width={20}
              height={20}
              viewBox="0 0 24 24"
              accessibilityElementsHidden
            >
              <Path
                d="M3 3h2l2.3 12h11.4l2-9H6"
                fill="none"
                stroke={readableOn(c.primary)}
                strokeWidth={1.7}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Circle cx={9} cy={20} r={1.4} fill={readableOn(c.primary)} />
              <Circle cx={18} cy={20} r={1.4} fill={readableOn(c.primary)} />
            </Svg>
            <Txt size={13} bold style={{ color: readableOn(c.primary) }}>
              {cart.reduce((sum, line) => sum + line.quantity, 0)}
            </Txt>
          </Pressable>
        </View>
      )}
    </View>
  );
}
