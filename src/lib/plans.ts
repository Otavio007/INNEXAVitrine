import { db, configured } from "./supabase";
import { PLAN_DEFAULTS, type PlanId } from "../domain/commerce";
export type PublicPlan = {
  id: PlanId;
  name: string;
  price: number;
  stores: number;
  products: number;
  bytes: number;
  photos: number;
  variants: number;
  users: number;
  features: string[];
};
export async function publicPlans(): Promise<PublicPlan[]> {
  if (!configured)
    return Object.entries(PLAN_DEFAULTS).map(([id, p]) => ({
      ...p,
      id: id as PlanId,
      features:
        id === "free"
          ? []
          : id === "pro"
            ? [
                "variants",
                "addons",
                "stock",
                "customization",
                "statistics",
                "remove_brand",
              ]
            : [
                "variants",
                "addons",
                "stock",
                "customization",
                "statistics",
                "remove_brand",
                "quantity_prices",
                "advanced_reports",
              ],
    }));
  const { data, error } = await db()
    .from("plans")
    .select("*,plan_features(*)")
    .eq("active", true)
    .order("price_cents")
    .abortSignal(AbortSignal.timeout(8000));
  if (error)
    throw new Error("Não foi possível consultar os planos. Tente novamente.");
  return (data ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    price: p.price_cents,
    stores: p.stores_limit,
    products: p.products_limit,
    bytes: p.storage_bytes,
    photos: p.photos_limit,
    variants: p.variants_limit,
    users: p.users_limit,
    features: p.plan_features
      .filter((f: { enabled: boolean }) => f.enabled)
      .map((f: { feature: string }) => f.feature),
  }));
}
export function planBulletPoints(p: PublicPlan, lang: "pt" | "en" | "es") {
  const tr = (pt: string, en: string, es: string) =>
    lang === "pt" ? pt : lang === "en" ? en : es;
  const count = (value: number, unit: string) =>
    `${value.toLocaleString(lang === "pt" ? "pt-BR" : lang)} ${unit}${value === 1 ? "" : "s"}`;
  const perProduct = tr("por produto", "per product", "por producto");
  const limits = [
    count(p.stores, tr("loja", "store", "tienda")),
    count(p.products, tr("produto", "product", "producto")),
    count(p.photos, tr("foto", "photo", "foto")) + " " + perProduct,
    count(p.users, tr("usuário", "user", "usuario")),
  ];
  if (p.id === "free")
    return [
      ...limits,
      tr(
        "Catálogo ou cardápio digital",
        "Digital catalogue or menu",
        "Catálogo o menú digital",
      ),
      tr(
        "Link personalizado e QR Code",
        "Custom link and QR code",
        "Enlace personalizado y código QR",
      ),
      tr("Carrinho de compras", "Shopping cart", "Carrito de compras"),
      tr(
        "Pedidos pelo WhatsApp",
        "Orders via WhatsApp",
        "Pedidos por WhatsApp",
      ),
    ];
  const business = p.id === "business";
  const points = [
    business
      ? tr("Tudo do plano Pro", "Everything in Pro", "Todo lo del plan Pro")
      : tr(
          "Tudo do plano Gratuito",
          "Everything in Free",
          "Todo lo del plan Gratis",
        ),
    ...limits,
  ];
  const add = (key: string, label: string) => {
    if (p.features.includes(key)) points.push(label);
  };
  add(
    "variants",
    tr(
      `${p.variants} variações`,
      `${p.variants} variants`,
      `${p.variants} variantes`,
    ) +
      " " +
      perProduct,
  );
  if (business) {
    add(
      "quantity_prices",
      tr("Preços por quantidade", "Quantity pricing", "Precios por cantidad"),
    );
    add(
      "advanced_reports",
      tr("Relatórios avançados", "Advanced reports", "Informes avanzados"),
    );
  } else {
    add(
      "addons",
      tr(
        "Adicionais e complementos",
        "Product add-ons",
        "Extras y complementos",
      ),
    );
    add(
      "stock",
      tr("Controle de estoque", "Inventory control", "Control de inventario"),
    );
    add(
      "customization",
      tr(
        "Personalização completa da vitrine",
        "Full storefront customisation",
        "Personalización completa de la tienda",
      ),
    );
    points.push(
      tr(
        "Gestão e histórico de clientes",
        "Customer management and history",
        "Gestión e historial de clientes",
      ),
    );
    add(
      "statistics",
      tr(
        "Relatórios e estatísticas de vendas",
        "Sales reports and statistics",
        "Informes y estadísticas de ventas",
      ),
    );
    add(
      "remove_brand",
      tr(
        "Remoção da marca INNEXA",
        "Remove INNEXA branding",
        "Eliminación de la marca INNEXA",
      ),
    );
  }
  return points;
}
