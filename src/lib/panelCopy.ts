import { useLocale } from "./i18n";

// Portuguese source text maps to English and Spanish labels.
const translations: Record<string, readonly [string, string]> = {
  "Avaliações do Google": ["Google reviews", "Reseñas de Google"],

  "Link do perfil no Google Maps": [
    "Google Maps profile link",
    "Enlace del perfil en Google Maps",
  ],
  "Link para escrever uma avaliação": [
    "Link to write a review",
    "Enlace para escribir una reseña",
  ],
  "Mostrar “Ver avaliações”": ["Show “View reviews”", "Mostrar «Ver reseñas»"],
  "Mostrar “Avaliar no Google”": [
    "Show “Review on Google”",
    "Mostrar «Valorar en Google»",
  ],
  "Convidar a avaliar após o pedido": [
    "Invite customers to review after ordering",
    "Invitar a valorar después del pedido",
  ],
  "Copie o link de compartilhamento do Google Maps e o link para pedir avaliações do Perfil da Empresa. Preencha apenas os links que for usar.":
    [
      "Copy the share link from Google Maps and the review link from your Business Profile. Only fill in the links you need.",
      "Copia el enlace para compartir de Google Maps y el enlace para solicitar reseñas del Perfil de Empresa. Rellena solo los que necesites.",
    ],
  "Confira os links do Google e preencha os necessários para as opções marcadas.":
    [
      "Check your Google links and provide the ones required for the selected options.",
      "Revisa los enlaces de Google y completa los necesarios para las opciones marcadas.",
    ],

  "O convite aparece na confirmação do pedido quando o carrinho está habilitado.":
    [
      "The invitation appears on the order confirmation when the cart is enabled.",
      "La invitación aparece en la confirmación del pedido cuando el carrito está habilitado.",
    ],
  Clientes: ["Customers", "Clientes"],
  "Exigir telefone no pedido": ["Require phone number", "Exigir teléfono"],
  "Visualizar clientes": ["View customers", "Ver clientes"],
  "Editar clientes": ["Edit customers", "Editar clientes"],
  "Chamar no WhatsApp": ["Chat on WhatsApp", "Contactar por WhatsApp"],
  "Peça ao proprietário para alterar o plano.": [
    "Ask the owner to change the plan.",
    "Pide al propietario que cambie el plan.",
  ],
  "Mudar plano": ["Change plan", "Cambiar plan"],
  cadastro: ["product details", "registro"],
  fotos: ["photos", "fotos"],
  "Controle de estoque": ["Stock control", "Control de existencias"],
  Pendente: ["Pending", "Pendiente"],
  Confirmado: ["Confirmed", "Confirmado"],
  "Em preparação": ["Preparing", "En preparación"],
  Pronto: ["Ready", "Listo"],
  Concluído: ["Completed", "Completado"],
  Cancelado: ["Cancelled", "Cancelado"],
  Inventário: ["Inventory", "Inventario"],
  Categorias: ["Categories", "Categorías"],
  "Admin INNEXA": ["INNEXA admin", "Administración INNEXA"],
  "Sua loja foi criada. A contratação está temporariamente indisponível; tente novamente em Planos.":
    [
      "Store created. Subscriptions are temporarily unavailable. Try again under Plans.",
      "Tienda creada. Las suscripciones no están disponibles temporalmente. Inténtalo en Planes.",
    ],
  "Salvo.": ["Saved.", "Guardado."],
  "A loja foi criada, mas o endereço não foi salvo:": [
    "Store created, but the address could not be saved:",
    "Tienda creada, pero no se guardó la dirección:",
  ],
  "Sua loja foi criada. Cadastre os produtos e publique quando estiver pronta.":
    [
      "Store created. Add products and publish when ready.",
      "Tienda creada. Añade productos y publica cuando quieras.",
    ],
  "Ative entrega ou retirada.": [
    "Enable delivery or collection.",
    "Activa entrega o recogida.",
  ],
  "Use uma cor no formato #2563EB.": [
    "Use a colour like #2563EB.",
    "Usa un color como #2563EB.",
  ],
  "Renovação cancelada. O acesso permanece até o fim do período pago.": [
    "Renewal cancelled. Access continues until the paid period ends.",
    "Renovación cancelada. El acceso continúa hasta el fin del período pagado.",
  ],
  "Situação consultada no Mercado Pago. O plano depende de pagamento confirmado.":
    [
      "Mercado Pago status checked. Your plan requires a confirmed payment.",
      "Estado consultado en Mercado Pago. El plan requiere un pago confirmado.",
    ],
  "Solicitação processada. O plano será atualizado conforme o pagamento e o período contratado.":
    [
      "Request processed. Your plan will update according to payment and your subscription period.",
      "Solicitud procesada. El plan se actualizará según el pago y el período contratado.",
    ],
  "Conferência em andamento. Atualize novamente para consultar as próximas cobranças.":
    [
      "Check in progress. Refresh to see upcoming charges.",
      "Verificación en curso. Actualiza para ver los próximos cobros.",
    ],
  "Nome da loja": ["Store name", "Nombre de la tienda"],
  "URL da vitrine (nome que vai aparecer no link)": [
    "Store URL (name in the link)",
    "URL de la tienda (nombre en el enlace)",
  ],
  "WhatsApp com país e DDD": [
    "WhatsApp with country and area codes",
    "WhatsApp con código de país y área",
  ],
  "Modelo da vitrine": ["Storefront layout", "Diseño de la tienda"],
  Comércio: ["Retail", "Comercio"],
  Alimentação: ["Food service", "Restaurante"],
  "Comércio: catálogo em grade. Alimentação: cardápio em lista, organizado por categorias. Os dois mantêm as cores escolhidas para a sua vitrine.":
    [
      "Retail displays a product grid. Food service displays a menu by category. Both use your chosen colours.",
      "Comercio muestra una cuadrícula de productos. Restaurante muestra un menú por categorías. Ambos usan tus colores.",
    ],
  "Continuando para o pagamento...": [
    "Proceeding to payment...",
    "Continuando al pago...",
  ],
  "Seu plano será liberado após a confirmação do pagamento.": [
    "Your plan will be activated once payment is confirmed.",
    "Tu plan se activará al confirmar el pago.",
  ],
  "Painel INNEXA Vitrine": ["INNEXA Vitrine dashboard", "Panel INNEXA Vitrine"],
  "Configure as variáveis do Supabase e execute as migrações para habilitar o painel. Nenhum dado fictício é apresentado como dado da sua empresa.":
    [
      "Configure Supabase and run the migrations to enable the dashboard. Sample data is never shown as your business data.",
      "Configura Supabase y ejecuta las migraciones para activar el panel. Los datos de ejemplo no se muestran como datos de tu empresa.",
    ],
  "PRIMEIROS PASSOS": ["GETTING STARTED", "PRIMEROS PASOS"],
  "Vamos criar sua primeira loja.": [
    "Create your first store.",
    "Crea tu primera tienda.",
  ],
  Plano: ["Plan", "Plan"],
  "selecionado. Após criar a loja, você continuará para o pagamento no Mercado Pago.":
    [
      "selected. After creating your store, continue to Mercado Pago to pay.",
      "seleccionado. Tras crear la tienda, continúa a Mercado Pago para pagar.",
    ],
  "Criando loja...": ["Creating store...", "Creando tienda..."],
  "Criar loja e ir para pagamento": [
    "Create store and pay",
    "Crear tienda e ir al pago",
  ],
  "Criar loja gratuita": ["Create free store", "Crear tienda gratis"],
  "Disponíveis nesta loja": [
    "Available in this store",
    "Disponibles en esta tienda",
  ],
  "◐ Tema": ["◐ Theme", "◐ Tema"],
  "Solicitações recentes": ["Recent requests", "Solicitudes recientes"],
  "Suas solicitações aparecerão aqui.": [
    "Your requests will appear here.",
    "Aquí aparecerán tus solicitudes.",
  ],
  "Personalizar loja": ["Customise store", "Personalizar tienda"],
  "produtos por assinatura": [
    "products per subscription",
    "productos por suscripción",
  ],
  "Buscar por nome, SKU ou categoria": [
    "Search by name, SKU or category",
    "Buscar por nombre, SKU o categoría",
  ],
  Produto: ["Product", "Producto"],
  Preço: ["Price", "Precio"],
  Editar: ["Edit", "Editar"],
  "Sem controle": ["Untracked", "Sin control"],
  variação: ["variant", "variante"],
  variações: ["variants", "variantes"],
  "Saldo:": ["Stock:", "Existencias:"],
  Publicado: ["Published", "Publicado"],
  Oculto: ["Hidden", "Oculto"],
  "Não vinculado": ["Not linked", "Sin vincular"],
  "Sob consulta": ["On request", "Consultar"],
  "Comandas abertas": ["Open tabs", "Cuentas abiertas"],
  "Total dos pedidos abertos do mesmo CPF e mesa. Pedidos concluídos e cancelados não entram nesta soma; cada pedido mantém seu histórico e confirmação individual.":
    [
      "Open orders grouped by CPF and table. Completed and cancelled orders are excluded. Each order keeps its own history and confirmation.",
      "Pedidos abiertos agrupados por CPF y mesa. Se excluyen los completados y cancelados. Cada pedido tiene su historial y confirmación.",
    ],
  Mesa: ["Table", "Mesa"],
  "+ sob consulta": ["+ on request", "+ consultar"],
  "Nenhuma comanda aberta.": ["No open tabs.", "No hay cuentas abiertas."],
  "Últimas 100 solicitações desta loja. Clique para ver detalhes e atualizar.":
    [
      "Latest 100 requests for this store. Select one to view or update it.",
      "Últimas 100 solicitudes de esta tienda. Selecciona una para verla o actualizarla.",
    ],
  "Buscar por referência, cliente ou mesa": [
    "Search by reference, customer or table",
    "Buscar por referencia, cliente o mesa",
  ],
  Todos: ["All", "Todos"],
  "· Mesa": ["· Table", "· Mesa"],
  "Nenhuma solicitação.": ["No requests.", "Sin solicitudes."],
  Cardápio: ["Menu", "Menú"],
  Catálogo: ["Catalogue", "Catálogo"],
  Bloqueada: ["Blocked", "Bloqueada"],
  Ativa: ["Active", "Activa"],
  "Desativada / oculta": ["Inactive / hidden", "Inactiva / oculta"],
  "Editar loja": ["Edit store", "Editar tienda"],
  "Ver vitrine ↗": ["View store ↗", "Ver tienda ↗"],
  "Desativar loja": ["Deactivate store", "Desactivar tienda"],
  "Ativar loja": ["Activate store", "Activar tienda"],
  "A vitrine ficará indisponível ao público. Produtos, pedidos e configurações serão preservados.":
    [
      "Your store will be hidden. Products, orders and settings will be kept.",
      "Se ocultará la tienda. Se conservarán los productos, pedidos y ajustes.",
    ],
  "A vitrine voltará a ficar disponível ao público, respeitando os limites do plano.":
    [
      "Your store will be public again, subject to your plan limits.",
      "Tu tienda volverá a ser pública según los límites del plan.",
    ],
  "Loja desativada. Dados preservados.": [
    "Store deactivated. Data retained.",
    "Tienda desactivada. Datos conservados.",
  ],
  "Loja ativada.": ["Store activated.", "Tienda activada."],
  Confirmar: ["Confirm", "Confirmar"],
  desativação: ["deactivation", "desactivación"],
  ativação: ["activation", "activación"],
  Cancelar: ["Cancel", "Cancelar"],
  "Nenhuma loja cadastrada.": ["No stores yet.", "Aún no hay tiendas."],
  "← Voltar para lojas": ["← Back to stores", "← Volver a tiendas"],
  "Configurar loja": ["Store settings", "Configurar tienda"],
  Descrição: ["Description", "Descripción"],
  "Instagram (URL)": ["Instagram URL", "URL de Instagram"],
  "Moeda da vitrine": ["Store currency", "Moneda de la tienda"],
  "Idioma da vitrine": ["Store language", "Idioma de la tienda"],
  "Introdução da mensagem de WhatsApp (opcional)": [
    "WhatsApp message introduction (optional)",
    "Inicio del mensaje de WhatsApp (opcional)",
  ],
  Retirada: ["Collection", "Recogida"],
  "Mostrar Preços": ["Show prices", "Mostrar precios"],
  "Loja Ativa": ["Active store", "Tienda activa"],
  "Habilitar entrega": ["Enable delivery", "Activar entrega"],
  "Mostrar saldo": ["Show stock", "Mostrar existencias"],
  "Pedidos pela vitrine": ["Store orders", "Pedidos en la tienda"],
  "Com carrinho": ["With basket", "Con carrito"],
  "Sem carrinho": ["Without basket", "Sin carrito"],
  "Pedidos na mesa: nome, CPF e número da mesa obrigatórios; observação opcional. Sem retirada ou entrega.":
    [
      "Table orders require a name, CPF and table number. Notes are optional. No collection or delivery.",
      "Los pedidos en mesa requieren nombre, CPF y número de mesa. Notas opcionales. Sin recogida ni entrega.",
    ],
  "O cliente pode adicionar produtos e enviar uma solicitação.": [
    "Customers can add products and submit a request.",
    "El cliente puede añadir productos y enviar una solicitud.",
  ],
  "Somente consulta: produtos e informações visíveis, sem adicionar ao carrinho ou enviar pedidos.":
    [
      "View only. Customers can browse products without a basket or order submission.",
      "Solo consulta. Se muestran productos sin carrito ni envío de pedidos.",
    ],
  "Taxa de entrega (": ["Delivery fee (", "Tarifa de entrega ("],
  "Compartilhe sua vitrine": ["Share your store", "Comparte tu tienda"],
  "Confira o endereço final de produção antes de imprimir o QR code.": [
    "Check the live address before printing the QR code.",
    "Comprueba la dirección final antes de imprimir el código QR.",
  ],
  "Acesso individual da equipe": [
    "Individual team access",
    "Acceso individual del equipo",
  ],
  "Convide pelo email. Escolha as lojas e as funções. A permissão de catálogo altera informações compartilhadas entre lojas.":
    [
      "Invite by email. Select stores and permissions. Catalogue access allows editing shared details across stores.",
      "Invita por correo. Elige tiendas y permisos. El acceso al catálogo permite editar datos compartidos entre tiendas.",
    ],
  "Email do funcionário": ["Staff email", "Correo del empleado"],
  "Cadastro compartilhado": ["Shared catalogue", "Catálogo compartido"],
  "Preço e publicação": ["Pricing and publication", "Precio y publicación"],
  Pedidos: ["Orders", "Pedidos"],
  Estoque: ["Stock", "Existencias"],
  Configurações: ["Settings", "Configuración"],
  Relatórios: ["Reports", "Informes"],
  "Convite enviado. Acesso concedido conforme as funções selecionadas.": [
    "Invitation sent. Access granted based on selected permissions.",
    "Invitación enviada. Acceso según los permisos seleccionados.",
  ],
  "Convidar funcionário": ["Invite staff member", "Invitar empleado"],
  "Seu acesso": ["Your access", "Tu acceso"],
  "Email não disponível": ["Email unavailable", "Correo no disponible"],
  Inativo: ["Inactive", "Inactivo"],
  Ativo: ["Active", "Activo"],
  Proprietário: ["Owner", "Propietario"],
  "Reativar acesso": ["Restore access", "Reactivar acceso"],
  "Inativar acesso": ["Disable access", "Desactivar acceso"],
  "Restaurar o acesso com as lojas e permissões anteriores?": [
    "Restore previous stores and permissions?",
    "¿Restaurar las tiendas y permisos anteriores?",
  ],
  "Bloquear o acesso desta pessoa à empresa? A conta e o histórico serão preservados.":
    [
      "Block access to this business? The account and history will be kept.",
      "¿Bloquear el acceso a esta empresa? Se conservarán la cuenta y el historial.",
    ],
  "Acesso reativado.": ["Access restored.", "Acceso reactivado."],
  "Acesso inativado.": ["Access disabled.", "Acceso desactivado."],
  reativação: ["reactivation", "reactivación"],
  inativação: ["deactivation", "desactivación"],
  "Confirmar assinatura": ["Confirm subscription", "Confirmar suscripción"],
  "Você pode cancelar a renovação no painel. O acesso ao período já pago permanece até o vencimento. Mudanças de plano seguem as condições dos termos.":
    [
      "You can cancel renewal in the dashboard. Access continues until the paid period ends. Plan changes follow the terms of use.",
      "Puedes cancelar la renovación en el panel. Conservas el acceso hasta el fin del período pagado. Los cambios de plan se rigen por los términos de uso.",
    ],
  "Continuar com a assinatura": [
    "Continue with subscription",
    "Continuar con la suscripción",
  ],
  Voltar: ["Back", "Volver"],
  "Cobrança desativada durante os testes. Nenhum pagamento será iniciado por esta tela. Você pode testar os recursos disponíveis no plano atual.":
    [
      "Billing is disabled during testing. This screen will not initiate payments. You can try the features of your current plan.",
      "Cobros desactivados durante las pruebas. Esta pantalla no iniciará pagos. Puedes probar las funciones de tu plan actual.",
    ],
  "Armazenamento:": ["Storage:", "Almacenamiento:"],
  "Status:": ["Status:", "Estado:"],
  "Aguardando pagamento": ["Awaiting payment", "Esperando pago"],
  "Pagamento em atraso": ["Payment overdue", "Pago atrasado"],
  "Renovação encerrada": ["Renewal ended", "Renovación finalizada"],
  Encerrada: ["Ended", "Finalizada"],
  "Período pago até:": ["Paid until:", "Pagado hasta:"],
  "Pagamento pendente": ["Payment pending", "Pago pendiente"],
  "Cancelamento agendado para o fim do período pago.": [
    "Cancellation scheduled for the end of the paid period.",
    "Cancelación programada al finalizar el período pagado.",
  ],
  "Atualizar situação da assinatura": [
    "Refresh subscription status",
    "Actualizar estado de la suscripción",
  ],
  "A redução preserva seus cadastros e limita a publicação. Falhas de renovação têm sete dias para regularização.":
    [
      "Downgrading keeps your records and limits publication. You have seven days to resolve a failed renewal.",
      "Al bajar de plan conservas los datos y se limita la publicación. Tienes siete días para regularizar una renovación fallida.",
    ],
  "lojas ·": ["stores ·", "tiendas ·"],
  "usuários ·": ["users ·", "usuarios ·"],
  "Escolher plano": ["Choose plan", "Elegir plan"],
  "Reduzir na renovação": ["Downgrade at renewal", "Bajar de plan al renovar"],
  "Cancelar renovação ao fim do período pago": [
    "Cancel renewal at the end of the paid period",
    "Cancelar renovación al finalizar el período pagado",
  ],
  "A desativação encerra seu acesso e interrompe as próximas renovações. Se você for proprietário, a empresa ficará indisponível para os clientes e para a equipe. Lojas, produtos, pedidos e histórico poderão ser recuperados por 90 dias pelo administrador. Depois, dados dispensáveis serão removidos; registros com obrigação de conservação terão tratamento separado.":
    [
      "Deactivation ends your access and stops renewals. If you are the owner, your business becomes unavailable to customers and staff. An administrator can recover stores, products, orders and history for 90 days. Unnecessary data will then be removed. Records subject to retention obligations are handled separately.",
      "La desactivación termina tu acceso y detiene las renovaciones. Si eres propietario, tu empresa quedará inaccesible para clientes y equipo. Un administrador puede recuperar tiendas, productos, pedidos e historial durante 90 días. Después se eliminarán los datos innecesarios. Los registros de conservación obligatoria se tratarán aparte.",
    ],
  "Digite DESATIVAR para confirmar": [
    "Type DESATIVAR to confirm",
    "Escribe DESATIVAR para confirmar",
  ],
  "Desativar minha conta": ["Deactivate my account", "Desactivar mi cuenta"],
  "Administração INNEXA": ["INNEXA administration", "Administración INNEXA"],
  "Atualizar indicadores gerais": [
    "Refresh overall metrics",
    "Actualizar indicadores generales",
  ],
  "Conta reativada. A recorrência cancelada não foi reiniciada.": [
    "Account restored. Cancelled renewals were not restarted.",
    "Cuenta reactivada. No se reiniciaron las renovaciones canceladas.",
  ],
  "Reativar conta e empresa": [
    "Reactivate account and business",
    "Reactivar cuenta y empresa",
  ],
  Desbloquear: ["Unblock", "Desbloquear"],
  Bloquear: ["Block", "Bloquear"],
  Fechar: ["Close", "Cerrar"],
  "✓ Devolver ao cancelar": [
    "✓ Restock on cancellation",
    "✓ Reponer al cancelar",
  ],
  "Não devolver ao cancelar": [
    "Do not restock on cancellation",
    "No reponer al cancelar",
  ],
  "Total estimado:": ["Estimated total:", "Total estimado:"],
  "Fase do pedido": ["Order stage", "Etapa del pedido"],
  "Salvar fase": ["Save stage", "Guardar etapa"],
  "Pedido encerrado. As fases estão disponíveis para consulta.": [
    "Order closed. You can review its stages.",
    "Pedido cerrado. Puedes consultar sus etapas.",
  ],
  "A partir de": ["From", "Desde"],
  ", você pode avançar para": [", you can move to", ", puedes avanzar a"],
  "ou cancelar o pedido.": ["or cancel the order.", "o cancelar el pedido."],
  "Ao cancelar, apenas os itens marcados serão devolvidos ao estoque.": [
    "Only selected items will be restocked on cancellation.",
    "Al cancelar, solo se repondrán los artículos marcados.",
  ],
  "Editar itens e quantidades": [
    "Edit items and quantities",
    "Editar artículos y cantidades",
  ],
  "Confirmação de pedido": ["Order confirmation", "Confirmación del pedido"],
  "Edição de pedido": ["Order edit", "Edición del pedido"],
  "Devolução no cancelamento": [
    "Restocked on cancellation",
    "Reposición al cancelar",
  ],
  "Ajuste de variação no cadastro": [
    "Variant adjustment",
    "Ajuste de variante",
  ],
  "Variação não vinculada nesta loja": [
    "Variant not linked to this store",
    "Variante sin vincular a esta tienda",
  ],
  "un. · Esgotado": ["units · Out of stock", "ud. · Agotado"],
  "un. · Estoque baixo": ["units · Low stock", "ud. · Existencias bajas"],
  "Quantidade (+ entrada / − saída)": [
    "Quantity (+ in / − out)",
    "Cantidad (+ entrada / − salida)",
  ],
  Motivo: ["Reason", "Motivo"],
  "Salvando…": ["Saving…", "Guardando…"],
  "Salvar ajuste": ["Save adjustment", "Guardar ajuste"],
  "Só ajustes manuais": ["Manual adjustments only", "Solo ajustes manuales"],
  "Fechar histórico": ["Close history", "Cerrar historial"],
  "un. ·": ["units ·", "ud. ·"],
  "Responsável indisponível": [
    "Staff member unavailable",
    "Responsable no disponible",
  ],
  "· Pedido": ["· Order", "· Pedido"],
  "Saldo de": ["Stock from", "Saldo de"],
  "Registro sem saldos anterior e posterior.": [
    "No before or after balances recorded.",
    "Registro sin saldos anteriores ni posteriores.",
  ],
  "Carregando histórico…": ["Loading history…", "Cargando historial…"],
  "Nenhum movimento encontrado.": [
    "No movements found.",
    "No se encontraron movimientos.",
  ],
  "Ver mais": ["Show more", "Ver más"],
  "Tentar novamente": ["Try again", "Reintentar"],
  "Mais vendidos": ["Best sellers", "Más vendidos"],
  "Até 20 produtos por unidades vendidas, pela data de confirmação.": [
    "Up to 20 products by units sold, based on confirmation date.",
    "Hasta 20 productos por unidades vendidas, según la fecha de confirmación.",
  ],
  "Carregando vendas…": ["Loading sales…", "Cargando ventas…"],
  "Nenhuma venda no período.": [
    "No sales in this period.",
    "Sin ventas en este período.",
  ],
  "Informe uma quantidade inteira válida para cada saldo alterado.": [
    "Enter a valid whole number for each changed balance.",
    "Introduce un número entero válido para cada saldo modificado.",
  ],
  "Informe o saldo final de cada item. O motivo será registrado no histórico de todos os ajustes.":
    [
      "Enter the final stock for each item. The reason will be recorded for all adjustments.",
      "Indica el saldo final de cada artículo. El motivo se registrará en todos los ajustes.",
    ],
  "Buscar item ou variação": [
    "Search for an item or variant",
    "Buscar artículo o variante",
  ],
  "Produto / variação": ["Product / variant", "Producto / variante"],
  Atual: ["Current", "Actual"],
  "Novo saldo": ["New stock", "Nuevo saldo"],
  "Novo saldo de": ["New stock for", "Nuevo saldo de"],
  "Nenhum item de estoque encontrado.": [
    "No stock items found.",
    "No se encontraron artículos.",
  ],
  "Motivo dos ajustes": ["Reason for adjustments", "Motivo de los ajustes"],
  "Salvar saldos (": ["Save balances (", "Guardar saldos ("],
  "Cancelar edição": ["Cancel editing", "Cancelar edición"],
  Recolher: ["Collapse", "Contraer"],
  Expandir: ["Expand", "Expandir"],
  "em alerta": ["with alerts", "en alerta"],
  "Ajustar estoque de": ["Adjust stock for", "Ajustar existencias de"],
  "Histórico de": ["History for", "Historial de"],
  "Ajuste registrado.": ["Adjustment saved.", "Ajuste guardado."],
  "Carregando inventário…": ["Loading inventory…", "Cargando inventario…"],
  "Você não tem permissão para consultar o inventário desta loja.": [
    "You do not have permission to view inventory for this store.",
    "No tienes permiso para consultar el inventario de esta tienda.",
  ],
  "Estoque da loja": ["Store stock", "Existencias de la tienda"],
  "Editar em lote": ["Bulk edit", "Editar en lote"],
  "Estoque baixo": ["Low stock", "Existencias bajas"],
  "Atualizando…": ["Refreshing…", "Actualizando…"],
  Atualizar: ["Refresh", "Actualizar"],
  "saldo(s) atualizado(s).": [
    "balance(s) updated.",
    "saldo(s) actualizado(s).",
  ],
  "Buscar produto, variação ou SKU": [
    "Search product, variant or SKU",
    "Buscar producto, variante o SKU",
  ],
  Saldo: ["Stock", "Saldo"],
  Ações: ["Actions", "Acciones"],
  "Nenhum produto encontrado.": [
    "No products found.",
    "No se encontraron productos.",
  ],
  "Acessos à vitrine": ["Store visits", "Visitas a la tienda"],
  "Total de solicitações": ["Total requests", "Total de solicitudes"],
  "Pedidos confirmados": ["Confirmed orders", "Pedidos confirmados"],
  "Atualizar indicadores": ["Refresh metrics", "Actualizar indicadores"],
  "Produtos mais visualizados": [
    "Most viewed products",
    "Productos más vistos",
  ],
  "As visualizações dos produtos aparecerão aqui.": [
    "Product views will appear here.",
    "Las visitas a productos aparecerán aquí.",
  ],
  "Alertas de estoque": ["Stock alerts", "Alertas de existencias"],
  "Nenhum alerta no momento.": ["No current alerts.", "No hay alertas."],
  "Desempenho dos pedidos": ["Order performance", "Rendimiento de pedidos"],
  "Valor registrado em pedidos concluídos com preço definido. Não comprova recebimento de pagamento.":
    [
      "Recorded value of completed orders with a set price. This does not confirm receipt of payment.",
      "Valor registrado en pedidos completados con precio definido. No acredita el cobro.",
    ],
  Pendentes: ["Pending", "Pendientes"],
  Confirmados: ["Confirmed", "Confirmados"],
  Prontos: ["Ready", "Listos"],
  Concluídos: ["Completed", "Completados"],
  Cancelados: ["Cancelled", "Cancelados"],
  "Preço inválido.": ["Invalid price.", "Precio no válido."],
  "Produto salvo. Escolha fotos menores que 2 MB.": [
    "Product saved. Choose photos smaller than 2 MB.",
    "Producto guardado. Elige fotos de menos de 2 MB.",
  ],
  "Produto salvo.": ["Product saved.", "Producto guardado."],
  "O cadastro foi salvo. A etapa de": ["Saved. The step", "Guardado. La etapa"],
  "não foi concluída:": ["was not completed:", "no se completó:"],
  "Editar produto": ["Edit product", "Editar producto"],
  "Novo produto": ["New product", "Nuevo producto"],
  "Nome, descrição, fotos e opções são compartilhados entre as lojas. Preços e estoque pertencem à loja selecionada.":
    [
      "Name, description, photos and options are shared across stores. Prices and stock belong to the selected store.",
      "Nombre, descripción, fotos y opciones se comparten entre tiendas. Precios y existencias corresponden a la tienda seleccionada.",
    ],
  Nome: ["Name", "Nombre"],
  Categoria: ["Category", "Categoría"],
  "Código interno (SKU)": ["Internal code (SKU)", "Código interno (SKU)"],
  Unidade: ["Unit", "Unidad"],
  "Quantidade mínima": ["Minimum quantity", "Cantidad mínima"],
  "Prazo de produção, se houver": [
    "Production time, if applicable",
    "Plazo de producción, si corresponde",
  ],
  "Preço (": ["Price (", "Precio ("],
  "Preço promocional (": ["Sale price (", "Precio promocional ("],
  ", opcional)": [", optional)", ", opcional)"],
  Disponível: ["Available", "Disponible"],
  Destaque: ["Featured", "Destacado"],
  Fotos: ["Photos", "Fotos"],
  "fotos cadastradas ·": ["saved photos ·", "fotos guardadas ·"],
  "Capa do produto": ["Cover photo", "Portada del producto"],
  Foto: ["Photo", "Foto"],
  "← Anterior": ["← Previous", "← Anterior"],
  "Próxima →": ["Next →", "Siguiente →"],
  "Remover de todas as lojas?": [
    "Remove from all stores?",
    "¿Eliminar de todas las tiendas?",
  ],
  "Confirmar remoção": ["Confirm removal", "Confirmar eliminación"],
  "Manter foto": ["Keep photo", "Conservar foto"],
  "Remover foto": ["Remove photo", "Eliminar foto"],
  "Remover seleção": ["Clear selection", "Quitar selección"],
  "Selecionar fotos": ["Select photos", "Seleccionar fotos"],
  "Estoque desta loja": ["Stock at this store", "Existencias de esta tienda"],
  "Bloquear sem saldo": ["Block when out of stock", "Bloquear al agotarse"],
  "Permitir saldo negativo": [
    "Allow negative stock",
    "Permitir saldo negativo",
  ],
  "Limite de estoque baixo para cada variação": [
    "Low stock threshold per variant",
    "Umbral de existencias bajas por variante",
  ],
  "Limite de estoque baixo": [
    "Low stock threshold",
    "Umbral de existencias bajas",
  ],
  "Saldo atual:": ["Current stock:", "Saldo actual:"],
  "Movimento (+ entrada / − saída)": [
    "Movement (+ in / − out)",
    "Movimiento (+ entrada / − salida)",
  ],
  Variações: ["Variants", "Variantes"],
  "Uma linha por combinação final, como “Preta / M”. Estoque e preços das combinações são independentes por loja.":
    [
      "One row per combination, e.g. “Black / M”. Each store has its own stock and prices for each combination.",
      "Una fila por combinación, por ejemplo “Negra / M”. Cada tienda tiene existencias y precios independientes por combinación.",
    ],
  Combinação: ["Combination", "Combinación"],
  "Preço específico (": ["Custom price (", "Precio específico ("],
  "Ainda sem saldo nesta loja": [
    "No stock set at this store yet",
    "Aún sin saldo en esta tienda",
  ],
  "Movimento (+ entrada / - saída)": [
    "Movement (+ in / − out)",
    "Movimiento (+ entrada / − salida)",
  ],
  "Indisponível nesta loja": [
    "Unavailable at this store",
    "No disponible en esta tienda",
  ],
  "Disponível nesta loja": [
    "Available at this store",
    "Disponible en esta tienda",
  ],
  "＋ Adicionar combinação": ["＋ Add combination", "＋ Añadir combinación"],
  "Adicionais e escolhas": ["Add-ons and options", "Extras y opciones"],
  "Nome do grupo": ["Group name", "Nombre del grupo"],
  "Mínimo de escolhas": ["Minimum selections", "Mínimo de opciones"],
  "Máximo de escolhas": ["Maximum selections", "Máximo de opciones"],
  Opção: ["Option", "Opción"],
  "Valor adicional (": ["Extra charge (", "Precio adicional ("],
  "Opção indisponível": ["Option unavailable", "Opción no disponible"],
  "Opção disponível": ["Option available", "Opción disponible"],
  "＋ Opção": ["＋ Option", "＋ Opción"],
  "Retirar grupo deste produto": [
    "Remove group from this product",
    "Quitar grupo del producto",
  ],
  "＋ Grupo de adicionais": ["＋ Add-on group", "＋ Grupo de extras"],
  "Preços por quantidade": ["Quantity pricing", "Precios por cantidad"],
  "A partir de quantas unidades": ["Minimum units", "Desde cuántas unidades"],
  "Preço unitário (": ["Unit price (", "Precio unitario ("],
  "Remover faixa": ["Remove tier", "Eliminar tramo"],
  "＋ Faixa de quantidade": ["＋ Quantity tier", "＋ Tramo de cantidad"],
  "Salvar produto": ["Save product", "Guardar producto"],
  "O total será recalculado com os preços atuais. O estoque será ajustado apenas pela diferença. A alteração ficará no histórico.":
    [
      "The total will use current prices. Stock will only change by the difference. This edit will be logged.",
      "El total se recalculará con los precios actuales. Solo se ajustará la diferencia de existencias. El cambio quedará registrado.",
    ],
  Remover: ["Remove", "Eliminar"],
  Quantidade: ["Quantity", "Cantidad"],
  Observações: ["Notes", "Notas"],
  "＋ Adicionar produto": ["＋ Add product", "＋ Añadir producto"],
  "Buscar produto por nome ou SKU": [
    "Search by product name or SKU",
    "Buscar producto por nombre o SKU",
  ],
  Adicionar: ["Add", "Añadir"],
  "Confirmar alteração": ["Confirm change", "Confirmar cambio"],
  "Sessão expirada.": ["Session expired.", "Sesión caducada."],
  "Perfil salvo.": ["Profile saved.", "Perfil guardado."],
  "Meu perfil": ["My profile", "Mi perfil"],
  "Nome completo": ["Full name", "Nombre completo"],
  Email: ["Email", "Correo electrónico"],
  "O email é usado para entrar na conta e não pode ser alterado aqui.": [
    "Your email is used to sign in and cannot be changed here.",
    "Tu correo se usa para iniciar sesión y no se puede cambiar aquí.",
  ],
  "Idioma preferido": ["Preferred language", "Idioma preferido"],
  "Cidade:": ["City:", "Ciudad:"],
  "Salvar perfil": ["Save profile", "Guardar perfil"],
  "Use uma URL HTTPS para a imagem.": [
    "Use an HTTPS URL for the image.",
    "Usa una URL HTTPS para la imagen.",
  ],
  "Editar categoria": ["Edit category", "Editar categoría"],
  "Nova categoria": ["New category", "Nueva categoría"],
  "Imagem da categoria (URL HTTPS, opcional)": [
    "Category image (HTTPS URL, optional)",
    "Imagen de categoría (URL HTTPS, opcional)",
  ],
  "Salvar categoria": ["Save category", "Guardar categoría"],
  "· Oculta": ["· Hidden", "· Oculta"],
  Ocultar: ["Hide", "Ocultar"],
  Ativar: ["Activate", "Activar"],
  "Crie categorias para organizar sua vitrine.": [
    "Create categories to organise your store.",
    "Crea categorías para organizar tu tienda.",
  ],
  "Defina as cinco cores. Personalização disponível nos planos compatíveis.": [
    "Choose five colours. Customisation is available on eligible plans.",
    "Elige cinco colores. Personalización disponible en planes compatibles.",
  ],
  Fundo: ["Background", "Fondo"],
  Botões: ["Buttons", "Botones"],
  Cards: ["Cards", "Tarjetas"],
  "Texto principal": ["Primary text", "Texto principal"],
  "Texto secundário": ["Secondary text", "Texto secundario"],
  "Selecionar cor:": ["Select colour:", "Elegir color:"],
  "Banners rotativos": ["Rotating banners", "Banners rotativos"],
  "Até 5 imagens, de até 2 MB cada. Prefira fotos horizontais. O nome e os horários ficam sobre o degradê na parte inferior.":
    [
      "Up to 5 images, 2 MB each. Landscape photos work best. The name and opening hours appear over the bottom gradient.",
      "Hasta 5 imágenes de 2 MB cada una. Usa fotos horizontales. El nombre y horario aparecen sobre el degradado inferior.",
    ],
  Banner: ["Banner", "Banner"],
  "Remover esta imagem?": ["Remove this image?", "¿Eliminar esta imagen?"],
  "Banner removido.": ["Banner removed.", "Banner eliminado."],
  Manter: ["Keep", "Conservar"],
  "Escolha uma imagem de até 2 MB.": [
    "Choose an image up to 2 MB.",
    "Elige una imagen de hasta 2 MB.",
  ],
  "Imagem enviada. Salve a aparência após ajustar a ordem.": [
    "Image uploaded. Save the appearance after reordering.",
    "Imagen subida. Guarda la apariencia después de ordenar.",
  ],
  "Adicionar imagem": ["Add image", "Añadir imagen"],
  "Use cores no formato #123456.": [
    "Use colours in the format #123456.",
    "Usa colores en formato #123456.",
  ],
  "Aparência salva.": ["Appearance saved.", "Apariencia guardada."],
  "Salvar aparência": ["Save appearance", "Guardar apariencia"],
  "Aparência da vitrine": ["Store appearance", "Apariencia de la tienda"],
  "Logo da empresa": ["Business logo", "Logo de la empresa"],
  "PNG, JPEG ou WebP, até 2 MB. Prefira PNG com fundo transparente. A proporção original será preservada.":
    [
      "PNG, JPEG or WebP, up to 2 MB. A transparent PNG works best. The original aspect ratio is preserved.",
      "PNG, JPEG o WebP de hasta 2 MB. Se recomienda PNG transparente. Se conserva la proporción original.",
    ],
  "Logo atual da loja": ["Current store logo", "Logo actual de la tienda"],
  "Escolha uma logo de até 2 MB.": [
    "Choose a logo up to 2 MB.",
    "Elige un logo de hasta 2 MB.",
  ],
  "Logo salva e atualizada na vitrine.": [
    "Logo saved and updated in your store.",
    "Logo guardado y actualizado en la tienda.",
  ],
  "Aguarde…": ["Please wait…", "Espera…"],
  "Trocar logo": ["Change logo", "Cambiar logo"],
  "Enviar logo": ["Upload logo", "Subir logo"],
  "Remover logo": ["Remove logo", "Eliminar logo"],
  "Remover a logo desta loja?": [
    "Remove this store’s logo?",
    "¿Eliminar el logo de la tienda?",
  ],
  "Logo removida.": ["Logo removed.", "Logo eliminado."],
  "Manter logo": ["Keep logo", "Conservar logo"],
  "Informe um nome de empresa entre 1 e 120 caracteres.": [
    "Enter a business name between 1 and 120 characters.",
    "Escribe un nombre de empresa de 1 a 120 caracteres.",
  ],
  "Sessão expirada. Entre novamente.": [
    "Session expired. Sign in again.",
    "Sesión caducada. Vuelve a iniciar sesión.",
  ],
  "Não foi possível salvar o nome da empresa.": [
    "Could not save business name.",
    "No se pudo guardar el nombre de la empresa.",
  ],
  "Nome da empresa atualizado.": [
    "Business name updated.",
    "Nombre de la empresa actualizado.",
  ],
  "Dados da empresa": ["Business details", "Datos de la empresa"],
  "Este nome identifica sua empresa no painel. Cada loja mantém seu próprio nome.":
    [
      "This name identifies your business in the dashboard. Each store keeps its own name.",
      "Este nombre identifica a tu empresa en el panel. Cada tienda conserva su nombre.",
    ],
  "Nome da empresa": ["Business name", "Nombre de la empresa"],
  "Salvar nome da empresa": [
    "Save business name",
    "Guardar nombre de la empresa",
  ],
  Segunda: ["Monday", "Lunes"],
  Terça: ["Tuesday", "Martes"],
  Quarta: ["Wednesday", "Miércoles"],
  Quinta: ["Thursday", "Jueves"],
  Sexta: ["Friday", "Viernes"],
  Sábado: ["Saturday", "Sábado"],
  Domingo: ["Sunday", "Domingo"],
  "Horário de funcionamento": ["Opening hours", "Horario de apertura"],
  "Deslize para ver todos os dias.": [
    "Swipe to see all days.",
    "Desliza para ver todos los días.",
  ],
  "Use o intervalo de atendimento ou “Fechado”.": [
    "Enter a time range or “Closed”.",
    "Indica el horario o “Cerrado”.",
  ],
  "Pesquise e selecione a cidade": [
    "Search and select a city",
    "Busca y selecciona la ciudad",
  ],
  Selecionar: ["Select", "Seleccionar"],
  "Digite pelo menos 2 letras.": [
    "Type at least 2 letters.",
    "Escribe al menos 2 letras.",
  ],
  "Nenhuma cidade encontrada. Confira a escrita.": [
    "No city found. Check the spelling.",
    "No se encontró la ciudad. Revisa la ortografía.",
  ],
  "Informe os 8 dígitos do CEP.": [
    "Enter the 8-digit Brazilian postcode.",
    "Introduce los 8 dígitos del CEP.",
  ],
  "CEP não encontrado. Confira o CEP ou preencha manualmente.": [
    "Postcode not found. Check it or enter the address manually.",
    "CEP no encontrado. Revísalo o introduce la dirección manualmente.",
  ],
  "Endereço localizado. Confira os dados e informe o número.": [
    "Address found. Check the details and enter the building number.",
    "Dirección encontrada. Revisa los datos e indica el número.",
  ],
  "Não foi possível buscar o CEP. Você pode preencher o endereço manualmente.":
    [
      "Could not look up the postcode. Enter the address manually.",
      "No se pudo buscar el CEP. Introduce la dirección manualmente.",
    ],
  "Endereço da loja": ["Store address", "Dirección de la tienda"],
  "Buscando…": ["Searching…", "Buscando…"],
  "Buscar CEP": ["Find postcode", "Buscar CEP"],
  "Rua / logradouro": ["Street", "Calle"],
  Número: ["Number", "Número"],
  "Complemento (opcional)": [
    "Additional details (optional)",
    "Complemento (opcional)",
  ],
  Bairro: ["Neighbourhood", "Barrio"],
  "Cidade da loja": ["Store city", "Ciudad de la tienda"],
  "Estado (UF)": ["State (UF)", "Estado (UF)"],
  Adicionais: ["Add-ons", "Extras"],
  Personalização: ["Customisation", "Personalización"],
  Estatísticas: ["Statistics", "Estadísticas"],
  "Remover marca INNEXA": ["Remove INNEXA branding", "Quitar marca INNEXA"],
  "Relatórios avançados": ["Advanced reports", "Informes avanzados"],
  "Confira preço e armazenamento.": [
    "Check price and storage.",
    "Revisa el precio y el almacenamiento.",
  ],
  "Plano atualizado. Contratos existentes no provedor não foram reajustados automaticamente.":
    [
      "Plan updated. Existing contracts were not automatically repriced.",
      "Plan actualizado. Los contratos existentes no se reajustaron automáticamente.",
    ],
  "Planos e limites": ["Plans and limits", "Planes y límites"],
  "Os limites valem por assinatura. Alterações de preço aqui não modificam automaticamente a recorrência já contratada no Mercado Pago.":
    [
      "Limits apply per subscription. Price changes here do not automatically update existing Mercado Pago subscriptions.",
      "Límites por suscripción. Los cambios de precio no actualizan automáticamente las suscripciones vigentes en Mercado Pago.",
    ],
  "Nome do plano": ["Plan name", "Nombre del plan"],
  "Preço mensal (R$)": ["Monthly price (R$)", "Precio mensual (R$)"],
  "Armazenamento (MB)": ["Storage (MB)", "Almacenamiento (MB)"],
  Lojas: ["Stores", "Tiendas"],
  Produtos: ["Products", "Productos"],
  "Fotos por produto": ["Photos per product", "Fotos por producto"],
  "Combinações por produto": [
    "Combinations per product",
    "Combinaciones por producto",
  ],
  "Usuários incluindo proprietário": [
    "Users including owner",
    "Usuarios incluido el propietario",
  ],
  "✓ Disponível para contratação": [
    "✓ Available for subscription",
    "✓ Disponible para contratar",
  ],
  "Oculto para novas contratações": [
    "Hidden for new subscriptions",
    "Oculto para nuevas suscripciones",
  ],
  "Salvar plano": ["Save plan", "Guardar plan"],
  "/ mês. Renovação automática até o cancelamento.": [
    "/ month. Renews automatically until cancelled.",
    "/ mes. Renovación automática hasta la cancelación.",
  ],
  "/mês": ["/month", "/mes"],
  produtos: ["products", "productos"],
  "fotos/produto": ["photos/product", "fotos/producto"],
  "/ alerta": ["/ threshold", "/ alerta"],
  "un.": ["units", "ud."],
  para: ["to", "a"],
  dias: ["days", "días"],
  novas: ["new", "nuevas"],
  ". Use um movimento para registrar entrada ou saída.": [
    ". Record a stock movement to add or remove units.",
    ". Registra un movimiento para añadir o retirar unidades.",
  ],
  ". Complete o endereço nas configurações.": [
    ". Complete the address in settings.",
    ". Completa la dirección en configuración.",
  ],
  ". Abra o produto para conferir antes de tentar novamente.": [
    ". Check the product before trying again.",
    ". Revisa el producto antes de volver a intentarlo.",
  ],
  "Idioma do painel": ["Dashboard language", "Idioma del panel"],
  Navegador: ["Browser", "Navegador"],
  "Não foi possível salvar o idioma.": [
    "Could not save the language.",
    "No se pudo guardar el idioma.",
  ],
  Gratuito: ["Free", "Gratis"],
  "Remoção da marca INNEXA": ["Remove INNEXA branding", "Quitar marca INNEXA"],
  "disponível no plano": ["available on plan", "disponible en el plan"],
  "Para ampliar esse limite, é necessário o plano": [
    "To increase this limit, choose the plan",
    "Para ampliar este límite, elige el plan",
  ],
  "ou outro com capacidade suficiente.": [
    "or one with sufficient capacity.",
    "u otro con capacidad suficiente.",
  ],
  "Nenhum plano disponível atende a esse requisito.": [
    "No available plan meets this requirement.",
    "Ningún plan disponible cumple este requisito.",
  ],
};

export function usePanelCopy() {
  const { lang } = useLocale();
  return (source: string) => {
    if (lang === "pt") return source;
    const translated = translations[source.trim()]?.[lang === "en" ? 0 : 1];
    return translated ? source.replace(source.trim(), translated) : source;
  };
}
