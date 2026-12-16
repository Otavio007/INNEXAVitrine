import React from "react";
import {
  motion,
  useMotionTemplate,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { Check, Sparkles } from "lucide-react";
import Head from "expo-router/head";
import { useTheme } from "../../ui/theme";
import { useLocale } from "../../lib/i18n";
import { planBulletPoints, type PublicPlan } from "../../lib/plans";
import type { PricingProps } from "./pricing-types";

const copy = {
  pt: {
    free: "Gratuito",
    pro: "Para gerir pedidos e estoque",
    business: "Para equipes e várias lojas",
    starter: "Para publicar sua primeira vitrine",
    month: "mês",
    billing: "Cobrança mensal",
    zero: "Sem cobrança",
    start: "Começar grátis",
    choose: "Escolher",
  },
  en: {
    free: "Free",
    pro: "For orders and inventory",
    business: "For teams and multiple stores",
    starter: "For your first storefront",
    month: "month",
    billing: "Billed monthly",
    zero: "No charge",
    start: "Start free",
    choose: "Choose",
  },
  es: {
    free: "Gratis",
    pro: "Para gestionar pedidos y existencias",
    business: "Para equipos y varias tiendas",
    starter: "Para publicar tu primera tienda",
    month: "mes",
    billing: "Cobro mensual",
    zero: "Sin coste",
    start: "Empezar gratis",
    choose: "Elegir",
  },
};

function PlanCard({
  plan,
  onSelect,
}: {
  plan: PublicPlan;
  onSelect: PricingProps["onSelect"];
}) {
  const { lang } = useLocale();
  const labels = copy[lang];
  const popular = plan.id === "pro";
  const name = plan.name === "Gratuito" ? labels.free : plan.name;
  const reduce = useReducedMotion();
  const x = useSpring(0, { stiffness: 160, damping: 18 });
  const y = useSpring(0, { stiffness: 160, damping: 18 });
  const rotateX = useTransform(y, [-1, 1], [6, -6]);
  const rotateY = useTransform(x, [-1, 1], [-8, 8]);
  const gx = useTransform(x, [-1, 1], ["0%", "100%"]);
  const gy = useTransform(y, [-1, 1], ["0%", "100%"]);
  const glare = useMotionTemplate`radial-gradient(200px circle at ${gx} ${gy}, #ffffff35, transparent 80%)`;
  const amount = (plan.price / 100).toLocaleString(
    lang === "pt" ? "pt-BR" : lang,
    { minimumFractionDigits: 2, maximumFractionDigits: 2 },
  );
  return (
    <li
      className="price-slot"
      data-popular={popular}
      onPointerMove={(event) => {
        if (reduce || event.pointerType !== "mouse") return;
        const box = event.currentTarget.getBoundingClientRect();
        x.set((2 * (event.clientX - box.left)) / box.width - 1);
        y.set((2 * (event.clientY - box.top)) / box.height - 1);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      <motion.article
        className="price-card"
        style={reduce ? {} : { rotateX, rotateY }}
      >
        {popular && (
          <span className="price-ribbon">
            <Sparkles size={13} aria-hidden />
            Popular
          </span>
        )}
        <h3>{name}</h3>
        <p>{plan.id === "free" ? labels.starter : labels[plan.id]}</p>
        <div className="price-line">
          <span>R$</span> <strong>{amount}</strong> / {labels.month}
        </div>
        <p>{plan.price === 0 ? labels.zero : labels.billing}</p>
        <ul>
          {planBulletPoints(plan, lang).map((feature) => (
            <li key={feature}>
              <span>
                <Check size={11} strokeWidth={3.5} aria-hidden />
              </span>
              {feature}
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => onSelect(plan.id)}>
          {plan.price === 0 ? labels.start : labels.choose + " " + name}
        </button>
        {!reduce && (
          <motion.div
            aria-hidden
            className="price-glare"
            style={{ background: glare }}
          />
        )}
      </motion.article>
    </li>
  );
}

export function PricingPlanTilt({ plans, onSelect }: PricingProps) {
  const { c } = useTheme();
  const { t } = useLocale();
  return (
    <>
      <Head>
        <style>{styles}</style>
      </Head>
      <ul
        className="price-grid"
        aria-label={t.plans}
        style={
          {
            "--surface": c.surface,
            "--ink": c.ink,
            "--muted": c.muted,
            "--line": c.border,
            "--accent": c.accent,
            "--blue": c.primary,
            "--bg": c.bg,
          } as React.CSSProperties
        }
      >
        {plans.map((plan) => (
          <PlanCard key={plan.id} plan={plan} onSelect={onSelect} />
        ))}
      </ul>
    </>
  );
}

const styles = `
.price-grid {
  --gradient: linear-gradient(125deg,var(--blue),#ff8a1f);
  display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));
  width:100%; max-width:1000px; align-self:center; gap:20px;
  margin:14px 0 0; padding:0; list-style:none; font:14px/1.45 system-ui,sans-serif;
}
.price-slot {perspective:900px; position:relative; display:flex; min-width:0}
.price-card {
  position:relative; isolation:isolate; overflow:hidden; display:flex; flex-direction:column;
  flex:1; padding:24px; color:var(--ink); background:var(--line); border-radius:18px;
  box-shadow:0 6px 18px #0f294209;
}
.price-card::after {content:"";position:absolute;inset:1px;background:var(--surface);border-radius:17px;z-index:-1}
.price-slot[data-popular=true] .price-card {background:var(--blue); box-shadow:0 12px 32px #2563eb25, 6px 6px 22px #ff8a1f18}
.price-slot[data-popular=true] .price-card::before {
  content:"";position:absolute;inset:-75%;z-index:-2;
  background:conic-gradient(transparent 55%,#ff8a1f 74%,var(--blue) 95%);
  animation:plan-ring 6s linear infinite;
}
.price-slot[data-popular=true] .price-card::after {inset:2px; border-radius:16px}
@keyframes plan-ring {to{transform:rotate(360deg)}}
.price-ribbon,.price-card li span {
  display:inline-flex;align-items:center;justify-content:center;color:white;background:var(--gradient);
}
.price-ribbon {position:absolute;top:0;right:18px;gap:4px;padding:6px 10px;border-radius:0 0 10px 10px;font-size:12px;font-weight:650;text-shadow:0 1px 3px #0f2942aa}
.price-card h3 {font-size:20px;margin:0 0 3px;letter-spacing:-.5px}
.price-card p,.price-line {color:var(--muted);font-size:13px;margin:0}
.price-line {margin:20px 0 3px;display:flex;align-items:baseline;gap:6px}
.price-line span {font-size:18px;font-weight:600}
.price-line strong {font-size:38px;line-height:1.1;letter-spacing:-1.6px;color:var(--ink)}
.price-card ul {list-style:none;padding:18px 0 24px;margin:18px 0 0;border-top:1px solid var(--line);flex:1}
.price-card li {display:flex;align-items:center;gap:9px;font-size:13px}
.price-card li+li {margin-top:9px}
.price-card li span {width:16px;height:16px;flex:none;border-radius:50%}
.price-card button {font:600 14px system-ui;min-height:44px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--ink);cursor:pointer}
.price-slot[data-popular=true] button {background:linear-gradient(125deg,#194cc1,#6647ae 55%,#b94c08);color:white;border-color:transparent}
.price-card button:hover {border-color:var(--accent)}
.price-card button:focus-visible {outline:2px solid var(--accent);outline-offset:3px}
.price-glare {position:absolute;inset:0;pointer-events:none;opacity:0;mix-blend-mode:soft-light}
@media (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference){
  .price-slot {transition:translate .3s ease}
  .price-slot:hover {translate:0 -6px;z-index:1}
  .price-slot:hover .price-glare {opacity:1}
  .price-card button {transition:transform .2s}
  .price-card button:hover {transform:translateY(-2px)}
  .price-card button:active {transform:scale(.96)}
}
@media(prefers-reduced-motion:reduce){.price-slot[data-popular=true] .price-card::before{animation:none}}
@media(max-width:900px){.price-grid {grid-template-columns:1fr;max-width:480px}}
`;
