import { resolveMunicipality } from "./municipalities";
export type StoreAddress = {
  cep: string;
  street: string;
  district: string;
  city: string;
  city_id?: string;
  state: string;
  number: string;
  complement: string;
};
export const emptyAddress: StoreAddress = {
  cep: "",
  street: "",
  district: "",
  city: "",
  state: "",
  number: "",
  complement: "",
};
export function validateAddress(value: StoreAddress) {
  const city = resolveMunicipality(value.city, value.state, value.city_id);
  if (!city) throw new Error("Selecione uma cidade da lista de municípios.");
  if (!/^\d{8}$/.test(value.cep.replace(/\D/g, "")))
    throw new Error("Informe um CEP com 8 dígitos.");
  for (const field of [
    "street",
    "district",
    "city",
    "state",
    "number",
  ] as const)
    if (!value[field].trim())
      throw new Error(
        "Preencha rua, bairro, cidade, estado e número (ou S/N).",
      );
  if (
    !/^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)$/.test(
      value.state,
    )
  )
    throw new Error("Informe uma UF válida.");
  return {
    ...value,
    cep: value.cep.replace(/\D/g, ""),
    street: value.street.trim(),
    district: value.district.trim(),
    city: city.name,
    city_id: city.id,
    state: city.state,
    number: value.number.trim(),
    complement: value.complement.trim(),
  };
}
export function formatAddress(v: StoreAddress) {
  return `${v.street}, ${v.number}${v.complement ? `, ${v.complement}` : ""} — ${v.district}, ${v.city} - ${v.state}, CEP ${v.cep}`;
}
