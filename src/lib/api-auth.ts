import { NextRequest, NextResponse } from 'next/server';
import { getSessionSecret, SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth';

export function requireAdminSession(
  req: NextRequest
): { username: string } | NextResponse {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token, getSessionSecret());
  if (!session) {
    return NextResponse.json(
      { code: 'UNAUTHORIZED', message: 'Sesión de administrador requerida' },
      { status: 401 }
    );
  }
  return { username: session.username };
}
