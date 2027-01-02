import type { PagesContext } from '../../_types';
import { buildCookieHeader, isSameOriginRequest } from './_shared';

export async function onRequestPost({ request }: PagesContext): Promise<Response> {
  if (!isSameOriginRequest(request)) {
    return Response.json({ error: 'Cross-origin request denied.' }, { status: 403 });
  }
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Set-Cookie': buildCookieHeader(request, '', true),
    },
  });
}
