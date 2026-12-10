import data from "../data/municipalities.json";
export type Municipality = { id: string; name: string; state: string };
export const municipalities: Municipality[] = data;
export const normalizeCity = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .trim();
export function resolveMunicipality(
  name: string,
  state?: string,
  id?: string,
): Municipality | null {
  if (id) return municipalities.find((city) => city.id === id) ?? null;
  const matches = municipalities.filter(
    (city) =>
      normalizeCity(city.name) === normalizeCity(name) &&
      (!state || city.state === state.toUpperCase()),
  );
  return matches.length === 1 ? matches[0] : null;
}
export function searchMunicipalities(query: string, state?: string) {
  const text = normalizeCity(query);
  if (text.length < 2) return [];
  return municipalities
    .filter(
      (city) =>
        (!state || city.state === state) &&
        normalizeCity(city.name).includes(text),
    )
    .sort(
      (a, b) =>
        Number(!normalizeCity(a.name).startsWith(text)) -
          Number(!normalizeCity(b.name).startsWith(text)) ||
        a.name.localeCompare(b.name, "pt-BR"),
    )
    .slice(0, 30);
}
