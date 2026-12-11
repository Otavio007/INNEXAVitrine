export const officialAppUrl = "https://innexavitrine.vercel.app";
export function publicAppUrl(configured?: string) {
  try {
    const url = new URL(configured || officialAppUrl);
    const host = url.hostname.toLowerCase();
    if (
      url.protocol !== "https:" ||
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host === "127.0.0.1" ||
      host === "[::1]" ||
      host === "0.0.0.0" ||
      url.username ||
      url.password
    )
      return officialAppUrl;
    return url.origin;
  } catch {
    return officialAppUrl;
  }
}
export function publicStoreUrl(slug: string, configured?: string) {
  return publicAppUrl(configured) + "/s/" + encodeURIComponent(slug);
}
