import React, { useState } from "react";
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import Head from "expo-router/head";
import { Link } from "expo-router";
import { useLocale } from "../lib/i18n";
import { Badge, Button, Card, Row, Txt, useCompact, useTheme } from "./theme";

const motionStyles = `
[data-testid^="showcase-phone-"] { transition: transform 220ms ease; }
[data-testid="showcase-phone-catalogue"] { transform: rotate(-5deg); }
[data-testid="showcase-phone-menu"] { transform: rotate(5deg); }
[data-testid^="landing-demo-card-"] { transition: transform 200ms ease, box-shadow 200ms ease; }
[data-testid^="landing-demo-image-"] { transition: transform 320ms ease; }
[data-testid^="landing-demo-card-"]:focus-visible,
[data-testid^="showcase-phone-"]:focus-visible,
[data-testid="admin-preview-open"]:focus-visible { outline: 2px solid #1765f3; outline-offset: 5px; }
@media (hover: hover) and (pointer: fine) {
  [data-testid^="landing-demo-card-"]:hover { transform: translateY(-5px); box-shadow: 0 14px 30px rgba(19,34,59,.09); }
  [data-testid^="landing-demo-card-"]:hover [data-testid^="landing-demo-image-"] { transform: scale(1.045); }
  [data-testid="showcase-phone-catalogue"]:hover { transform: translateY(-5px) rotate(-3deg); }
  [data-testid="showcase-phone-menu"]:hover { transform: translateY(-5px) rotate(3deg); }
}
@media (prefers-reduced-motion: reduce) {
  [data-testid^="showcase-phone-"], [data-testid^="landing-demo-card-"], [data-testid^="landing-demo-image-"] { transition: none !important; transform: none !important; }
}
`;

export function LandingMotionStyles() {
  return Platform.OS === "web" ? (
    <Head>
      <style>{motionStyles}</style>
    </Head>
  ) : null;
}

export function LandingPhones() {
  const { t, lang } = useLocale();
  const compact = useCompact();
  const [available, setAvailable] = useState(328);
  const phoneWidth = Math.min(205, Math.max(130, (available - 64) / 2));
  const phones = [
    {
      key: "catalogue",
      title: t.catalogue,
      slug: "atelier-urbano",
      image: "/showcase/catalogue-mobile.png",
    },
    {
      key: "menu",
      title: t.menu,
      slug: "casa-do-cafe",
      image: "/showcase/menu-mobile.png",
    },
  ];
  return (
    <View
      style={{
        flex: compact ? undefined : 1,
        flexBasis: compact ? undefined : 0,
        minWidth: 280,
        width: compact ? "100%" : undefined,
        alignItems: "center",
        paddingVertical: 22,
        gap: 24,
      }}
      testID="landing-phones"
      onLayout={(event) => setAvailable(event.nativeEvent.layout.width)}
    >
      <Row
        style={{
          gap: compact ? 16 : 24,
          flexWrap: "nowrap",
          alignItems: "flex-start",
          paddingHorizontal: 12,
        }}
      >
        {phones.map((phone, index) => (
          <View
            key={phone.key}
            style={{ marginTop: index ? 36 : 0, alignItems: "center", gap: 16 }}
          >
            <Link href={`/s/${phone.slug}`} asChild>
              <Pressable
                testID={`showcase-phone-${phone.key}`}
                accessibilityRole="link"
                accessibilityLabel={`${t.demo}: ${phone.title}`}
                style={{
                  width: phoneWidth,
                  borderRadius: 27,
                  backgroundColor: "#13223b",
                  borderWidth: 1,
                  borderColor: "#40516a",
                  padding: 5,
                }}
              >
                <View
                  style={{
                    backgroundColor: "#f8fafc",
                    borderRadius: 22,
                    overflow: "hidden",
                    paddingTop: 14,
                  }}
                >
                  <View
                    style={{
                      position: "absolute",
                      zIndex: 1,
                      top: 4,
                      alignSelf: "center",
                      width: 42,
                      height: 6,
                      borderRadius: 6,
                      backgroundColor: "#13223b",
                    }}
                  />
                  <Image
                    source={{ uri: phone.image }}
                    accessibilityLabel={phone.title}
                    style={{ width: "100%", aspectRatio: 390 / 844 }}
                    resizeMode="contain"
                  />
                </View>
              </Pressable>
            </Link>
            <Txt size={13} bold>
              {phone.title} ↗
            </Txt>
          </View>
        ))}
      </Row>
      <Txt size={12} muted>
        {lang === "pt"
          ? "Prévia das demonstrações · toque para explorar"
          : lang === "es"
            ? "Vista de las demostraciones · toca para explorar"
            : "Demo previews · tap to explore"}
      </Txt>
    </View>
  );
}

const copy = {
  pt: {
    badge: "DO LADO DE QUEM GERENCIA",
    title: "Seu negócio organizado em um só painel.",
    intro:
      "Cadastre produtos, personalize suas lojas e acompanhe as solicitações que chegam pela vitrine.",
    caption: "Prévia do painel com dados demonstrativos",
    open: "Ampliar prévia do painel",
    close: "Fechar prévia",
    dialog: "Painel de gestão · demonstração",
    scroll: "No celular, deslize a imagem para ver os detalhes.",
    items: ["Produtos e categorias", "Lojas e equipe", "Pedidos e estoque"],
  },
  en: {
    badge: "FOR THE PEOPLE RUNNING THE BUSINESS",
    title: "Your business organised in one dashboard.",
    intro:
      "Add products, customise your shops and track requests received through your storefront.",
    caption: "Dashboard preview with demonstration data",
    open: "Enlarge dashboard preview",
    close: "Close preview",
    dialog: "Management dashboard · demo",
    scroll: "On mobile, swipe the image to see the details.",
    items: [
      "Products and categories",
      "Shops and team",
      "Orders and inventory",
    ],
  },
  es: {
    badge: "PARA QUIEN GESTIONA EL NEGOCIO",
    title: "Tu negocio organizado en un solo panel.",
    intro:
      "Añade productos, personaliza tus tiendas y sigue las solicitudes que llegan desde tu vitrina.",
    caption: "Vista del panel con datos de demostración",
    open: "Ampliar vista del panel",
    close: "Cerrar vista",
    dialog: "Panel de gestión · demostración",
    scroll: "En el móvil, desliza la imagen para ver los detalles.",
    items: ["Productos y categorías", "Tiendas y equipo", "Pedidos y stock"],
  },
};

export function LandingAdminPreview() {
  const { lang } = useLocale();
  const { c } = useTheme();
  const compact = useCompact();
  const [open, setOpen] = useState(false);
  const text = copy[lang];
  return (
    <View
      style={{ gap: 20, paddingVertical: 12 }}
      testID="landing-admin-preview"
    >
      <Txt size={13} bold style={{ color: c.primary }}>
        {text.badge}
      </Txt>
      <Txt size={30} bold>
        {text.title}
      </Txt>
      <Txt muted>{text.intro}</Txt>
      <Row>
        {text.items.map((item) => (
          <Badge key={item}>{item}</Badge>
        ))}
      </Row>
      <Pressable
        testID="admin-preview-open"
        accessibilityRole="button"
        accessibilityLabel={text.open}
        onPress={() => setOpen(true)}
        style={{
          borderWidth: 1,
          borderColor: c.border,
          borderRadius: 14,
          overflow: "hidden",
          backgroundColor: c.surface,
        }}
      >
        <Row
          style={{ padding: 12, backgroundColor: c.light, flexWrap: "nowrap" }}
        >
          <View
            style={{
              width: 7,
              height: 7,
              borderRadius: 4,
              backgroundColor: c.muted,
            }}
          />
          <View style={{ flex: 1 }}>
            <Txt size={12} muted>
              {text.caption}
            </Txt>
          </View>
          <Txt size={16} style={{ color: c.primary }}>
            ↗
          </Txt>
        </Row>
        <Image
          source={{ uri: "/showcase/admin-demo.png" }}
          style={{ width: "100%", aspectRatio: 1440 / 820 }}
          resizeMode="contain"
          accessibilityLabel={text.caption}
        />
      </Pressable>
      <Button secondary onPress={() => setOpen(true)}>
        {text.open}
      </Button>
      <Modal
        visible={open}
        transparent
        animationType="none"
        onRequestClose={() => setOpen(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "#07101dcc",
            alignItems: "center",
            justifyContent: "center",
            padding: compact ? 16 : 32,
          }}
        >
          <Card
            style={{ width: "100%", maxWidth: 1080, maxHeight: "90%", gap: 16 }}
          >
            <Row style={{ justifyContent: "space-between" }}>
              <Txt bold size={18}>
                {text.dialog}
              </Txt>
              <Button secondary onPress={() => setOpen(false)}>
                {text.close}
              </Button>
            </Row>
            <ScrollView
              horizontal
              contentOffset={{ x: compact ? 160 : 0, y: 0 }}
              style={{ flexGrow: 0 }}
            >
              <Image
                source={{ uri: "/showcase/admin-demo.png" }}
                style={{ width: 1000, height: (1000 * 820) / 1440 }}
                resizeMode="contain"
                accessibilityLabel={text.caption}
              />
            </ScrollView>
            <Txt size={12} muted>
              {text.scroll}
            </Txt>
          </Card>
        </View>
      </Modal>
    </View>
  );
}
