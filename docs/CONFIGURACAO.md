# Configuração da INNEXA Vitrine

O projeto usa Expo Web com renderização no servidor, Vercel e Supabase. Os pedidos dos compradores continuam fora do checkout de pagamentos: Mercado Pago cobra somente a assinatura do lojista.

## Ambiente local

1. Instale Node.js compatível com o Expo SDK usado e execute `npm ci` na pasta do projeto.
2. Preencha `.env` com as chaves do projeto próprio. A URL deve ser a base, como `https://seu-projeto.supabase.co`, sem `/rest/v1/`.
3. Use a chave publishable ou a chave legada `anon` em `EXPO_PUBLIC_SUPABASE_ANON_KEY`. Use a chave secret ou `service_role` somente em `SUPABASE_SERVICE_ROLE_KEY`. Nenhuma chave secreta pode começar com `EXPO_PUBLIC_`.
4. Execute `node scripts/check-environment.mjs`. A saída mostra somente se cada variável está preenchida e os códigos HTTP, sem imprimir as chaves.
5. Para desenvolvimento, execute `npm run web -- --port 8088`. A compilação de produção usa `npm run build`; a prévia usa `npx expo serve --port 8088`.

O `.env` foi excluído do controle de versão. Nunca publique esse arquivo. Reinicie o Expo e faça uma nova compilação ao mudar variáveis públicas.

## Banco de dados

Em um projeto Supabase novo e destinado à INNEXA Vitrine, execute `supabase/schema.sql` pelo SQL Editor, ou aplique as migrações com a CLI do Supabase devidamente vinculada. Não execute o consolidado em um banco que já recebeu essas migrações. Se o projeto tiver outros sistemas, revise a compatibilidade antes de aplicar qualquer SQL.

O consolidado depende dos schemas gerenciados `auth` e `storage` do Supabase. Ele recria as estruturas da aplicação, mas não é um SQL universal para qualquer banco. As alterações futuras entram em novos arquivos de `supabase/migrations`. Execute `npm run db:bundle` para atualizar o consolidado.

Os testes usam PostgreSQL embarcado com substitutos mínimos de Auth e Storage. Eles não comprovam a configuração do serviço hospedado, SMTP ou permissões externas. A validação no projeto Supabase real continua obrigatória.

## Autenticação

Configure a URL principal e os redirecionamentos de autenticação para `/auth` e `/auth?mode=reset`, tanto no ambiente local quanto no domínio final. Configure SMTP próprio ou um mecanismo de envio aprovado para confirmação, recuperação de senha e convites. O envio padrão de testes do Supabase não deve ser tratado como email de produção.

## Vercel

Configure este diretório como raiz do projeto Vercel. A compilação e o adaptador estão em `vercel.json` e `api/index.js`. Cadastre as variáveis de ambiente na Vercel e ajuste `APP_URL` e `EXPO_PUBLIC_APP_URL` para o endereço HTTPS final. A escolha de um plano Vercel elegível para uso comercial deve preceder o lançamento.

Não há compra ou publicação automática nesta configuração. As credenciais não foram incluídas no código.

## Mercado Pago e reconciliação

Preencha as credenciais de teste do Mercado Pago no servidor e configure notificações de assinatura para `/api/webhook`. A aplicação verifica a assinatura HMAC e consulta a API do provedor. O retorno do navegador não libera um plano.

`BILLING_ENABLED=false` e `BILLING_PLAN_CHANGES_ENABLED=false` mantêm cobranças e alterações contratuais desabilitadas até a homologação. Teste os fluxos no provedor antes de ativar cada opção. Confirme especialmente que uma mudança de valor não cobra antecipadamente o restante do ciclo nem mantém duas recorrências.

Publique a Edge Function `entitlements`, configure nela `ENTITLEMENTS_CRON_SECRET` e programe uma chamada POST periódica autenticada com esse segredo. Valide a execução no vencimento e ao fim da tolerância de sete dias. A reconciliação não pode depender de o lojista abrir o painel.

## Banco, arquivos e migração futura

Guarde a estrutura SQL, as migrações e os dados demonstrativos no repositório. Exporte dados reais e arquivos separadamente, em área privada, incluindo as relações entre registros e os caminhos dos arquivos. Não coloque dados de clientes em um repositório público.

Teste a restauração em outro ambiente e confira usuários, relacionamentos, pedidos e fotos. O backup de banco não inclui o conteúdo binário do Storage. Credenciais de autenticação e configurações dos provedores também exigem tratamento próprio. Migrar para outro motor, como MySQL, exige conversão e testes específicos.


## Endereço público atual

O endereço oficial é https://innexavitrine.vercel.app. Na Vercel, defina `APP_URL` e `EXPO_PUBLIC_APP_URL` com esse valor e faça uma nova publicação. Cadastre também o endereço e os redirecionamentos `/auth` e `/auth?mode=reset` no Supabase. O QR code e o link de compartilhamento usam esse endereço como padrão quando a configuração estiver ausente, inválida ou apontar para localhost. Um domínio HTTPS próprio configurado pode substituí-lo.
