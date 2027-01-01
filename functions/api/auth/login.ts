import type { PagesContext } from '../../_types';
import { buildCookieHeader, createSessionToken, timingSafeEqualStr } from './_shared';

export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
    return Response.json(
      { error: 'Set ADMIN_EMAIL and ADMIN_PASSWORD in Cloudflare Pages environment variables.' },
      { status: 503 },
    );
  }

  const body = (await request.json().catch(() => null)) as { email?: string; password?: string } | null;
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!email || !password) {
    return Response.json({ error: 'Email and password are required.' }, { status: 400 });
  }

  const expectedEmail = env.ADMIN_EMAIL.trim().toLowerCase();
  const [emailOk, passOk] = await Promise.all([
    timingSafeEqualStr(email, expectedEmail),
    timingSafeEqualStr(password, env.ADMIN_PASSWORD),
  ]);

  if (!emailOk || !passOk) {
    return Response.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  const token = await createSessionToken(env, expectedEmail);
  if (!token) {
    return Response.json({ error: 'Session secret not configured.' }, { status: 500 });
  }

  return new Response(JSON.stringify({ ok: true, user: { email: expectedEmail, role: 'admin' } }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Set-Cookie': buildCookieHeader(request, token),
    },
  });
}
