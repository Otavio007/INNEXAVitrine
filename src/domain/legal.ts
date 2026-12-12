export const LEGAL_VERSION = "2026-12-12";
export const SUPPORT_PHONE = "5519995203113";
export const PRIVACY_EMAIL = "otavioribeiroame@gmail.com";
export const SUPPLIER = "Otávio Ribeiro — CNPJ 64.937.218/0001-50";
export const BILLING_NOTICE_VERSION = "2026-12-12-v1";
export function validateBillingAcknowledgement(input: any, price: number) {
  if (
    input?.accepted !== true ||
    input?.version !== BILLING_NOTICE_VERSION ||
    input?.price !== price
  )
    throw new Error(
      "Confirme o valor mensal e a renovação automática antes de continuar. Atualize os planos se o preço mudou.",
    );
}
export const legalCopy = {
  pt: {
    privacy: "Privacidade",
    terms: "Termos de uso",
    cookies: "Cookies e armazenamento",
    support: "Suporte",
    close: "Entendi",
    notice:
      "Usamos armazenamento essencial para manter seu acesso e registrar a leitura deste aviso. Não ativamos cookies de publicidade. Você pode continuar usando o site sem fechar este aviso.",
    renewal:
      "Estou ciente da cobrança mensal e da renovação automática até o cancelamento.",
  },
  en: {
    privacy: "Privacy",
    terms: "Terms of use",
    cookies: "Cookies and storage",
    support: "Support",
    close: "Understood",
    notice:
      "We use essential storage to keep you signed in and remember that you have read this notice. We do not enable advertising cookies. You can continue using the site without dismissing this notice.",
    renewal:
      "I understand the monthly charge and automatic renewal until cancellation.",
  },
  es: {
    privacy: "Privacidad",
    terms: "Términos de uso",
    cookies: "Cookies y almacenamiento",
    support: "Soporte",
    close: "Entendido",
    notice:
      "Usamos almacenamiento esencial para mantener tu sesión y recordar la lectura de este aviso. No activamos cookies publicitarias. Puedes seguir usando el sitio sin cerrar este aviso.",
    renewal:
      "Entiendo el cobro mensual y la renovación automática hasta la cancelación.",
  },
};
