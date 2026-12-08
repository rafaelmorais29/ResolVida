import { jwtVerify } from 'jose';
import { NextResponse, type NextRequest } from 'next/server';

const COOKIE_NAME = process.env.SESSION_COOKIE_NAME ?? 'resolvida_session';
const protectedRoutes = [
  '/hoje',
  '/resolver',
  '/prioridades',
  '/metas',
  '/financas',
  '/calendario',
  '/rotina',
  '/insights',
  '/life-graph',
  '/perfil',
  '/onboarding',
  '/assinar',
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(COOKIE_NAME)?.value;
  const isProtected = protectedRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  if (!isProtected) return NextResponse.next();

  if (!token) {
    const login = new URL('/login', request.url);
    login.searchParams.set('next', pathname);
    return NextResponse.redirect(login);
  }

  const valid = await verifyToken(token);
  if (!valid) {
    const response = NextResponse.redirect(new URL('/login?error=session_expired', request.url));
    response.cookies.delete(COOKIE_NAME);
    return response;
  }

  return NextResponse.next();
}

async function verifyToken(token: string) {
  try {
    const secretValue = process.env.JWT_SECRET;
    if (!secretValue) return false;
    const secret = new TextEncoder().encode(secretValue);
    await jwtVerify(token, secret);
    return true;
  } catch {
    return false;
  }
}

export const config = {
  matcher: [
    '/hoje/:path*',
    '/resolver/:path*',
    '/prioridades/:path*',
    '/metas/:path*',
    '/financas/:path*',
    '/calendario/:path*',
    '/rotina/:path*',
    '/insights/:path*',
    '/life-graph/:path*',
    '/perfil/:path*',
    '/onboarding/:path*',
    '/assinar/:path*',
  ],
};
