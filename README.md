# INNEXA Vitrine

Plataforma em desenvolvimento para catálogos e cardápios, com solicitações pelo WhatsApp. A primeira versão comercial continua vinculada ao escopo completo aprovado. Esta entrega é uma versão de desenvolvimento, não uma liberação comercial.

Integração de assinaturas: consulte [configuração e homologação do Mercado Pago](docs/MERCADO-PAGO.md). Cobranças, notificações e reconciliação continuam desativadas por configuração. A migração 019 foi aplicada; pagamentos reais ainda não foram homologados.

## Abrir localmente

Requer Node.js 24 e npm. Na pasta deste projeto:

```sh
npm ci
npm run check:env
npm run web
```

Endereço local: `http://localhost:8088`. Demonstrações: `/s/casa-do-cafe` e `/s/atelier-urbano`. Elas usam estabelecimentos fictícios e não enviam pedidos.

Para conferir a compilação de produção:

```sh
npm run build
npm run preview
```

Reinicie a prévia após recompilar: o servidor mantém referências da compilação que carregou ao iniciar.

## Supabase

O `.env` local contém a URL do projeto e as chaves fornecidas pelo proprietário. Ele é ignorado pelo controle de versão. A chave publishable fica em `EXPO_PUBLIC_SUPABASE_ANON_KEY`; a secret fica somente em `SUPABASE_SERVICE_ROLE_KEY`. Os nomes das variáveis também aceitam as chaves legadas correspondentes.

O banco possui migrações em `supabase/migrations` e a estrutura consolidada em `supabase/schema.sql`. O consolidado serve para uma instalação nova no Supabase; um projeto já instalado deve receber apenas as novas migrações. Não execute o consolidado novamente no mesmo banco.

```sh
npm run db:bundle
```

Esse comando atualiza o consolidado a partir das migrações. Ele não acessa nem altera o banco hospedado. Os detalhes de Auth, email, Vercel, Mercado Pago e restauração estão em [docs/CONFIGURACAO.md](docs/CONFIGURACAO.md).

## Verificação

```sh
npm run typecheck
npm test
npm run check:secrets
npm run test:web
npm run test:supabase
```

`test:web` usa a prévia em `localhost:8088` e um Chromium do Playwright. `test:supabase` cria duas contas e uma organização temporárias no projeto configurado, verifica isolamento e estoque e remove esses registros ao terminar. Não envia email, mensagem de WhatsApp ou cobrança. Para incluir o teste de interface autenticada e upload, execute com a variável `QA_BROWSER=1` e a prévia ativa.

Resultados sem credenciais ficam em `qa/browser-results.json` e `qa/supabase-results.json`. O teste local de banco usa PostgreSQL embarcado com substitutos mínimos de Auth e Storage. O teste real usa o Supabase configurado. Nenhum deles substitui a homologação de email, pagamentos e restauração.

## Organização

- `src/app`: rotas públicas, painel e endpoints de servidor.
- `src/domain`: cálculo de preços, carrinho e regras de cobrança independentes das telas.
- `src/lib`: clientes e consultas compartilhadas.
- `src/ui`: componentes e formulários.
- `src/server`: acesso privilegiado e integração com Mercado Pago.
- `supabase`: estrutura SQL, migrações e Edge Function de reconciliação.
- `tests`: preços, permissões, estoque, assinaturas e segurança de endpoints.
- `public/media`: imagens das demonstrações, sem dependência de carregamento externo.

## Estado do desenvolvimento

Consulte [docs/STATUS.md](docs/STATUS.md) para distinguir código implementado, validação concluída e pendências. Cobranças permanecem desabilitadas até a homologação. Não coloque credenciais, dados de clientes ou backups reais no repositório.

Plano aprovado: [INNEXA Vitrine — plano de desenvolvimento](https://chatgpt.com/space/page_261ff3e420c48191b975afce4e9870d4).


## Atualização: equipe, lojas e pedidos nas mesas

Para um Supabase que já recebeu as migrações 001–016, execute uma vez, nesta ordem, no SQL Editor:

1. `supabase/migrations/202612100017_team_access.sql` — inativação e reativação da equipe.
2. `supabase/migrations/202612100018_dining_cart.sql` — carrinho opcional, CPF/mesa e total das comandas abertas.

Não execute `schema.sql` novamente no banco existente. Atualizar somente o GitHub/Vercel não aplica essas migrações. Elas estão testadas localmente, mas ainda precisam ser executadas no Supabase remoto.

`npm run test:management` verifica as telas com dados simulados. `npm run test:web` verifica os cardápios, catálogo e modo de consulta. Mercado Pago permanece desativado.
