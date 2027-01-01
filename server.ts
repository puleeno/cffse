import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// In-memory stubs representing Cloudflare D1, KV, and R2 bindings.
// The client also mirrors changes to localStorage so edits survive refreshes.
interface StoredKvEntry {
  key: string;
  value: string;
  contentType: string;
  updatedAt: string;
  sizeBytes: number;
}

interface StoredSiteRecord {
  siteName: string;
  domain: string;
  activeVersion: number;
  lastSavedAt: string;
  pageCount: number;
  pages: unknown[];
  deployments: unknown[];
  media: unknown[];
  theme: unknown;
  header: unknown;
  footer: unknown;
}

let d1SiteState: StoredSiteRecord | null = null;
const kvStore = new Map<string, StoredKvEntry>();
const r2Store = new Map<string, { key: string; name: string; mimeType: string; sizeBytes: number; uploadedAt: string }>();

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Health / runtime binding summary
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      mode: 'in-memory-stub',
      bindings: {
        d1: d1SiteState ? 'hydrated' : 'ready',
        kvKeys: kvStore.size,
        r2Objects: r2Store.size,
      },
    });
  });

  // D1: fetch persisted state if hydrated in this server process
  app.get('/api/d1/site', (_req, res) => {
    res.json({
      site: d1SiteState,
      kvCache: Array.from(kvStore.values()),
    });
  });

  // D1: save site draft state
  app.put('/api/d1/site', (req, res) => {
    const body = req.body;
    if (!body || typeof body !== 'object' || !Array.isArray(body.pages)) {
      res.status(400).json({ error: 'Invalid site payload' });
      return;
    }

    const now = new Date().toISOString();
    d1SiteState = {
      siteName: String(body.siteName || 'cffse'),
      domain: String(body.domain || 'site.example.workers.dev'),
      activeVersion: Number(body.activeVersion) || 1,
      lastSavedAt: now,
      pageCount: body.pages.length,
      pages: body.pages,
      deployments: Array.isArray(body.deployments) ? body.deployments : [],
      media: Array.isArray(body.media) ? body.media : [],
      theme: body.theme ?? {},
      header: body.header ?? {},
      footer: body.footer ?? {},
    };

    if (Array.isArray(body.kvCache)) {
      kvStore.clear();
      for (const entry of body.kvCache) {
        if (entry && typeof entry.key === 'string') {
          kvStore.set(entry.key, {
            key: entry.key,
            value: String(entry.value ?? ''),
            contentType: String(entry.contentType || 'text/plain'),
            updatedAt: String(entry.updatedAt || now),
            sizeBytes: Number(entry.sizeBytes) || 0,
          });
        }
      }
    }

    if (Array.isArray(body.media)) {
      r2Store.clear();
      for (const item of body.media) {
        if (item && typeof item.key === 'string') {
          r2Store.set(item.key, {
            key: item.key,
            name: String(item.name || item.key),
            mimeType: String(item.mimeType || 'application/octet-stream'),
            sizeBytes: Number(item.sizeBytes) || 0,
            uploadedAt: String(item.uploadedAt || now),
          });
        }
      }
    }

    res.json({ ok: true, lastSavedAt: now });
  });

  // KV: list cached entries
  app.get('/api/kv', (_req, res) => {
    res.json({ entries: Array.from(kvStore.values()) });
  });

  // KV: purge all or a single key
  app.delete('/api/kv', (req, res) => {
    const key = typeof req.query.key === 'string' ? req.query.key : null;
    if (key) {
      kvStore.delete(key);
    } else {
      kvStore.clear();
    }
    res.json({ ok: true, remaining: kvStore.size });
  });

  // R2: list stored asset keys
  app.get('/api/r2', (_req, res) => {
    res.json({ objects: Array.from(r2Store.values()) });
  });

  // Serve cached HTML directly from KV (simulated Worker route)
  app.get('/edge/:slug', (req, res) => {
    const slug = req.params.slug === 'index' ? '/' : `/${req.params.slug}`;
    const entry = kvStore.get(`page:html:${slug}`);
    if (!entry) {
      res.status(404).send('Page not found in KV cache. Publish the site to warm cache.');
      return;
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(entry.value);
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/edge/')) {
        next();
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[cffse] listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[cffse] failed to start server:', err);
  process.exit(1);
});
