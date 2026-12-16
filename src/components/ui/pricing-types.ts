import type { PublicPlan } from "../../lib/plans";

export type PricingProps = {
  plans: PublicPlan[];
  onSelect: (id: PublicPlan["id"]) => void;
};
