import type { Env } from '../../_types';
import {
  encodePaserkV4FromBytes,
  isPaserkV4Local,
  pasetoV4,
  type LocalV4Key,
  type PaserkV4Local,
} from './_pasetoV4';

export const SESSION_COOKIE = 'cffse_paseto';
export const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 7;

export interface SessionUser {
  email: string;
  role: 'admin';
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

async function resolvePasetoKey(env: Env): Promise<LocalV4Key | null> {
  const explicitKey = env.PASETO_KEY?.trim();
  if (explicitKey && isPaserkV4Local(explicitKey)) {
    return pasetoV4.ImportKey(explicitKey);
  }
  const secret = explicitKey || env.SESSION_SECRET?.trim() || (env.ADMIN_PASSWORD ? `cffse-edge:${env.ADMIN_PASSWORD}` : '');
  if (!secret) return null;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  const paserk: PaserkV4Local = encodePaserkV4FromBytes(new Uint8Array(digest));
  return pasetoV4.ImportKey(paserk);
}

export async function createSessionToken(env: Env, email: string): Promise<string | null> {
  const key = await resolvePasetoKey(env);
  if (!key) return null;
  const exp = new Date(Date.now() + SESSION_MAX_AGE_SEC * 1000).toISOString();
  return pasetoV4.Encrypt(key, { sub: email, role: 'admin', exp });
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
  const cookies = parseCookies(request.headers.get('Cookie'));
  const token = cookies[SESSION_COOKIE];
  if (!token || !token.startsWith('v4.local.')) return null;
  try {
    const key = await resolvePasetoKey(env);
    if (!key) return null;
    const { claims } = await pasetoV4.Decrypt(key, token);
    const sub = typeof claims.sub === 'string' ? claims.sub : '';
    const exp = typeof claims.exp === 'string' ? Date.parse(claims.exp) : NaN;
    if (!sub || Number.isNaN(exp) || exp < Date.now()) {
      return null;
    }
    return { email: sub, role: 'admin' };
  } catch {
    return null;
  }
}

export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  if (request.headers.get('X-Requested-With')) return true;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const forwardedHost = request.headers.get('X-Forwarded-Host')?.split(',')[0].trim().toLowerCase() || '';
    const host = (forwardedHost || request.headers.get('Host') || new URL(request.url).host).toLowerCase();
    return Boolean(host) && originHost === host;
  } catch {
    return false;
  }
}

export function buildCookieHeader(request: Request, token: string, clear = false): string {
  const isHttps = request.url.startsWith('https://');
  const parts = [
    `${SESSION_COOKIE}=${clear ? '' : encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
    `Max-Age=${clear ? 0 : SESSION_MAX_AGE_SEC}`,
  ];
  if (isHttps) {
    parts.push('Secure', 'Partitioned');
  }
  return parts.join('; ');
}
