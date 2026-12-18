import { createHmac, scryptSync, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';

const SESSION_COOKIE = 'employee_session';

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value) throw new Error('AUTH_SECRET is not configured');
  return value;
}

export function hashPassword(password: string): string {
  const salt = `${Date.now()}-${Math.random()}`;
  const digest = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${digest}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, digest] = stored.split(':');
  if (!salt || !digest) return false;
  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(digest, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function createSession(email: string): string {
  const payload = Buffer.from(JSON.stringify({
    email,
    expiresAt: Date.now() + 24 * 60 * 60 * 1000,
  })).toString('base64url');
  const signature = createHmac('sha256', secret()).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function readSession(session: string | undefined): { email: string } | null {
  if (!session) return null;
  const [payload, signature, ...extra] = session.split('.');
  if (!payload || !signature || extra.length) return null;

  const expected = createHmac('sha256', secret()).update(payload).digest('base64url');
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) {
    return null;
  }

  try {
    const value = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (typeof value.email !== 'string' || typeof value.expiresAt !== 'number' || value.expiresAt < Date.now()) {
      return null;
    }
    return { email: value.email };
  } catch {
    return null;
  }
}

export async function getSession() {
  const cookieStore = await cookies();
  return readSession(cookieStore.get(SESSION_COOKIE)?.value);
}

export function sessionCookieName() {
  return SESSION_COOKIE;
}
