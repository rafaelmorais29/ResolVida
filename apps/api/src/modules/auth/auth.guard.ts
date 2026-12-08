import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { PrismaService } from '../../common/prisma/prisma.module';
import { IS_PUBLIC_KEY, type SessionUser } from './current-user.decorator';
import { DEMO_USER_EMAIL } from '../../demo/demo.seed';

interface SessionPayload {
  sub: string;
  wid: string;
  ver?: number;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<Request & { user?: SessionUser }>();
    const cookieName = this.config.get<string>('SESSION_COOKIE_NAME') ?? 'resolvida_session';
    const cookieToken = request.cookies?.[cookieName] as string | undefined;
    const header = request.headers.authorization;
    const bearer = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
    const token = cookieToken ?? bearer;
    if (!token) throw new UnauthorizedException('Sessão não encontrada. Entre novamente.');

    const payload = await this.jwt.verifyAsync<SessionPayload>(token).catch(() => {
      throw new UnauthorizedException('Sessão expirada. Entre novamente.');
    });
    const membership = await this.prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: { workspaceId: payload.wid, userId: payload.sub },
      },
      include: { workspace: true, user: true },
    });
    if (
      !membership ||
      membership.workspace.deletedAt ||
      membership.user.deletedAt ||
      membership.user.sessionVersion !== (payload.ver ?? 0) ||
      (membership.user.email === DEMO_USER_EMAIL &&
        (this.config.get('NODE_ENV') === 'production' ||
          this.config.get('AUTH_DEMO_ENABLED') === 'false'))
    ) {
      throw new UnauthorizedException('Sessão inválida.');
    }
    let plan = membership.workspace.plan;
    const trialEndsAt = membership.workspace.trialEndsAt;
    if (
      membership.workspace.billingProvider === 'trial' &&
      trialEndsAt &&
      trialEndsAt <= new Date()
    ) {
      const expired = await this.prisma.workspace.updateMany({
        where: { id: payload.wid, billingProvider: 'trial', trialEndsAt },
        data: {
          plan: 'FREE',
          billingProvider: null,
          billingCycle: null,
          trialEndsAt: null,
          planRenewsAt: null,
          cancelAtPeriodEnd: false,
        },
      });
      plan = expired.count
        ? 'FREE'
        : (
            await this.prisma.workspace.findUniqueOrThrow({
              where: { id: payload.wid },
              select: { plan: true },
            })
          ).plan;
    }
    request.user = {
      userId: payload.sub,
      workspaceId: payload.wid,
      email: membership.user.email,
      name: membership.user.name,
      plan,
      role: membership.role,
    };
    return true;
  }
}
