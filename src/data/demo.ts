import type { Product } from "../domain/commerce";
import type { StorePalette } from "../domain/appearance";
export type Shop = {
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
    description:
      "Uma pausa para o que importa. Cafés especiais, receitas da casa e pequenos momentos de felicidade.",
    address: "Estabelecimento fictício • Demonstração",
    whatsapp: "",
    cover: "/media/coffee-cover.jpg",
    banners: ["/media/coffee-cover.jpg", "/media/cappuccino.jpg"],
    palette: {
      background: "#f5efe7",
      buttons: "#86623f",
      cards: "#fffaf3",
      text: "#30251c",
      subtext: "#766653",
    },
    color: "#86623f",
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
        description:
          "Espresso duplo, leite vaporizado e uma camada delicada de cacau. Preparado na hora, do seu jeito.",
        category: "Cafés",
        price: 1600,
        featured: true,
        images: ["/media/cappuccino.jpg"],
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
        description:
          "Massa folhada com manteiga, dourada por fora e macia por dentro. Feito em pequenos lotes.",
        category: "Para acompanhar",
        price: 1400,
        images: ["/media/croissant.jpg"],
        featured: true,
      },
      {
        ...base,
        id: "espresso",
        name: "Espresso especial",
        description:
          "Grãos brasileiros selecionados, moagem fresca e notas de chocolate. Intenso e equilibrado.",
        category: "Cafés",
        price: 800,
        images: ["/media/espresso.jpg"],
      },
      {
        ...base,
        id: "toast",
        name: "Toast de avocado",
        description:
          "Pão de fermentação natural, avocado, tomate e ervas frescas. Uma combinação leve para qualquer hora.",
        category: "Para acompanhar",
        price: 2600,
        images: ["/media/toast.jpg"],
      },
      {
        ...base,
        id: "cheesecake",
        name: "Cheesecake de frutas",
        description:
          "Creme suave, base crocante e calda de frutas vermelhas. Uma fatia de carinho.",
        category: "Doces",
        price: 2200,
        images: ["/media/cheesecake.jpg"],
      },
      {
        ...base,
        id: "iced",
        name: "Café gelado",
        description:
          "Café extraído lentamente, gelo e um final refrescante. Perfeito para uma tarde tranquila.",
        category: "Gelados",
        price: 1800,
        images: ["/media/iced.jpg"],
      },
    ],
  },
  "atelier-urbano": {
    id: "demo-retail",
    slug: "atelier-urbano",
    name: "Atelier Urbano",
    segment: "retail",
    description:
      "Essenciais que acompanham seu ritmo. Peças escolhidas com cuidado para o seu dia a dia.",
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
    cover: "/media/retail-cover.jpg",
    banners: ["/media/retail-cover.jpg", "/media/shirt.jpg"],
    palette: {
      background: "#172a36",
      buttons: "#1765f3",
      cards: "#253b48",
      text: "#ffffff",
      subtext: "#c2cfd7",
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
        images: ["/media/shirt.jpg"],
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
        images: ["/media/bag.jpg"],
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
        images: ["/media/shoes.jpg"],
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
