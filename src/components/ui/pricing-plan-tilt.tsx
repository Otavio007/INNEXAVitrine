import { Card, Row, Txt, Button } from "../../ui/theme";
import { useLocale } from "../../lib/i18n";
import { planBulletPoints } from "../../lib/plans";
import { money } from "../../domain/commerce";
import type { PricingProps } from "./pricing-types";

export function PricingPlanTilt({ plans, onSelect }: PricingProps) {
  const { lang, t } = useLocale();
  return (
    <Row style={{ alignItems: "stretch" }}>
      {plans.map((plan) => (
        <Card key={plan.id} style={{ flex: 1, minWidth: 260 }}>
          <Txt bold size={20}>
            {plan.name}
          </Txt>
          <Txt bold size={26}>
            {money(plan.price)} /{" "}
            {lang === "pt" ? "mês" : lang === "es" ? "mes" : "month"}
          </Txt>
          {planBulletPoints(plan, lang).map((feature) => (
            <Txt key={feature}>✓ {feature}</Txt>
          ))}
          <Button
            variant={plan.id === "pro" ? "coral" : "outline"}
            onPress={() => onSelect(plan.id)}
          >
            {t.start}
          </Button>
        </Card>
      ))}
    </Row>
  );
}
