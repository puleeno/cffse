import bcrypt from 'bcryptjs';
import type { PagesContext } from '../../_types';
import {
  buildCookieHeader,
  createSessionToken,
  isSameOriginRequest,
  timingSafeEqualStr,
} from './_shared';

const BCRYPT_PREFIX_RE = /^\$2[aby]\$/;

export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  if (!isSameOriginRequest(request)) {
    return Response.json({ error: 'Cross-origin request denied.' }, { status: 403 });
  }

  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
    return Response.json(
      {
        error: 'Set ADMIN_EMAIL and ADMIN_PASSWORD in Cloudflare Pages environment variables.',
        needsSetup: true,
      },
      { status: 503 },
    );
  }

  const body = (await request.json().catch(() => null)) as { email?: string; password?: string } | null;
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!email || !password) {
    return Response.json({ error: 'Vui lòng nhập đầy đủ email và mật khẩu.' }, { status: 400 });
  }

  const expectedEmail = env.ADMIN_EMAIL.trim().toLowerCase();
  const configuredPassword = env.ADMIN_PASSWORD;
  const [emailOk, passOk] = await Promise.all([
    timingSafeEqualStr(email, expectedEmail),
    BCRYPT_PREFIX_RE.test(configuredPassword)
      ? bcrypt.compare(password, configuredPassword)
      : timingSafeEqualStr(password, configuredPassword),
  ]);

  if (!emailOk || !passOk) {
    return Response.json({ error: 'Email hoặc mật khẩu không đúng.' }, { status: 401 });
  }

  const token = await createSessionToken(env, expectedEmail);
  if (!token) {
    return Response.json({ error: 'PASETO key not configured.' }, { status: 500 });
  }

  return new Response(JSON.stringify({ ok: true, user: { email: expectedEmail, role: 'admin' } }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Set-Cookie': buildCookieHeader(request, token),
    },
  });
}
