import React, { createContext, useContext, useEffect, useState } from "react";
const pt = {
  home: "Início",
  features: "Recursos",
  plans: "Planos",
  login: "Entrar",
  start: "Criar minha vitrine",
  demo: "Ver demonstração",
  catalogue: "Catálogo",
  menu: "Cardápio",
  search: "Buscar produtos",
  all: "Todos",
  cart: "Carrinho",
  add: "Adicionar",
  details: "Detalhes",
  quantity: "Quantidade",
  note: "Observações",
  close: "Fechar",
  remove: "Remover",
  empty: "Seu carrinho está vazio.",
  subtotal: "Subtotal",
  total: "Total estimado",
  inquiry: "Sob consulta",
  unavailable: "Indisponível",
  buyer: "Seu nome",
  address: "Endereço de entrega",
  pickup: "Retirada",
  delivery: "Entrega",
  payment: "Forma de pagamento desejada",
  continue: "Continuar pelo WhatsApp",
  demoLabel: "Demonstração • estabelecimento fictício",
  demoNotice:
    "Esta é uma simulação. Nenhum pedido será enviado ou salvo no painel de uma empresa.",
  demoDone:
    "Simulação concluída. Em uma loja real, a solicitação seria salva antes de abrir o WhatsApp.",
  back: "Voltar",
  stock: "Disponíveis",
  hours: "Horário de funcionamento",
  powered: "Criado com INNEXA Vitrine",
  required: "Obrigatório",
  email: "Email",
  password: "Senha",
  signup: "Criar conta",
  forgot: "Esqueci minha senha",
  newPassword: "Nova senha",
  sendInstructions: "Enviar instruções",
  savePassword: "Salvar nova senha",
  checkEmail: "Confira seu email para confirmar a conta.",
  resetEmailSent: "Se o email estiver cadastrado, você receberá as instruções.",
  passwordUpdated: "Senha atualizada.",
  logout: "Sair",
  dashboard: "Visão geral",
  products: "Produtos",
  orders: "Pedidos",
  stores: "Lojas",
  settings: "Configurações",
  team: "Equipe",
  billing: "Assinatura",
  save: "Salvar",
  cancel: "Cancelar",
  loading: "Carregando…",
  error: "Não foi possível concluir. Tente novamente.",
  privacy: "Privacidade",
  terms: "Termos de uso",
  manage: "Sua vitrine, do seu jeito.",
  hero: "Seu negócio merece uma vitrine à altura.",
  heroText:
    "Crie catálogos e cardápios que encantam. Organize seus produtos e receba solicitações pelo WhatsApp, em um só lugar.",
  noCard: "Comece grátis. Sem cartão de crédito.",
  product: "Produto",
  price: "Preço",
  newProduct: "Novo produto",
  newStore: "Nova loja",
  account: "Minha conta",
  choose: "Escolha uma opção",
  simulate: "Simular solicitação",
  sent: "Solicitação registrada. Agora você pode abrir o WhatsApp.",
  openWhatsapp: "Abrir WhatsApp",
  from: "a partir de",
  viewStore: "Ver vitrine",
};
const en: typeof pt = {
  home: "Home",
  features: "Features",
  plans: "Plans",
  login: "Log in",
  start: "Create my storefront",
  demo: "View demo",
  catalogue: "Catalogue",
  menu: "Menu",
  search: "Search products",
  all: "All",
  cart: "Basket",
  add: "Add",
  details: "Details",
  quantity: "Quantity",
  note: "Notes",
  close: "Close",
  remove: "Remove",
  empty: "Your basket is empty.",
  subtotal: "Subtotal",
  total: "Estimated total",
  inquiry: "Price on request",
  unavailable: "Unavailable",
  buyer: "Your name",
  address: "Delivery address",
  pickup: "Collection",
  delivery: "Delivery",
  payment: "Preferred payment method",
  continue: "Continue on WhatsApp",
  demoLabel: "Demo • fictional business",
  demoNotice:
    "This is a simulation. No order will be sent or saved to a business dashboard.",
  demoDone:
    "Simulation complete. In a real shop, the request would be saved before opening WhatsApp.",
  back: "Back",
  stock: "Available",
  hours: "Opening hours",
  powered: "Built with INNEXA Vitrine",
  required: "Required",
  email: "Email",
  password: "Password",
  signup: "Create account",
  forgot: "Forgot password",
  newPassword: "New password",
  sendInstructions: "Send instructions",
  savePassword: "Save new password",
  checkEmail: "Check your email to confirm your account.",
  resetEmailSent: "If this email is registered, you will receive instructions.",
  passwordUpdated: "Password updated.",
  logout: "Log out",
  dashboard: "Overview",
  products: "Products",
  orders: "Orders",
  stores: "Stores",
  settings: "Settings",
  team: "Team",
  billing: "Subscription",
  save: "Save",
  cancel: "Cancel",
  loading: "Loading…",
  error: "Unable to complete. Please try again.",
  privacy: "Privacy",
  terms: "Terms of use",
  manage: "Your storefront, your way.",
  hero: "A storefront your business deserves.",
  heroText:
    "Create inviting catalogues and menus. Organise your products and receive requests on WhatsApp, all in one place.",
  noCard: "Start for free. No credit card required.",
  product: "Product",
  price: "Price",
  newProduct: "New product",
  newStore: "New store",
  account: "My account",
  choose: "Choose an option",
  simulate: "Simulate request",
  sent: "Request saved. You can now open WhatsApp.",
  openWhatsapp: "Open WhatsApp",
  from: "from",
  viewStore: "View storefront",
};
const es: typeof pt = {
  home: "Inicio",
  features: "Funciones",
  plans: "Planes",
  login: "Entrar",
  start: "Crear mi catálogo",
  demo: "Ver demostración",
  catalogue: "Catálogo",
  menu: "Menú",
  search: "Buscar productos",
  all: "Todos",
  cart: "Carrito",
  add: "Añadir",
  details: "Detalles",
  quantity: "Cantidad",
  note: "Observaciones",
  close: "Cerrar",
  remove: "Eliminar",
  empty: "Tu carrito está vacío.",
  subtotal: "Subtotal",
  total: "Total estimado",
  inquiry: "Precio a consultar",
  unavailable: "No disponible",
  buyer: "Tu nombre",
  address: "Dirección de entrega",
  pickup: "Recogida",
  delivery: "Entrega",
  payment: "Forma de pago preferida",
  continue: "Continuar por WhatsApp",
  demoLabel: "Demostración • negocio ficticio",
  demoNotice:
    "Esto es una simulación. No se enviará ni guardará ningún pedido en una empresa.",
  demoDone:
    "Simulación terminada. En una tienda real, la solicitud se guardaría antes de abrir WhatsApp.",
  back: "Volver",
  stock: "Disponibles",
  hours: "Horario",
  powered: "Creado con INNEXA Vitrine",
  required: "Obligatorio",
  email: "Correo",
  password: "Contraseña",
  signup: "Crear cuenta",
  forgot: "Olvidé mi contraseña",
  newPassword: "Nueva contraseña",
  sendInstructions: "Enviar instrucciones",
  savePassword: "Guardar nueva contraseña",
  checkEmail: "Revisa tu correo para confirmar la cuenta.",
  resetEmailSent: "Si el correo está registrado, recibirás las instrucciones.",
  passwordUpdated: "Contraseña actualizada.",
  logout: "Salir",
  dashboard: "Resumen",
  products: "Productos",
  orders: "Pedidos",
  stores: "Tiendas",
  settings: "Configuración",
  team: "Equipo",
  billing: "Suscripción",
  save: "Guardar",
  cancel: "Cancelar",
  loading: "Cargando…",
  error: "No se pudo completar. Inténtalo de nuevo.",
  privacy: "Privacidad",
  terms: "Términos de uso",
  manage: "Tu catálogo, a tu manera.",
  hero: "El escaparate que tu negocio merece.",
  heroText:
    "Crea catálogos y menús atractivos. Organiza tus productos y recibe solicitudes por WhatsApp, en un solo lugar.",
  noCard: "Empieza gratis. Sin tarjeta de crédito.",
  product: "Producto",
  price: "Precio",
  newProduct: "Nuevo producto",
  newStore: "Nueva tienda",
  account: "Mi cuenta",
  choose: "Elige una opción",
  simulate: "Simular solicitud",
  sent: "Solicitud guardada. Ahora puedes abrir WhatsApp.",
  openWhatsapp: "Abrir WhatsApp",
  from: "desde",
  viewStore: "Ver catálogo",
};
const dictionaries = { pt, en, es };
export type Language = keyof typeof dictionaries;
export function browserLanguage(languages: readonly string[]): Language {
  for (const tag of languages) {
    const code = tag.toLowerCase().split(/[-_]/)[0];
    if (code === "en" || code === "es" || code === "pt") return code;
  }
  return "pt";
}
const Context = createContext({
  lang: "pt" as keyof typeof dictionaries,
  setLang: (_l: keyof typeof dictionaries) => {},
  t: pt,
});
export function LocaleProvider({
  children,
  initialLanguage,
}: React.PropsWithChildren<{ initialLanguage?: keyof typeof dictionaries }>) {
  const [lang, update] = useState<Language>(initialLanguage ?? "pt");
  useEffect(() => {
    if (initialLanguage || typeof window === "undefined") return;
    const detect = () => {
      let saved;
      try {
        saved = window.localStorage.getItem("innexa.language");
      } catch {}
      update(
        saved === "pt" || saved === "es" || saved === "en"
          ? saved
          : browserLanguage(
              navigator.languages?.length
                ? navigator.languages
                : [navigator.language || "pt"],
            ),
      );
    };
    detect();
    window.addEventListener("languagechange", detect);
    return () => window.removeEventListener("languagechange", detect);
  }, [initialLanguage]);
  function setLang(next: Language) {
    update(next);
    if (!initialLanguage && typeof window !== "undefined") {
      try {
        window.localStorage.setItem("innexa.language", next);
      } catch {}
    }
  }
  return (
    <Context.Provider value={{ lang, setLang, t: dictionaries[lang] }}>
      {children}
    </Context.Provider>
  );
}
export const useLocale = () => useContext(Context);

export function PanelLocale({
  language,
  children,
}: React.PropsWithChildren<{ language?: Language }>) {
  const site = useLocale();
  const lang = language ?? site.lang;
  return (
    <Context.Provider value={{ ...site, lang, t: dictionaries[lang] }}>
      {children}
    </Context.Provider>
  );
}
