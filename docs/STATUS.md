# Estado do desenvolvimento

Versão de desenvolvimento 0.1, em 10 de dezembro de 2026. O plano foi aprovado; a implementação comercial completa ainda não está concluída.

## Implementado e verificado

- Compilação Expo Web com renderização no servidor e adaptador de Vercel.
- Landing page, demonstração de cardápio e catálogo, busca, categorias, opções obrigatórias e carrinho em computador e celular.
- Supabase real conectado com chave pública e chave privada separadas. Nenhuma chave privada configurada foi encontrada nos arquivos públicos da compilação verificada.
- Migrações SQL, estrutura consolidada e recriação em banco local vazio.
- Autenticação com contas temporárias confirmadas, leitura do painel e relações do PostgREST verificadas no serviço real.
- Isolamento entre organizações, bloqueio de mutação sem permissão e confirmação concorrente da última unidade no Supabase real.
- Solicitação salva antes do link de WhatsApp; repetição da mesma referência não duplica o pedido nem reserva estoque.
- Cancelamento com seleção de reposição e proteção contra devolução repetida.
- Edição de pedido confirmado com controle de versão, histórico e movimentação apenas da diferença, verificada no banco local.
- Criação de categoria e leitura de relatórios pela interface autenticada.
- Upload autenticado de imagem e entrega pública condicionada à publicação do produto, verificados pelos endpoints locais com o Supabase real.
- Configuração de planos editável somente por administrador e exposição pública apenas dos planos ativos, verificadas no banco local.
- Migração 011 aplicada no Supabase com autorização. Desativação bloqueia proprietário e equipe, preserva produtos e impede reativação pelo próprio usuário; recuperação pelo servidor verificada com contas temporárias no banco real.
- Migração 012 aplicada no Supabase: edição da ordem/capa das fotos, disponibilidade de variações por loja, retirada de grupos de adicionais e exclusão explícita das faixas de quantidade. Alterações de catálogo são transacionais; listas de fotos duplicadas ou desatualizadas são rejeitadas.
- Painel autenticado: edição de produto e remoção de faixa de preço verificadas no navegador com o Supabase real, incluindo abertura do editor em tela de 390 px.
- Cobrança mantida desativada: tela informa a condição, botões de contratação ficam inativos e os endpoints de contratação e webhook recusam processamento financeiro.
- Busca por nome/SKU/categoria nos produtos e por referência/cliente/status nas últimas 100 solicitações.
- Componentes mais compactos: campos e botões de aproximadamente 40 px, cartões com bordas discretas, espaçamentos menores e apresentação adaptada ao celular.
- Cadastro direto em `/signup`, com nome, email, WhatsApp, cidade e senha obrigatórios; CNPJ opcional. Os dados adicionais ficam no `user_metadata` do Supabase Auth, separados de permissões e plano. O WhatsApp é reaproveitado nos primeiros passos da loja e os dados aparecem no perfil.
- Cadastro validado em 360, 390 e 1440 px, incluindo obrigatoriedade, CNPJ vazio, dimensões dos controles, ausência de rolagem horizontal e envio dos dados normalizados. O envio de cadastro foi interceptado no teste: nenhum email ou nova conta real foi criado nesta conferência.
- Migrações 013 e 014 aplicadas: cinco cores por loja, banners e endereço estruturado. Salvar a aparência não sobrescreve nome, endereço, horários ou outras configurações.
- Vitrine com banner rotativo, degradê na cor dos cards, nome e horários sobre a área colorida, bolinhas discretas clicáveis e transição suave. Controle de pausa removido a pedido do proprietário. A paleta se aplica aos cards, busca, detalhes e carrinho; o texto dos botões usa contraste automático.
- Endereço com CEP, rua, número, complemento, bairro, cidade e UF; consulta via ViaCEP, com preenchimento manual quando a consulta falha. O complemento é opcional.
- Cadastro público real com contas temporárias retornou sessão imediatamente e preservou os dados adicionais sem confirmação de email. Painel validado com upload de banner, gravação das cinco cores e endereço separado; a consulta de CEP foi simulada com resposta controlada para não depender do serviço externo no teste.
- Navegação do banner verificada em 390 e 1440 px; degradê e horários inspecionados visualmente. Os 25 testes locais passaram.
- Conta do proprietário liberada manualmente no Business para testes, com registro de auditoria. Nenhuma assinatura, recorrência ou cobrança criada; Mercado Pago permanece desativado. Limites do Business continuam válidos.
- Migração 015 aplicada: arquivos de logo separados dos banners por tipo e incluídos na quota compartilhada. Logo disponível também no plano gratuito, com alteração restrita a quem pode configurar a loja.
- Painel em Lojas → Aparência permite enviar, trocar e remover a logo. PNG, JPEG e WebP de até 2 MB; PNG transparente preservado. Vitrine exibe a imagem ao lado do nome em 44 px no celular e 52 px no computador, com proporção preservada e ocultação da imagem se falhar.
- Logo validada no Supabase real por meio da interface: envio, substituição, remoção, limpeza do arquivo anterior e bloqueio de outra conta. Exibição inspecionada em 390 e 1440 px. Os 26 testes locais passaram; registros e arquivos temporários foram removidos.
- Migração 016 aplicada e referência de 5.571 municípios do IBGE carregada no Supabase, com a mesma lista embutida no aplicativo. Cadastro e endereço da loja exigem seleção de cidade padronizada; são salvos nome oficial, UF e código do município. A busca ignora caixa e acentos; grafia inexistente não é aceita como nova cidade.
- Busca por CEP resolve o município na mesma referência; o estado é preenchido pela cidade selecionada. No banco, o endereço é validado e normalizado antes de montar sua versão de apresentação. A lista de referência está incluída na migração e no SQL consolidado para restauração.
- Comércio e Alimentação agora possuem visuais distintos: catálogo em grade com fotos maiores e cardápio em lista por categorias, com miniaturas à direita. Os dois preservam as cinco cores do lojista, logo, banners, detalhes e carrinho. Classificação e escolha de layout são salvas ao editar a loja.
- Novos layouts inspecionados em 390 e 1440 px. Testes do navegador passaram para categorias, busca, opções obrigatórias, preços e carrinho; grade do catálogo mantém múltiplas colunas e não gera rolagem horizontal na página.

Os testes reais usam dados temporários identificados e os removem ao final. Não foram enviadas mensagens, emails ou cobranças.

## Implementado, com validação adicional necessária

- Campos de moeda, idioma, horário, entrega, retirada e mensagem personalizada de WhatsApp. Conferir todos os cenários pela interface após a última compilação.
- Galeria com várias fotos, seleção, remoção autenticada e ordenação manual. A ordenação foi verificada em teste transacional local; ampliar a conferência visual com várias fotos reais.
- Cadastro compartilhado, preço e estoque por loja, variações, adicionais e faixas de quantidade. Ampliar a verificação com várias lojas e combinações de permissões.
- Equipe com acesso individual, convite por email e revogação. Convites e recuperação de senha exigem homologação do envio de email. A edição apenas do cadastro compartilhado, sem permissão de preços da loja, ainda requer ajuste de interface e contrato de acesso.
- Planos, cotas, ciclo de assinatura, mudanças de plano e sete dias de tolerância têm regras e testes locais. A integração financeira não foi homologada no Mercado Pago.
- Painel geral possui indicadores iniciais, bloqueio de organizações e configuração de planos. As telas detalhadas de usuários, pagamentos e auditoria ainda precisam ser completadas.

## Antes do lançamento comercial

1. Concluir os pontos de interface e permissões acima e revisar a internacionalização de todo o painel. A vitrine e a página comercial têm base em português, inglês e espanhol; ainda há textos administrativos apenas em português.
2. Homologar o fluxo completo de desativação pela interface e o cancelamento de uma recorrência de teste no Mercado Pago. A regra já implementada preserva os dados e permite recuperação administrativa, sem reiniciar cobranças automaticamente.
3. A confirmação de email foi desativada pelo proprietário e verificada na configuração pública do Supabase. Cadastro entra direto quando recebe a sessão. Homologar recuperação e convite com SMTP configurado e os redirecionamentos finais.
4. Configurar Mercado Pago de teste e validar pagamentos, notificações, repetição, renovação, cancelamento e mudança de valor. Manter `BILLING_ENABLED=false` e `BILLING_PLAN_CHANGES_ENABLED=false` até a conclusão.
5. Publicar e agendar a reconciliação de assinaturas. Testar o vencimento e o fim da tolerância no ambiente hospedado.
6. Completar a separação das consultas de interface em repositórios para facilitar substituição futura do provedor, além do SQL e dos procedimentos já documentados.
7. Configurar e demonstrar backup e restauração de banco, autenticação e arquivos em ambiente separado. O SQL estrutural não contém dados reais nem os arquivos do Storage.
8. Validar volume representativo dos planos, paginação, armazenamento total, acessibilidade, QR code e comportamento com conexão interrompida.
9. Concluir a revisão dos textos legais e os dados do fornecedor, verificar a hospedagem comercial elegível e publicar o projeto próprio na Vercel.

A lista de pendências mantém o escopo completo acordado. As etapas internas não autorizam vender uma versão incompleta como se estivesse finalizada.


## Equipe e lojas

- Proprietário consulta os emails reais da equipe; quando indisponível, a interface informa isso e mantém a ação de inativar.
- Inativação de funcionário preserva conta, histórico, lojas e permissões; bloqueia o acesso à empresa inclusive com sessão existente. Reativação respeita o limite de usuários ativos. Não bloqueia eventuais acessos a outras empresas.
- Lojas abrem em listagem, com nova loja, edição, vitrine e ativação/desativação com confirmação. Desativar oculta a vitrine sem excluir dados.
- Depende de aplicar a migração 202612100017_team_access.sql no Supabase existente.
- Verificação local: 27 testes passaram, incluindo isolamento e reativação da equipe.

Fluxos visuais de lojas e equipe testados com dados simulados em 390 e 1440 px: listagem, edição, cadastro novo, ativação/desativação, email ausente e inativação/reativação. Capturas inspecionadas.


## Cardápio por mesa e carrinho opcional

Carrinho flutuante no canto superior direito, com ícone e contador. No modelo alimentação: nome, CPF válido e mesa obrigatórios; observação opcional. Sem entrega, retirada, endereço ou preferência de pagamento. CPF fica mascarado no painel e na mensagem de WhatsApp; não é publicado no cardápio. Não é salvo no navegador. Pedidos abertos do mesmo CPF e mesa somam em comandas; cada solicitação mantém histórico, estado e estoque próprios. Concluídos e cancelados saem da soma. Produtos iguais no carrinho somam quantidades apenas quando opções e observação também coincidem.

Lojista escolhe Com carrinho ou Sem carrinho; consulta sem carrinho também rejeita pedidos no servidor. Campo renomeado para URL da vitrine (nome que vai aparecer no link). Demo de consulta: /s/cardapio-consulta.

Banco existente: aplicar 202612100017_team_access.sql e depois 202612100018_dining_cart.sql antes de usar esta versão. Migrações ainda pendentes no Supabase remoto; schema.sql é apenas para instalação nova.

Validação final desta atualização: 29 testes locais passaram; compilação e tipos sem erros; fluxos públicos testados em 390 e 1440 px, incluindo carrinho fixo no canto superior durante a rolagem, nome/CPF/mesa e consulta sem carrinho. Telas de lojas e equipe verificadas com dados simulados. Nenhuma migração desta atualização foi aplicada no Supabase remoto.


## Ideia futura: API de integração por cliente

Registrada em 10/12/2026 a pedido do proprietário. Ideia reservada para o futuro; não iniciar implementação agora. Esta anotação não aprova novos custos nem configura serviços externos.

Objetivo: permitir que os sistemas dos clientes recebam pedidos da INNEXA Vitrine, sincronizem produtos e vinculem estoque. Proposta inicial: uma API versionada da plataforma, com credenciais próprias por integração, empresa e lojas autorizadas, sem compartilhar chaves administrativas do Supabase.

Escopo considerado:

- Pedidos: consulta e notificações automáticas por webhook; retorno de status pelo sistema externo, preservando histórico e regras de confirmação e estoque.
- Produtos: cadastro/atualização e vínculo por identificador externo ou SKU, incluindo variações; cadastro compartilhado da assinatura, preço e saldo por loja.
- Estoque: definir uma fonte principal por integração. Recomendação ainda sujeita à decisão: sistema de gestão do cliente controla saldo, aceita pedidos, faz a baixa e devolve o saldo atualizado. Não fazer baixa duplicada na Vitrine. Definir devoluções em cancelamentos e tratamento da indisponibilidade antes de confirmar o pedido.
- Confiabilidade: identificadores para impedir duplicação em reenvios, assinatura/verificação de webhooks, fila persistente, confirmação de recebimento, novas tentativas, reconciliação e histórico de falhas. Pedido salvo antes de enviar aviso externo.
- Painel Integrações: criar, revogar e substituir chaves; selecionar permissões e lojas; cadastrar destino dos webhooks; mapear produtos; acompanhar sincronização e reprocessar falhas.
- Segurança: isolamento entre clientes em todas as operações, credenciais guardadas com segurança, limites de uso e envio apenas dos dados necessários; CPF e demais dados pessoais não devem integrar notificações por padrão.

Ordem sugerida para avaliação futura: envio de pedidos, atualização de status e recebimento de estoque; depois sincronização completa de produtos. Cada ERP/PDV pode exigir conector e análise de compatibilidade próprios.

Decisões pendentes ao retomar: primeiro sistema a integrar (ERP/PDV externo ou outro sistema da Innexa), fonte oficial de produtos/preços/estoque, momento da baixa, permissões, limites e oferta comercial. Nenhum prazo ou preço definido.


## Integração de assinaturas — 11/12/2026

Implementados checkout individual na página do Mercado Pago, vínculo por referência da assinatura, validação de webhooks e pagamentos, idempotência, renovação, cancelamento verificado e sincronização periódica com posição persistida. O retorno do navegador e a autorização sem pagamento não concedem plano. Cobranças, webhooks e rotina periódica continuam desativados no ambiente local. Alterações entre planos pagos permanecem bloqueadas.

Migração 019 aplicada pelo proprietário e confirmada por leitura. Nesta revisão: 31 testes locais passaram, tipos e compilação de produção sem erros; 41 arquivos públicos verificados sem credenciais privadas. Testes usam Mercado Pago simulado.

Pendências: repetir o teste de integração no Supabase real após corrigir a data de expiração da simulação; a última execução anterior falhou numa asserção de plano e removeu seus registros temporários. A repetição foi impedida pela revisão automática de autorização por limite de uso, não por reprovação de segurança. A inspeção visual atual não foi concluída porque a conexão da automação ao servidor local expirou. Não foram criadas contas de teste no Mercado Pago, homologadas transações no provedor, ativados agendamentos nem verificadas as flags da Vercel. Estas alterações ainda não foram publicadas nesta etapa.

Orientações atuais: [MERCADO-PAGO.md](MERCADO-PAGO.md). As observações históricas acima não substituem este estado atual.


## Teste público Pro R$ 5 — 11/12/2026

Pro confirmado em R$ 5 mensais no Mercado Pago e atualizado no Supabase. Business permanece R$ 49,90. Alteração autorizada pelo proprietário para qualquer cliente, sem restrição de conta. Assinaturas existentes não foram alteradas. Incluídos comandos billing:price:test e billing:price:restore com conferência prévia no provedor.

A repetição de test:billing:supabase passou: pagamento Pro/Business, autorização sem liberação, duplicidade, renovação, cancelamento e término de acesso. Registros temporários removidos e nenhuma cobrança criada. Tipos e verificação de segredos passaram. A inspeção visual continua pendente: navegador não conseguiu conectar à prévia local.

As flags locais continuam falsas. Ativação pública exige configuração das variáveis de servidor na Vercel, webhook e agendamento descritos no guia. Acesso à Vercel não está conectado por CLI neste ambiente; o push não configura essas variáveis. O teste de pagamento real ainda não foi realizado.


## Configuração publicada e instalador de agendamento

Em 11/12/2026, /api/billing confirmou enabled=true e syncEnabled=true na Vercel. A rota de reconciliação rejeitou chamada sem autorização e respondeu 200 à chamada autenticada, sem contratos para processar. O proprietário confirmou URL de webhook de produção e eventos Planos e assinaturas/Pagamentos. Nenhuma cobrança real foi iniciada por esta verificação.

Adicionado supabase/operations/billing_cron.sql, instalador opcional com Vault, pg_net e pg_cron, e comandos de configuração/status. Um delimitador ausente foi corrigido após erro reportado; teste PostgreSQL local do instalador passou com interfaces das extensões simuladas. Ativação remota ainda depende de executar o SQL corrigido e rodar billing:cron:configure; não presumir agendamento ativo somente por publicar.


Configuração concluída em 11/12/2026: instalador corrigido aplicado pelo proprietário; segredo gravado no Vault e job innexa-billing-reconciliation ativo a cada minuto. Primeira execução SQL do agendador: succeeded. Nenhum job legado identificado. A chamada HTTP autenticada da rota foi validada separadamente com 200. Esse estado não comprova ainda um pagamento, entrega de webhook real ou renovação financeira; o teste com comprador permanece pendente.


## Cadastro com plano selecionado

Corrigido em 11/12/2026: seleção Pro/Business permanece ao alternar cadastro/login e no redirecionamento após autenticação. O cadastro exibe o plano; ao cadastrar a primeira loja, o botão indica continuidade para pagamento. Após salvar a loja/endereço, segue ao checkout sem pedir nova seleção. A intenção de checkout é consumida antes da solicitação para evitar repetição em atualizações da tela; falhas mostram mensagem e permitem nova tentativa manual. Contas com período já pago não disparam nova contratação automática. O fluxo Gratuito continua separado.

Validação: tipos, compilação de produção e busca de credenciais públicas passaram. Pro em 390 px e Business em 1440 px testados no navegador com autenticação, banco e checkout simulados: uma solicitação de contratação por fluxo, sem cobrança real. Capturas inspecionadas.


## Correção do cancelamento — produção

Em 11/12/2026, a API real rejeitou status canceled com HTTP 400 e mensagem de parâmetro inválido, apesar da documentação indicar essa grafia. A mesma assinatura Pro de teste aceitou cancelled com HTTP 200. Renovação cancelada e estado confirmado por GET; período pago até 11/01/2027 preservado no banco. Nenhum estorno solicitado.

Código passa a enviar cancelled e aceita ambas as grafias na leitura. Só tenta a alternativa canceled quando o provedor responde explicitamente que a grafia é inválida; falhas de rede e outros erros não provocam repetição automática. O bloqueio de novas cobranças continua permitindo somente o cancelamento puro, sem alteração de preço ou outras propriedades. Adicionados testes específicos e removida a mensagem inadequada sobre liberação do plano nos erros genéricos do provedor.


## Preço normal e controles da conta — 11/12/2026

Pro restaurado para R$ 29,90/mês no catálogo do Mercado Pago e no Supabase, com confirmação por leitura nos dois serviços. Business permanece R$ 49,90. Contratos individuais existentes não foram reajustados. O script administrativo de preços aceita --update-provider apenas no modo restore, validando o catálogo e o preço anterior antes de alterar.

Botão de cancelar renovação agora usa variante vermelha com texto contrastante. Em Minha conta, email fica somente para leitura, com explicação sobre seu uso no login; salvar perfil não chama mais alteração de email na autenticação. Nome e idioma continuam editáveis.

Validação: tipos e compilação passaram, arquivos públicos sem segredos. Fluxos simulados no navegador em 390 e 1440 px confirmaram botão vermelho, email não editável e salvamento de perfil sem chamadas de alteração à autenticação. Capturas inspecionadas.


## Benefícios por segmento na página inicial

Atualizada a apresentação para restaurantes/cafés e lojas: passos do pedido pelo link ou QR Code, mesa no cardápio, seleção de produtos, retirada/entrega quando habilitadas, registro da solicitação no painel antes do WhatsApp e confirmação pelo estabelecimento. Botões específicos abrem cada demonstração. Recursos condicionados ao plano e às configurações, sem prometer resultados comerciais.

Incluída seção de consulta de integração com sistemas de gestão pelo WhatsApp da Innexa. O texto informa viabilidade sujeita aos recursos/permissões do sistema atual e desenvolvimento separado, com escopo e orçamento próprios. Não foi implementada nem anunciada uma API pronta ou sincronização automática; a ideia futura permanece separada.

Conteúdo em português, inglês e espanhol. Tipos, compilação e verificação de segredos passaram. Navegador validou 360, 390 e 1440 px, ausência de rolagem horizontal, links dos dois exemplos, mensagem de contato simulada e alternância de idiomas. Capturas revisadas. Nenhuma mensagem foi enviada.


## Dois celulares no topo e prévia do painel

Página inicial com dois celulares clicáveis mostrando capturas reais das demonstrações: catálogo e cardápio. Dimensões calculadas pela largura disponível, com inclinação discreta e sem movimento contínuo. Incluída seção de painel administrativo com captura produzida usando exclusivamente registros fictícios, opção de ampliar e fechamento por botão/Escape. As capturas públicas estão em public/showcase; nenhuma credencial ou dado de cliente foi incluído.

Cards das demonstrações agora têm elevação leve e zoom de imagem ao passar o mouse, ação de explorar sempre visível e links reais com navegação por teclado. CSS respeita prefers-reduced-motion; sem dependência de hover no celular. Texto disponível nos três idiomas já suportados.

Tipos, compilação e verificação de 44 arquivos públicos passaram. Navegador conferiu 360, 390, 640, 800 e 1440 px, separação vertical das seções, ausência de rolagem horizontal, abertura/fechamento da prévia, Enter nos links, hover e movimento reduzido. Revisão visual identificou e corrigiu uma sobreposição em largura intermediária; capturas finais inspecionadas.

## Atalho da demonstração e painel em monitor — 11/12/2026

O botão Ver demonstração no topo leva à seção Veja como a vitrine entra na sua rotina, sem sair da página. Rolagem respeita a preferência por movimento reduzido. Prévia administrativa apresentada em moldura de monitor, com recursos de produtos, personalização, pedidos/estoque e lojas/equipe ao lado no computador e abaixo no celular. Mantida a ampliação da captura com dados fictícios e o aviso de disponibilidade conforme o plano. Conteúdo nos três idiomas.

Tipos e compilação passaram. Navegador conferiu 360, 390, 640, 800 e 1440 px, destino do botão, disposição do monitor, abertura/fechamento da prévia, teclado, hover e movimento reduzido. Capturas de computador e celular inspecionadas visualmente.

## Privacidade, suporte e confirmação de recorrência — 12/12/2026

Substituídas políticas preliminares por documentos próprios de privacidade, termos e cookies/armazenamento, nos três idiomas. Identificação e contatos fornecidos pelo usuário. Links em site, cadastro, painel e vitrines. Aviso essencial sem bloqueio, com armazenamento da ciência por versão e tolerância a navegador que bloqueie localStorage. Suporte no menu do painel e telefone institucional no rodapé, sem substituir o contato do lojista.

Contratação e alteração de plano pago exigem confirmação desmarcada por padrão. O servidor valida versão e preço e grava comprovação antes de consultar/criar contrato. Cadastro com plano escolhido aguarda a confirmação no painel. Preço público e contratação usam o cadastro atual, sem valor Pro fixado no cliente. Nenhuma cobrança real foi criada nos testes.

Migração 020 cria relógio de encerramento, remoção de CPF após 30 dias, exclusão operacional após 90 dias de desativação, proteção contra recuperação durante limpeza e preservação restrita de evidência financeira mínima. Worker remove arquivos por Storage API e identidade por Auth Admin API; falhas permitem retomada. Colegas e organizações independentes são preservados. Detalhes de retenção, atendimento e recuperação de backups em docs/PRIVACIDADE.md.

Validação: 38 testes existentes/novos passaram, mais um teste específico do worker para falha de Storage e retomada (39 no total). Tipos, compilação e verificação de segredos públicos passaram. Navegador em 390 e 1440 px verificou aviso sem bloquear, armazenamento bloqueado, políticas PT/EN/ES, cadastro com plano e contratação pelo painel, checkbox obrigatório, mensagem de aceite e suporte simulado. Capturas inspecionadas; quebra do rodapé no celular corrigida.

Em produção, migração 020 aplicada via SQL Editor em 12/12/2026 e confirmada por leitura: tabela instalada, RLS ativo e anon sem EXECUTE na limpeza. Instalado cron independente a cada 15 minutos usando segredo existente no Vault. PRIVACY_RETENTION_ENABLED=true salvo na Vercel para o próximo deploy. Consulta anterior mostrou zero contas além de 90 dias. Nenhuma conta foi apagada manualmente para teste. Publicação e execução real do job ainda serão conferidas após o envio.

Publicação f1a3b86 confirmada por leitura HTTPS e navegador anônimo em 390/1440 px: aviso funcional, navegação sem aceite obrigatório, rodapé dentro da tela e política de cookies publicada. Na sessão anônima verificada, nenhum cookie foi encontrado; localStorage continha somente a versão do aviso após Entendi. Isso não abrange serviços de terceiros acessados separadamente nem sessões autenticadas. Endpoint de manutenção rejeitou requisição sem autenticação com 401. Agendamento configurado, mas o ciclo periódico real ainda não foi observado nesta verificação.

Conferência adicional bloqueia reaproveitamento de checkout pendente com preço antigo, antes de registrar novo aceite ou consultar o provedor. Teste da API cobre esse caso, além de aceite ausente, versão/preço inválidos e persistência antes do provedor.
