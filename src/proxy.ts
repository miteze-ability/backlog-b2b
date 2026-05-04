import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const VALID_USER = 'abilityativacao';
const VALID_PASS = 'ability';
const AUTH_COOKIE = 'backlog_auth';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Rotas públicas
  if (pathname.startsWith('/api/login') || pathname.startsWith('/login')) {
    return NextResponse.next();
  }

  const authCookie = request.cookies.get(AUTH_COOKIE);

  if (!authCookie || authCookie.value !== `${VALID_USER}:authenticated`) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
