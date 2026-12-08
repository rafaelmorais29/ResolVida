import { createOpaqueToken, hashPassword, hashToken, verifyPassword } from './password';

describe('password helpers', () => {
  it('gera hashes scrypt com salt individual', async () => {
    const first = await hashPassword('uma-senha-segura');
    const second = await hashPassword('uma-senha-segura');

    expect(first).toMatch(/^scrypt\$[a-f0-9]+\$[a-f0-9]+$/);
    expect(first).not.toBe(second);
  });

  it('valida a senha correta e rejeita a incorreta', async () => {
    const hash = await hashPassword('resolvida-demo');

    await expect(verifyPassword('resolvida-demo', hash)).resolves.toBe(true);
    await expect(verifyPassword('resolvida-demo!', hash)).resolves.toBe(false);
  });

  it('rejeita hashes ausentes ou malformados sem lançar exceção', async () => {
    await expect(verifyPassword('qualquer', null)).resolves.toBe(false);
    await expect(verifyPassword('qualquer', undefined)).resolves.toBe(false);
    await expect(verifyPassword('qualquer', 'texto-simples')).resolves.toBe(false);
    await expect(verifyPassword('qualquer', 'scrypt$sem-hash')).resolves.toBe(false);
    await expect(verifyPassword('qualquer', 'bcrypt$abc$def')).resolves.toBe(false);
  });

  it('gera tokens opacos diferentes a cada chamada', () => {
    const tokens = new Set(Array.from({ length: 20 }, () => createOpaqueToken()));

    expect(tokens.size).toBe(20);
    for (const token of tokens) {
      expect(token.length).toBeGreaterThanOrEqual(40);
      expect(token).not.toMatch(/[+/=]/);
    }
  });

  it('produz o mesmo hash SHA-256 para o mesmo token', () => {
    const token = createOpaqueToken();

    expect(hashToken(token)).toBe(hashToken(token));
    expect(hashToken(token)).toMatch(/^[a-f0-9]{64}$/);
    expect(hashToken(token)).not.toBe(hashToken(createOpaqueToken()));
  });
});
