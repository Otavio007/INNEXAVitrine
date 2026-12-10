import { resolveMunicipality } from "./municipalities";
export type Registration = {
  name: string;
  email: string;
  whatsapp: string;
  cnpj: string;
  city: string;
  city_id?: string;
  password: string;
};
export function registrationData(input: Registration) {
  const full_name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const municipality = resolveMunicipality(
    input.city,
    undefined,
    input.city_id,
  );
  const city = municipality?.name ?? "";
  let whatsapp = input.whatsapp.replace(/\D/g, "");
  const cnpj = input.cnpj.replace(/[^a-z0-9]/gi, "").toUpperCase();
  if (full_name.length < 2 || full_name.length > 120)
    throw new Error("Informe seu nome (2 a 120 caracteres).");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)
    throw new Error("Informe um email válido.");
  if (whatsapp.length === 10 || whatsapp.length === 11)
    whatsapp = `55${whatsapp}`;
  if (!/^[1-9]\d{9,14}$/.test(whatsapp))
    throw new Error("Informe um WhatsApp válido com DDD e código do país.");
  if (city.length < 2 || city.length > 120)
    throw new Error("Selecione sua cidade na lista de municípios.");
  if (cnpj && !/^[A-Z0-9]{12}\d{2}$/.test(cnpj))
    throw new Error("Confira o CNPJ ou deixe o campo vazio.");
  if (input.password.length < 8)
    throw new Error("Crie uma senha com pelo menos 8 caracteres.");
  return {
    email,
    password: input.password,
    metadata: {
      full_name,
      whatsapp,
      cnpj: cnpj || null,
      city,
      city_id: municipality!.id,
      city_state: municipality!.state,
    },
  };
}
