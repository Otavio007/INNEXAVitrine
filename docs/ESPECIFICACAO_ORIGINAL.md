# Desenvolvimento completo — INNEXA Vitrine

Desenvolva uma plataforma SaaS chamada INNEXA Vitrine, destinada a pequenos comerciantes que desejam criar catálogos virtuais, cardápios digitais e vitrines online, recebendo pedidos diretamente pelo WhatsApp.

O sistema deverá atender diversos segmentos comerciais sem exigir conhecimentos técnicos dos usuários.

Desenvolva o projeto completo do zero.

## 1. Tecnologias obrigatórias

- React Native com Expo e TypeScript.
- Expo Router.
- Expo Web.
- Supabase Auth.
- Supabase PostgreSQL.
- Supabase Storage.
- Supabase Edge Functions.
- Mercado Pago para assinaturas.
- Hospedagem na Vercel.
- Internacionalização em português, inglês e espanhol.

Priorizar a versão web responsiva e manter compatibilidade futura com aplicativos móveis.

## 2. Identidade visual

Criar um layout moderno, comercial e minimalista.

- Painel administrativo com navegação lateral.
- Dashboard intuitivo.
- Componentes reutilizáveis.
- Modo claro e escuro.
- Interfaces responsivas.
- Tipografia moderna.
- Fotografias dos produtos em destaque.

A vitrine pública deverá possuir um layout principal único, com cores, logotipo, capa e informações personalizáveis.

## 3. Landing page comercial

Desenvolver:

- Apresentação da plataforma.
- Demonstrações para diferentes segmentos.
- Benefícios.
- Como funciona.
- Comparação de planos.
- Perguntas frequentes.
- Cadastro e login.
- Termos de uso e política de privacidade.
- Seletor de idioma.

## 4. Autenticação

Implementar:

- Cadastro por e-mail e senha.
- Confirmação de e-mail.
- Login.
- Recuperação de senha.
- Gerenciamento de perfil.
- Exclusão de conta.
- Vinculação à organização.
- Permissões administrativas.

## 5. Configuração inicial

Ao criar uma conta, apresentar um onboarding solicitando:

- Nome do estabelecimento.
- Segmento comercial.
- Número de WhatsApp.
- Logotipo.
- Cores da identidade visual.
- Endereço, quando aplicável.
- Moeda.
- Idioma.
- Horário de funcionamento.
- Slug da vitrine.

Permitir segmentos como:

- Restaurantes.
- Hamburguerias.
- Pizzarias.
- Confeitarias.
- Roupas.
- Calçados.
- Semijoias.
- Cosméticos.
- Brindes personalizados.
- Eletrônicos.
- Outros.

Adaptar a terminologia e os campos conforme o segmento.

## 6. Dashboard

Apresentar:

- Produtos cadastrados.
- Produtos disponíveis.
- Produtos sem estoque.
- Visualizações da vitrine.
- Solicitações iniciadas pelo WhatsApp.
- Produtos mais visualizados.
- Pedidos registrados.
- Plano contratado.
- Alertas de estoque.

Não apresentar cliques no WhatsApp como vendas efetivamente realizadas.

## 7. Categorias

Permitir:

- Cadastro de categorias.
- Imagens de categoria.
- Reordenação.
- Ativação e desativação.
- Associação de produtos.

## 8. Cadastro de produtos

Cada produto deverá possuir:

- Nome.
- Descrição.
- Código interno.
- Categoria.
- Fotografias.
- Preço.
- Preço promocional.
- Opção de preço sob consulta.
- Quantidade em estoque.
- Unidade de medida.
- Quantidade mínima.
- Prazo de produção, quando aplicável.
- Status disponível ou indisponível.
- Destaque na vitrine.

Permitir múltiplas fotografias e ordenação das imagens.

## 9. Variações de produtos

Implementar variações como:

- Tamanho.
- Cor.
- Modelo.
- Material.
- Outros atributos personalizados.

Cada combinação deverá possuir:

- SKU.
- Preço específico, quando necessário.
- Estoque independente.
- Imagem opcional.
- Disponibilidade.

Exemplo: camiseta preta tamanho M possui estoque independente da camiseta preta tamanho G.

## 10. Adicionais e complementos

Para restaurantes e estabelecimentos de alimentação, permitir grupos de adicionais.

Exemplos:

- Escolha do molho.
- Adicional de bacon.
- Escolha da borda da pizza.
- Escolha de acompanhamentos.
- Retirada de ingredientes.

Cada grupo deverá permitir:

- Seleção obrigatória ou opcional.
- Quantidade mínima e máxima.
- Seleção única ou múltipla.
- Valor adicional.
- Disponibilidade.

Calcular corretamente o preço final do produto selecionado.

## 11. Preços por quantidade

Permitir preços diferenciados com base na quantidade adquirida.

Exemplo:

- 1 a 9 unidades: R$ 20.
- 10 a 49 unidades: R$ 17.
- 50 unidades ou mais: R$ 15.

Essa funcionalidade deverá ser especialmente útil para atacadistas, gráficas e fornecedores de brindes.

## 12. Gestão de estoque

Implementar:

- Estoque por produto simples.
- Estoque por combinação de variações.
- Entradas e saídas manuais.
- Histórico de movimentações.
- Alertas de estoque baixo.
- Bloqueio ou indicação de produtos indisponíveis.

Como os pedidos serão finalizados pelo WhatsApp, não baixar estoque apenas pelo envio da mensagem.

O lojista deverá registrar e confirmar o pedido antes de efetuar a baixa.

Realizar movimentações de estoque de forma transacional para evitar inconsistências.

## 13. Vitrine pública

Cada estabelecimento deverá possuir uma URL exclusiva.

A vitrine deverá apresentar:

- Logotipo.
- Banner de capa.
- Nome da empresa.
- Informações comerciais.
- Categorias com navegação horizontal.
- Busca de produtos.
- Filtros.
- Produtos destacados.
- Listagem de produtos.
- Produtos promocionais.
- Detalhes do produto.
- Variações.
- Adicionais.
- Carrinho.
- Botão de WhatsApp.
- Informações de funcionamento.

O comprador não deverá precisar de cadastro.

## 14. Carrinho e solicitação de pedido

Permitir adicionar produtos ao carrinho, editar quantidades e remover itens.

Solicitar, quando aplicável:

- Nome do comprador.
- Observações.
- Endereço de entrega.
- Retirada ou entrega.
- Forma de pagamento desejada.

Ao finalizar, gerar uma mensagem organizada para o WhatsApp contendo:

- Número de referência.
- Produtos.
- Variações.
- Adicionais.
- Quantidades.
- Valores.
- Subtotal.
- Taxa de entrega, se configurada.
- Total estimado.
- Observações do comprador.

Utilizar link oficial wa.me com mensagem codificada corretamente.

Não implementar pagamento dos pedidos dentro da plataforma.

O Mercado Pago será utilizado exclusivamente para a cobrança da assinatura SaaS.

## 15. Gestão de pedidos

Permitir que o comerciante registre e gerencie pedidos com status:

- Solicitação recebida.
- Confirmado.
- Em preparação.
- Pronto.
- Concluído.
- Cancelado.

Deixar claro quais pedidos foram apenas iniciados na vitrine e quais foram confirmados pelo lojista.

## 16. Personalização

Permitir configurar:

- Logotipo.
- Banner.
- Cor principal.
- Cor secundária.
- Informações de contato.
- Instagram.
- Horário de funcionamento.
- Mensagem padrão de WhatsApp.
- Visibilidade de preços.
- Visibilidade do estoque.
- Opções de entrega e retirada.

Gerar QR Code da vitrine para impressão e compartilhamento.

Não incluir importação de produtos por planilhas.

## 17. Planos comerciais

### Gratuito

- Até 15 produtos.
- Vitrine pública.
- Pedidos pelo WhatsApp.
- QR Code.
- Marca INNEXA.

### Pro — R$ 29,90/mês

- Até 200 produtos.
- Variações e adicionais.
- Controle de estoque.
- Personalização completa.
- Estatísticas.
- Remoção da marca INNEXA.

### Business — R$ 49,90/mês

- Até 1.000 produtos.
- Preços por quantidade.
- Relatórios avançados.
- Maior capacidade de armazenamento.
- Demais recursos do plano Pro.

Preços, limites e funcionalidades deverão ser editáveis no painel administrativo geral.

Integrar Mercado Pago com assinaturas recorrentes, ambiente sandbox, webhooks autenticados, renovação e cancelamento.

## 18. Painel administrativo geral

Implementar:

- Gestão de estabelecimentos.
- Gestão de usuários.
- Gestão de produtos e limites de utilização.
- Gestão de planos.
- Gestão de assinaturas.
- Gestão de pagamentos.
- Receita recorrente.
- Usuários ativos.
- Bloqueio de estabelecimentos.
- Configurações globais.
- Logs administrativos.

## 19. Banco de dados

Criar migrations SQL para, no mínimo:

- profiles
- organizations
- organization_members
- stores
- store_settings
- categories
- products
- product_images
- product_attributes
- attribute_values
- product_variants
- product_quantity_prices
- addon_groups
- addon_options
- product_addon_groups
- stock_movements
- orders
- order_items
- order_item_addons
- plans
- plan_features
- subscriptions
- payments
- analytics_events
- audit_logs

Implementar isolamento multi-tenant, RLS, índices, foreign keys e constraints.

## 20. Internacionalização

Disponibilizar a interface em português, inglês e espanhol.

Permitir formatação de moedas e números conforme a configuração do estabelecimento.

## 21. Segurança e desempenho

- Imagens comprimidas.
- Carregamento otimizado.
- Paginação.
- Validação de inputs.
- Controle de acesso por plano.
- RLS em todas as tabelas pertinentes.
- Políticas de Storage.
- Webhooks idempotentes.
- Proteção contra abuso de requisições.
- SEO das vitrines públicas, quando autorizado.
- URLs amigáveis.
- Testes de cálculo de preços e estoque.

## 22. Entrega

Entregar:

- Código-fonte completo.
- Banco de dados funcional.
- Migrations SQL.
- Dados demonstrativos.
- Telas de administração e páginas públicas.
- Arquivo .env.example.
- README.
- Instruções de deploy na Vercel.
- Configuração do Supabase.
- Configuração do Mercado Pago sandbox.
- Testes dos fluxos essenciais.

O resultado deverá ser uma plataforma SaaS funcional, não apenas uma demonstração visual.

Priorizar a publicação da vitrine, cadastro de produtos e recebimento de solicitações pelo WhatsApp como primeiro MVP.