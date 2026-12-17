# INNEXA Vitrine • atualização 024 e 025

## Publicação coordenada

1. Confirme que o ambiente de destino está na migração 023. Guarde uma cópia recuperável e valide a restauração em ambiente separado. O arquivo supabase/schema.sql consolidado é só para instalação limpa.
2. Na transição, aplique supabase/migrations/202612160025_billing_events.sql antes de liberar a nova versão do webhook. Ela é independente da 024. Sem a 025, novas notificações válidas recebem erro e precisam de reentrega. Verifique a reconciliação e os registros de eventos antes de presumir que a assinatura foi sincronizada.
3. Publique a versão atual e aplique supabase/migrations/202612160024_customers.sql na mesma janela. Atualize as abas abertas. A versão anterior do painel consultava todas as colunas do pedido e não é compatível com a nova permissão de CPF. A versão nova detecta o campo phone_required nas configurações para habilitar Clientes. Antes da 024 as restrições no banco e o cadastro por telefone ainda não existem.
4. Defina APP_URL com a origem HTTPS exata do ambiente. Cada prévia precisa de sua própria origem. Confirme o repasse do cabeçalho x-vercel-forwarded-for pela Vercel. Requisições locais sem esse dado não registram pedidos ou métricas.
5. Configure RESEND_API_KEY e BILLING_ALERT_FROM apenas no servidor, com remetente verificado no Resend. Confirme que o agendador de reconciliação executa por POST a cada minuto e que BILLING_RECONCILIATION_ENABLED e BILLING_WEBHOOKS_ENABLED estão ativos nos ambientes adequados. A fila usa a primeira execução disponível após 1, 5 e 15 minutos. O alerta é enviado a otavioribeiroame@gmail.com. Se o envio falhar, a fila repete apenas o aviso com a mesma chave de idempotência. Monitore eventos pendentes e a entrega do provedor.
6. Revise as regras de conservação, finalidades e bases legais por empresa antes de usar dados reais. A rotina existente de privacidade passa a incluir os contatos. Confira o estado de PRIVACY_RETENTION_ENABLED antes de aplicar a 024. Teste a retenção em uma cópia com dados fictícios. O aviso anual e os lembretes de inatividade aparecem na visão geral do proprietário. O nome nos pedidos continua identificável.
7. Valide cadastro, relatórios, tela de clientes, máscaras, pedidos pelo WhatsApp, convite, fotos e alertas em homologação antes de liberar o uso real. Se utilizar a função opcional entitlements, publique também o arquivo compartilhado supabase/functions/_cron.ts.

## Arquivos por item

| Item | Implementação principal | Verificação local |
| --- | --- | --- |
| 1 | supabase/migrations/202612160024_customers.sql, src/app/dashboard.tsx, src/ui/Customers.tsx | tests/dining.test.ts, tests/customers.test.ts |
| 2 | src/app/api/team+api.ts e src/server/db.ts | origem HTTPS e revisão do tratamento de erros. Sem convites reais |
| 3 | src/app/api/image+api.ts, banner+api.ts, logo+api.ts e src/server/db.ts | tests/access-rules.test.ts e seleção de arquivos com API simulada |
| 4 | src/app/api/request+api.ts, analytics+api.ts e src/server/db.ts | tests/access-rules.test.ts |
| 5 | src/server/db.ts | tests/access-rules.test.ts e tests/privacy-api.test.ts |
| 6 | src/app/api/billing+api.ts e src/app/dashboard.tsx | disponibilidade pública e painel simulado |
| 7 | supabase/functions/_cron.ts, supabase/functions/entitlements/index.ts, src/app/api/privacy-maintenance+api.ts e reconcile-billing+api.ts | método, comparação e rotina de privacidade em testes locais |
| 8 | vercel.json, supabase/migrations/202612160025_billing_events.sql, src/server/billing-webhook.ts e src/app/api/reconcile-billing+api.ts | navegador local, tests/customers.test.ts e tests/mercadopago-integration.test.ts |

Telefone, planos, permissões e textos complementares ficam em src/app/s/[slug].tsx, src/data/demo.ts, src/ui/DashboardIcon.tsx, src/lib/panelCopy.ts, src/lib/plans.ts, src/content/legal.ts e src/domain/legal.ts.

## Recuperação

Se surgir inconsistência, suspenda a rotina afetada, preserve os pedidos e a fila, e corrija por migração adicional. Não restaure o painel antigo com a 024 ativa e não reabra a coluna de CPF para restaurar acesso. Em caso de restauração, compare pedidos e eventos ocorridos após a cópia, reconcilie as assinaturas e reaplique as exclusões de dados pessoais antes de reabrir. Não repita cobranças.
