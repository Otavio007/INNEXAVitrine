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


## Plano Pro informado pelo proprietário

Em 11/12/2026, o proprietário forneceu o link público do plano Pro no Mercado Pago: https://mpago.la/2iV1xUV . Referência de plano combinada: `innexa-vitrine-pro`. O link foi registrado para a integração; não foi conectado diretamente ao botão de contratação. A consulta pública retornou HTTP 403, portanto ID, valor e recorrência não foram verificados.

Pendente obter o `preapproval_plan_id` do Pro e os dados do Business, decidir a adoção dos planos associados na API e homologar pagamentos, cancelamentos e reconciliação. Cada contratação deve ser criada no servidor com referência única ligada à conta e à empresa antes do checkout. Manter cobrança desativada até concluir a integração. O link estático, isoladamente, não comprova o vínculo com uma conta da Innexa.


## Plano Business informado pelo proprietário

Em 11/12/2026, o proprietário forneceu o link público do plano Business no Mercado Pago: https://mpago.la/1ih19jM . Referência de plano combinada: `innexa-vitrine-business`. Consulta pública retornou HTTP 403; ID, valor e recorrência não foram verificados. Pendente obter o `preapproval_plan_id` dos dois planos e concluir a vinculação por assinatura individual. Nenhuma cobrança foi ativada ou contratação iniciada.


## Planos verificados na API do Mercado Pago — 11/12/2026

Consulta autenticada somente de leitura concluída com HTTP 200. Os dois planos estão ativos, em BRL, com cobrança mensal e retorno para https://innexavitrine.vercel.app/dashboard.

| Plano Innexa | ID do plano Mercado Pago | Referência | Mensalidade |
|---|---|---|---|
| Pro | `107f1acc29c848e9ae10834234ce0fc9` | `innexa-vitrine-pro` | R$ 29,90 |
| Business | `aa40dc6152cf4f84a84fb36c7b7d6135` | `innexa-vitrine-business` | R$ 49,90 |

Esses IDs substituem a pendência anterior de identificação dos planos. Access Token local validado para consulta; segredo do webhook preenchido, mas autenticidade ainda depende de uma notificação assinada de teste. Nenhuma assinatura, cobrança ou alteração de plano foi criada. `BILLING_ENABLED` e `BILLING_PLAN_CHANGES_ENABLED` continuam falsos.

Atualização: adotadas assinaturas individuais com pagamento na página do Mercado Pago, conforme escolha do proprietário. Os planos acima são referências de preço; não são associados diretamente ao contrato porque esse fluxo exigiria tokenização de cartão. Criação, sincronização e cancelamento foram implementados, com liberação somente após pagamento verificado. Consulte [MERCADO-PAGO.md](MERCADO-PAGO.md) para a configuração atual, controles de desativação e etapas de homologação. Esta atualização substitui as pendências e instruções de reconciliação anteriores.
