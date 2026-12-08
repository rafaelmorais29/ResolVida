import { createRemoteJWKSet, decodeJwt, importPKCS8, jwtVerify, SignJWT, type JWTPayload } from 'jose';
import { isUUID } from 'class-validator';
import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthProvider, type User, type Workspace } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../common/prisma/prisma.module';

export interface OAuthIdentity {
  providerAccountId: string;
  email: string;
  name?: string;
  avatarUrl?: string;
}

export interface OAuthSessionResult {
  user: User;
  workspace: Workspace;
  profileCompleted: boolean;
}

interface TokenResponse {
  access_token?: string;
  id_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

type SupportedProvider = 'google' | 'apple' | 'microsoft';
const MICROSOFT_CONSUMER_TENANT = '9188040d-6c67-4c5b-b112-36a304b66dad';

@Injectable()
export class OAuthService {
  private readonly logger = new Logger(OAuthService.name);
  private readonly jwks = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  isSupported(provider: string): provider is SupportedProvider {
    return ['google', 'apple', 'microsoft'].includes(provider);
  }

  isConfigured(provider: SupportedProvider): boolean {
    if (provider === 'google')
      return Boolean(this.config.get('GOOGLE_CLIENT_ID') && this.config.get('GOOGLE_CLIENT_SECRET'));
    if (provider === 'microsoft')
      return Boolean(
        this.config.get('MICROSOFT_CLIENT_ID') && this.config.get('MICROSOFT_CLIENT_SECRET'),
      );
    return Boolean(
      this.config.get('APPLE_CLIENT_ID') &&
        this.config.get('APPLE_TEAM_ID') &&
        this.config.get('APPLE_KEY_ID') &&
        this.config.get('APPLE_PRIVATE_KEY'),
    );
  }

  buildAuthorizeUrl(provider: SupportedProvider, state: string, nonce: string): string {
    if (!this.isConfigured(provider)) {
      throw new UnauthorizedException(
        `${provider} ainda não está configurado neste ambiente. Use a demonstração.`,
      );
    }
    const redirectUri = this.callbackUrl(provider);
    if (provider === 'google') {
      const params = new URLSearchParams({
        client_id: this.config.getOrThrow('GOOGLE_CLIENT_ID'),
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'openid email profile',
        state,
        nonce,
        prompt: 'select_account',
      });
      return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
    }
    if (provider === 'microsoft') {
      const tenant = this.config.get('MICROSOFT_TENANT_ID') ?? 'common';
      const params = new URLSearchParams({
        client_id: this.config.getOrThrow('MICROSOFT_CLIENT_ID'),
        redirect_uri: redirectUri,
        response_type: 'code',
        response_mode: 'query',
        scope: 'openid profile email',
        state,
        nonce,
      });
      return `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/authorize?${params}`;
    }
    const params = new URLSearchParams({
      client_id: this.config.getOrThrow('APPLE_CLIENT_ID'),
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'name email',
      response_mode: 'form_post',
      state,
      nonce,
    });
    return `https://appleid.apple.com/auth/authorize?${params}`;
  }

  async exchangeAndAuthenticate(
    provider: SupportedProvider,
    code: string,
    nonce: string,
    appleName?: string,
  ): Promise<OAuthSessionResult> {
    const token = await this.exchangeCode(provider, code);
    if (!token.id_token) throw new UnauthorizedException('O provedor não retornou uma identidade.');
    const claims = await this.verifyIdToken(provider, token.id_token, nonce);
    const email = String(claims.email ?? '').toLowerCase();
    if (!email) throw new UnauthorizedException('Não foi possível obter seu e-mail.');
    const emailVerified = claims.email_verified === true || claims.email_verified === 'true';
    if (provider !== 'microsoft' && !emailVerified) {
      throw new UnauthorizedException('Seu e-mail ainda não foi verificado.');
    }

    const fallbackName = email.split('@')[0]?.replace(/[._-]+/g, ' ') ?? 'Você';
    const displayName =
      appleName ||
      (typeof claims.name === 'string' && claims.name) ||
      [claims.given_name, claims.family_name].filter(Boolean).join(' ') ||
      fallbackName;

    return this.findOrCreateUser({
      providerAccountId: String(claims.sub),
      email,
      name: displayName,
      avatarUrl: typeof claims.picture === 'string' ? claims.picture : undefined,
      provider:
        provider === 'google'
          ? AuthProvider.GOOGLE
          : provider === 'apple'
            ? AuthProvider.APPLE
            : AuthProvider.MICROSOFT,
    });
  }

  private callbackUrl(provider: SupportedProvider) {
    const base = this.config.get<string>('APP_PUBLIC_URL') ?? 'http://localhost:3000';
    return `${base.replace(/\/$/, '')}/v1/auth/oauth/${provider}/callback`;
  }

  private async exchangeCode(provider: SupportedProvider, code: string): Promise<TokenResponse> {
    const redirectUri = this.callbackUrl(provider);
    let tokenUrl = 'https://oauth2.googleapis.com/token';
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
    });

    if (provider === 'google') {
      body.set('client_id', this.config.getOrThrow('GOOGLE_CLIENT_ID'));
      body.set('client_secret', this.config.getOrThrow('GOOGLE_CLIENT_SECRET'));
    } else if (provider === 'microsoft') {
      const tenant = this.config.get('MICROSOFT_TENANT_ID') ?? 'common';
      tokenUrl = `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`;
      body.set('client_id', this.config.getOrThrow('MICROSOFT_CLIENT_ID'));
      body.set('client_secret', this.config.getOrThrow('MICROSOFT_CLIENT_SECRET'));
      body.set('scope', 'openid profile email');
    } else {
      tokenUrl = 'https://appleid.apple.com/auth/token';
      body.set('client_id', this.config.getOrThrow('APPLE_CLIENT_ID'));
      body.set('client_secret', await this.appleClientSecret());
    }

    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body,
      signal: AbortSignal.timeout(15_000),
    });
    const payload = (await response.json()) as TokenResponse;
    if (!response.ok || payload.error) {
      this.logger.warn(`OAuth ${provider} token exchange failed with status ${response.status}`);
      throw new UnauthorizedException('Não foi possível concluir o login com o provedor.');
    }
    return payload;
  }

  private async appleClientSecret(): Promise<string> {
    const privateKey = (this.config.getOrThrow('APPLE_PRIVATE_KEY') as string).replace(/\\n/g, '\n');
    const key = await importPKCS8(privateKey, 'ES256');
    return new SignJWT({})
      .setProtectedHeader({ alg: 'ES256', kid: this.config.getOrThrow('APPLE_KEY_ID') })
      .setIssuer(this.config.getOrThrow('APPLE_TEAM_ID'))
      .setIssuedAt()
      .setExpirationTime('5m')
      .setAudience('https://appleid.apple.com')
      .setSubject(this.config.getOrThrow('APPLE_CLIENT_ID'))
      .sign(key);
  }

  private async verifyIdToken(
    provider: SupportedProvider,
    idToken: string,
    nonce: string,
  ): Promise<JWTPayload> {
    try {
      const { url, issuer, audience } = this.providerVerification(provider, idToken);
      let jwks = this.jwks.get(url);
      if (!jwks) {
        jwks = createRemoteJWKSet(new URL(url));
        const oldest = this.jwks.keys().next().value;
        if (this.jwks.size >= 32 && oldest) this.jwks.delete(oldest);
        this.jwks.set(url, jwks);
      }
      const { payload } = await jwtVerify(idToken, jwks, {
        audience,
        issuer,
        clockTolerance: 30,
        requiredClaims: ['exp', 'iat', 'sub', 'nonce'],
      });
      if (payload.nonce !== nonce) {
        throw new UnauthorizedException('Nonce inválido. Inicie o login novamente.');
      }
      return payload;
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      this.logger.warn(`ID token verification failed (${provider}).`);
      throw new UnauthorizedException('Identidade do provedor inválida ou expirada.');
    }
  }

  private providerVerification(provider: SupportedProvider, idToken: string) {
    if (provider === 'google') {
      return {
        url: 'https://www.googleapis.com/oauth2/v3/certs',
        issuer: ['https://accounts.google.com', 'accounts.google.com'],
        audience: this.config.getOrThrow('GOOGLE_CLIENT_ID'),
      };
    }
    if (provider === 'apple') {
      return {
        url: 'https://appleid.apple.com/auth/keys',
        issuer: 'https://appleid.apple.com',
        audience: this.config.getOrThrow('APPLE_CLIENT_ID'),
      };
    }
    const tenantId = decodeJwt(idToken).tid;
    if (typeof tenantId !== 'string' || !isUUID(tenantId)) {
      throw new UnauthorizedException('Tenant Microsoft inválido.');
    }
    const configured = this.config.get<string>('MICROSOFT_TENANT_ID')?.toLowerCase() ?? 'common';
    const tenant = tenantId.toLowerCase();
    const consumer = tenant === MICROSOFT_CONSUMER_TENANT;
    if (configured !== 'common' &&
      !(configured === 'organizations' && !consumer) &&
      !(configured === 'consumers' && consumer) &&
      configured !== tenant) {
      throw new UnauthorizedException('Tenant Microsoft não autorizado.');
    }
    const authority = 'https://login.microsoftonline.com/' + tenant;
    return {
      url: authority + '/discovery/v2.0/keys',
      issuer: authority + '/v2.0',
      audience: this.config.getOrThrow('MICROSOFT_CLIENT_ID'),
    };
  }

  private async findOrCreateUser(input: OAuthIdentity & { provider: AuthProvider }): Promise<OAuthSessionResult> {
    const existingAccount = await this.prisma.account.findUnique({
      where: {
        provider_providerAccountId: {
          provider: input.provider,
          providerAccountId: input.providerAccountId,
        },
      },
      include: { user: true },
    });

    let user: User;
    if (existingAccount) {
      user = existingAccount.user;
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          lastLoginAt: new Date(),
          name: user.name || input.name || 'Você',
          avatarUrl: user.avatarUrl ?? input.avatarUrl,
        },
      });
    } else {
      const byEmail = await this.prisma.user.findUnique({ where: { email: input.email } });
      if (byEmail) {
        throw new UnauthorizedException('Entre pelo método já associado a esta conta.');
      } else {
        const firstName = (input.name || 'minha').split(' ')[0] ?? 'minha';
        user = await this.prisma.user.create({
          data: {
            email: input.email,
            name: input.name || 'Você',
            avatarUrl: input.avatarUrl,
            accounts: {
              create: {
                provider: input.provider,
                providerAccountId: input.providerAccountId,
              },
            },
          },
        });
        await this.prisma.workspace.create({
          data: {
            name: `Vida de ${firstName}`,
            slug: await this.uniqueSlug(firstName),
            ownerId: user.id,
            plan: 'FREE',
            members: { create: { userId: user.id, role: 'OWNER' } },
            lifeProfile: { create: {} },
          },
        });
      }
    }

    let membership = await this.prisma.workspaceMember.findFirst({
      where: { userId: user.id },
      include: { workspace: true },
      orderBy: { createdAt: 'asc' },
    });

    if (!membership) {
      const firstName = (user.name || 'minha').split(' ')[0] ?? 'minha';
      const workspace = await this.prisma.workspace.create({
        data: {
          name: `Vida de ${firstName}`,
          slug: await this.uniqueSlug(firstName),
          ownerId: user.id,
          members: { create: { userId: user.id, role: 'OWNER' } },
          lifeProfile: { create: {} },
        },
      });
      membership = await this.prisma.workspaceMember.findFirstOrThrow({
        where: { userId: user.id, workspaceId: workspace.id },
        include: { workspace: true },
      });
    }

    const profile = await this.prisma.lifeProfile.findUnique({
      where: { workspaceId: membership.workspaceId },
      select: { onboardingCompleted: true },
    });
    if (!profile) {
      await this.prisma.lifeProfile.create({ data: { workspaceId: membership.workspaceId } });
    }

    return {
      user,
      workspace: membership.workspace,
      profileCompleted: Boolean(profile?.onboardingCompleted),
    };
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
}
