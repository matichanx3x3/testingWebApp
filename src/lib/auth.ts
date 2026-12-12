import crypto from 'node:crypto';

export const SESSION_COOKIE_NAME = 'webhub_session';
const DEFAULT_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 días

function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getSessionSecret(env: NodeJS.ProcessEnv = process.env): string {
  const secret = env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    if (env.NODE_ENV === 'production') {
      throw new Error('SESSION_SECRET debe tener al menos 16 caracteres en producción');
    }
    return 'dev-only-insecure-session-secret';
  }
  return secret;
}

export function verifyCredentials(
  username: string,
  password: string,
  env: NodeJS.ProcessEnv = process.env
): boolean {
  const expectedUser = env.ADMIN_USER ?? 'admin';
  const expectedPass = env.ADMIN_PASSWORD ?? '';
  if (!expectedPass) return false;
  return timingSafeCompare(username, expectedUser) && timingSafeCompare(password, expectedPass);
}

export function createSessionToken(
  username: string,
  secret: string,
  nowMs = Date.now(),
  ttlSeconds = DEFAULT_TTL_SECONDS
): string {
  const exp = Math.floor(nowMs / 1000) + ttlSeconds;
  const payload = Buffer.from(JSON.stringify({ u: username, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined | null,
  secret: string,
  nowMs = Date.now()
): { username: string; exp: number } | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  if (!timingSafeCompare(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      u?: unknown;
      exp?: unknown;
    };
    if (typeof parsed.u !== 'string' || typeof parsed.exp !== 'number') return null;
    if (parsed.exp <= Math.floor(nowMs / 1000)) return null;
    return { username: parsed.u, exp: parsed.exp };
  } catch {
    return null;
  }
}

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutos
const MAX_FAILED_ATTEMPTS = 10;

interface AttemptBucket {
  count: number;
  resetAt: number;
}

const failedLoginAttempts = new Map<string, AttemptBucket>();

export function resetLoginRateLimit(): void {
  failedLoginAttempts.clear();
}

export function isLoginRateLimited(clientKey: string, now = Date.now()): boolean {
  const bucket = failedLoginAttempts.get(clientKey);
  if (!bucket) return false;
  if (now >= bucket.resetAt) {
    failedLoginAttempts.delete(clientKey);
    return false;
  }
  return bucket.count >= MAX_FAILED_ATTEMPTS;
}

export function recordFailedLogin(clientKey: string, now = Date.now()): void {
  const existing = failedLoginAttempts.get(clientKey);
  if (!existing || now >= existing.resetAt) {
    failedLoginAttempts.set(clientKey, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else {
    existing.count += 1;
  }
}

export function clearFailedLogins(clientKey: string): void {
  failedLoginAttempts.delete(clientKey);
}
