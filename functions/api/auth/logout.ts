import type { PagesContext } from '../../_types';
import { buildCookieHeader } from './_shared';

export async function onRequestPost({ request }: PagesContext): Promise<Response> {
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Set-Cookie': buildCookieHeader(request, '', true),
    },
  });
}
