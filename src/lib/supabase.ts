import { createClient } from "@supabase/supabase-js";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const configured = Boolean(url && key);
export const supabase = configured
  ? createClient(url!, key!, {
      auth: {
        persistSession: typeof window !== "undefined",
        autoRefreshToken: typeof window !== "undefined",
        detectSessionInUrl: Platform.OS === "web",
        ...(Platform.OS !== "web" ? { storage: AsyncStorage } : {}),
      },
    })
  : null;
export function db() {
  if (!supabase)
    throw new Error(
      "Configure o Supabase para utilizar contas e salvar dados.",
    );
  return supabase;
}
export async function rpc<T = unknown>(
  name: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  const { data, error } = await db().rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}
export async function fetchShop(slug: string) {
  const { demoShops } = await import("../data/demo");
  if (demoShops[slug]) return demoShops[slug];
  if (!configured) return null;
  const shop = await rpc<import("../data/demo").Shop | null>("public_store", {
    shop_slug: slug,
  });
  if (shop) {
    if (shop.logo && !/^https?:\/\//i.test(shop.logo))
      shop.logo = `/api/image?path=${encodeURIComponent(shop.logo)}`;
    shop.banners = shop.banners?.map(
      (path) => `/api/image?path=${encodeURIComponent(path)}`,
    );
    shop.products = shop.products.map((p) => ({
      ...p,
      images: p.images.map(
        (path) => `/api/image?path=${encodeURIComponent(path)}`,
      ),
    }));
  }
  return shop;
}
