import type { PagesContext } from '../_types';

export async function onRequestGet({ env }: PagesContext): Promise<Response> {
  if (!env.MEDIA_BUCKET) {
    return Response.json({ objects: [], mode: 'unbound' });
  }

  const res = await env.MEDIA_BUCKET.list({ limit: 200 });
  const objects = res.objects.map((obj) => ({
    key: obj.key,
    name: obj.key.split('/').pop() || obj.key,
    mimeType: obj.httpMetadata?.contentType || 'application/octet-stream',
    sizeBytes: obj.size,
    uploadedAt: obj.uploaded.toISOString(),
  }));

  return Response.json({ objects });
}
