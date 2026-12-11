import React from "react";
import { Image, View, Pressable } from "react-native";
import { router, useLoaderData } from "expo-router";
import Head from "expo-router/head";
import {
  Page,
  Row,
  Txt,
  Button,
  Card,
  Badge,
  useCompact,
  useTheme,
  Notice,
} from "../ui/theme";
import { Header } from "../ui/Header";
import { useLocale } from "../lib/i18n";
import { money } from "../domain/commerce";
import { publicPlans, planBulletPoints } from "../lib/plans";
import { demoShops } from "../data/demo";
export async function loader() {
  try {
    return { plans: await publicPlans(), plansUnavailable: false };
  } catch {
    return { plans: [], plansUnavailable: true };
  }
}
export default function Landing() {
  const { plans, plansUnavailable } = useLoaderData<typeof loader>();
  const { t, lang } = useLocale();
  const compact = useCompact();
  const { c } = useTheme();
  return (
    <Page>
      <Head>
        <title>INNEXA Vitrine — Catálogos e cardápios pelo WhatsApp</title>
        <meta
          name="description"
          content="Crie sua vitrine, organize produtos e receba solicitações pelo WhatsApp. Planos para lojas e alimentação."
        />
      </Head>
      <Header />
      <Row
        style={{
          paddingVertical: compact ? 20 : 42,
          gap: compact ? 28 : 44,
          alignItems: "center",
        }}
      >
        <View style={{ flex: 1, minWidth: 280, gap: 24 }}>
          <Badge>{t.manage}</Badge>
          <Txt
            size={compact ? 34 : 50}
            bold
            style={{ lineHeight: compact ? 40 : 57, letterSpacing: -1.5 }}
          >
            {t.hero}
          </Txt>
          <Txt size={16} muted>
            {t.heroText}
          </Txt>
          <Row>
            <Button onPress={() => router.push("/signup")}>{t.start} ↗</Button>
            <Button secondary onPress={() => router.push("/s/casa-do-cafe")}>
              {t.demo}
            </Button>
          </Row>
          <Txt size={13} muted>
            ✓ {t.noCard}
          </Txt>
        </View>
        <View
          style={{
            flex: 1,
            minWidth: 280,
            backgroundColor: "#e7edf7",
            borderRadius: 20,
            padding: compact ? 14 : 20,
            transform: [{ rotate: compact ? "0deg" : "-1deg" }],
          }}
        >
          <Card style={{ gap: 16 }}>
            <Row style={{ justifyContent: "space-between" }}>
              <View>
                <Txt size={12} muted>
                  CASA DO CAFÉ
                </Txt>
                <Txt size={24} bold>
                  {lang === "pt"
                    ? "Feito para bons momentos."
                    : lang === "es"
                      ? "Hecho para buenos momentos."
                      : "Made for good moments."}
                </Txt>
              </View>
              <Badge>☕</Badge>
            </Row>
            <Image
              source={{ uri: demoShops["casa-do-cafe"].products[0].images[0] }}
              style={{
                height: compact ? 180 : 220,
                width: "100%",
                borderRadius: 14,
              }}
              accessibilityLabel="Cappuccino"
            />
            <Row style={{ justifyContent: "space-between" }}>
              <View>
                <Txt bold>Cappuccino da casa</Txt>
                <Txt muted>R$ 16,00</Txt>
              </View>
              <Button onPress={() => router.push("/s/casa-do-cafe")}>＋</Button>
            </Row>
          </Card>
          <View
            style={{
              marginTop: 18,
              backgroundColor: "#13223b",
              padding: 16,
              borderRadius: 14,
            }}
          >
            <Txt style={{ color: "white" }}>
              {lang === "pt"
                ? "Seu catálogo. Seu cliente. Seu WhatsApp."
                : lang === "es"
                  ? "Tu catálogo. Tu cliente. Tu WhatsApp."
                  : "Your catalogue. Your customer. Your WhatsApp."}
            </Txt>
          </View>
        </View>
      </Row>
      <View style={{ gap: 12, paddingVertical: 24 }}>
        <Txt size={13} bold style={{ color: c.primary }}>
          {lang === "pt"
            ? "SIMPLES POR FORA. COMPLETO POR DENTRO."
            : lang === "es"
              ? "FÁCIL DE USAR. COMPLETO POR DENTRO."
              : "SIMPLE TO USE. BUILT TO DO MORE."}
        </Txt>
        <Txt size={32} bold>
          {lang === "pt"
            ? "Menos complicação. Mais organização."
            : lang === "es"
              ? "Menos complicaciones. Más organización."
              : "Less complexity. More organisation."}
        </Txt>
        <Row style={{ alignItems: "stretch" }}>
          {(lang === "pt"
            ? [
                [
                  "▦",
                  "Catálogo que valoriza",
                  "Fotos, categorias, variações e busca para encontrar tudo com facilidade.",
                ],
                [
                  "↗",
                  "Conversa que continua",
                  "O cliente escolhe os itens e leva a solicitação organizada para o seu WhatsApp.",
                ],
                [
                  "◫",
                  "Controle em um lugar",
                  "Gerencie lojas, equipe, pedidos e estoque no seu próprio painel.",
                ],
              ]
            : lang === "es"
              ? [
                  [
                    "▦",
                    "Un catálogo atractivo",
                    "Fotos, categorías, variantes y búsqueda.",
                  ],
                  [
                    "↗",
                    "Conversaciones organizadas",
                    "El cliente elige y continúa por WhatsApp.",
                  ],
                  [
                    "◫",
                    "Todo en un lugar",
                    "Gestiona tiendas, equipo, pedidos e inventario.",
                  ],
                ]
              : [
                  [
                    "▦",
                    "A catalogue that stands out",
                    "Photos, categories, variants and search.",
                  ],
                  [
                    "↗",
                    "Keep the conversation going",
                    "Customers choose items and continue on WhatsApp.",
                  ],
                  [
                    "◫",
                    "Everything in one place",
                    "Manage stores, team, orders and inventory.",
                  ],
                ]
          ).map(([icon, title, text]) => (
            <Card key={title} style={{ flex: 1, minWidth: 240 }}>
              <Txt size={28} style={{ color: c.primary }}>
                {icon}
              </Txt>
              <Txt size={20} bold>
                {title}
              </Txt>
              <Txt muted>{text}</Txt>
            </Card>
          ))}
        </Row>
      </View>
      <View style={{ gap: 20 }}>
        <Txt size={32} bold>
          {t.demo}
        </Txt>
        <Row style={{ alignItems: "stretch" }}>
          {[demoShops["casa-do-cafe"], demoShops["atelier-urbano"]].map((s) => (
            <Pressable
              key={s.id}
              accessibilityRole="link"
              onPress={() => router.push(`/s/${s.slug}`)}
              style={{ flex: 1, minWidth: 280 }}
            >
              <Card>
                <Image
                  source={{ uri: s.cover }}
                  style={{ width: "100%", height: 190, borderRadius: 12 }}
                />
                <Badge>{s.segment === "food" ? t.menu : t.catalogue}</Badge>
                <Txt size={25} bold>
                  {s.name} ↗
                </Txt>
                <Txt muted>{t.demoLabel}</Txt>
              </Card>
            </Pressable>
          ))}
        </Row>
      </View>
      <View style={{ gap: 20, paddingVertical: 30 }}>
        <Txt size={32} bold>
          {t.plans}
        </Txt>
        {plansUnavailable && (
          <Notice
            message={
              lang === "pt"
                ? "Os planos estão temporariamente indisponíveis. Atualize a página para consultar os valores atuais."
                : lang === "es"
                  ? "Los planes no están disponibles temporalmente. Actualiza la página para consultar los precios actuales."
                  : "Plans are temporarily unavailable. Refresh the page to check current pricing."
            }
          />
        )}
        <Txt muted>
          {lang === "pt"
            ? "Assinaturas para negócios no Brasil. Escolha conforme sua operação cresce."
            : lang === "es"
              ? "Suscripciones para negocios en Brasil."
              : "Subscriptions for businesses in Brazil."}
        </Txt>
        <Row style={{ alignItems: "stretch" }}>
          {plans.map((p) => (
            <Card
              key={p.id}
              style={{
                flex: 1,
                minWidth: 260,
                borderColor: p.id === "pro" ? c.primary : c.border,
                borderWidth: p.id === "pro" ? 2 : 1,
              }}
            >
              <Badge>{p.name}</Badge>
              <Txt size={36} bold>
                {money(p.id === "pro" ? 2990 : p.price)}
                <Txt muted size={13}>
                  {" "}
                  / {lang === "pt" ? "mês" : lang === "es" ? "mes" : "month"}
                </Txt>
              </Txt>
              {planBulletPoints(p, lang).map((v) => (
                <Txt key={v}>✓ {v}</Txt>
              ))}
              <Button
                secondary={p.id !== "pro"}
                onPress={() =>
                  router.push(
                    p.id === "pro" || p.id === "business"
                      ? { pathname: "/signup", params: { plan: p.id } }
                      : "/signup",
                  )
                }
              >
                {t.start}
              </Button>
            </Card>
          ))}
        </Row>
      </View>
      <Card>
        <Txt size={27} bold>
          {lang === "pt"
            ? "Como funciona?"
            : lang === "es"
              ? "¿Cómo funciona?"
              : "How does it work?"}
        </Txt>
        {(lang === "pt"
          ? [
              "1. Crie sua conta e configure sua loja.",
              "2. Cadastre produtos, fotos e opções.",
              "3. Compartilhe o link ou QR code e receba solicitações.",
            ]
          : lang === "es"
            ? [
                "1. Crea tu cuenta y configura tu tienda.",
                "2. Añade productos, fotos y opciones.",
                "3. Comparte el enlace o QR y recibe solicitudes.",
              ]
            : [
                "1. Create your account and set up your shop.",
                "2. Add products, photos and options.",
                "3. Share your link or QR code and receive requests.",
              ]
        ).map((x) => (
          <Txt key={x}>{x}</Txt>
        ))}
        <Txt bold>
          {lang === "pt"
            ? "O cliente paga pela plataforma?"
            : lang === "es"
              ? "¿El cliente paga en la plataforma?"
              : "Do customers pay on the platform?"}
        </Txt>
        <Txt muted>
          {lang === "pt"
            ? "Os pedidos são combinados e finalizados com o estabelecimento pelo WhatsApp. O pagamento online da plataforma é apenas da assinatura do lojista."
            : lang === "es"
              ? "Los pedidos se acuerdan y finalizan con el negocio por WhatsApp. El pago online solo se usa para la suscripción."
              : "Orders are agreed and finalised with the business on WhatsApp. Online billing is only for the merchant subscription."}
        </Txt>
      </Card>
      <Row style={{ justifyContent: "space-between", paddingVertical: 24 }}>
        <Txt muted size={13}>
          © {new Date().getFullYear()} INNEXA
        </Txt>
        <Row>
          <Pressable onPress={() => router.push("/legal/privacy")}>
            <Txt muted>{t.privacy}</Txt>
          </Pressable>
          <Pressable onPress={() => router.push("/legal/terms")}>
            <Txt muted>{t.terms}</Txt>
          </Pressable>
        </Row>
      </Row>
    </Page>
  );
}
