import { NextRequest, NextResponse } from 'next/server';

const VALID_USER = 'abilityativacao';
const VALID_PASS = 'ability';
const AUTH_COOKIE = 'backlog_auth';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { username, password } = body;

  if (username === VALID_USER && password === VALID_PASS) {
    const response = NextResponse.json({ success: true });
    response.cookies.set(AUTH_COOKIE, `${VALID_USER}:authenticated`, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 dias
      path: '/',
    });
    return response;
  }

  return NextResponse.json(
    { success: false, message: 'Usuário ou senha inválidos' },
    { status: 401 }
  );
}
