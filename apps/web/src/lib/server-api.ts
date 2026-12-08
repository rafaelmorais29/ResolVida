import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ApiError } from './api';

const API_INTERNAL_URL = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';

export async function serverFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const cookieStore = await cookies();
  const session = cookieStore.get(process.env.SESSION_COOKIE_NAME ?? 'resolvida_session');
  const response = await fetch(`${API_INTERNAL_URL}/v1${path}`, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(session ? { cookie: `${session.name}=${encodeURIComponent(session.value)}` } : {}),
      ...(init.headers ?? {}),
    },
    cache: 'no-store',
  });
  if (response.status === 401) redirect('/login');
  if (!response.ok) {
    throw new ApiError('Não foi possível carregar os dados.', response.status);
  }
  return (await response.json()) as T;
}

export const serverApi = {
  get: <T>(path: string) => serverFetch<T>(path),
  post: <T>(path: string, body?: unknown) =>
    serverFetch<T>(path, {
      method: 'POST',
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
};
