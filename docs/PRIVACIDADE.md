# Privacidade e assinaturas — implantação

Código de 12/12/2026. Esta atualização não ativa novas cobranças e não altera preços.

## Ativação

1. Executar uma vez `supabase/migrations/202612120020_privacy.sql` no SQL Editor do projeto. Não executar schema.sql inteiro em banco existente.
2. Executar `supabase/operations/privacy_cron.sql`. Usa o segredo já instalado no Vault pelo agendamento financeiro; não contém credenciais. O job é independente das flags de cobrança.
3. Publicar esta versão na Vercel. Na Vercel, adicionar `PRIVACY_RETENTION_ENABLED=true` e fazer novo deploy. A flag só deve ser habilitada após conferir os dois SQLs e o inventário abaixo. Sem ela o endpoint retorna 503 e nenhuma limpeza roda.
4. Verificar em cron.job o job `innexa-privacy-maintenance`, ativo, a cada 15 minutos. Conferir resposta HTTP do pg_net, além do sucesso do disparo cron: um HTTP 200 com deferred > 0 exige revisão. Não colocar segredos em capturas.
5. Confirmar criação de billing_acknowledgements e registro de aceite com conta de teste. Não é necessário gerar pagamento real para essa conferência.

A contratação falha de forma segura se a tabela de aceite não existir. Não publicar a nova tela de contratação antes de aplicar a migração. A política e a rotina de retenção devem entrar juntas; a flag desativada é proteção de implantação e não autorização para descumprir os prazos publicados.

## Funcionamento

- Aviso de armazenamento em fluxo normal, sem bloquear acesso ou capturar foco. Entendi salva somente a versão lida; falha no armazenamento não impede navegação.
- Sessão: Supabase Auth em localStorage. Não foram adicionados analytics de terceiros, publicidade ou rastreadores.
- Logs de IP usados em limite de requisições são removidos pelo job depois de um dia. Há estatísticas próprias sem identificador individual de visitante no evento. Serviços externos, imagens remotas de demonstração, hospedagem e WhatsApp podem receber IP ao serem acessados.
- CPF: campo estruturado removido depois de 30 dias do encerramento; trigger registra closed_at e impede reintrodução após cpf_erased_at. Pedidos pendentes não recebem uma data inventada. Pedidos antigos encerrados sem evidência começam o prazo na migração. Observações livres e cópias exportadas exigem atendimento específico.
- Conta: disabled_at é a referência de 90 dias, e organizações próprias também precisam estar desativadas por esse prazo. Conta de equipe não remove a empresa de terceiros. O worker confirma recorrências encerradas por leitura da API do provedor, remove arquivos pelo Storage API, elimina dados operacionais e finalmente identidade pelo Auth Admin API. Falhas deixam a conta desativada e permitem nova tentativa.
- Evidência financeira mínima, sem nome/email/CPF no arquivo, fica em private.privacy_financial_evidence, sem acesso de lojistas. Guarda referências do provedor, plano, valores, datas, situação e versão do aceite. O responsável precisa revisar a necessidade pelo menos na data review_at (um ano após arquivar), documentar a base e eliminar quando não houver justificativa. Não foi criada retenção financeira eterna nem prazo fiscal genérico presumido.
- private.privacy_purges registra somente IDs, fases e códigos fixos de falha. Execução em lotes de duas contas, com limite de operações de arquivo por chamada. Nenhum erro replica CPF, email ou conteúdo eliminado.
- Recuperação exige administrador, prazo não encerrado e ausência de limpeza iniciada; não reinicia assinatura. Vínculos independentes e colegas não são excluídos. Auditorias em outras empresas preservam ação/data mas retiram o ator removido e snapshots associados, evitando dados pessoais residuais.

## Atendimento aos titulares

Canal: otavioribeiroame@gmail.com. Registrar pedido e finalidade, confirmar identidade proporcionalmente, identificar empresa responsável, localizar dados e responder conforme o direito exercido e o prazo aplicável. Não solicitar senhas, cartão ou cópia de documento indiscriminadamente. Pedidos de exclusão de dados específicos não precisam aguardar o prazo de recuperação da conta quando houver direito à eliminação imediata. Exceções devem ser justificadas ao titular.

## Backup e verificação factual

Antes da publicação, o responsável deve conferir identificação cadastral, região/configuração do Supabase, contratos de provedores, logs e política de backup da Vercel/Supabase, retenções financeiras aplicáveis e adequação da necessidade do CPF. Os testes locais não comprovam essas configurações de produção nem constituem parecer jurídico.

Antes de qualquer restauração, exportar em local protegido o registro atual de eliminações: privacy_purges, IDs de pedidos com cpf_erased_at e respectivos prazos, e contas desativadas. Após restaurar, manter o acesso público bloqueado, reaplicar eliminações de CPF/contas já efetivadas e validar arquivos/identidades antes de reabrir. Não reativar cobranças restauradas. Backups antigos expiram nos ciclos contratados do provedor; não prometer eliminação instantânea de todas as cópias.

## Verificação manual

- Browser sem login: abrir as três políticas, mudar PT/EN/ES, navegar sem fechar aviso e fechar com Entendi. Recarregar e conferir que não reaparece enquanto a versão não mudar. Testar com armazenamento bloqueado.
- Cadastro com plano: após criar loja, confirmar valor e checkbox; sem marcar não há POST de contratação. Trocar plano ou preço exige nova confirmação.
- Painel: suporte vai para https://wa.me/5519995203113; links legais continuam disponíveis.
- Agendamento: acompanhar cron.job_run_details e net._http_response, sem revelar Authorization. Examinar private.privacy_purges para tentativas pendentes. Revisar arquivo financeiro por review_at.
- Ensaios reais de Storage/Auth e limpeza com cron devem usar conta descartável autorizada. Não antecipar a idade de contas reais para testar exclusão.
