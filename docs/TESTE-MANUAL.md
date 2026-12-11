# Teste da INNEXA Vitrine

Ambiente local: http://localhost:8088. O computador deve permanecer ligado e o servidor em execução. Este endereço funciona no próprio computador; não é uma publicação na Vercel.

## Explorar sem cadastro

- Cardápio: http://localhost:8088/s/casa-do-cafe
- Catálogo: http://localhost:8088/s/atelier-urbano

As demonstrações são fictícias. Adicione produtos, escolha opções e simule a solicitação. Elas não gravam pedidos reais nem enviam mensagens. Confira busca, categorias, detalhes e carrinho.

## Testar sua própria loja

1. Entre em http://localhost:8088/auth e use seu cadastro, ou abra http://localhost:8088/signup para criar conta. Informe nome, email, WhatsApp e senha, e pesquise e selecione uma cidade da lista; o CNPJ é opcional. A confirmação de email foi desativada pelo proprietário: o cadastro deve abrir diretamente o painel.
2. Crie a empresa e a primeira loja. Informe um WhatsApp seu para conferir os links. No endereço, busque o CEP e confira rua, bairro, cidade e UF; complete o número e, se necessário, o complemento. Para mudar a cidade, pesquise e selecione o município correto; a UF é preenchida automaticamente. Rua e bairro continuam editáveis.
3. Cadastre um produto com nome, descrição, preço e foto. Publique a loja e o produto.
4. Abra “Ver loja”, busque o produto e confira foto, descrição e preço. Volte ao painel para editar e confira a atualização.
5. Faça uma solicitação pela vitrine da sua loja. Ao continuar para o WhatsApp, o pedido já deve existir no painel. Abrir o link não comprova envio da mensagem; você decide se deseja enviá-la.
6. No painel, marque como recebida, confirme e avance até concluída. Acompanhe o histórico. Para estoque controlado, a baixa ocorre na confirmação, nunca ao iniciar a solicitação.
7. Cancele outro pedido confirmado e escolha os itens que devem voltar ao estoque. Repetir o cancelamento não deve repor novamente.

## Recursos por plano

O plano gratuito permite testar o fluxo básico. Estoque controlado, variações, adicionais e múltiplas lojas exigem um plano compatível; preços por quantidade exigem Business. Não existe contratação durante esta rodada de testes. Não altere limites ou permissões diretamente pelo navegador para contornar o plano.

A tela de assinatura deve informar que a cobrança está desativada. Não são iniciados pagamentos ou assinaturas pelo sistema enquanto `BILLING_ENABLED=false`.

## Conferências adicionais

- Cidades: digite “AMERICANA” e selecione “Americana — SP”. O cadastro deve salvar o código 3501608 e a grafia oficial. Digitar apenas “americna”, sem selecionar uma opção, não deve permitir concluir o cadastro. Municípios com o mesmo nome são distinguidos pela UF e pelo código.
- Modelo: Comércio usa uma grade de produtos com fotos em destaque (duas colunas no celular). Alimentação usa uma lista por categoria, com descrição, preço e foto menor à direita. Ambos mantêm a paleta, banner, logo, detalhes e carrinho. Salve a alteração e confira o novo visual da vitrine.

- Logo: em Lojas → Aparência, use “Enviar logo”. A imagem é salva imediatamente; não é preciso salvar as cores para publicá-la. PNG transparente é recomendado; JPEG e WebP também são aceitos, até 2 MB. Confira a imagem ao lado do nome da loja no celular e computador. “Trocar logo” substitui a anterior; “Remover logo” pede confirmação e mantém o nome visível.

- Aparência: em Lojas, escolha as cinco cores no seletor visual ou digite o hexadecimal. Use “Salvar aparência”. Esta ação preserva os dados e horários salvos na loja.
- Banners: nos planos com personalização, envie até cinco imagens horizontais de até 2 MB, ordene e salve a aparência. Confira a rotação automática, transição suave e bolinhas clicáveis no topo. Nome e horários aparecem sobre o degradê da cor dos cards; sem banners novos, a capa anterior continua disponível.

- Fotos: ao editar, mude a ordem; a primeira é a capa. Salve e confira na vitrine. Uma foto removida sai do cadastro compartilhado de todas as lojas.
- Variações: torne uma combinação indisponível na loja selecionada e confira a vitrine.
- Adicionais: marque uma opção como indisponível ou retire um grupo do produto. Retirar o vínculo não apaga o grupo nem históricos de pedidos.
- Faixas de preço: adicione e depois remova uma faixa; salve a cada mudança e confira o cálculo no carrinho.
- Busca: procure por SKU no painel e por referência ou cliente nos pedidos. Os filtros de pedidos se aplicam às últimas 100 solicitações carregadas.
- Desativação: use somente uma conta de teste. O acesso da empresa e da equipe será bloqueado; os dados serão preservados. A recuperação exige um administrador, não acontece pelo login comum.

## Reiniciar o ambiente

Na pasta do projeto, execute `npm run build` e depois `npm run preview`. Caso a porta 8088 esteja ocupada, encerre somente a execução anterior deste projeto. As chaves permanecem no `.env` local e não devem ser enviadas por mensagem ou incluídas no GitHub.

## Antes de vender

Esta versão é destinada à validação. A lista atual de pendências está em `docs/STATUS.md`, incluindo email, permissões específicas, administração, publicação, backup e revisão legal. Mercado Pago permanece fora desta rodada por decisão do proprietário.


## Equipe e lojas

- Proprietário consulta os emails reais da equipe; quando indisponível, a interface informa isso e mantém a ação de inativar.
- Inativação de funcionário preserva conta, histórico, lojas e permissões; bloqueia o acesso à empresa inclusive com sessão existente. Reativação respeita o limite de usuários ativos. Não bloqueia eventuais acessos a outras empresas.
- Lojas abrem em listagem, com nova loja, edição, vitrine e ativação/desativação com confirmação. Desativar oculta a vitrine sem excluir dados.
- Depende de aplicar a migração 202612100017_team_access.sql no Supabase existente.
- Verificação local: 27 testes passaram, incluindo isolamento e reativação da equipe.


## Pedidos dentro do restaurante

1. Em Lojas → Editar loja, selecionar Alimentação e Com carrinho. Salvar.
2. Conferir ícone e contador no canto superior direito durante a rolagem. Adicionar o mesmo item com as mesmas opções duas vezes e verificar quantidade somada.
3. Carrinho deve pedir nome, CPF válido e mesa (1–9999), além de observação opcional. Não deve oferecer entrega, retirada, endereço ou pagamento.
4. Enviar dois pedidos com mesmo CPF e mesa: painel soma em Comandas abertas, mantendo pedidos separados. Outra mesa fica separada. Concluir/cancelar remove o pedido da soma.
5. Trocar para Sem carrinho: consultar detalhes continua possível, mas botão de carrinho e envio desaparecem. O servidor também deve rejeitar novas solicitações.
6. Comércio mantém entrega/retirada e campos próprios.
7. CPF completo não deve aparecer em URL, analytics, cardápio público ou mensagem de WhatsApp.


## Nome da empresa e demonstrações

Em Minha conta → Dados da empresa, o proprietário pode editar Nome da empresa (1–120 caracteres). Salvar deve atualizar o cabeçalho e preservar os nomes das lojas. Texto vazio deve gerar erro sem apagar o valor salvo. Funcionários não devem receber essa opção nem conseguir alterar pela API. A página inicial deve mostrar uma demonstração de cardápio e uma de catálogo, sem duplicar a versão de consulta e sem o rótulo BETA na marca.

Validação de 11/12/2026: tipos e compilação passaram; interface conferida em 390 e 1440 px com dados simulados; API validada no Supabase com contas temporárias, verificando proprietário, visitante, outra conta, funcionário, nomes inválidos e preservação de plano e lojas. Registros temporários removidos. Esta atualização utiliza a estrutura existente, sem nova migração SQL.


## Homologação de assinaturas

Seguir [MERCADO-PAGO.md](MERCADO-PAGO.md), sempre em ambiente de teste isolado. Manter produção desativada.

1. Abrir a contratação Pro e Business sem sessão: criar conta e empresa antes do pagamento. Conferir que a seleção na URL não libera recursos.
2. Com flags falsas, conferir aviso de cobrança desativada e botões de contratação bloqueados, em celular e computador. API billing deve retornar enabled=false e syncEnabled=false; webhook e reconciliação retornam 503.
3. No ambiente de teste, confirmar referência da empresa, preço, moeda e recebedor. Autorizar sem pagamento e conferir que continua Gratuito.
4. Aprovar pagamento, repetir a notificação e conferir uma única concessão de período. Testar rejeição e notificação adulterada.
5. Simular renovação, notificação perdida recuperada pela rotina e falhas temporárias da API. Verificar conclusão da varredura e tolerância de sete dias.
6. Cancelar, confirmar no provedor, preservar acesso pago e reduzir no vencimento. Repetir cancelamento e enviar evento antigo; não reabrir recorrência.
7. Conferir registros de revisão para estorno/contestação. Não habilitar mudanças entre planos pagos antes de validar a regra comercial separadamente.

Ainda não concluídos: homologação no Mercado Pago, repetição do teste Supabase e inspeção visual desta revisão. Não declarar estes itens aprovados apenas pelos testes simulados.
