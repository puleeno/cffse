import type { PagesContext } from '../_types';

export async function onRequestGet({ env, params }: PagesContext): Promise<Response> {
  if (!env.PAGE_CACHE) {
    return new Response('KV namespace PAGE_CACHE is not bound yet.', { status: 404 });
  }

  const rawSlug = Array.isArray(params.slug) ? params.slug.join('/') : params.slug || 'index';
  const slug = rawSlug === 'index' ? '/' : `/${rawSlug.replace(/^\/+/, '')}`;
  const html = await env.PAGE_CACHE.get(`page:html:${slug}`);

  if (!html) {
    return new Response('Page not found in KV cache. Publish the site to warm cache.', {
      status: 404,
    });
  }

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=3600',
    },
  });
}
