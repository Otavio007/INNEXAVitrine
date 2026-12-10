import { readFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
if (existsSync(".env")) process.loadEnvFile(".env");
const names = [
  "SUPABASE_SERVICE_ROLE_KEY",
  "MERCADO_PAGO_ACCESS_TOKEN",
  "MERCADO_PAGO_WEBHOOK_SECRET",
  "ENTITLEMENTS_CRON_SECRET",
];
const secrets = names.filter((n) => process.env[n]?.length > 8);
let count = 0;
async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) await walk(file);
    else {
      count++;
      const content = await readFile(file);
      for (const name of secrets)
        if (content.includes(Buffer.from(process.env[name])))
          throw new Error(
            `Credencial privada encontrada no cliente: ${name}. Não publique esta compilação.`,
          );
    }
  }
}
await walk("dist/client");
console.log(
  `${count} arquivos públicos verificados. Nenhuma credencial privada configurada foi encontrada.`,
);
