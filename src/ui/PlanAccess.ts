import { usePanelCopy } from "../lib/panelCopy";
import { createContext, useContext } from "react";

const features = {
  statistics: "Relatórios",
  advanced_reports: "Relatórios avançados",
  stock: "Controle de estoque",
  variants: "Variações",
  addons: "Adicionais",
  quantity_prices: "Preços por quantidade",
  customization: "Personalização",
  remove_brand: "Remoção da marca INNEXA",
} as const;

export type PlanFeature = keyof typeof features;
type Limit =
  | "stores_limit"
  | "products_limit"
  | "users_limit"
  | "photos_limit"
  | "variants_limit"
  | "storage_bytes";
export type DashboardPlan = {
  id: string;
  name: string;
  price_cents: number;
  active: boolean;
  plan_features: { feature: string; enabled: boolean }[] | null;
} & Record<Limit, number>;

export type PlanRequirement =
  { feature: PlanFeature } | { limit: Limit; needed?: number };
type PlanAccess = {
  plans: DashboardPlan[];
  current?: DashboardPlan;
  usage: Partial<Record<Limit, number>>;
  canChange: boolean;
  onChange: (plan: DashboardPlan) => void;
};

export const PlanAccessContext = createContext<PlanAccess | null>(null);

export function hasPlanFeature(
  plan: DashboardPlan | undefined,
  feature: PlanFeature,
) {
  return (
    plan?.plan_features?.some(
      (item) => item.enabled && item.feature === feature,
    ) ?? false
  );
}

export function planRequirementFromError(
  message: string,
): PlanRequirement | undefined {
  if (/relatórios exigem permissão e plano compatível/i.test(message))
    return { feature: "statistics" };
  if (/personalização exige plano/i.test(message))
    return { feature: "customization" };
  if (/plano não permite estoque/i.test(message)) return { feature: "stock" };
  if (/variações exigem plano|plano incompatível com variações/i.test(message))
    return { feature: "variants" };
  if (/adicionais exigem plano/i.test(message)) return { feature: "addons" };
  if (/preços por quantidade exigem/i.test(message))
    return { feature: "quantity_prices" };
  if (/limite de lojas/i.test(message)) return { limit: "stores_limit" };
  if (/limite de produtos/i.test(message)) return { limit: "products_limit" };
  if (/limite de usuários/i.test(message)) return { limit: "users_limit" };
  if (/limite de armazenamento/i.test(message))
    return { limit: "storage_bytes" };
  if (/limite de fotos/i.test(message)) return { limit: "photos_limit" };
  if (/limite de variações/i.test(message)) return { limit: "variants_limit" };
}

export function usePlanBlocked(feature: PlanFeature) {
  const current = useContext(PlanAccessContext)?.current;
  return Boolean(current?.plan_features && !hasPlanFeature(current, feature));
}

export function usePlanUpgrade(requirement?: PlanRequirement) {
  const tr = usePanelCopy();
  const access = useContext(PlanAccessContext);
  if (!access || !requirement || !access.current) return null;
  const current = access.current;
  const feature = "feature" in requirement ? requirement.feature : undefined;
  if (feature && hasPlanFeature(current, feature)) return null;

  const compatible = access.plans
    .filter((plan) => {
      if (!plan.active || plan.id === current.id) return false;
      if ("feature" in requirement)
        return hasPlanFeature(plan, requirement.feature);
      const { limit, needed } = requirement;
      const minimum = Math.max(
        current[limit] + 1,
        (access.usage[limit] ?? 0) + 1,
        needed ?? 0,
      );
      return (
        plan[limit] >= minimum &&
        (limit !== "variants_limit" || hasPlanFeature(plan, "variants"))
      );
    })
    .sort((a, b) => a.price_cents - b.price_cents);

  const plan = compatible[0];
  return {
    message: plan
      ? feature
        ? tr(features[feature]) + tr(" disponível no plano ") + plan.name + "."
        : tr("Para ampliar esse limite, é necessário o plano ") +
          plan.name +
          tr(" ou outro com capacidade suficiente.")
      : tr("Nenhum plano disponível atende a esse requisito."),
    requestOwner: !!plan && !access.canChange,
    onChange:
      plan && access.canChange ? () => access.onChange(plan) : undefined,
  };
}
