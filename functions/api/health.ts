import type { PagesContext } from '../_types';

export async function onRequestGet({ env }: PagesContext): Promise<Response> {
  return Response.json({
    ok: true,
    mode: 'cloudflare-pages',
    domain: env.SITE_DOMAIN || 'cffse.pages.dev',
    bindings: {
      d1: Boolean(env.DB),
      kv: Boolean(env.PAGE_CACHE),
      r2: Boolean(env.MEDIA_BUCKET),
    },
  });
}
