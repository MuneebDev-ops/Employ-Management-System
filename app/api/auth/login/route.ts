import { NextResponse } from 'next/server';
import { getDatabase } from '@/lib/mongodb';
import { createSession, hashPassword, sessionCookieName, verifyPassword } from '@/lib/auth';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!email || !password) {
    return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
  }

  const db = await getDatabase();
  const users = db.collection('users');
  let user = await users.findOne({ email });

  if (!user) {
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@test.com').trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
    if (email === adminEmail) {
      await users.insertOne({
        email: adminEmail,
        passwordHash: hashPassword(adminPassword),
        role: 'admin',
        createdAt: new Date(),
      });
      user = await users.findOne({ email });
    }
  }

  if (!user || typeof user.passwordHash !== 'string' || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
  }

  const response = NextResponse.json({ email });
  response.cookies.set(sessionCookieName(), createSession(email), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 24 * 60 * 60,
  });
  return response;
}
