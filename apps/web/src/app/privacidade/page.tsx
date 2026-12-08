import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, LegalSection } from '@/components/marketing/legal-page';

export const metadata: Metadata = {
  title: 'Política de privacidade',
  description:
    'Como o ResolVida coleta, usa, protege e exclui dados pessoais. Direitos LGPD, exportação e exclusão em um clique.',
};

export default function PrivacidadePage() {
  return (
    <LegalPage
      eyebrow="Privacidade por padrão"
      title="Política de privacidade"
      description="Seus dados existem para melhorar a sua vida, não para serem vendidos. Esta página explica o que coletamos, por quê e como você mantém o controle."
    >
      <LegalSection title="1. Controlador e escopo">
        <p>
          O ResolVida atua como controlador dos dados pessoais tratados na plataforma. Esta política
          cobre o site, o aplicativo web, a API e os e-mails transacionais do produto.
        </p>
        <p>
          Encarregado de dados (DPO):{' '}
          <a href="mailto:privacidade@resolvida.app">privacidade@resolvida.app</a>.
        </p>
      </LegalSection>

      <LegalSection title="2. Dados que coletamos">
        <ul>
          <li>
            <strong>Conta:</strong> nome, e-mail, senha (armazenada como hash scrypt), provedor de
            login, fuso horário, idioma e datas de acesso.
          </li>
          <li>
            <strong>Life Graph:</strong> metas, tarefas, hábitos, eventos, finanças, notas, perfil de
            vida e demais informações que você decide inserir.
          </li>
          <li>
            <strong>Uso do produto:</strong> briefing gerado, insights, recomendações, scores e
            histórico de interações com os agentes.
          </li>
          <li>
            <strong>Cobrança:</strong> plano, status da assinatura, identificadores do cliente no
            provedor de pagamento e histórico de eventos. Não armazenamos o número completo do cartão.
          </li>
          <li>
            <strong>Técnicos:</strong> endereço IP, user agent, identificador de requisição e logs de
            segurança, para prevenção a fraude e estabilidade.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Finalidades e bases legais">
        <ul>
          <li>
            <strong>Executar o contrato:</strong> criar sua conta, operar o Life Graph, gerar
            briefings e processar sua assinatura.
          </li>
          <li>
            <strong>Legítimo interesse:</strong> segurança, prevenção a abuso, melhoria do produto e
            comunicações essenciais, sempre com minimização de dados.
          </li>
          <li>
            <strong>Consentimento:</strong> comunicações opcionais de marketing, quando aplicável.
            Você pode revogar a qualquer momento.
          </li>
          <li>
            <strong>Obrigação legal:</strong> guarda de registros fiscais, contábeis e de acesso
            quando exigido por lei.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="4. Inteligência artificial">
        <p>
          Na central Resolver, cada problema fica visível apenas à conta que o registrou. Ao pedir
          orientação, o serviço envia à OpenAI a descrição, parte do histórico e o progresso do plano.
          Ao criar uma tarefa em Prioridades, você compartilha o título da etapa com o workspace.
        </p>
        <p>
          O ResolVida funciona com um motor determinístico por padrão. Quando a IA generativa está
          habilitada, o conteúdo necessário para gerar sua análise pode ser enviado a um provedor de
          modelos (por exemplo, OpenAI) exclusivamente para produzir a resposta solicitada.
        </p>
        <p>
          Não vendemos seus dados e não usamos seu conteúdo para treinar modelos públicos. Você pode
          usar o produto com o provedor de IA desligado, mantendo as recomendações determinísticas.
        </p>
      </LegalSection>

      <LegalSection title="5. Compartilhamento">
        <p>Compartilhamos dados apenas com operadores necessários para o serviço, por exemplo:</p>
        <ul>
          <li>provedor de infraestrutura e banco de dados;</li>
          <li>provedor de pagamento (Stripe), para processar assinaturas;</li>
          <li>provedor de e-mail transacional (Resend), para recuperação de senha e avisos;</li>
          <li>provedor de IA, quando habilitado, para gerar análises;</li>
          <li>autoridades públicas, quando houver obrigação legal.</li>
        </ul>
        <p>
          Todos os operadores são contratados com obrigações de confidencialidade e segurança. Não
          vendemos dados pessoais.
        </p>
      </LegalSection>

      <LegalSection title="6. Retenção">
        <p>
          Mantemos seus dados enquanto sua conta existir. Ao excluir a conta, os dados do workspace
          são apagados em cascata. Registros estritamente necessários para cumprimento de obrigação
          legal ou exercício regular de direitos podem ser retidos pelo prazo exigido, com acesso
          restrito.
        </p>
      </LegalSection>

      <LegalSection title="7. Seus direitos (LGPD)">
        <p>Você pode, a qualquer momento:</p>
        <ul>
          <li>confirmar a existência de tratamento e acessar seus dados;</li>
          <li>corrigir dados incompletos ou desatualizados;</li>
          <li>exportar todos os seus dados em formato estruturado (JSON);</li>
          <li>excluir definitivamente a conta e os dados associados;</li>
          <li>revogar consentimentos e solicitar anonimização ou bloqueio, quando cabível;</li>
          <li>solicitar informações sobre compartilhamentos.</li>
        </ul>
        <p>
          Exportação e exclusão estão disponíveis em <Link href="/perfil">Perfil e plano</Link>. Você
          também pode escrever para <a href="mailto:privacidade@resolvida.app">privacidade@resolvida.app</a>.
          Respondemos em até 15 dias.
        </p>
      </LegalSection>

      <LegalSection title="8. Cookies e sessão">
        <p>
          Usamos um cookie HttpOnly, SameSite e com expiração para manter sua sessão autenticada.
          Também podemos usar armazenamento local para preferências de tema. Não usamos cookies de
          publicidade de terceiros no produto.
        </p>
      </LegalSection>

      <LegalSection title="9. Segurança">
        <ul>
          <li>Senhas armazenadas com scrypt e salt individual.</li>
          <li>Tokens de recuperação com hash em repouso, uso único e expiração de 60 minutos.</li>
          <li>Sessões em cookie HttpOnly; isolamento multi-tenant por workspace em todas as consultas.</li>
          <li>Controle de acesso por papel (OWNER, ADMIN, MEMBER, VIEWER).</li>
          <li>Registros de auditoria para eventos sensíveis de conta e cobrança.</li>
        </ul>
        <p>
          Nenhum sistema é 100% imune. Se identificarmos um incidente relevante, comunicaremos os
          titulares e a ANPD conforme a lei.
        </p>
      </LegalSection>

      <LegalSection title="10. Contato">
        <p>
          Para exercer direitos ou tirar dúvidas, escreva para{' '}
          <a href="mailto:privacidade@resolvida.app">privacidade@resolvida.app</a>. Consulte também os{' '}
          <Link href="/termos">Termos de uso</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
