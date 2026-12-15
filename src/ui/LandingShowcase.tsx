import { signupButtonStyles } from "../components/ui/button-5";
import { FlowButton as Button, flowButtonStyles } from "../components/ui/flow-button";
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
import { Badge, Card, Row, Txt, useCompact, useTheme } from "./theme";

const motionStyles = `
@media (prefers-reduced-motion: no-preference) {
  [data-testid^="landing-login"] { transition: color 220ms ease; }
}
[data-testid="landing-login"]:is(:hover, :focus-visible) {
  color: #2563EB !important;
}
[data-testid="landing-login-dark"]:is(:hover, :focus-visible) {
  color: #93C5FD !important;
}
[data-testid^="showcase-phone-"] { transition: transform 220ms ease; }
[data-testid="showcase-phone-catalogue"] { transform: rotate(-5deg); }
[data-testid="showcase-phone-menu"] { transform: rotate(5deg); }
[data-testid^="landing-demo-card-"] { transition: transform 200ms ease, box-shadow 200ms ease; }
[data-testid^="landing-demo-image-"] { transition: transform 320ms ease; }
[data-testid^="landing-demo-card-"]:focus-visible,
[data-testid^="showcase-phone-"]:focus-visible,
[data-testid="admin-preview-open"]:focus-visible { outline: 2px solid #2563EB; outline-offset: 5px; }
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
      <style>{motionStyles + flowButtonStyles + signupButtonStyles}</style>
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
                  backgroundColor: "#0F2942",
                  borderWidth: 1,
                  borderColor: "#40516a",
                  padding: 5,
                }}
              >
                <View
                  style={{
                    backgroundColor: "#FFFFFF",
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
                      backgroundColor: "#0F2942",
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
    features: [
      [
        "Produtos e categorias",
        "Cadastre fotos, preços, opções e disponibilidade dos produtos.",
      ],
      [
        "Vitrine com sua marca",
        "Personalize logo, banners, cores e horários de cada loja.",
      ],
      [
        "Pedidos e estoque",
        "Acompanhe solicitações, confirme pedidos e gerencie o estoque.",
      ],
      [
        "Lojas e equipe",
        "Organize suas lojas e defina o acesso de cada pessoa.",
      ],
    ],
    planNote: "A disponibilidade dos recursos varia conforme o plano.",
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
    features: [
      [
        "Products and categories",
        "Add product photos, prices, options and availability.",
      ],
      [
        "Your brand on your storefront",
        "Customise each shop’s logo, banners, colours and opening hours.",
      ],
      [
        "Orders and inventory",
        "Track requests, confirm orders and manage inventory.",
      ],
      ["Shops and team", "Organise your shops and set each person’s access."],
    ],
    planNote: "Feature availability depends on your plan.",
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
    features: [
      [
        "Productos y categorías",
        "Añade fotos, precios, opciones y disponibilidad de productos.",
      ],
      [
        "Tu marca en la vitrina",
        "Personaliza el logo, banners, colores y horarios de cada tienda.",
      ],
      [
        "Pedidos y stock",
        "Sigue las solicitudes, confirma pedidos y gestiona el stock.",
      ],
      [
        "Tiendas y equipo",
        "Organiza tus tiendas y define el acceso de cada persona.",
      ],
    ],
    planNote: "Las funciones disponibles dependen del plan.",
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
      <Txt size={13} bold style={{ color: c.accent }}>
        {text.badge}
      </Txt>
      <Row
        style={{
          flexDirection: compact ? "column" : "row",
          flexWrap: "nowrap",
          alignItems: "center",
          gap: compact ? 28 : 40,
        }}
      >
        <View
          style={{
            flex: compact ? undefined : 1.3,
            width: compact ? "100%" : undefined,
            minWidth: 280,
            alignItems: "center",
            gap: 14,
          }}
          testID="admin-monitor"
        >
          <View style={{ width: "100%", alignItems: "center" }}>
            <Pressable
              testID="admin-preview-open"
              accessibilityRole="button"
              accessibilityLabel={text.open}
              onPress={() => setOpen(true)}
              style={{
                width: "100%",
                borderWidth: 1,
                borderColor: "#42526a",
                borderRadius: 16,
                backgroundColor: "#1E293B",
                padding: compact ? 7 : 10,
                paddingTop: 17,
                paddingBottom: 24,
              }}
            >
              <View
                style={{
                  position: "absolute",
                  top: 6,
                  alignSelf: "center",
                  width: 4,
                  height: 4,
                  borderRadius: 3,
                  backgroundColor: "#93a4bc",
                }}
              />
              <View
                style={{
                  overflow: "hidden",
                  borderRadius: 5,
                  backgroundColor: "#FFFFFF",
                }}
              >
                <Image
                  source={{ uri: "/showcase/admin-demo.png" }}
                  style={{ width: "100%", aspectRatio: 1440 / 820 }}
                  resizeMode="contain"
                  accessibilityLabel={text.caption}
                />
              </View>
              <View
                style={{ position: "absolute", bottom: 5, alignSelf: "center" }}
              >
                <Txt size={9} style={{ color: "#DBEAFE" }}>
                  innexa
                </Txt>
              </View>
            </Pressable>
            <View
              style={{
                width: 64,
                height: compact ? 28 : 40,
                backgroundColor: "#bac7d7",
              }}
            />
            <View
              style={{
                width: compact ? 150 : 200,
                height: 10,
                borderRadius: 8,
                backgroundColor: "#cbd5e1",
              }}
            />
          </View>
          <Txt size={12} muted>
            {text.caption}
          </Txt>
          <Button secondary onPress={() => setOpen(true)}>
            {text.open}
          </Button>
        </View>
        <View
          style={{
            flex: compact ? undefined : 1,
            width: compact ? "100%" : undefined,
            minWidth: 260,
            gap: 18,
          }}
          testID="admin-features"
        >
          <Txt size={30} bold>
            {text.title}
          </Txt>
          <Txt muted>{text.intro}</Txt>
          {text.features.map(([title, description], index) => (
            <Row
              key={title}
              style={{ alignItems: "flex-start", flexWrap: "nowrap", gap: 12 }}
            >
              <Txt bold size={12} style={{ color: c.accent, paddingTop: 3 }}>
                {String(index + 1).padStart(2, "0")}
              </Txt>
              <View style={{ flex: 1, gap: 3 }}>
                <Txt bold>{title}</Txt>
                <Txt size={13} muted>
                  {description}
                </Txt>
              </View>
            </Row>
          ))}
          <Txt size={12} muted>
            {text.planNote}
          </Txt>
        </View>
      </Row>
      <Modal
        visible={open}
        transparent
        animationType="none"
        onRequestClose={() => setOpen(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "#0F2942cc",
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
