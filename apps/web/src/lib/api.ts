export class ApiError extends Error {
  status: number;
  code?: string;
  upgradeTo?: string;

  constructor(message: string, status: number, code?: string, upgradeTo?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.upgradeTo = upgradeTo;
  }
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(`/v1${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'content-type': 'application/json',
      ...(init.headers ?? {}),
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const body = payload as {
      message?: string | string[];
      code?: string;
      upgradeTo?: string;
    };
    const message = Array.isArray(body.message)
      ? body.message.join(' ')
      : body.message ?? 'Não foi possível concluir agora.';
    throw new ApiError(message, response.status, body.code, body.upgradeTo);
  }
  return payload as T;
}

export const api = {
  get: <T>(path: string) => apiFetch<T>(path),
  post: <T>(path: string, body?: unknown) =>
    apiFetch<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) }),
  patch: <T>(path: string, body?: unknown) =>
    apiFetch<T>(path, { method: 'PATCH', body: body === undefined ? undefined : JSON.stringify(body) }),
  delete: <T>(path: string) => apiFetch<T>(path, { method: 'DELETE' }),
};
