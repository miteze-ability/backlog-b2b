import { NextResponse } from 'next/server';

const AUTH_COOKIE = 'backlog_auth';

export async function POST() {
  const response = NextResponse.json({ success: true });
  response.cookies.set(AUTH_COOKIE, '', {
    maxAge: 0,
    path: '/',
  });
  return response;
}
