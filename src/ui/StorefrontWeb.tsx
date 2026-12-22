import { validGoogleLink } from "../domain/googleReviews";
import React, { useState, useEffect } from "react";
import {
  Coffee,
  ArrowRight,
  Plus,
  ChevronRight,
  ArrowUpRight,
  ChevronDown,
  Clock3,
  Globe,
  ImageIcon,
  Search,
  Share2,
  ShoppingBag,
  Star,
} from "lucide-react";
import { useLocale, type Language } from "../lib/i18n";
import { useTheme } from "./theme";
import { readableOn } from "../domain/appearance";
import { whatsappLink, type Product } from "../domain/commerce";
import type { Shop } from "../data/demo";
import { legalCopy } from "../domain/legal";
import { menuStyle } from "./menuStyle";
import { retailStyle } from "./retailStyle";

type Props = {
  shop: Shop;
  products: Product[];
  categories: string[];
  category: string;
  choose: (s: string) => void;
  search: string;
  find: (s: string) => void;
  open: (p: Product) => void;
  fmt: (v: number) => string;
  count: number;
  total?: string;
  basket: () => void;
};

function Photo({ src, name }: { src?: string; name: string }) {
  const [failed, set] = useState(false);
  return src && !failed ? (
    <img src={src} alt={name} loading="lazy" onError={() => set(true)} />
  ) : (
    <ImageIcon size={42} />
  );
}
export function StorefrontWeb({
  shop,
  products,
  categories,
  category,
  choose,
  search,
  find,
  open,
  fmt,
  count,
  total,
  basket,
}: Props) {
  const { lang, setLang, t } = useLocale(),
    { c } = useTheme();
  const tr = (pt: string, en: string, es: string) =>
    lang === "pt" ? pt : lang === "en" ? en : es;
  const [slide, show] = useState(0),
    [copied, copy] = useState(false);
  const banners = shop.banners?.length
    ? shop.banners
    : shop.cover
      ? [shop.cover]
      : [];
  useEffect(() => {
    if (
      banners.length < 2 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timer = setTimeout(() => show((slide + 1) % banners.length), 7000);
    return () => clearTimeout(timer);
  }, [slide, banners.length]);
  useEffect(() => {
    if (copied) {
      const timer = setTimeout(() => copy(false), 2500);
      return () => clearTimeout(timer);
    }
  }, [copied]);
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: shop.name, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      copy(true);
    } catch (e) {
      if ((e as Error).name !== "AbortError")
        window.prompt(tr("Copiar link", "Copy link", "Copiar enlace"), url);
    }
  }
  const food = shop.segment === "food";
  const searchLabel = food
    ? tr("Buscar no cardápio", "Search the menu", "Buscar en el menú")
    : t.search;
  const title =
    shop.demo && food
      ? tr(
          "Uma pausa para o café",
          "Time for a coffee",
          "Una pausa para el café",
        )
      : shop.demo
        ? tr(
            "Essenciais para o dia a dia",
            "Everyday essentials",
            "Esenciales para el día a día",
          )
        : shop.name;
  const subtitle =
    shop.demo && food
      ? tr(
          "Cafés especiais e delícias da casa.",
          "Speciality coffee and house treats.",
          "Cafés de especialidad y delicias de la casa.",
        )
      : shop.demo
        ? tr(
            "Peças escolhidas para acompanhar seu ritmo.",
            "Pieces chosen to keep up with you.",
            "Prendas elegidas para seguir tu ritmo.",
          )
        : shop.description;
  const hours =
    shop.demo && food
      ? tr(
          "Seg a sex, 8h às 19h   •   Sáb, 9h às 17h",
          "Mon–Fri, 8 am to 7 pm   •   Sat, 9 am to 5 pm",
          "Lun a vie, 8 a 19 h   •   Sáb, 9 a 17 h",
        )
      : shop.demo
        ? tr(
            "Seg a sáb, das 9h às 18h",
            "Mon to Sat, 9 am to 6 pm",
            "Lun a sáb, de 9 a 18 h",
          )
        : Object.entries(shop.hours ?? {})
            .filter(([, v]) => v.trim())
            .map(([k, v]) => k + ": " + v)
            .join(" · ");
  const labels = legalCopy[lang];
  return (
    <main
      className={food ? "iv-catalog iv-restaurant" : "iv-catalog"}
      style={
        {
          "--bg": c.bg,
          "--card": c.surface,
          "--ink": c.ink,
          "--muted": c.muted,
          "--accent": c.primary,
          "--button": readableOn(c.primary),
          "--light": c.light,
          "--line": c.border,
        } as React.CSSProperties
      }
    >
      <style>{retailStyle}</style>
      {food && <style>{menuStyle}</style>}
      <div className="iv-page">
        <header>
          <div className="iv-name">
            {food && shop.demo && !shop.logo && (
              <Coffee className="iv-cup" aria-hidden />
            )}
            {shop.logo && (
              <img
                alt=""
                src={shop.logo}
                onError={(e) => (e.currentTarget.hidden = true)}
              />
            )}
            <h1>{shop.name}</h1>
            {shop.demo && (
              <small title={t.demoLabel}>
                {tr("Demonstração", "Demo", "Demostración")}
              </small>
            )}
          </div>
          <label className="iv-search">
            <Search />
            <input
              type="search"
              aria-label={searchLabel}
              placeholder={searchLabel}
              value={search}
              onChange={(e) => find(e.target.value)}
            />
          </label>
          <label className="iv-lang">
            <Globe />
            <span>{lang.toUpperCase()}</span>
            <ChevronDown size={17} />
            <select
              aria-label={tr("Idioma", "Language", "Idioma")}
              value={lang}
              onChange={(e) => setLang(e.target.value as Language)}
            >
              <option value="pt">Português</option>
              <option value="en">English</option>
              <option value="es">Español</option>
            </select>
          </label>
          {shop.cartEnabled !== false && (
            <button
              className="iv-bag"
              data-testid="floating-cart"
              aria-label={t.cart + " · " + count}
              onClick={basket}
            >
              <ShoppingBag />
              <span>
                {food
                  ? tr("Pedido", "Order", "Pedido")
                  : tr("Sacola", "Bag", "Bolsa")}{" "}
              </span>
              ({count})
            </button>
          )}
        </header>
        {(banners.length > 0 || subtitle) && (
          <section className="iv-hero">
            {banners.map((src, i) => (
              <img
                className={slide === i ? "current" : ""}
                key={i + src}
                src={src}
                alt=""
                onError={(e) => (e.currentTarget.hidden = true)}
              />
            ))}
            <div className="iv-copy">
              <h2>{title}</h2>
              {subtitle && <p>{subtitle}</p>}
            </div>
            {banners.length > 1 && (
              <div className="iv-dots">
                {banners.map((_, i) => (
                  <button
                    aria-label={"Banner " + (i + 1)}
                    aria-pressed={i === slide}
                    key={i}
                    onClick={() => show(i)}
                  />
                ))}
              </div>
            )}
          </section>
        )}
        <div className="iv-meta">
          <div>
            {hours && (
              <span>
                <Clock3 />
                {hours}
              </span>
            )}
            {!shop.demo && shop.address && <span>{shop.address}</span>}
          </div>
          <button onClick={share}>
            <Share2 />
            {copied
              ? tr("Link copiado", "Link copied", "Enlace copiado")
              : tr("Compartilhar", "Share", "Compartir")}
          </button>
        </div>
        {!shop.demo &&
          (validGoogleLink(shop.google?.profile) ||
            validGoogleLink(shop.google?.review)) && (
            <div className="iv-reviews">
              {validGoogleLink(shop.google?.profile) && (
                <a
                  target="_blank"
                  rel="noopener noreferrer"
                  href={shop.google.profile}
                >
                  ☆ {tr("Ver avaliações", "View reviews", "Ver reseñas")} ↗
                </a>
              )}
              {validGoogleLink(shop.google?.review) && (
                <a
                  target="_blank"
                  rel="noopener noreferrer"
                  href={shop.google.review}
                >
                  {tr(
                    "Avaliar no Google",
                    "Review on Google",
                    "Valorar en Google",
                  )}{" "}
                  ↗
                </a>
              )}
            </div>
          )}
        <div className="iv-tools">
          <nav aria-label={tr("Categorias", "Categories", "Categorías")}>
            {["", ...categories.filter(Boolean)].map((k) => (
              <button
                key={k}
                aria-pressed={category === k}
                onClick={() => choose(k)}
              >
                {k || t.all}
              </button>
            ))}
          </nav>
          {!food && (
            <span role="status">
              {products.length}{" "}
              {products.length === 1
                ? tr("produto", "product", "producto")
                : t.products.toLowerCase()}
            </span>
          )}
        </div>
        {food ? (
          <Menu
            products={products}
            open={open}
            fmt={fmt}
            ordering={shop.cartEnabled !== false}
          />
        ) : (
          <div className="iv-grid">
            {products.map((p) => (
              <button
                key={p.id}
                data-testid="catalogue-product"
                className="iv-item"
                aria-label={t.details + ": " + p.name}
                onClick={() => open(p)}
              >
                <span className="iv-photo">
                  <Photo key={p.images[0]} src={p.images[0]} name={p.name} />
                  {p.featured && (
                    <span className="iv-star">
                      <Star size={19} fill="currentColor" />
                      {tr("Destaque", "Featured", "Destacado")}
                    </span>
                  )}
                  {!p.available && (
                    <span className="iv-sold">{t.unavailable}</span>
                  )}
                </span>
                <span className="iv-info">
                  <span className="iv-category">{p.category}</span>
                  <strong>{p.name}</strong>
                  <span className="iv-price">
                    <b>{p.inquiry ? t.inquiry : fmt(p.salePrice ?? p.price)}</b>
                    {p.salePrice != null && !p.inquiry && <s>{fmt(p.price)}</s>}
                    <span className="iv-detail">
                      {t.details}
                      <ArrowUpRight size={18} />
                    </span>
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
        {!products.length && <p role="status">{t.empty}</p>}
        {food && shop.cartEnabled !== false && count > 0 && (
          <button className="iv-order" onClick={basket}>
            <span>
              <ShoppingBag />
              {count}{" "}
              {count === 1
                ? tr("item", "item", "artículo")
                : tr("itens", "items", "artículos")}
            </span>
            <strong>{tr("Ver pedido", "View order", "Ver pedido")}</strong>
            <span>
              {total ?? t.inquiry}
              <ArrowRight />
            </span>
          </button>
        )}
        <footer>
          <div>
            <a href="/legal/privacy">{labels.privacy}</a>
            <a href="/legal/terms">{labels.terms}</a>
            <a href="/legal/cookies">Cookies</a>
            {!shop.demo && shop.whatsapp && (
              <a
                href={whatsappLink(
                  shop.whatsapp,
                  tr(
                    "Olá! Gostaria de mais informações.",
                    "Hi! I'd like more information.",
                    "Hola, me gustaría más información.",
                  ),
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp
              </a>
            )}
          </div>
          {shop.brand && (
            <a href="/">
              {t.powered.replace("INNEXA Vitrine", "innexa vitrine")}{" "}
              <ArrowUpRight size={17} />
            </a>
          )}
        </footer>
      </div>
    </main>
  );
}

function Menu({
  products,
  open,
  fmt,
  ordering,
}: Pick<Props, "products" | "open" | "fmt"> & { ordering: boolean }) {
  const { t } = useLocale();
  const groups = new Map<string, Product[]>();
  for (const product of products) {
    const key = product.category || t.menu;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(product);
  }
  return (
    <div data-testid="food-menu" className="iv-menu">
      {Array.from(groups, ([name, items]) => (
        <section key={name} className={items.length === 1 ? "iv-single" : ""}>
          <h2>{name}</h2>
          <div className="iv-dishes">
            {items.map((p) => (
              <button
                key={p.id}
                className="iv-dish"
                onClick={() => open(p)}
                aria-label={t.details + ": " + p.name}
              >
                <span className="iv-dish-copy">
                  <strong>
                    {p.name}
                    {p.featured && (
                      <>
                         <Star size={21} fill="currentColor" aria-hidden />
                      </>
                    )}
                  </strong>
                  <span>{p.description}</span>
                  <b>
                    {p.available
                      ? p.inquiry
                        ? t.inquiry
                        : fmt(p.salePrice ?? p.price)
                      : t.unavailable}
                    {p.available && p.salePrice != null && !p.inquiry && (
                      <s>{fmt(p.price)}</s>
                    )}
                  </b>
                </span>
                <span className="iv-dish-photo">
                  <Photo key={p.images[0]} src={p.images[0]} name={p.name} />
                  <span aria-hidden>
                    {ordering && p.available ? <Plus /> : <ChevronRight />}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
