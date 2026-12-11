import React from "react";
import { Image, Linking, View } from "react-native";
import { router } from "expo-router";
import { useLocale } from "../lib/i18n";
import { demoShops } from "../data/demo";
import { whatsappLink } from "../domain/commerce";
import { Badge, Button, Card, Row, Txt, useTheme } from "./theme";

const content = {
  pt: {
    eyebrow: "PARA O SEU TIPO DE NEGÓCIO",
    title: "Veja como a vitrine entra na sua rotina.",
    restaurant: "Restaurantes, cafés e lanchonetes",
    restaurantTitle:
      "O cliente escolhe pelo cardápio. Você acompanha o pedido.",
    restaurantSteps: [
      "O cliente abre o link ou lê o QR Code na mesa.",
      "Consulta os itens, escolhe opções e monta o pedido com observações.",
      "Informa a mesa e os dados solicitados para enviar a solicitação.",
    ],
    restaurantBenefits: [
      "Atualize preços e disponibilidade pelo painel.",
      "Receba solicitações identificadas por mesa.",
      "Escolha entre cardápio com carrinho ou somente consulta.",
    ],
    restaurantCta: "Testar pedido no cardápio",
    retail: "Lojas e comércio",
    retailTitle: "Seus produtos organizados para o cliente escolher.",
    retailSteps: [
      "Compartilhe o catálogo na bio, em mensagens ou por QR Code.",
      "O cliente busca produtos, consulta detalhes e escolhe os itens.",
      "Monta a solicitação e informa retirada ou entrega, quando habilitadas.",
    ],
    retailBenefits: [
      "Reúna fotos, descrições e preços em um só link.",
      "Configure variações e controle de estoque conforme o plano.",
      "Receba a seleção de produtos organizada para o atendimento.",
    ],
    retailCta: "Explorar catálogo de loja",
    flow: "Com carrinho habilitado, a solicitação é registrada no painel antes de abrir o WhatsApp. O estabelecimento confirma os pedidos; o pagamento dos produtos é combinado no atendimento.",
    plans:
      "Os recursos disponíveis variam conforme o plano e a configuração da loja. Nas demonstrações, nenhum pedido real é enviado.",
    integrationBadge: "PROJETOS DE INTEGRAÇÃO",
    integrationTitle:
      "Já usa um sistema de gestão? Vamos avaliar a integração.",
    integrationIntro:
      "Conte qual sistema você utiliza e o que precisa conectar à sua vitrine. Podemos avaliar um projeto para compartilhar pedidos, produtos ou informações de estoque.",
    integrationScope:
      "A viabilidade depende dos recursos e permissões do seu sistema atual. As integrações são avaliadas e desenvolvidas separadamente, com escopo e orçamento próprios; não estão prontas nem incluídas automaticamente nos planos.",
    integrationCta: "Consultar possibilidade de integração",
    integrationMessage:
      "Olá! Quero avaliar uma integração da INNEXA Vitrine com o sistema que já utilizo. Meu sistema é: ",
  },
  en: {
    eyebrow: "FOR YOUR TYPE OF BUSINESS",
    title: "See how the storefront fits your day.",
    restaurant: "Restaurants, cafés and snack bars",
    restaurantTitle:
      "Customers choose from the menu. You track their requests.",
    restaurantSteps: [
      "Customers open the link or scan a QR code at their table.",
      "They browse items, choose options and add notes to their order.",
      "They enter their table number and the requested details to submit.",
    ],
    restaurantBenefits: [
      "Update prices and availability in your dashboard.",
      "Receive requests identified by table number.",
      "Choose a menu with a basket or a browse-only menu.",
    ],
    restaurantCta: "Try a menu order",
    retail: "Shops and retail",
    retailTitle: "Organised products that customers can explore.",
    retailSteps: [
      "Share your catalogue in your bio, messages or with a QR code.",
      "Customers search products, check details and choose items.",
      "They build a request and select collection or delivery when enabled.",
    ],
    retailBenefits: [
      "Bring photos, descriptions and prices together in one link.",
      "Set up variants and inventory control according to your plan.",
      "Receive an organised product selection to continue the conversation.",
    ],
    retailCta: "Explore the shop catalogue",
    flow: "With the basket enabled, requests are saved in the dashboard before WhatsApp opens. The business confirms orders; payment for products is arranged during the conversation.",
    plans:
      "Features depend on your plan and shop settings. Demonstrations do not send real orders.",
    integrationBadge: "INTEGRATION PROJECTS",
    integrationTitle:
      "Already use a management system? Let’s assess an integration.",
    integrationIntro:
      "Tell us which system you use and what you need to connect to your storefront. We can assess a project to share orders, products or inventory information.",
    integrationScope:
      "Feasibility depends on your current system’s capabilities and permissions. Integrations are assessed and developed separately, with their own scope and quote; they are not ready-made or automatically included in the plans.",
    integrationCta: "Discuss integration possibilities",
    integrationMessage:
      "Hello! I would like to discuss integrating INNEXA Vitrine with my existing system. My system is: ",
  },
  es: {
    eyebrow: "PARA TU TIPO DE NEGOCIO",
    title: "Descubre cómo encaja la vitrina en tu día a día.",
    restaurant: "Restaurantes, cafés y cafeterías",
    restaurantTitle: "El cliente elige en el menú. Tú sigues la solicitud.",
    restaurantSteps: [
      "El cliente abre el enlace o escanea el QR de la mesa.",
      "Consulta los productos, elige opciones y añade observaciones al pedido.",
      "Indica la mesa y los datos solicitados para enviar la solicitud.",
    ],
    restaurantBenefits: [
      "Actualiza precios y disponibilidad desde el panel.",
      "Recibe solicitudes identificadas por mesa.",
      "Elige un menú con carrito o solo de consulta.",
    ],
    restaurantCta: "Probar un pedido en el menú",
    retail: "Tiendas y comercios",
    retailTitle: "Tus productos organizados para que el cliente elija.",
    retailSteps: [
      "Comparte el catálogo en tu biografía, mensajes o por QR.",
      "El cliente busca productos, consulta detalles y elige los artículos.",
      "Prepara la solicitud y elige recogida o entrega cuando estén habilitadas.",
    ],
    retailBenefits: [
      "Reúne fotos, descripciones y precios en un enlace.",
      "Configura variantes y control de stock según tu plan.",
      "Recibe la selección de productos organizada para continuar la atención.",
    ],
    retailCta: "Explorar el catálogo de tienda",
    flow: "Con el carrito habilitado, la solicitud se guarda en el panel antes de abrir WhatsApp. El negocio confirma los pedidos; el pago de los productos se acuerda durante la atención.",
    plans:
      "Las funciones dependen del plan y de la configuración. Las demostraciones no envían pedidos reales.",
    integrationBadge: "PROYECTOS DE INTEGRACIÓN",
    integrationTitle:
      "¿Ya usas un sistema de gestión? Evaluemos una integración.",
    integrationIntro:
      "Cuéntanos qué sistema utilizas y qué necesitas conectar con tu vitrina. Podemos evaluar un proyecto para compartir pedidos, productos o información de stock.",
    integrationScope:
      "La viabilidad depende de las capacidades y permisos del sistema actual. Las integraciones se evalúan y desarrollan por separado, con alcance y presupuesto propios; no están listas ni incluidas automáticamente en los planes.",
    integrationCta: "Consultar posibilidades de integración",
    integrationMessage:
      "¡Hola! Quiero evaluar una integración de INNEXA Vitrine con mi sistema actual. Mi sistema es: ",
  },
};

export function LandingUseCases() {
  const { lang } = useLocale();
  const copy = content[lang];
  const { c } = useTheme();
  const cases = [
    {
      key: "restaurant",
      badge: copy.restaurant,
      title: copy.restaurantTitle,
      steps: copy.restaurantSteps,
      benefits: copy.restaurantBenefits,
      cta: copy.restaurantCta,
      shop: demoShops["casa-do-cafe"],
    },
    {
      key: "retail",
      badge: copy.retail,
      title: copy.retailTitle,
      steps: copy.retailSteps,
      benefits: copy.retailBenefits,
      cta: copy.retailCta,
      shop: demoShops["atelier-urbano"],
    },
  ];
  return (
    <View style={{ gap: 20, paddingVertical: 12 }} testID="landing-use-cases">
      <Txt size={13} bold style={{ color: c.primary }}>
        {copy.eyebrow}
      </Txt>
      <Txt size={30} bold>
        {copy.title}
      </Txt>
      <Row style={{ alignItems: "stretch", gap: 20 }}>
        {cases.map((item) => (
          <Card key={item.key} style={{ flex: 1, minWidth: 260, gap: 18 }}>
            <Image
              source={{ uri: item.shop.cover }}
              style={{ height: 170, width: "100%", borderRadius: 10 }}
              accessibilityLabel={item.shop.name}
            />
            <Badge>{item.badge}</Badge>
            <Txt size={23} bold>
              {item.title}
            </Txt>
            {item.steps.map((step, index) => (
              <Row
                key={step}
                style={{ alignItems: "flex-start", flexWrap: "nowrap" }}
              >
                <Badge>{String(index + 1).padStart(2, "0")}</Badge>
                <View style={{ flex: 1 }}>
                  <Txt size={14}>{step}</Txt>
                </View>
              </Row>
            ))}
            <View
              style={{
                gap: 9,
                borderTopWidth: 1,
                borderColor: c.border,
                paddingTop: 16,
              }}
            >
              {item.benefits.map((benefit) => (
                <Txt key={benefit} size={14}>
                  ✓ {benefit}
                </Txt>
              ))}
            </View>
            <View style={{ flex: 1 }} />
            <Button
              secondary
              onPress={() => router.push(`/s/${item.shop.slug}`)}
            >
              {item.cta}
            </Button>
          </Card>
        ))}
      </Row>
      <Txt size={14}>{copy.flow}</Txt>
      <Txt size={12} muted>
        {copy.plans}
      </Txt>
    </View>
  );
}

export function LandingIntegration() {
  const { lang } = useLocale();
  const copy = content[lang];
  return (
    <Card style={{ gap: 18 }}>
      <Badge>{copy.integrationBadge}</Badge>
      <Txt size={27} bold>
        {copy.integrationTitle}
      </Txt>
      <Txt>{copy.integrationIntro}</Txt>
      <Txt size={13} muted>
        {copy.integrationScope}
      </Txt>
      <Button
        secondary
        onPress={() =>
          Linking.openURL(
            whatsappLink("5519995203113", copy.integrationMessage),
          )
        }
      >
        {copy.integrationCta}
      </Button>
    </Card>
  );
}
