import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Response } from 'express';
import { randomUUID } from 'node:crypto';
import { createOpaqueToken, hashPassword, hashToken, verifyPassword } from '../../common/password';
import { PrismaService } from '../../common/prisma/prisma.module';
import { DEMO_USER_EMAIL, seedDemo } from '../../demo/demo.seed';
import { MailService } from '../mail/mail.service';
import type {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
} from './auth.dto';
import type { SessionUser } from './current-user.decorator';

interface SessionPayload {
  sub: string;
  wid: string;
  ver: number;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly mail: MailService,
  ) {}

  get demoEnabled(): boolean {
    if (this.config.get('NODE_ENV') === 'production') return false;
    const configured = this.config.get<string>('AUTH_DEMO_ENABLED');
    if (configured !== undefined) return configured === 'true';
    return this.config.get('NODE_ENV') !== 'production';
  }

  get cookieName(): string {
    return this.config.get<string>('SESSION_COOKIE_NAME') ?? 'resolvida_session';
  }

  private get cookieSecure(): boolean {
    const configured = this.config.get<string>('COOKIE_SECURE');
    return configured === undefined ? this.config.get('NODE_ENV') === 'production' : configured === 'true';
  }

  private get webUrl(): string {
    return (this.config.get<string>('APP_PUBLIC_URL') ?? 'http://localhost:3000').replace(/\/$/, '');
  }

  async loginDemo(): Promise<{ user: SessionUser; token: string; profileCompleted: boolean }> {
    if (!this.demoEnabled) {
      throw new ForbiddenException('A conta de demonstração está desabilitada neste ambiente.');
    }
    const { userId, workspaceId } = await seedDemo(this.prisma);
    const membership = await this.prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
      include: { user: true, workspace: true },
    });
    if (!membership) throw new UnauthorizedException('Conta de demonstração indisponível.');
    await this.prisma.user.update({
      where: { id: userId },
      data: { lastLoginAt: new Date() },
    });
    const profile = await this.prisma.lifeProfile.findUnique({ where: { workspaceId } });
    const user: SessionUser = {
      userId,
      workspaceId,
      email: membership.user.email,
      name: membership.user.name,
      plan: membership.workspace.plan,
      role: membership.role,
    };
    return {
      user,
      token: await this.signSession(user, membership.user.sessionVersion),
      profileCompleted: Boolean(profile?.onboardingCompleted),
    };
  }

  async register(dto: RegisterDto): Promise<{
    user: SessionUser;
    token: string;
    profileCompleted: boolean;
  }> {
    const email = dto.email.trim().toLowerCase();
    if (email === DEMO_USER_EMAIL) throw new BadRequestException('Use outro endereço de e-mail.');
    const name = dto.name.trim();
    const firstName = name.split(/\s+/)[0] || 'minha';
    const slug = await this.uniqueSlug(firstName);
    const passwordHash = await hashPassword(dto.password);

    try {
      const { userId, workspaceId } = await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: { email, name, passwordHash, lastLoginAt: new Date() },
        });
        const workspace = await tx.workspace.create({
          data: {
            name: dto.workspaceName?.trim() || `Vida de ${firstName}`,
            slug,
            ownerId: user.id,
            plan: 'FREE',
            members: { create: { userId: user.id, role: 'OWNER' } },
            lifeProfile: { create: {} },
          },
        });
        return { userId: user.id, workspaceId: workspace.id };
      });
      return this.createSession(userId, workspaceId);
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') {
        throw new ConflictException('Já existe uma conta com este e-mail. Tente entrar.');
      }
      throw error;
    }
  }

  async loginWithPassword(dto: LoginDto): Promise<{
    user: SessionUser;
    token: string;
    profileCompleted: boolean;
  }> {
    const email = dto.email.trim().toLowerCase();
    if (email === DEMO_USER_EMAIL && !this.demoEnabled) {
      throw new UnauthorizedException('E-mail ou senha incorretos.');
    }
    const user = await this.prisma.user.findUnique({ where: { email } });
    const valid = await verifyPassword(dto.password, user?.passwordHash);
    if (!user || user.deletedAt || !valid) {
      throw new UnauthorizedException('E-mail ou senha incorretos.');
    }

    const membership = await this.prisma.workspaceMember.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: 'asc' },
    });
    if (!membership) {
      throw new UnauthorizedException('Nenhum workspace encontrado para esta conta.');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    return this.createSession(user.id, membership.workspaceId, user.sessionVersion);
  }

  /**
   * Recuperação de senha.
   *
   * A resposta é sempre a mesma para não revelar se o e-mail existe. Fora de
   * produção, quando não há provedor de e-mail configurado, o link é devolvido
   * para permitir testar o fluxo completo sem SMTP.
   */
  async forgotPassword(dto: ForgotPasswordDto): Promise<{ ok: true; devResetUrl?: string }> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || user.deletedAt || !user.passwordHash) {
      return { ok: true };
    }

    const token = createOpaqueToken();
    const expiresInMinutes = 60;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + expiresInMinutes * 60_000);

    await this.prisma.$transaction([
      this.prisma.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: now },
      }),
      this.prisma.passwordResetToken.create({
        data: { userId: user.id, tokenHash: hashToken(token), expiresAt },
      }),
    ]);

    const resetUrl = `${this.webUrl}/redefinir-senha?token=${encodeURIComponent(token)}`;
    const delivery = await this.mail.sendPasswordReset({
      to: user.email,
      name: user.name,
      resetUrl,
      expiresInMinutes,
    });

    const exposeDevLink =
      !delivery.delivered &&
      this.config.get<string>('NODE_ENV') !== 'production' &&
      this.config.get<string>('AUTH_DEV_EXPOSE_RESET') !== 'false';

    return exposeDevLink ? { ok: true, devResetUrl: resetUrl } : { ok: true };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const record = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash: hashToken(dto.token) },
      include: { user: true },
    });
    if (!record || record.usedAt || record.expiresAt < new Date() || record.user.deletedAt) {
      throw new BadRequestException({
        message: 'Este link de recuperação expirou ou já foi usado. Solicite um novo.',
        code: 'RESET_TOKEN_INVALID',
      });
    }

    const membership = await this.prisma.workspaceMember.findFirst({
      where: { userId: record.userId },
      orderBy: { createdAt: 'asc' },
    });
    if (!membership) {
      throw new BadRequestException('Nenhum workspace encontrado para esta conta.');
    }

    const passwordHash = await hashPassword(dto.password);
    await this.prisma.$transaction(async (tx) => {
      const now = new Date();
      const updated = await tx.user.updateMany({
        where: { id: record.userId, sessionVersion: record.user.sessionVersion, deletedAt: null },
        data: { passwordHash, sessionVersion: { increment: 1 } },
      });
      const claimed = await tx.passwordResetToken.updateMany({
        where: { id: record.id, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (!updated.count || !claimed.count) {
        throw new BadRequestException('Este link de recuperação expirou ou já foi usado.');
      }
      await tx.passwordResetToken.updateMany({
        where: { userId: record.userId, usedAt: null },
        data: { usedAt: now },
      });
      await tx.auditEvent.create({
        data: {
          userId: record.userId,
          action: 'auth.password_reset',
          resource: 'user',
          resourceId: record.userId,
        },
      });
    });

    return this.createSession(record.userId, membership.workspaceId);
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.deletedAt) throw new NotFoundException('Usuário não encontrado.');
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException('A nova senha precisa ser diferente da atual.');
    }

    if (user.passwordHash) {
      const valid = await verifyPassword(dto.currentPassword, user.passwordHash);
      if (!valid) {
        throw new BadRequestException({
          message: 'A senha atual está incorreta.',
          code: 'PASSWORD_INVALID',
        });
      }
    }

    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId, sessionVersion: user.sessionVersion },
        data: { passwordHash: await hashPassword(dto.newPassword), sessionVersion: { increment: 1 } },
      }),
      this.prisma.passwordResetToken.updateMany({
        where: { userId, usedAt: null },
        data: { usedAt: now },
      }),
      this.prisma.auditEvent.create({
        data: {
          userId,
          action: 'auth.password_changed',
          resource: 'user',
          resourceId: userId,
        },
      }),
    ]);

    return { ok: true };
  }

  async createSession(userId: string, workspaceId: string, expectedVersion?: number) {
    const membership = await this.prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
      include: { user: true, workspace: true },
    });
    if (!membership || membership.workspace.deletedAt || membership.user.deletedAt) {
      throw new UnauthorizedException('Acesso ao workspace não autorizado.');
    }
    if (expectedVersion !== undefined && membership.user.sessionVersion !== expectedVersion) {
      throw new UnauthorizedException('A credencial mudou. Entre novamente.');
    }
    const profile = await this.prisma.lifeProfile.findUnique({ where: { workspaceId } });
    const sessionUser: SessionUser = {
      userId,
      workspaceId,
      email: membership.user.email,
      name: membership.user.name,
      plan: membership.workspace.plan,
      role: membership.role,
    };
    return {
      user: sessionUser,
      token: await this.signSession(sessionUser, membership.user.sessionVersion),
      profileCompleted: Boolean(profile?.onboardingCompleted),
    };
  }

  async setSessionCookie(res: Response, session: { token: string }) {
    const { exp } = this.jwt.decode<{ exp: number }>(session.token);
    res.cookie(this.cookieName, session.token, {
      httpOnly: true,
      secure: this.cookieSecure,
      sameSite: 'lax',
      path: '/',
      expires: new Date(exp * 1000),
    });
  }

  clearSessionCookie(res: Response) {
    res.clearCookie(this.cookieName, {
      httpOnly: true,
      secure: this.cookieSecure,
      sameSite: 'lax',
      path: '/',
    });
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        memberships: {
          include: {
            workspace: { include: { lifeProfile: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!user || user.deletedAt) throw new NotFoundException('Usuário não encontrado.');
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      timezone: user.timezone,
      locale: user.locale,
      workspaces: user.memberships.map((membership) => ({
        id: membership.workspaceId,
        name: membership.workspace.name,
        plan: membership.workspace.plan,
        role: membership.role,
        onboardingCompleted: membership.workspace.lifeProfile?.onboardingCompleted ?? false,
      })),
    };
  }

  async switchWorkspace(userId: string, workspaceId: string) {
    return this.createSession(userId, workspaceId);
  }

  private async uniqueSlug(base: string): Promise<string> {
    const normalized =
      base
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 28) || 'vida';

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const slug = `${normalized}-${randomUUID().slice(0, 8)}`;
      const exists = await this.prisma.workspace.findUnique({ where: { slug } });
      if (!exists) return slug;
    }
    return `${normalized}-${Date.now()}`;
  }

  private async signSession(user: SessionUser, version: number): Promise<string> {
    const payload: SessionPayload = {
      sub: user.userId,
      wid: user.workspaceId,
      ver: version,
    };
    return this.jwt.signAsync(payload);
  }
}
