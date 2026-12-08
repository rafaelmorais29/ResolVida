import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, LegalSection } from '@/components/marketing/legal-page';

export const metadata: Metadata = {
  title: 'Termos de uso',
  description:
    'Termos de uso do ResolVida: assinatura, limites dos planos, uso aceitável, propriedade dos dados e responsabilidades.',
};

export default function TermosPage() {
  return (
    <LegalPage
      eyebrow="Documento legal"
      title="Termos de uso"
      description="Regras claras para usar o ResolVida com segurança. Ao criar uma conta, você concorda com estes termos e com a Política de Privacidade."
    >
      <LegalSection title="1. O que é o ResolVida">
        <p>
          O ResolVida é um sistema de organização, clareza e execução para a vida pessoal. Ele
          conecta metas, finanças, tempo, hábitos e decisões em um Life Graph e oferece um briefing
          diário com prioridades, riscos e oportunidades.
        </p>
        <p>
          <strong>O ResolVida não substitui</strong> aconselhamento médico, psicológico, jurídico,
          contábil ou financeiro profissional. Recomendações são informativas e não constituem
          garantia de resultado. Decisões importantes devem ser tomadas com apoio de um profissional
          habilitado quando necessário.
        </p>
      </LegalSection>

      <LegalSection title="2. Conta e segurança">
        <ul>
          <li>Você deve ter pelo menos 18 anos e fornecer informações verdadeiras.</li>
          <li>Você é responsável por manter a confidencialidade da sua senha e dos seus dispositivos.</li>
          <li>Notifique imediatamente qualquer uso não autorizado da sua conta.</li>
          <li>
            Podemos encerrar contas que violem estes termos, pratiquem fraude ou coloquem outros
            usuários em risco.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Planos, pagamentos e cancelamento">
        <ul>
          <li>O plano Free é gratuito e tem limites de uso (metas, tarefas e hábitos ativos).</li>
          <li>
            Os planos Pro e Elite são cobrados por assinatura, mensal ou anual, conforme o preço
            exibido no momento da contratação.
          </li>
          <li>O teste gratuito do Pro, quando disponível, dura 14 dias e pode ser usado uma vez por workspace.</li>
          <li>
            Você pode cancelar quando quiser. O acesso pago permanece até o fim do período já pago;
            depois, a conta volta ao Free sem apagar seus dados.
          </li>
          <li>
            Pagamentos são processados por provedores especializados. Não armazenamos o número
            completo do seu cartão.
          </li>
          <li>
            Reembolsos seguem a legislação aplicável, incluindo o direito de arrependimento previsto
            no Código de Defesa do Consumidor, quando cabível.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="4. Uso aceitável">
        <p>Você concorda em não:</p>
        <ul>
          <li>usar o serviço para atividades ilegais, abusivas ou fraudulentas;</li>
          <li>tentar acessar dados de outras pessoas ou workspaces sem autorização;</li>
          <li>sobrecarregar, fazer engenharia reversa ou contornar limites técnicos do serviço;</li>
          <li>enviar conteúdo que viole direitos de terceiros ou segredos de terceiros sem permissão.</li>
        </ul>
      </LegalSection>

      <LegalSection title="5. Seus dados e propriedade intelectual">
        <p>
          Os dados que você insere continuam seus. Você nos concede apenas a licença necessária para
          armazenar, processar e exibir esses dados com o objetivo de operar o serviço para você.
        </p>
        <p>
          Você pode exportar seus dados em JSON a qualquer momento em{' '}
          <Link href="/perfil">Perfil e plano</Link> e excluir a conta definitivamente na mesma tela.
          Consulte a <Link href="/privacidade">Política de Privacidade</Link> para detalhes.
        </p>
        <p>
          A marca, o design, o código e os textos do ResolVida são protegidos por direitos de
          propriedade intelectual. O uso do serviço não transfere esses direitos.
        </p>
      </LegalSection>

      <LegalSection title="6. Disponibilidade e limitação de responsabilidade">
        <p>
          Trabalhamos para manter o serviço disponível, mas ele pode passar por manutenções,
          atualizações e indisponibilidades. O ResolVida é fornecido &quot;como está&quot;, dentro
          do que a legislação permite.
        </p>
        <p>
          Na máxima extensão permitida em lei, não somos responsáveis por decisões pessoais,
          financeiras ou profissionais tomadas com base no conteúdo do produto, nem por lucros
          cessantes ou danos indiretos decorrentes do uso ou da indisponibilidade do serviço.
        </p>
      </LegalSection>

      <LegalSection title="7. Alterações e encerramento">
        <p>
          Podemos atualizar estes termos para refletir mudanças no produto ou na lei. Alterações
          relevantes serão comunicadas no aplicativo ou por e-mail. O uso contínuo após a atualização
          significa concordância com a nova versão.
        </p>
        <p>
          Você pode encerrar sua conta a qualquer momento. Podemos suspender ou encerrar o serviço
          mediante aviso razoável, respeitando períodos já pagos e os direitos previstos na LGPD.
        </p>
      </LegalSection>

      <LegalSection title="8. Contato">
        <p>
          Para dúvidas sobre estes termos, escreva para{' '}
          <a href="mailto:hello@resolvida.app">hello@resolvida.app</a>. Para assuntos de privacidade
          e proteção de dados, use <a href="mailto:privacidade@resolvida.app">privacidade@resolvida.app</a>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
