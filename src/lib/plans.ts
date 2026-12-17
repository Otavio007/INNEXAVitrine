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
  const units =
    lang === "pt"
      ? ["loja", "produto", "usuário"]
      : lang === "es"
        ? ["tienda", "producto", "usuario"]
        : ["store", "product", "user"];
  const count = (value: number, unit: string) =>
    `${value} ${unit}${value === 1 ? "" : "s"}`;
  const names: Record<string, string[]> = {
    variants: ["Variações", "Variants", "Variantes"],
    addons: ["Adicionais", "Add-ons", "Adicionales"],
    stock: [
      "Controle de estoque",
      "Inventory control",
      "Control de inventario",
    ],
    customization: [
      "Personalização completa",
      "Full customisation",
      "Personalización completa",
    ],
    statistics: ["Estatísticas", "Statistics", "Estadísticas"],
    remove_brand: [
      "Sem marca INNEXA",
      "Remove INNEXA branding",
      "Sin marca INNEXA",
    ],
    quantity_prices: [
      "Preços por quantidade",
      "Quantity pricing",
      "Precios por cantidad",
    ],
    advanced_reports: [
      "Relatórios avançados",
      "Advanced reports",
      "Informes avanzados",
    ],
  };
  const index = lang === "pt" ? 0 : lang === "en" ? 1 : 2;
  return [
    count(p.stores, units[0]),
    count(p.products, units[1]),
    count(p.users, units[2]),
    p.bytes % 1024 ** 3 === 0 && p.bytes > 0
      ? `${p.bytes / 1024 ** 3} GB`
      : `${Math.round(p.bytes / 1024 ** 2)} MB`,
    "WhatsApp + QR Code",
    ...(p.id === "free"
      ? []
      : [
          ["Gestão de clientes", "Customer management", "Gestión de clientes"][
            index
          ],
        ]),
    ...(p.id === "business"
      ? [
          [
            "Ranking e favoritos por cliente",
            "Customer ranking and favourites",
            "Ranking y favoritos por cliente",
          ][index],
        ]
      : []),
    ...p.features.map((f) => names[f]?.[index] ?? f),
  ];
}
