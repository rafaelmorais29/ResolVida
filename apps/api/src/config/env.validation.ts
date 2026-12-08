export interface Env {
  NODE_ENV?: string;
  DATABASE_URL?: string;
  JWT_SECRET?: string;
  JWT_EXPIRES_IN?: string;
  SESSION_COOKIE_NAME?: string;
  COOKIE_SECURE?: string;
  APP_PUBLIC_URL?: string;
  API_INTERNAL_URL?: string;
  AUTH_DEMO_ENABLED?: string;
  AI_PROVIDER?: string;
  OPENAI_API_KEY?: string;
  OPENAI_MODEL?: string;
  [key: string]: unknown;
}

export function validateEnv(config: Env): Env {
  if (!config.DATABASE_URL) {
    throw new Error(
      'DATABASE_URL is required. Copy .env.example to .env and configure PostgreSQL.',
    );
  }
  if (!config.JWT_SECRET) {
    throw new Error('JWT_SECRET is required.');
  }
  if (config.COOKIE_SECURE !== undefined && !['true', 'false'].includes(config.COOKIE_SECURE)) {
    throw new Error('COOKIE_SECURE must be true or false.');
  }
  if (config.NODE_ENV === 'production') {
    if (config.JWT_SECRET.trim().length < 32 || config.JWT_SECRET.trim().startsWith('dev-only-')) {
      throw new Error('Configure a unique JWT_SECRET with at least 32 characters in production.');
    }
    if (
      config.COOKIE_SECURE === 'false' &&
      !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/.test(config.APP_PUBLIC_URL ?? '')
    ) {
      throw new Error('Insecure cookies are permitted only on a loopback web URL.');
    }
  }
  if (config.AI_PROVIDER === 'openai' && !config.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is required when AI_PROVIDER=openai.');
  }
  if (config.STRIPE_SECRET_KEY && !config.STRIPE_WEBHOOK_SECRET) {
    throw new Error('STRIPE_WEBHOOK_SECRET is required when STRIPE_SECRET_KEY is configured.');
  }
  return config;
}
