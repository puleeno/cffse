import type { PagesContext } from '../../_types';
import { getSessionUser, isSameOriginRequest } from '../auth/_shared';

const SITE_ROW_ID = 'default';

export async function onRequestGet({ env }: PagesContext): Promise<Response> {
  if (!env.DB) {
    return Response.json({ site: null, kvCache: [], mode: 'unbound' });
  }

  try {
    const siteRow = await env.DB.prepare('SELECT * FROM sites WHERE id = ?')
      .bind(SITE_ROW_ID)
      .first<Record<string, unknown>>();

    if (!siteRow) {
      return Response.json({ site: null, kvCache: [] });
    }

    const pagesRes = await env.DB.prepare('SELECT * FROM pages ORDER BY slug ASC').all<
      Record<string, unknown>
    >();
    const mediaRes = await env.DB.prepare(
      'SELECT * FROM media ORDER BY uploaded_at DESC',
    ).all<Record<string, unknown>>();
    const depRes = await env.DB.prepare(
      'SELECT * FROM deployments ORDER BY version DESC',
    ).all<Record<string, unknown>>();

    const pages = pagesRes.results.map((r) => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      description: r.description,
      status: r.status,
      updatedAt: r.updated_at,
      blocks: JSON.parse(String(r.blocks_json || '[]')),
    }));

    const media = mediaRes.results.map((r) => ({
      id: r.id,
      key: r.r2_key,
      name: r.name,
      mimeType: r.mime_type,
      sizeBytes: r.size_bytes,
      width: r.width,
      height: r.height,
      alt: r.alt,
      uploadedAt: r.uploaded_at,
      url: '',
    }));

    const deployments = depRes.results.map((r) => ({
      id: r.id,
      version: r.version,
      note: r.note,
      pageCount: r.page_count,
      totalBytes: r.total_bytes,
      createdAt: r.created_at,
      snapshot: JSON.parse(String(r.snapshot_json || '{}')),
    }));

    return Response.json({
      site: {
        siteName: siteRow.site_name,
        domain: siteRow.domain,
        activeVersion: siteRow.active_version,
        lastSavedAt: siteRow.updated_at,
        theme: JSON.parse(String(siteRow.theme_json || '{}')),
        header: JSON.parse(String(siteRow.header_json || '{}')),
        footer: JSON.parse(String(siteRow.footer_json || '{}')),
        pages,
        media,
        deployments,
      },
    });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'D1 read failed' },
      { status: 500 },
    );
  }
}

export async function onRequestPut({ request, env }: PagesContext): Promise<Response> {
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
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || !Array.isArray(body.pages)) {
    return Response.json({ error: 'Invalid site payload' }, { status: 400 });
  }

  const now = new Date().toISOString();

  if (env.DB) {
    const statements = [
      env.DB.prepare(
        `INSERT INTO sites (id, site_name, domain, theme_json, header_json, footer_json, active_version, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           site_name = excluded.site_name,
           domain = excluded.domain,
           theme_json = excluded.theme_json,
           header_json = excluded.header_json,
           footer_json = excluded.footer_json,
           active_version = excluded.active_version,
           updated_at = excluded.updated_at`,
      ).bind(
        SITE_ROW_ID,
        String(body.siteName || 'cffse'),
        String(body.domain || env.SITE_DOMAIN || 'cffse.pages.dev'),
        JSON.stringify(body.theme ?? {}),
        JSON.stringify(body.header ?? {}),
        JSON.stringify(body.footer ?? {}),
        Number(body.activeVersion) || 1,
        now,
      ),
    ];

    statements.push(env.DB.prepare('DELETE FROM pages'));
    for (const rawPage of body.pages) {
      const p = rawPage as Record<string, unknown>;
      statements.push(
        env.DB.prepare(
          `INSERT INTO pages (id, slug, title, description, status, blocks_json, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        ).bind(
          String(p.id),
          String(p.slug),
          String(p.title),
          String(p.description || ''),
          String(p.status || 'draft'),
          JSON.stringify(p.blocks ?? []),
          String(p.updatedAt || now),
        ),
      );
    }

    if (Array.isArray(body.media)) {
      statements.push(env.DB.prepare('DELETE FROM media'));
      for (const rawMedia of body.media) {
        const m = rawMedia as Record<string, unknown>;
        statements.push(
          env.DB.prepare(
            `INSERT INTO media (id, r2_key, name, mime_type, size_bytes, width, height, alt, uploaded_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          ).bind(
            String(m.id),
            String(m.key),
            String(m.name),
            String(m.mimeType || 'application/octet-stream'),
            Number(m.sizeBytes) || 0,
            Number(m.width) || 0,
            Number(m.height) || 0,
            String(m.alt || ''),
            String(m.uploadedAt || now),
          ),
        );
      }
    }

    if (Array.isArray(body.deployments)) {
      statements.push(env.DB.prepare('DELETE FROM deployments'));
      for (const rawDep of body.deployments) {
        const d = rawDep as Record<string, unknown>;
        statements.push(
          env.DB.prepare(
            `INSERT INTO deployments (id, version, note, page_count, total_bytes, snapshot_json, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
          ).bind(
            String(d.id),
            Number(d.version) || 1,
            String(d.note || ''),
            Number(d.pageCount) || 0,
            Number(d.totalBytes) || 0,
            JSON.stringify(d.snapshot ?? {}),
            String(d.createdAt || now),
          ),
        );
      }
    }

    await env.DB.batch(statements);
  }

  if (env.PAGE_CACHE && Array.isArray(body.kvCache)) {
    for (const rawEntry of body.kvCache) {
      const entry = rawEntry as Record<string, unknown>;
      if (typeof entry.key === 'string') {
        await env.PAGE_CACHE.put(entry.key, String(entry.value ?? ''), {
          metadata: {
            contentType: String(entry.contentType || 'text/plain'),
            updatedAt: String(entry.updatedAt || now),
            sizeBytes: Number(entry.sizeBytes) || 0,
          },
        });
      }
    }
  }

  return Response.json({
    ok: true,
    lastSavedAt: now,
    persisted: {
      d1: Boolean(env.DB),
      kv: Boolean(env.PAGE_CACHE),
    },
  });
}
