import { Global, Injectable, Logger, Module, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

/**
 * Cache tolerante a falhas. Redis é usado quando disponível; memória é o fallback
 * para desenvolvimento local. Nenhuma leitura/escrita pode derrubar a experiência.
 */
@Injectable()
export class CacheService implements OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private readonly memory = new Map<string, { value: string; expiresAt: number }>();
  private readonly redis?: Redis;
  private warned = false;

  constructor(config: ConfigService) {
    const url = config.get<string>('REDIS_URL');
    if (url && config.get<string>('CACHE_DISABLED') !== 'true') {
      this.redis = new Redis(url, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        enableOfflineQueue: false,
        retryStrategy: () => null,
      });
      this.redis.on('error', (error) => {
        if (!this.warned) {
          this.warned = true;
          this.logger.warn(`Redis indisponível; usando cache em memória (${error.message})`);
        }
      });
    }
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const raw = this.redis ? await this.redis.get(key) : this.memory.get(key)?.value ?? null;
      if (!raw) return null;
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async set(key: string, value: unknown, ttlSeconds = 300): Promise<void> {
    const raw = JSON.stringify(value);
    try {
      if (this.redis) {
        await this.redis.set(key, raw, 'EX', ttlSeconds);
        return;
      }
      this.memory.set(key, { value: raw, expiresAt: Date.now() + ttlSeconds * 1000 });
    } catch {
      this.memory.set(key, { value: raw, expiresAt: Date.now() + ttlSeconds * 1000 });
    }
  }

  async del(key: string): Promise<void> {
    try {
      if (this.redis) await this.redis.del(key);
      this.memory.delete(key);
    } catch {
      this.memory.delete(key);
    }
  }

  async incr(key: string, ttlSeconds = 60): Promise<number> {
    try {
      if (this.redis) {
        const value = await this.redis.incr(key);
        if (value === 1) await this.redis.expire(key, ttlSeconds);
        return value;
      }
    } catch {
      /* fallback below */
    }
    const current = this.memory.get(key);
    if (!current || current.expiresAt < Date.now()) {
      this.memory.set(key, { value: '1', expiresAt: Date.now() + ttlSeconds * 1000 });
      return 1;
    }
    const next = Number(current.value) + 1;
    this.memory.set(key, { value: String(next), expiresAt: current.expiresAt });
    return next;
  }

  async onModuleDestroy() {
    if (this.redis) await this.redis.quit().catch(() => undefined);
  }
}

@Global()
@Module({
  providers: [CacheService],
  exports: [CacheService],
})
export class CacheModule {}
