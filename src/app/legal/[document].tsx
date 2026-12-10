import React from "react";
import { useLocalSearchParams, router } from "expo-router";
import { Page, Card, Txt, Button, Notice } from "../../ui/theme";
export default function Legal() {
  const { document } = useLocalSearchParams<{ document: string }>();
  const privacy = document === "privacy";
  return (
    <Page>
      <Button secondary onPress={() => router.push("/")}>
        INNEXA Vitrine
      </Button>
      <Card>
        <Txt size={32} bold>
          {privacy ? "Privacidade" : "Termos de uso"}
        </Txt>
        <Notice message="Versão preliminar para desenvolvimento. Identificação do fornecedor, canal de privacidade e condições comerciais precisam ser preenchidos e revisados antes do lançamento." />
        {(privacy
          ? [
              [
                "Dados da conta",
                "A plataforma utiliza email, identificação do usuário, dados do estabelecimento e permissões da equipe para autenticação e operação das vitrines.",
              ],
              [
                "Solicitações de compradores",
                "Nome, endereço quando houver entrega, itens e observações são registrados para que o estabelecimento acompanhe a solicitação. Evite inserir dados sensíveis nas observações.",
              ],
              [
                "Serviços utilizados",
                "O armazenamento e a autenticação utilizam Supabase; a hospedagem utiliza Vercel. Mercado Pago processa a assinatura do lojista. A plataforma não recebe os dados completos de cartão do assinante.",
              ],
              [
                "WhatsApp",
                "Ao escolher continuar no WhatsApp, o comprador abre um serviço externo e decide se envia a mensagem preparada. Abrir o link não comprova o envio ou o recebimento.",
              ],
              [
                "Acesso e exclusão",
                "O acesso aos dados depende da organização e das permissões concedidas. Solicitações de acesso, correção ou exclusão devem ser tratadas pelo responsável pelo estabelecimento e pelo canal de suporte da plataforma, a definir antes do lançamento.",
              ],
              [
                "Retenção e operação",
                "A política de retenção, os prazos de exclusão e os procedimentos de atendimento serão publicados na versão final. Dados de operação e cobrança podem exigir tratamento distinto dos cadastros públicos.",
              ],
            ]
          : [
              [
                "Serviço",
                "A INNEXA Vitrine permite publicar catálogos e cardápios, organizar solicitações e acompanhar pedidos. O estabelecimento é responsável por seus produtos, preços, imagens, descrições e atendimento.",
              ],
              [
                "Pedidos e pagamentos",
                "Pedidos dos compradores são finalizados diretamente com o estabelecimento pelo WhatsApp. A assinatura da plataforma não inclui processamento do pagamento dos produtos nem garantia de venda.",
              ],
              [
                "Assinatura",
                "Gratuito, Pro e Business têm limites e recursos apresentados na contratação. A primeira ativação de plano pago depende de confirmação do pagamento. Upgrade entre planos pagos libera recursos imediatamente e cobra o novo preço na renovação.",
              ],
              [
                "Redução e cancelamento",
                "Reduções e cancelamento voluntário valem ao fim do período já pago. Os cadastros são preservados e a publicação fica limitada pelo plano seguinte. Recursos incompatíveis ficam desativados. Falha de renovação permite sete dias para regularização.",
              ],
              [
                "Equipe e segurança",
                "Cada pessoa deve usar seu próprio acesso. O proprietário concede permissões e responde pela autorização da equipe. Não compartilhe senhas ou credenciais.",
              ],
              [
                "Condições finais",
                "Identificação do fornecedor, atendimento, retenção, encerramento, direitos aplicáveis e demais condições precisam de revisão antes de disponibilizar o serviço comercialmente.",
              ],
            ]
        ).map(([title, text]) => (
          <Card key={title}>
            <Txt size={21} bold>
              {title}
            </Txt>
            <Txt muted>{text}</Txt>
          </Card>
        ))}
      </Card>
    </Page>
  );
}
