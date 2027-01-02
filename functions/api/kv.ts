import type { PagesContext } from '../_types';
import { getSessionUser, isSameOriginRequest } from './auth/_shared';

export async function onRequestGet({ env }: PagesContext): Promise<Response> {
  if (!env.PAGE_CACHE) {
    return Response.json({ entries: [], mode: 'unbound' });
  }

  const list = await env.PAGE_CACHE.list({ limit: 200 });
  const entries = await Promise.all(
    list.keys.map(async (item) => {
      const value = (await env.PAGE_CACHE!.get(item.name)) ?? '';
      return {
        key: item.name,
        value,
        contentType: String(item.metadata?.contentType || 'text/plain'),
        updatedAt: String(item.metadata?.updatedAt || new Date().toISOString()),
        sizeBytes: Number(item.metadata?.sizeBytes) || new TextEncoder().encode(value).length,
      };
    }),
  );

  return Response.json({ entries });
}

export async function onRequestDelete({ request, env }: PagesContext): Promise<Response> {
  if (!isSameOriginRequest(request)) {
    return Response.json({ error: 'Cross-origin request denied.' }, { status: 403 });
  }
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
    return Response.json({ error: 'Authentication not configured' }, { status: 403 });
  }
  const user = await getSessionUser(request, env);
  if (!user) {
    return Response.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (!env.PAGE_CACHE) {
    return Response.json({ ok: true, remaining: 0, mode: 'unbound' });
  }

  const url = new URL(request.url);
  const key = url.searchParams.get('key');
  if (key) {
    await env.PAGE_CACHE.delete(key);
  } else {
    const list = await env.PAGE_CACHE.list({ limit: 200 });
    await Promise.all(list.keys.map((item) => env.PAGE_CACHE!.delete(item.name)));
  }

  const remaining = await env.PAGE_CACHE.list({ limit: 200 });
  return Response.json({ ok: true, remaining: remaining.keys.length });
}
