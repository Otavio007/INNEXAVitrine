export function normalizeCpf(value: string) {
  return value.replace(/\D/g, "");
}
export function validCpf(value: string) {
  const cpf = normalizeCpf(value);
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  for (let digit = 9; digit <= 10; digit++) {
    let sum = 0;
    for (let i = 0; i < digit; i++) sum += Number(cpf[i]) * (digit + 1 - i);
    const check = (sum * 10) % 11;
    if (Number(cpf[digit]) !== (check === 10 ? 0 : check)) return false;
  }
  return true;
}
export function formatCpf(value: string) {
  return normalizeCpf(value)
    .slice(0, 11)
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/(\d{3})\.(\d{3})\.(\d{3})(\d)/, "$1.$2.$3-$4");
}
export function maskCpf(value: string) {
  const cpf = normalizeCpf(value);
  return cpf.length === 11
    ? "***.***." + cpf.slice(6, 9) + "-" + cpf.slice(9)
    : "CPF não informado";
}
export function validateDiningBuyer(name: string, cpf: string, table: string) {
  if (!name.trim()) throw new Error("Informe seu nome.");
  if (!validCpf(cpf)) throw new Error("Informe um CPF válido.");
  if (!/^[1-9]\d{0,3}$/.test(table.trim()))
    throw new Error("Informe o número da mesa (1 a 9999).");
  return {
    name: name.trim(),
    cpf: normalizeCpf(cpf),
    tableNumber: Number(table.trim()),
  };
}
