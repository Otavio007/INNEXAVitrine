export type PlanId = "free" | "pro" | "business";
export type StockMode = "block" | "allow_negative" | "untracked";
export const PLAN_DEFAULTS = {
  free: {
    name: "Gratuito",
    price: 0,
    stores: 1,
    products: 15,
    bytes: 100 * 1024 ** 2,
    photos: 3,
    variants: 0,
    users: 1,
  },
  pro: {
    name: "Pro",
    price: 2990,
    stores: 3,
    products: 200,
    bytes: 1024 ** 3,
    photos: 5,
    variants: 50,
    users: 3,
  },
  business: {
    name: "Business",
    price: 4990,
    stores: 5,
    products: 1000,
    bytes: 5 * 1024 ** 3,
    photos: 8,
    variants: 100,
    users: 10,
  },
} as const;
export type Tier = { minimum: number; price: number };
export type Addon = {
  id: string;
  name: string;
  price: number;
  available: boolean;
};
export type AddonGroup = {
  id: string;
  name: string;
  minimum: number;
  maximum: number;
  options: Addon[];
};
export type Variant = {
  id: string;
  name: string;
  sku: string;
  price: number | null;
  stock: number;
  available: boolean;
  image?: string;
};
export type Product = {
  id: string;
  name: string;
  description: string;
  category: string;
  sku: string;
  images: string[];
  price: number;
  salePrice?: number | null;
  inquiry: boolean;
  minimum: number;
  unit: string;
  stock: number;
  stockMode: StockMode;
  available: boolean;
  featured: boolean;
  leadTime?: string;
  variants: Variant[];
  groups: AddonGroup[];
  tiers: Tier[];
};
export type CartLine = {
  key: string;
  productId: string;
  quantity: number;
  variantId?: string;
  addonIds: string[];
  note: string;
};
export type QuotedLine = CartLine & {
  name: string;
  variantName?: string;
  addons: Addon[];
  unitPrice: number | null;
  total: number | null;
};

export function money(cents: number, currency = "BRL", locale = "pt-BR") {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(
    cents / 100,
  );
}
export function quoteLine(product: Product, line: CartLine): QuotedLine {
  if (!product.available) throw new Error("Produto indisponível.");
  if (
    !Number.isSafeInteger(line.quantity) ||
    line.quantity < product.minimum ||
    line.quantity > 10000
  )
    throw new Error("Quantidade inválida.");
  const variant = product.variants.find((v) => v.id === line.variantId);
  if (product.variants.length && (!variant || !variant.available))
    throw new Error("Selecione uma variação disponível.");
  if (!product.variants.length && line.variantId)
    throw new Error("Variação inválida.");
  const stock = variant?.stock ?? product.stock;
  if (product.stockMode === "block" && stock < line.quantity)
    throw new Error("Estoque insuficiente.");
  if (new Set(line.addonIds).size !== line.addonIds.length)
    throw new Error("Adicional duplicado.");
  const options = product.groups.flatMap((g) => g.options);
  const addons = line.addonIds.map((id) => {
    const option = options.find((a) => a.id === id && a.available);
    if (!option) throw new Error("Adicional indisponível.");
    return option;
  });
  for (const group of product.groups) {
    const count = addons.filter((a) =>
      group.options.some((o) => o.id === a.id),
    ).length;
    if (count < group.minimum || count > group.maximum)
      throw new Error(`Confira as opções de ${group.name}.`);
  }
  const tier = [...product.tiers]
    .sort((a, b) => b.minimum - a.minimum)
    .find((t) => line.quantity >= t.minimum);
  const base =
    tier?.price ?? variant?.price ?? product.salePrice ?? product.price;
  const unitPrice = product.inquiry
    ? null
    : base + addons.reduce((total, a) => total + a.price, 0);
  return {
    ...line,
    name: product.name,
    variantName: variant?.name,
    addons,
    unitPrice,
    total: unitPrice === null ? null : unitPrice * line.quantity,
  };
}
export function quoteCart(products: Product[], cart: CartLine[]) {
  if (!cart.length || cart.length > 100) throw new Error("Carrinho inválido.");
  const totals = new Map<string, number>();
  const lines = cart.map((line) => {
    const p = products.find((p) => p.id === line.productId);
    if (!p) throw new Error("Produto não encontrado.");
    const key = `${p.id}:${line.variantId ?? ""}`;
    totals.set(key, (totals.get(key) ?? 0) + line.quantity);
    if (
      p.stockMode === "block" &&
      (totals.get(key) ?? 0) >
        (p.variants.find((v) => v.id === line.variantId)?.stock ?? p.stock)
    )
      throw new Error("Estoque insuficiente para o carrinho.");
    return quoteLine(p, line);
  });
  return {
    lines,
    subtotal: lines.reduce((sum, l) => sum + (l.total ?? 0), 0),
    hasInquiry: lines.some((l) => l.total === null),
  };
}
export function whatsappLink(
  phone: string,
  message: string,
): `https://wa.me/${string}` {
  const digits = phone.replace(/\D/g, "");
  if (!/^[1-9]\d{9,14}$/.test(digits))
    throw new Error("WhatsApp deve incluir o código do país e DDD.");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
export function orderMessage(
  reference: string,
  lines: QuotedLine[],
  buyer: string,
  deliveryFee: number,
  note: string,
  currency = "BRL",
  locale = "pt-BR",
) {
  const subtotal = lines.reduce((s, l) => s + (l.total ?? 0), 0);
  const labels = locale.startsWith("en")
    ? {
        request: "Request",
        customer: "Customer",
        inquiry: "Price on request",
        note: "Note",
        delivery: "Delivery",
        total: "Estimated total",
        extra: " (price-on-request items excluded)",
        confirmation: "Subject to confirmation by the business.",
      }
    : locale.startsWith("es")
      ? {
          request: "Solicitud",
          customer: "Cliente",
          inquiry: "Precio a consultar",
          note: "Observaciones",
          delivery: "Entrega",
          total: "Total estimado",
          extra: " (productos a consultar aparte)",
          confirmation: "Sujeto a confirmación del establecimiento.",
        }
      : {
          request: "Solicitação",
          customer: "Cliente",
          inquiry: "Sob consulta",
          note: "Obs.",
          delivery: "Entrega",
          total: "Total estimado",
          extra: " (itens sob consulta à parte)",
          confirmation: "Sujeito à confirmação do estabelecimento.",
        };
  return [
    `${labels.request} ${reference}`,
    `${labels.customer}: ${buyer}`,
    ...lines.map(
      (l) =>
        `${l.quantity}× ${l.name}${l.variantName ? ` (${l.variantName})` : ""}${l.addons.length ? ` + ${l.addons.map((a) => a.name).join(", ")}` : ""} — ${l.total === null ? labels.inquiry : money(l.total, currency, locale)}${l.note ? `\n${labels.note}: ${l.note}` : ""}`,
    ),
    `Subtotal: ${money(subtotal, currency, locale)}`,
    `${labels.delivery}: ${money(deliveryFee, currency, locale)}`,
    `${labels.total}${lines.some((l) => l.total === null) ? labels.extra : ""}: ${money(subtotal + deliveryFee, currency, locale)}`,
    note,
    labels.confirmation,
  ]
    .filter(Boolean)
    .join("\n");
}
export function visibleStock(product: Product, enabled: boolean) {
  return enabled && product.stockMode === "block" ? product.stock : null;
}
export function stockDelta(previous: number, next: number, mode: StockMode) {
  return mode === "untracked" ? 0 : previous - next;
}
export function selectPublished<T extends { id: string; createdAt: string }>(
  stores: T[],
  products: { id: string; storeId: string; position: number }[],
  storeLimit: number,
  productLimit: number,
) {
  const selectedStores = [...stores]
    .sort(
      (a, b) =>
        a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
    )
    .slice(0, storeLimit)
    .map((s) => s.id);
  const selectedProducts = [
    ...new Set(
      [...products]
        .filter((p) => selectedStores.includes(p.storeId))
        .sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))
        .map((p) => p.id),
    ),
  ].slice(0, productLimit);
  return { stores: selectedStores, products: selectedProducts };
}
