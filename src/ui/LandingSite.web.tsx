import React from "react";
import Head from "expo-router/head";
import { router } from "expo-router";
import {
  ArrowRight,
  ArrowUpRight,
  Play,
  Check,
  Menu,
  ShoppingBag,
  Search,
  Store,
  Box,
  Phone,
  Moon,
  Sun,
  Globe,
  Plus,
} from "lucide-react";
import { motion, useReducedMotion, useSpring } from "framer-motion";
import { useLocale } from "../lib/i18n";
import { useTheme } from "./theme";
import { LegalLinks } from "./LegalLinks";
import { FloatingWhatsApp } from "./FloatingWhatsApp";
import { PricingPlanTilt } from "../components/ui/pricing-plan-tilt";
import type { PublicPlan } from "../lib/plans";
import { whatsappLink } from "../domain/commerce";
import { SUPPORT_PHONE } from "../domain/legal";
import { content } from "./LandingUseCases";
import { styles } from "./landingStyles";

function Brand() {
  return (
    <a className="mark" href="#inicio">
      innexa <span>vitrine</span>
    </a>
  );
}
function Chat() {
  return (
    <span className="chat">
      <Phone size="60%" fill="currentColor" strokeWidth={1} />
    </span>
  );
}
function PhonePreview({ label }: { label: string }) {
  const { lang } = useLocale();
  const x = useSpring(0),
    y = useSpring(0);
  const reduced = useReducedMotion();
  const [collection, all, clothes, bags, shirt, bag, order] = {
    pt: [
      "Nova Coleção",
      "Todos",
      "Roupas",
      "Bolsas",
      "Camiseta",
      "Bolsa Vermelha",
      "Novo pedido",
    ],
    en: [
      "New Collection",
      "All",
      "Clothing",
      "Bags",
      "T-shirt",
      "Red Bag",
      "New order",
    ],
    es: [
      "Nueva Colección",
      "Todo",
      "Ropa",
      "Bolsos",
      "Camiseta",
      "Bolso rojo",
      "Nuevo pedido",
    ],
  }[lang];
  return (
    <a
      className="scene"
      href="/s/atelier-urbano"
      aria-label={label}
      onPointerMove={(e) => {
        if (reduced || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set(((e.clientX - r.left) / r.width - 0.5) * 22);
        y.set(((e.clientY - r.top) / r.height - 0.5) * 16);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      <div aria-hidden="true" className="art">
        <svg viewBox="0 0 600 450" preserveAspectRatio="none">
          <path
            d="M410 -100 C850 260 8 60 50 431"
            stroke="var(--navy)"
            fill="none"
            strokeWidth="83"
          />
        </svg>
        <motion.div className="handset" style={{ x, y, rotate: 7 }}>
          <div className="screen">
            <div className="status">
              10:24 <i /> ▴ ▰
            </div>
            <div className="shopbar">
              <Menu /> <b>Atelier Urbano</b>
              <Search />
              <ShoppingBag />
            </div>
            <div className="collection">{collection}</div>
            <div className="tabs">
              <b>{all}</b>
              {clothes}
              <span>{bags}</span>
            </div>
            <div className="goods">
              {[shirt, bag].map((name, i) => (
                <div key={name}>
                  <img
                    src={"/showcase/" + (i ? "handbag" : "tops") + ".jpg"}
                    alt=""
                  />
                  {name}
                  <br />
                  <Plus />
                  R$ {i ? "189,90" : "59,90"}
                </div>
              ))}
            </div>
          </div>
        </motion.div>
        <div className="order">
          <Chat />
          <div>
            <strong>{order}</strong>
            {bag} · R$ 189,90
          </div>
        </div>
      </div>
    </a>
  );
}

function Reveal({
  children,
  id,
  className = "",
}: React.PropsWithChildren<{ id?: string; className?: string }>) {
  const reduced = useReducedMotion();
  return (
    <motion.section
      id={id}
      className={className}
      initial={false}
      whileInView={reduced ? undefined : { y: [16, 0], opacity: [0.65, 1] }}
      viewport={{ once: true }}
      transition={{ duration: 0.55, ease: "easeOut" }}
    >
      {children}
    </motion.section>
  );
}

export default function LandingSite({
  plans,
  plansUnavailable,
}: {
  plans: PublicPlan[];
  plansUnavailable: boolean;
}) {
  const { t, lang, setLang } = useLocale();
  const { toggle, dark } = useTheme();
  const copy = content[lang];
  const l = (pt: string, en: string, es: string) =>
    lang === "pt" ? pt : lang === "en" ? en : es;
  const start = l(
    "Criar vitrine grátis",
    "Create a free storefront",
    "Crear vitrina gratis",
  );
  const how = l("Como funciona", "How it works", "Cómo funciona");
  const features = l("Recursos", "Features", "Funciones");
  const demo = l("Ver demonstração", "View demo", "Ver demostración");
  const catalog = l(
    "Catálogo para lojas",
    "Shop catalogue",
    "Catálogo para tiendas",
  );
  const menu = l("Cardápio digital", "Digital menu", "Menú digital");
  const steps = [
    [
      l("Crie sua loja", "Create your shop", "Crea tu tienda"),
      l(
        "Cadastre sua loja e personalize sua vitrine com a sua marca.",
        "Set up your shop and customise it with your branding.",
        "Configura tu tienda y personaliza la vitrina con tu marca.",
      ),
    ],
    [
      l("Cadastre seus produtos", "Add your products", "Añade tus productos"),
      l(
        "Adicione produtos ou itens do cardápio com fotos, preços e categorias.",
        "Add products or menu items with photos, prices and categories.",
        "Añade productos o platos con fotos, precios y categorías.",
      ),
    ],
    [
      l("Compartilhe seu link", "Share your link", "Comparte tu enlace"),
      l(
        "Divulgue nas redes sociais ou por QR Code e receba pedidos pelo WhatsApp.",
        "Share on social media or via QR code and receive orders on WhatsApp.",
        "Comparte en redes o por código QR y recibe pedidos por WhatsApp.",
      ),
    ],
  ];
  const panel = l(
    "Sua loja em um só painel.",
    "Your shop in one dashboard.",
    "Tu tienda en un solo panel.",
  );
  const cta = (
    <a href="/signup" className="primary">
      {start} <ArrowRight />
    </a>
  );
  return (
    <>
      <Head>
        <title>
          {l(
            "INNEXA Vitrine — Catálogos e cardápios pelo WhatsApp",
            "INNEXA Vitrine — Catalogues and menus for WhatsApp",
            "INNEXA Vitrine — Catálogos y menús para WhatsApp",
          )}
        </title>
        <meta name="description" content={t.heroText} />
      </Head>
      <style>{styles}</style>
      <div className="home" lang={lang} data-dark={dark}>
        <header>
          <div className="wrap">
            <Brand />
            <nav>
              <a href="#como-funciona">{how}</a>
              <a href="#recursos">{features}</a>
              <a href="#planos">{t.plans}</a>
            </nav>
            <button
              aria-label="Change language"
              onClick={() =>
                setLang(lang === "pt" ? "en" : lang === "en" ? "es" : "pt")
              }
            >
              <Globe />
              {lang.toUpperCase()}
            </button>
            <button aria-label="Toggle theme" onClick={toggle}>
              {dark ? <Sun /> : <Moon />}
            </button>
            <a href="/auth">{t.login}</a>
            <a className="primary" href="/signup">
              {start}
              <ArrowUpRight />
            </a>
          </div>
        </header>
        <main id="inicio" className="wrap">
          <section className="hero">
            <div>
              <h1>
                {l(
                  "Seu catálogo online. Pedidos",
                  "Your catalogue online. Orders",
                  "Tu catálogo en línea. Pedidos",
                )}{" "}
                <span>
                  {l("no WhatsApp.", "on WhatsApp.", "por WhatsApp.")}
                </span>
              </h1>
              <p>
                {l(
                  "Crie um catálogo ou cardápio digital, compartilhe o link e receba pedidos pelo WhatsApp.",
                  "Create a digital catalogue or menu, share your link and receive orders on WhatsApp.",
                  "Crea un catálogo o menú digital, comparte el enlace y recibe pedidos por WhatsApp.",
                )}
              </p>
              <div className="actions">
                {cta}
                <a href="#demos">
                  <Play fill="currentColor" />
                  {demo}
                </a>
              </div>
              <small>
                <Check />
                {t.noCard}
              </small>
            </div>
            <PhonePreview label={catalog} />
          </section>
          <Reveal id="demos">
            <h2>
              {l(
                "Veja sua vitrine em ação",
                "See your storefront in action",
                "Mira tu vitrina en acción",
              )}
            </h2>
            <div className="examples">
              {[catalog, menu].map((name, i) => (
                <a
                  key={name}
                  href={i ? "/s/casa-do-cafe" : "/s/atelier-urbano"}
                >
                  <img
                    src={"/showcase/" + (i ? "cafe" : "clothes") + ".jpg"}
                    alt=""
                  />
                  <strong>
                    {name} <ArrowUpRight />
                  </strong>
                </a>
              ))}
            </div>
          </Reveal>
          <Reveal id="como-funciona">
            <h2>{how}</h2>
            <div className="steps">
              {steps.map(([title, desc], i) => (
                <article key={title}>
                  <div>
                    {[<Store key="s" />, <Box key="b" />, <Chat key="c" />][i]}
                  </div>
                  <h3>
                    <span>0{i + 1}</span>
                    {title}
                  </h3>
                  <p>{desc}</p>
                </article>
              ))}
            </div>
          </Reveal>
          <Reveal id="recursos">
            <div className="monitor">
              <img src="/showcase/admin-demo.png" alt={panel} loading="lazy" />
            </div>
            <div>
              <h2>{panel}</h2>
              {[
                l(
                  "Produtos e categorias",
                  "Products and categories",
                  "Productos y categorías",
                ),
                l(
                  "Pedidos e estoque",
                  "Orders and stock",
                  "Pedidos e inventario",
                ),
                l(
                  "Personalização da vitrine",
                  "Storefront design",
                  "Diseño de la vitrina",
                ),
                l("Lojas e equipe", "Stores and staff", "Tiendas y equipo"),
              ].map((item) => (
                <p key={item}>
                  <Check />
                  {item}
                </p>
              ))}
            </div>
          </Reveal>
          <Reveal id="planos">
            <h2>
              {l("Escolha seu plano", "Choose your plan", "Elige tu plan")}
            </h2>
            {plansUnavailable ? (
              <p role="alert">
                {l(
                  "Planos indisponíveis. Atualize a página para tentar novamente.",
                  "Plans unavailable. Refresh to retry.",
                  "Planes no disponibles. Actualiza para reintentar.",
                )}
              </p>
            ) : (
              <PricingPlanTilt
                plans={plans}
                onSelect={(id) =>
                  router.push(
                    id === "free"
                      ? "/signup"
                      : { pathname: "/signup", params: { plan: id } },
                  )
                }
              />
            )}
          </Reveal>
          <Reveal className="integration">
            <div>
              <h3>
                {l(
                  "Já usa um sistema de gestão?",
                  "Already use a management system?",
                  "¿Ya usas un sistema de gestión?",
                )}
              </h3>
              <p>
                {l(
                  "Integrações dependem de avaliação técnica e orçamento à parte.",
                  "Integrations require technical review and a separate quote.",
                  "Las integraciones requieren evaluación técnica y presupuesto aparte.",
                )}
              </p>
            </div>
            <a
              href={whatsappLink(SUPPORT_PHONE, copy.integrationMessage)}
              target="_blank"
              rel="noopener noreferrer"
            >
              {l(
                "Consultar integração",
                "Discuss integration",
                "Consultar integración",
              )}{" "}
              <ArrowUpRight />
            </a>
          </Reveal>
          <Reveal className="finish">
            <h2>
              {l(
                "Vamos criar sua vitrine?",
                "Ready to create your storefront?",
                "¿Creamos tu vitrina?",
              )}
            </h2>
            {cta}
          </Reveal>
        </main>
        <footer className="wrap">
          <Brand />
          <LegalLinks contact credit />
          <small>© {new Date().getFullYear()} INNEXA</small>
        </footer>
      </div>
      <FloatingWhatsApp />
    </>
  );
}
