# Assinaturas Mercado Pago

Atualização: 11/12/2026. Integração em validação; cobranças desativadas.

## Fluxo implementado

O cliente cria a conta e a empresa antes de contratar. O servidor cria uma assinatura individual pendente com referência única da assinatura local. Pro e Business cadastrados no Mercado Pago servem de referência de preço e recorrência; os links estáticos não são usados para identificar clientes. O pagamento acontece na página do Mercado Pago, sem coleta de cartão pela Innexa.

O retorno para `/dashboard` não libera recursos. A assinatura autorizada, isoladamente, também não libera. O servidor verifica assinatura do webhook, consulta os registros no Mercado Pago e confere empresa, contrato, recebedor, moeda, ambiente e valor. Somente pagamento aprovado e validado concede o plano. Notificações repetidas não estendem o período duas vezes.

Renovação aprovada estende o acesso. Falha de renovação admite sete dias de regularização. Cancelamento interrompe a recorrência e preserva o período já pago, sem tolerância adicional. Estornos e contestações ficam registrados para revisão manual. Alterações de plano pago continuam bloqueadas até homologação específica.

## Configuração no servidor

Não colocar segredos em variáveis `EXPO_PUBLIC_*`, no GitHub ou no navegador.

- `APP_URL` e `EXPO_PUBLIC_APP_URL`: `https://innexavitrine.vercel.app`.
- `MERCADO_PAGO_ACCESS_TOKEN`: credencial privada do ambiente escolhido.
- `MERCADO_PAGO_WEBHOOK_SECRET`: assinatura secreta fornecida na configuração de Webhooks.
- `MERCADO_PAGO_ENVIRONMENT`: `production` ou `test`, coerente com as credenciais e pagamentos.
- `MERCADO_PAGO_PLAN_PRO_ID` e `MERCADO_PAGO_PLAN_BUSINESS_ID`: referências do catálogo no mesmo ambiente.
- `ENTITLEMENTS_CRON_SECRET`: segredo aleatório com pelo menos 32 caracteres para a rotina de sincronização.

Manter os quatro controles abaixo como `false` até concluir a homologação. Configurar as variáveis localmente não altera a Vercel; uma publicação também não copia o `.env`.

```env
BILLING_ENABLED=false
BILLING_PLAN_CHANGES_ENABLED=false
BILLING_WEBHOOKS_ENABLED=false
BILLING_RECONCILIATION_ENABLED=false
```

A criação exige os controles de criação, webhooks e reconciliação habilitados e configuração válida. O cancelamento de uma recorrência já existente permanece possível mesmo com novas cobranças bloqueadas.

## Banco e notificações

A migração `supabase/migrations/202612110019_billing_sync.sql` foi executada pelo proprietário e sua presença foi confirmada por leitura. Instalações existentes usam as migrações em ordem; não reaplicar `schema.sql` inteiro.

Destino do webhook: `https://innexavitrine.vercel.app/api/webhook`. Eventos tratados: `subscription_preapproval`, `subscription_authorized_payment` e `payment`. Enquanto desativado, o endpoint retorna 503 para permitir nova tentativa, sem conceder plano. Validar com notificações reais do ambiente de teste antes de produção.

## Sincronização periódica

`/api/reconcile-billing` aceita GET ou POST com `Authorization: Bearer <ENTITLEMENTS_CRON_SECRET>`. Há bloqueio global de chamadas próximas. Cada execução consulta uma assinatura e uma fatura, com posição persistida para continuar nas próximas execuções. Contratos são alternados pela última consulta, inclusive quando uma consulta falha. O vencimento só é conciliado após completar a consulta das faturas daquele contrato.

O código da Edge Function `entitlements` é uma ponte opcional para essa rota, com o mesmo segredo e `APP_URL`. Ainda não há agendamento ativado por esta entrega. Ao homologar, configurar um executor periódico compatível com a hospedagem e dimensionar a frequência conforme a quantidade de assinaturas/faturas. Não manter simultaneamente uma rotina antiga que rebaixa planos sem consultar o provedor. Monitorar falhas, atrasos e conclusão das varreduras.

Uma criação cujo resultado seja incerto não é repetida automaticamente: o bloqueio de criação evita duas recorrências. Antes de qualquer correção manual, localizar o contrato no Mercado Pago pela referência externa e confirmar se houve criação; não limpar esse bloqueio sem conferência.

## Validação e limites

`npm run test:billing` executa testes locais com banco PostgreSQL em memória e Mercado Pago simulado. `npm run check:billing` consulta apenas configurações e planos. `npm run test:billing:supabase` usa uma empresa temporária no Supabase real e provedor simulado; remove os registros ao terminar e não cria cobrança no Mercado Pago.

As simulações não homologam o adquirente, entrega de webhook, credenciais de teste ou recorrência financeira real. O proprietário ainda precisa criar contas de vendedor e comprador de teste. Usar ambiente isolado, credenciais e referências de planos de teste, nunca cartões reais para essa etapa. Conferir pagamento aprovado/rejeitado, duplicidade, renovação, cancelamento, notificação atrasada e falha de sincronização antes de habilitar produção. Manter alterações entre planos pagantes desativadas até validar sua regra comercial separadamente.

Também conferir na Vercel que as quatro flags permanecem falsas durante publicação para teste. Nenhuma rotina externa ou cobrança foi habilitada por esta documentação.


## Teste público em produção por R$ 5 — autorizado pelo proprietário

O proprietário autorizou novas contratações por qualquer cliente durante o teste, sem lista de contas permitidas. O código não aplica restrição individual. O Pro do banco é a fonte de preço para a página e os novos contratos. Não existe valor fixo de R$ 5 no checkout.

Após alterar o plano Pro do Mercado Pago para R$ 5 mensais, executar npm run billing:price:test. O comando confere preço, recebedor, moeda e recorrência no Mercado Pago antes de atualizar somente o preço público do Pro. Não muda assinaturas existentes, flags ou Business. Se os valores não coincidirem, aborta.

Para voltar: alterar primeiro o plano do Mercado Pago para R$ 29,90 e executar npm run billing:price:restore. Contratos individuais já criados por R$ 5 continuam com esse valor; mudar o catálogo não reajusta essas recorrências. Cancelar as assinaturas de teste após a conferência. O preço é mensal, não uma cobrança única.

Na Vercel, a ativação exige BILLING_ENABLED=true, BILLING_WEBHOOKS_ENABLED=true e BILLING_RECONCILIATION_ENABLED=true, credenciais reais, segredo de cron, APP_URL HTTPS e publicação atualizada. Manter BILLING_PLAN_CHANGES_ENABLED=false. Configurar o webhook e o agendamento antes de abrir contratações. Publicar código não copia o arquivo .env nem configura jobs externos.


## Instalação da rotina automática no Supabase

Executar uma vez supabase/operations/billing_cron.sql no SQL Editor. Esse arquivo instala as extensões e duas funções exclusivas do serviço administrativo; não contém chaves e não agenda nada sozinho. Depois executar npm run billing:cron:configure no ambiente local. O comando valida a rota publicada, guarda no Vault o segredo já configurado na Vercel e agenda uma consulta a cada minuto. Repetir o comando atualiza o mesmo job. Não cria assinaturas ou cobranças. npm run billing:cron:status confere o agendamento.

A instalação fica separada das migrações portáveis porque requer pg_cron, pg_net e Vault do Supabase hospedado. O job contém somente a consulta ao Vault, sem segredo literal. Proteger também o acesso administrativo a logs de rede do banco. Conferir respostas HTTP e falhas na execução no painel Cron; lastSchedulerStatus indica apenas execução SQL, não aprovação de pagamento nem sucesso HTTP. Nenhum agendamento foi ativado apenas por publicar estes arquivos.

Atualização dos cards: o Pro exibe R$ 29,90, por solicitação do proprietário; o checkout continua usando R$ 5 enquanto o teste estiver ativo.


Estado confirmado em 11/12/2026: contratação e sincronização habilitadas em produção; instalador SQL aplicado, job automático configurado a cada minuto e primeira execução do agendador concluída. Proprietário confirmou o webhook de produção e seleção dos eventos. Pagamento real e entrega de evento com pagamento aprovado ainda precisam ser verificados pelo teste do comprador.


Preço normal restaurado em 11/12/2026: Pro R$ 29,90/mês confirmado no provedor e no banco. Para restaurar também o catálogo do provedor pelo comando administrativo, usar npm run billing:price:restore -- --update-provider. Esse comando aceita somente restauração do preço de referência 5,00/29,90 para 29,90 e não altera recorrências individuais.
