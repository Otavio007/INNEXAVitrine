import { SignupButton } from "../components/ui/button-5";
import React from "react";
import { LegalLinks } from "../ui/LegalLinks";
import { FloatingWhatsApp } from "../ui/FloatingWhatsApp";
import { View } from "react-native";
import { router } from "expo-router";
import Head from "expo-router/head";
import { Page, Row, Txt, Card, Badge, useCompact, Notice } from "../ui/theme";
import { Header } from "../ui/Header";
import { useLocale } from "../lib/i18n";
import { PricingPlanTilt } from "../components/ui/pricing-plan-tilt";
import type { PublicPlan } from "../lib/plans";
import { LandingUseCases, LandingIntegration } from "../ui/LandingUseCases";
import {
  LandingPhones,
  LandingMotionStyles,
  LandingAdminPreview,
} from "../ui/LandingShowcase";
export default function LandingSite({
  plans,
  plansUnavailable,
}: {
  plans: PublicPlan[];
  plansUnavailable: boolean;
}) {
  const { t, lang } = useLocale();
  const compact = useCompact();
  return (
    <View style={{ flex: 1 }}>
      <Page>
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
            </Row>
            <Txt size={13} muted>
              ✓ {t.noCard}
            </Txt>
          </View>
          <LandingPhones />
        </Row>
        <View nativeID="como-funciona">
          <LandingUseCases />
        </View>
        <LandingAdminPreview />
        <View style={{ gap: 20, paddingVertical: 30 }}>
          <Txt size={32} bold style={{ textAlign: "center" }}>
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
          {!plansUnavailable && (
            <>
              <Txt muted style={{ textAlign: "center" }}>
                {lang === "pt"
                  ? "Planos mensais para negócios no Brasil. Altere ou cancele quando quiser."
                  : lang === "es"
                    ? "Planes mensuales para negocios en Brasil. Cambia o cancela cuando quieras."
                    : "Monthly plans for businesses in Brazil. Change or cancel at any time."}
              </Txt>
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
            </>
          )}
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
