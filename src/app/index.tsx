import { SignupButton } from "../components/ui/button-5";
import { FlowButton as Button } from "../components/ui/flow-button";
import React, { useRef } from "react";
import { LegalLinks } from "../ui/LegalLinks";
import { FloatingWhatsApp } from "../ui/FloatingWhatsApp";
import {
  AccessibilityInfo,
  Image,
  View,
  Pressable,
  ScrollView,
} from "react-native";
import { Link, router, useLoaderData } from "expo-router";
import Head from "expo-router/head";
import {
  Page,
  Row,
  Txt,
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
import { LandingUseCases, LandingIntegration } from "../ui/LandingUseCases";
import {
  LandingPhones,
  LandingMotionStyles,
  LandingAdminPreview,
} from "../ui/LandingShowcase";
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
  const pageRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const useCasesOffset = useRef(0);
  async function showUseCases() {
    const reduced = await AccessibilityInfo.isReduceMotionEnabled();
    if (typeof document !== "undefined") {
      document.getElementById("como-funciona")?.scrollIntoView({
        behavior: reduced ? "instant" : "smooth",
        block: "start",
      });
      return;
    }
    pageRef.current?.scrollTo({
      y: useCasesOffset.current,
      animated: !reduced,
    });
  }
  return (
    <View style={{ flex: 1 }}>
      <Page scrollRef={pageRef}>
        <Head>
          <title>INNEXA Vitrine — Catálogos e cardápios pelo WhatsApp</title>
          <meta
            name="description"
            content="Crie sua vitrine, organize produtos e receba solicitações pelo WhatsApp. Planos para lojas e alimentação."
          />
        </Head>
        <Header />
        <LandingMotionStyles />
        <Row
          style={{
            flexDirection: compact ? "column" : "row",
            paddingVertical: compact ? 20 : 42,
            gap: compact ? 28 : 44,
            alignItems: "center",
          }}
        >
          <View
            style={{
              flex: compact ? undefined : 1,
              minWidth: 280,
              width: compact ? "100%" : undefined,
              gap: 24,
            }}
          >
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
              <SignupButton onPress={() => router.push("/signup")}>
                {t.start}
              </SignupButton>
              <Button secondary onPress={showUseCases}>
                {t.demo}
              </Button>
            </Row>
            <Txt size={13} muted>
              ✓ {t.noCard}
            </Txt>
          </View>
          <LandingPhones />
        </Row>
        <View
          nativeID="como-funciona"
          onLayout={(event) => {
            useCasesOffset.current = event.nativeEvent.layout.y;
          }}
        >
          <LandingUseCases />
        </View>
        <LandingAdminPreview />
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
                  {money(p.price)}
                  <Txt muted size={13}>
                    {" "}
                    / {lang === "pt" ? "mês" : lang === "es" ? "mes" : "month"}
                  </Txt>
                </Txt>
                {planBulletPoints(p, lang).map((v) => (
                  <Txt key={v}>✓ {v}</Txt>
                ))}
                <SignupButton
                  onPress={() =>
                    router.push(
                      p.id === "pro" || p.id === "business"
                        ? { pathname: "/signup", params: { plan: p.id } }
                        : "/signup",
                    )
                  }
                >
                  {t.start}
                </SignupButton>
              </Card>
            ))}
          </Row>
        </View>
        <View style={{ gap: 20 }}>
          <Txt size={32} bold>
            {t.demo}
          </Txt>
          <Row style={{ alignItems: "stretch" }}>
            {[demoShops["casa-do-cafe"], demoShops["atelier-urbano"]].map(
              (s) => (
                <Link key={s.id} href={`/s/${s.slug}`} asChild>
                  <Pressable
                    testID={`landing-demo-card-${s.slug}`}
                    accessibilityRole="link"
                    style={{ flex: 1, minWidth: 280, borderRadius: 12 }}
                  >
                    <Card>
                      <View style={{ borderRadius: 10, overflow: "hidden" }}>
                        <Image
                          testID={`landing-demo-image-${s.slug}`}
                          source={{ uri: s.cover }}
                          style={{ width: "100%", height: 220 }}
                          accessibilityLabel={s.name}
                        />
                      </View>
                      <Badge>
                        {s.segment === "food" ? t.menu : t.catalogue}
                      </Badge>
                      <Txt size={25} bold>
                        {s.name} ↗
                      </Txt>
                      <Txt muted>{t.demoLabel}</Txt>
                      <Row style={{ justifyContent: "space-between" }}>
                        <Txt bold size={13} style={{ color: c.accent }}>
                          {lang === "pt"
                            ? "Explorar demonstração"
                            : lang === "es"
                              ? "Explorar demostración"
                              : "Explore demo"}
                        </Txt>
                        <Txt size={18} style={{ color: c.accent }}>
                          ↗
                        </Txt>
                      </Row>
                    </Card>
                  </Pressable>
                </Link>
              ),
            )}
          </Row>
        </View>
        <LandingIntegration />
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
          <LegalLinks contact credit />
        </Row>
      </Page>
      <FloatingWhatsApp />
    </View>
  );
}
