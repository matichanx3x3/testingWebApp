import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  clearFailedLogins,
  createSessionToken,
  getSessionSecret,
  isLoginRateLimited,
  recordFailedLogin,
  SESSION_COOKIE_NAME,
  verifyCredentials,
} from '@/lib/auth';

const LoginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

function getClientKey(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return req.headers.get('x-real-ip')?.trim() || 'local';
}

export async function POST(req: NextRequest) {
  const clientKey = getClientKey(req);
  if (isLoginRateLimited(clientKey)) {
    return NextResponse.json(
      {
        code: 'RATE_LIMITED',
        message: 'Demasiados intentos fallidos. Inténtalo de nuevo en unos minutos.',
      },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { code: 'VALIDATION', message: 'JSON inválido' },
      { status: 400 }
    );
  }

  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: 'VALIDATION', message: 'Usuario y contraseña requeridos' },
      { status: 400 }
    );
  }

  const { username, password } = parsed.data;
  if (!verifyCredentials(username, password)) {
    recordFailedLogin(clientKey);
    return NextResponse.json(
      { code: 'UNAUTHORIZED', message: 'Credenciales inválidas' },
      { status: 401 }
    );
  }

  clearFailedLogins(clientKey);
  const token = createSessionToken(username, getSessionSecret());
  const res = NextResponse.json({ ok: true, username });
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
