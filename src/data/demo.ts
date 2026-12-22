import type { Product } from "../domain/commerce";
import type { StorePalette } from "../domain/appearance";
export type Shop = {
  google?: import("../domain/googleReviews").ReviewLinks | null;
  id: string;
  name: string;
  slug: string;
  description: string;
  segment: string;
  whatsapp: string;
  address: string;
  instagram?: string;
  cover?: string;
  banners?: string[];
  palette?: StorePalette;
  logo?: string;
  color: string;
  currency: string;
  locale: string;
  showStock: boolean;
  hours: Record<string, string>;
  delivery: boolean;
  pickup: boolean;
  phoneRequired?: boolean;
  cartEnabled?: boolean;
  deliveryFee: number;
  brand: boolean;
  seo: boolean;
  products: Product[];
  demo?: boolean;
};
const base: Product = {
  id: "",
  name: "",
  description: "",
  category: "",
  sku: "",
  images: [],
  price: 0,
  inquiry: false,
  minimum: 1,
  unit: "un",
  stock: 10000,
  stockMode: "untracked",
  available: true,
  featured: false,
  variants: [],
  groups: [],
  tiers: [],
};
export const demoShops: Record<string, Shop> = {
  "casa-do-cafe": {
    id: "demo-cafe",
    slug: "casa-do-cafe",
    name: "Casa do Café",
    segment: "food",
    description: "Uma pausa para o café. Cafés especiais e delícias da casa.",
    address: "Estabelecimento fictício • Demonstração",
    whatsapp: "",
    cover: "/media/menu-hero.jpg",
    banners: ["/media/menu-hero.jpg", "/media/coffee-cover.jpg"],
    palette: {
      background: "#fcf7f1",
      buttons: "#642407",
      cards: "#fffcf9",
      text: "#361310",
      subtext: "#493831",
    },
    color: "#642407",
    currency: "BRL",
    locale: "pt-BR",
    showStock: false,
    hours: { "Seg–Sex": "08:00–19:00", Sábado: "09:00–17:00" },
    delivery: false,
    pickup: false,
    deliveryFee: 0,
    brand: true,
    seo: false,
    demo: true,
    products: [
      {
        ...base,
        id: "cappuccino",
        name: "Cappuccino da casa",
        description: "Espresso duplo, leite vaporizado e cacau.",
        category: "Cafés",
        price: 1600,
        featured: true,
        images: ["/media/menu-cappuccino.jpg"],
        groups: [
          {
            id: "milk",
            name: "Escolha seu leite",
            minimum: 1,
            maximum: 1,
            options: [
              { id: "whole", name: "Integral", price: 0, available: true },
              { id: "oat", name: "Aveia", price: 300, available: true },
            ],
          },
          {
            id: "extras",
            name: "Um toque extra",
            minimum: 0,
            maximum: 2,
            options: [
              {
                id: "shot",
                name: "Dose extra de espresso",
                price: 400,
                available: true,
              },
              { id: "cinnamon", name: "Canela", price: 0, available: true },
            ],
          },
        ],
      },
      {
        ...base,
        id: "croissant",
        name: "Croissant artesanal",
        description: "Massa folhada, amanteigada e dourada.",
        category: "Para acompanhar",
        price: 1400,
        images: ["/media/menu-croissant.jpg"],
        featured: true,
      },
      {
        ...base,
        id: "espresso",
        name: "Espresso especial",
        description: "Grãos brasileiros com notas de chocolate.",
        category: "Cafés",
        price: 800,
        images: ["/media/menu-espresso.jpg"],
      },
      {
        ...base,
        id: "toast",
        name: "Torrada com abacate",
        description: "Pão de fermentação natural, abacate e tomate.",
        category: "Para acompanhar",
        price: 2600,
        images: ["/media/menu-toast.jpg"],
      },
      {
        ...base,
        id: "cheesecake",
        name: "Cheesecake de frutas vermelhas",
        description: "Base crocante e calda de frutas.",
        category: "Doces",
        price: 2200,
        images: ["/media/menu-cheesecake.jpg"],
      },
      {
        ...base,
        id: "iced",
        name: "Café gelado",
        description: "Café de extração lenta servido com gelo.",
        category: "Gelados",
        price: 1800,
        images: ["/media/menu-iced.jpg"],
      },
    ],
  },
  "atelier-urbano": {
    id: "demo-retail",
    slug: "atelier-urbano",
    name: "Atelier Urbano",
    segment: "retail",
    description:
      "Essenciais para o dia a dia. Peças escolhidas para acompanhar seu ritmo.",
    address: "Loja fictícia • Demonstração",
    whatsapp: "",
    color: "#293f4f",
    currency: "BRL",
    locale: "pt-BR",
    showStock: true,
    hours: { "Seg–Sáb": "09:00–18:00" },
    delivery: false,
    pickup: true,
    deliveryFee: 0,
    brand: true,
    seo: false,
    demo: true,
    cover: "/media/atelier-hero.jpg",
    banners: ["/media/atelier-hero.jpg", "/showcase/tops.jpg"],
    palette: {
      background: "#ffffff",
      buttons: "#0b421c",
      cards: "#ffffff",
      text: "#090909",
      subtext: "#585858",
    },
    products: [
      {
        ...base,
        id: "shirt",
        name: "Camiseta essencial",
        description:
          "Algodão macio com modelagem confortável. Escolha seu tamanho para conhecer a disponibilidade.",
        category: "Vestuário",
        price: 7900,
        featured: true,
        images: ["/media/atelier-shirt.jpg"],
        stockMode: "block",
        stock: 12,
        variants: [
          {
            id: "shirt-p",
            name: "Branca / P",
            sku: "CAM-BR-P",
            price: null,
            stock: 5,
            available: true,
          },
          {
            id: "shirt-m",
            name: "Branca / M",
            sku: "CAM-BR-M",
            price: null,
            stock: 7,
            available: true,
          },
          {
            id: "shirt-g",
            name: "Branca / G",
            sku: "CAM-BR-G",
            price: null,
            stock: 0,
            available: false,
          },
        ],
      },
      {
        ...base,
        id: "bag",
        name: "Bolsa casual",
        description:
          "Design versátil e espaço para os itens essenciais. Praticidade em cada detalhe.",
        category: "Acessórios",
        price: 14900,
        salePrice: 12900,
        featured: true,
        images: ["/media/atelier-bag.jpg"],
      },
      {
        ...base,
        id: "shoes",
        name: "Tênis urbano",
        description:
          "Conforto para caminhar pela cidade. Consulte os modelos e tamanhos disponíveis.",
        category: "Calçados",
        price: 21900,
        inquiry: true,
        images: ["/media/atelier-shoes.jpg"],
      },
    ],
  },
};

export const consultationDemo = {
  ...demoShops["casa-do-cafe"],
  id: "demo-menu-consulta",
  slug: "cardapio-consulta",
  cartEnabled: false,
};
demoShops["cardapio-consulta"] = consultationDemo;
