import type { Env } from '../../_types';

export const SESSION_COOKIE = 'cffse_session';
export const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 7;

export interface SessionUser {
  email: string;
  role: 'admin';
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  return atob(padded);
}

async function hmacSign(secret: string, data: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
  return toBase64Url(new Uint8Array(sig));
}

export async function timingSafeEqualStr(a: string, b: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(a)),
    crypto.subtle.digest('SHA-256', encoder.encode(b)),
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < bytesA.length; i += 1) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

function getSecret(env: Env): string | null {
  if (env.SESSION_SECRET) return env.SESSION_SECRET;
  if (env.ADMIN_PASSWORD) return `cffse-edge:${env.ADMIN_PASSWORD}`;
  return null;
}

export async function createSessionToken(env: Env, email: string): Promise<string | null> {
  const secret = getSecret(env);
  if (!secret) return null;
  const encoder = new TextEncoder();
  const payload = toBase64Url(
    encoder.encode(JSON.stringify({ email, exp: Date.now() + SESSION_MAX_AGE_SEC * 1000 })),
  );
  const sig = await hmacSign(secret, payload);
  return `${payload}.${sig}`;
}

function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    out[key] = decodeURIComponent(val);
  }
  return out;
}

export async function getSessionUser(request: Request, env: Env): Promise<SessionUser | null> {
  const secret = getSecret(env);
  if (!secret) return null;
  const cookies = parseCookies(request.headers.get('Cookie'));
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;
  const dot = token.indexOf('.');
  if (dot === -1) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expectedSig = await hmacSign(secret, payload);
  if (!(await timingSafeEqualStr(sig, expectedSig))) return null;
  try {
    const decoded = JSON.parse(fromBase64Url(payload)) as { email?: string; exp?: number };
    if (!decoded.email || typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
      return null;
    }
    return { email: decoded.email, role: 'admin' };
  } catch {
    return null;
  }
}

export function buildCookieHeader(request: Request, token: string, clear = false): string {
  const isHttps = request.url.startsWith('https://');
  const parts = [
    `${SESSION_COOKIE}=${clear ? '' : encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${clear ? 0 : SESSION_MAX_AGE_SEC}`,
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}
