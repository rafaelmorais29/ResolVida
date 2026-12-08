import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface PasswordResetMail {
  to: string;
  name: string;
  resetUrl: string;
  expiresInMinutes: number;
}

export interface MailResult {
  delivered: boolean;
  provider: 'resend' | 'log';
}

/**
 * Envio de e-mail transacional.
 *
 * - Com RESEND_API_KEY + MAIL_FROM, usa a API HTTP da Resend.
 * - Sem chave, o chamador pode devolver o link em desenvolvimento.
 *
 * Nenhuma falha de e-mail derruba a API: o chamador decide como responder.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly config: ConfigService) {}

  get configured(): boolean {
    return Boolean(this.config.get<string>('RESEND_API_KEY') && this.sender);
  }

  private get sender(): string | undefined {
    return this.config.get<string>('MAIL_FROM') || undefined;
  }

  async sendPasswordReset(input: PasswordResetMail): Promise<MailResult> {
    const text = [
      `Olá, ${input.name}.`,
      '',
      'Recebemos um pedido para redefinir a senha da sua conta no ResolVida.',
      `Abra este link para criar uma nova senha (válido por ${input.expiresInMinutes} minutos):`,
      input.resetUrl,
      '',
      'Se não foi você, ignore este e-mail. Sua senha atual continua funcionando.',
      '',
      'ResolVida — o Sistema Operacional da Vida Pessoal.',
    ].join('\n');

    const html = passwordResetHtml(input);

    if (!this.configured) {
      this.logger.warn('Envio de recuperação indisponível. Configure o provedor transacional.');
      return { delivered: false, provider: 'log' };
    }

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          authorization: `Bearer ${this.config.get<string>('RESEND_API_KEY')}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          from: this.sender,
          to: [input.to],
          subject: 'Redefinir sua senha no ResolVida',
          text,
          html,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) {
        this.logger.error(`Resend respondeu com status ${response.status}.`);
        return { delivered: false, provider: 'resend' };
      }
      return { delivered: true, provider: 'resend' };
    } catch (error) {
      this.logger.error(
        `Falha ao enviar e-mail de recuperação: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return { delivered: false, provider: 'resend' };
    }
  }
}

function passwordResetHtml(input: PasswordResetMail): string {
  const safeName = escapeHtml(input.name);
  return `<!doctype html>
<html lang="pt-BR">
  <body style="margin:0;background:#0b0b0d;padding:32px;font-family:Inter,Segoe UI,Arial,sans-serif;color:#f2efe9">
    <div style="max-width:520px;margin:0 auto;background:#131316;border:1px solid #27272b;border-radius:20px;padding:28px">
      <p style="margin:0 0 6px;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#c6a87c">ResolVida</p>
      <h1 style="margin:0 0 16px;font-size:26px;line-height:1.15">Redefinir sua senha</h1>
      <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#b8b4ac">Olá, ${safeName}. Recebemos um pedido para definir uma nova senha da sua conta.</p>
      <p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#b8b4ac">O link abaixo é válido por ${input.expiresInMinutes} minutos e só pode ser usado uma vez.</p>
      <a href="${input.resetUrl}" style="display:inline-block;background:#c6a87c;color:#111;text-decoration:none;font-weight:700;font-size:14px;padding:13px 20px;border-radius:12px">Criar nova senha</a>
      <p style="margin:22px 0 0;font-size:12px;line-height:1.6;color:#77736c">Se o botão não funcionar, copie e cole este endereço no navegador:<br /><span style="color:#c6a87c;word-break:break-all">${input.resetUrl}</span></p>
      <p style="margin:22px 0 0;padding-top:18px;border-top:1px solid #27272b;font-size:12px;line-height:1.6;color:#77736c">Se não foi você, ignore este e-mail. Sua senha atual continua valendo.</p>
    </div>
  </body>
</html>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
