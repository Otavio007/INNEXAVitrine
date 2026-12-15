import type { Language } from "../lib/i18n";
import type { Shop } from "./demo";

type Pair = [string, string];
const names: Record<string, Pair> = {
  cappuccino: ["House cappuccino", "Capuchino de la casa"],
  croissant: ["Artisan croissant", "Cruasán artesanal"],
  espresso: ["Speciality espresso", "Espresso de especialidad"],
  toast: ["Avocado toast", "Tostada de aguacate"],
  cheesecake: ["Berry cheesecake", "Tarta de queso con frutos rojos"],
  iced: ["Iced coffee", "Café helado"],
  shirt: ["Essential T-shirt", "Camiseta esencial"],
  bag: ["Everyday bag", "Bolso casual"],
  shoes: ["Urban trainers", "Zapatillas urbanas"],
  milk: ["Choose your milk", "Elige tu leche"],
  whole: ["Whole milk", "Leche entera"],
  oat: ["Oat milk", "Leche de avena"],
  extras: ["A little extra", "Un toque extra"],
  shot: ["Extra espresso shot", "Dosis extra de espresso"],
  cinnamon: ["Cinnamon", "Canela"],
  "shirt-p": ["White / S", "Blanca / S"],
  "shirt-m": ["White / M", "Blanca / M"],
  "shirt-g": ["White / L", "Blanca / L"],
};
const categories: Record<string, Pair> = {
  Cafés: ["Coffee", "Cafés"],
  "Para acompanhar": ["Light bites", "Para acompañar"],
  Doces: ["Desserts", "Postres"],
  Gelados: ["Iced drinks", "Bebidas frías"],
  Vestuário: ["Clothing", "Ropa"],
  Acessórios: ["Accessories", "Accesorios"],
  Calçados: ["Footwear", "Calzado"],
};
const descriptions: Record<string, Pair> = {
  cappuccino: [
    "A double espresso with steamed milk and a dusting of cocoa, made to order.",
    "Espresso doble con leche al vapor y un toque de cacao, preparado al momento.",
  ],
  croissant: [
    "Buttery, flaky pastry with a golden crust and soft centre. Baked in small batches.",
    "Hojaldre de mantequilla, dorado por fuera y suave por dentro. Horneado en pequeñas tandas.",
  ],
  espresso: [
    "Freshly ground Brazilian beans with notes of chocolate. Rich and balanced.",
    "Granos brasileños recién molidos con notas de chocolate. Intenso y equilibrado.",
  ],
  toast: [
    "Sourdough toast with avocado, tomatoes and fresh herbs.",
    "Pan de masa madre con aguacate, tomate y hierbas frescas.",
  ],
  cheesecake: [
    "A creamy filling, a crunchy base and a mixed berry sauce.",
    "Crema suave, base crujiente y salsa de frutos rojos.",
  ],
  iced: [
    "Slow-brewed coffee over ice with a refreshing finish.",
    "Café de extracción lenta con hielo y un final refrescante.",
  ],
  shirt: [
    "Soft cotton with a relaxed fit. Select a size to check availability.",
    "Algodón suave y corte cómodo. Elige tu talla para ver la disponibilidad.",
  ],
  bag: [
    "A versatile design with room for your everyday essentials.",
    "Diseño versátil con espacio para tus imprescindibles.",
  ],
  shoes: [
    "Comfort for city walks. Ask about available styles and sizes.",
    "Comodidad para caminar por la ciudad. Consulta los modelos y tallas disponibles.",
  ],
};
const days: Record<string, Pair> = {
  "Seg–Sex": ["Mon–Fri", "Lun–Vie"],
  Sábado: ["Saturday", "Sábado"],
  "Seg–Sáb": ["Mon–Sat", "Lun–Sáb"],
};

export function localiseDemo(shop: Shop, lang: Language): Shop {
  if (!shop.demo || lang === "pt") return shop;
  const i = lang === "en" ? 0 : 1;
  const cafe = shop.segment === "food";
  function named<T extends { id: string; name: string }>(item: T) {
    return { ...item, name: names[item.id]?.[i] ?? item.name };
  }
  return {
    ...shop,
    locale: lang,
    address: cafe
      ? ["Fictional café • Demo", "Cafetería ficticia • Demostración"][i]
      : ["Fictional shop • Demo", "Tienda ficticia • Demostración"][i],
    description: cafe
      ? [
          "Take a break with speciality coffee and homemade treats.",
          "Haz una pausa con cafés de especialidad y recetas de la casa.",
        ][i]
      : [
          "Everyday essentials, carefully chosen to keep up with you.",
          "Prendas y accesorios elegidos para acompañarte en tu día a día.",
        ][i],
    hours: Object.fromEntries(
      Object.entries(shop.hours).map(([day, hours]) => [
        days[day]?.[i] ?? day,
        hours,
      ]),
    ),
    products: shop.products.map((p) => ({
      ...named(p),
      category: categories[p.category]?.[i] ?? p.category,
      description: descriptions[p.id]?.[i] ?? p.description,
      variants: p.variants.map(named),
      groups: p.groups.map((g) => ({
        ...named(g),
        options: g.options.map(named),
      })),
    })),
  };
}

const errors: Record<string, Pair> = {
  "Informe seu nome.": ["Enter your name.", "Indica tu nombre."],
  "Informe um CPF válido.": ["Enter a valid CPF.", "Indica un CPF válido."],
  "Informe o número da mesa (1 a 9999).": [
    "Enter your table number (1–9999).",
    "Indica el número de mesa (1–9999).",
  ],
  "Produto indisponível.": ["Product unavailable.", "Producto no disponible."],
  "Quantidade inválida.": ["Invalid quantity.", "Cantidad no válida."],
  "Selecione uma variação disponível.": [
    "Choose an available variant.",
    "Selecciona una variante disponible.",
  ],
  "Estoque insuficiente.": ["Not enough stock.", "Existencias insuficientes."],
  "Estoque insuficiente para o carrinho.": [
    "Not enough stock for your basket.",
    "No hay existencias suficientes para el carrito.",
  ],
};
export function orderError(message: string, lang: Language) {
  if (lang === "pt") return message;
  if (message.startsWith("Confira as opções de "))
    return lang === "en"
      ? "Check your selections for each option group."
      : "Revisa las opciones de cada grupo.";
  return errors[message]?.[lang === "en" ? 0 : 1] ?? message;
}
