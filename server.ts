import express from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  encodePaserkV4FromBytes,
  isPaserkV4Local,
  pasetoV4,
  type LocalV4Key,
  type PaserkV4Local,
} from './functions/api/auth/_pasetoV4';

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

interface SiteBootstrapMeta {
  siteName: string;
  domain: string;
  tagline: string;
}

interface AdminAccount {
  email: string;
  passwordHash: string;
  createdAt: string;
  pasetoKey?: PaserkV4Local;
  site?: SiteBootstrapMeta;
}

const BCRYPT_ROUNDS = 12;
const BCRYPT_PREFIX_RE = /^\$2[aby]\$/;
const MIN_PASSWORD_LEN = 8;
const SESSION_COOKIE = 'cffse_paseto';
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 days
const DATA_DIR = path.resolve(__dirname, '.data');
const ADMIN_FILE = path.join(DATA_DIR, 'admin.json');

function isBcryptHash(value: string): boolean {
  return BCRYPT_PREFIX_RE.test(value);
}

function derivePaserkFromSecret(secret: string): PaserkV4Local {
  const digest = crypto.createHash('sha256').update(secret).digest();
  return encodePaserkV4FromBytes(digest);
}

function sanitizeSiteMeta(input: unknown): SiteBootstrapMeta | null {
  if (!input || typeof input !== 'object') return null;
  const raw = input as Record<string, unknown>;
  const siteName = typeof raw.siteName === 'string' ? raw.siteName.trim() : '';
  const domain = typeof raw.domain === 'string' ? raw.domain.trim() : '';
  const tagline = typeof raw.tagline === 'string' ? raw.tagline.trim() : '';
  if (!siteName) return null;
  return {
    siteName: siteName.slice(0, 80),
    domain: (domain || 'cffse.pages.dev').slice(0, 120),
    tagline: tagline.slice(0, 200),
  };
}

function loadAdminFromDisk(): AdminAccount | null {
  try {
    if (!fs.existsSync(ADMIN_FILE)) return null;
    const raw = fs.readFileSync(ADMIN_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<AdminAccount>;
    if (
      typeof parsed.email === 'string' &&
      parsed.email.includes('@') &&
      typeof parsed.passwordHash === 'string' &&
      isBcryptHash(parsed.passwordHash)
    ) {
      return {
        email: parsed.email.trim().toLowerCase(),
        passwordHash: parsed.passwordHash,
        createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString(),
        pasetoKey: typeof parsed.pasetoKey === 'string' && isPaserkV4Local(parsed.pasetoKey)
          ? parsed.pasetoKey
          : undefined,
        site: sanitizeSiteMeta(parsed.site) ?? undefined,
      };
    }
  } catch {
    // Ignore corrupted admin file and require fresh setup
  }
  return null;
}

function saveAdminToDisk(account: AdminAccount): void {
  fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  const tmpFile = `${ADMIN_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(account, null, 2), { mode: 0o600 });
  fs.renameSync(tmpFile, ADMIN_FILE);
}

let envConfigured = false;
let adminAccount: AdminAccount | null = null;

const envEmail = process.env.ADMIN_EMAIL?.trim() ?? '';
const envPass = process.env.ADMIN_PASSWORD ?? '';
const envHasValidPassword = isBcryptHash(envPass) || envPass.length >= MIN_PASSWORD_LEN;

if (envEmail && envPass && envHasValidPassword) {
  envConfigured = true;
  adminAccount = {
    email: envEmail.toLowerCase(),
    passwordHash: isBcryptHash(envPass) ? envPass : bcrypt.hashSync(envPass, BCRYPT_ROUNDS),
    createdAt: new Date().toISOString(),
  };
} else {
  adminAccount = loadAdminFromDisk();
}

let pasetoKeyPromise: Promise<{ key: LocalV4Key; paserk: PaserkV4Local }> | null = null;

async function getPasetoKey(): Promise<{ key: LocalV4Key; paserk: PaserkV4Local }> {
  if (!pasetoKeyPromise) {
    pasetoKeyPromise = (async () => {
      const envKey = process.env.PASETO_KEY?.trim();
      if (envKey) {
        const paserk: PaserkV4Local = isPaserkV4Local(envKey) ? envKey : derivePaserkFromSecret(envKey);
        return { key: await pasetoV4.ImportKey(paserk), paserk };
      }
      const envSecret = process.env.SESSION_SECRET?.trim();
      if (envSecret) {
        const paserk = derivePaserkFromSecret(envSecret);
        return { key: await pasetoV4.ImportKey(paserk), paserk };
      }
      if (adminAccount?.pasetoKey && isPaserkV4Local(adminAccount.pasetoKey)) {
        try {
          return {
            key: await pasetoV4.ImportKey(adminAccount.pasetoKey),
            paserk: adminAccount.pasetoKey,
          };
        } catch {
          // Regenerate below if stored key is invalid
        }
      }
      const generated = await pasetoV4.GenerateKey({ extractable: true });
      const paserk = await pasetoV4.ExportKey(generated);
      return { key: generated, paserk };
    })();
  }
  return pasetoKeyPromise;
}

async function signSessionToken(email: string): Promise<string> {
  const { key } = await getPasetoKey();
  const exp = new Date(Date.now() + SESSION_MAX_AGE_SEC * 1000).toISOString();
  return pasetoV4.Encrypt(key, { sub: email, role: 'admin', exp });
}

function parseCookies(header: string | undefined): Record<string, string> {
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

async function getSessionUser(req: express.Request): Promise<{ email: string; role: 'admin' } | null> {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE];
  if (!token || !token.startsWith('v4.local.')) return null;
  try {
    const { key } = await getPasetoKey();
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

function isSameOriginRequest(req: express.Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  if (req.headers['x-requested-with']) return true;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const forwardedHost = typeof req.headers['x-forwarded-host'] === 'string'
      ? req.headers['x-forwarded-host'].split(',')[0].trim().toLowerCase()
      : '';
    const host = (forwardedHost || req.headers.host || '').toLowerCase();
    return Boolean(host) && originHost === host;
  } catch {
    return false;
  }
}

function requireSameOrigin(req: express.Request, res: express.Response): boolean {
  if (!isSameOriginRequest(req)) {
    res.status(403).json({ error: 'Cross-origin request denied.' });
    return false;
  }
  return true;
}

function setSessionCookie(req: express.Request, res: express.Response, token: string, clear = false): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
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
  res.setHeader('Set-Cookie', parts.join('; '));
}

async function requireAuth(
  req: express.Request,
  res: express.Response,
): Promise<{ email: string; role: 'admin' } | null> {
  if (!requireSameOrigin(req, res)) return null;
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return null;
  }
  return user;
}

let d1SiteState: StoredSiteRecord | null = null;
const kvStore = new Map<string, StoredKvEntry>();
const r2Store = new Map<string, { key: string; name: string; mimeType: string; sizeBytes: number; uploadedAt: string }>();

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '15mb' }));
  app.use('/docs', express.static(path.resolve(__dirname, 'docs')));

  // Auth status
  app.get('/api/auth/status', async (req, res) => {
    const user = await getSessionUser(req);
    res.json({
      authenticated: Boolean(user),
      user,
      needsSetup: adminAccount === null,
      authScheme: 'paseto-v4-local',
      envManaged: envConfigured,
      siteMeta: adminAccount?.site ?? null,
    });
  });

  // First-time site & admin setup (only allowed when no real admin account exists yet)
  app.post('/api/auth/setup', async (req, res) => {
    if (!requireSameOrigin(req, res)) return;
    if (adminAccount !== null) {
      res.status(409).json({ error: 'Tài khoản quản trị đã được thiết lập. Vui lòng đăng nhập.' });
      return;
    }
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const siteMeta = sanitizeSiteMeta({
      siteName: req.body?.siteName,
      domain: req.body?.domain,
      tagline: req.body?.tagline,
    });
    if (!siteMeta) {
      res.status(400).json({ error: 'Vui lòng nhập tên website.' });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Vui lòng nhập địa chỉ email hợp lệ.' });
      return;
    }
    if (password.length < MIN_PASSWORD_LEN) {
      res.status(400).json({ error: `Mật khẩu phải có ít nhất ${MIN_PASSWORD_LEN} ký tự.` });
      return;
    }
    if (password.length > 72) {
      res.status(400).json({ error: 'Mật khẩu tối đa 72 ký tự.' });
      return;
    }
    try {
      const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      const { paserk } = await getPasetoKey();
      const account: AdminAccount = {
        email,
        passwordHash,
        createdAt: new Date().toISOString(),
        pasetoKey: process.env.PASETO_KEY || process.env.SESSION_SECRET ? undefined : paserk,
        site: siteMeta,
      };
      saveAdminToDisk(account);
      adminAccount = account;
      const token = await signSessionToken(email);
      setSessionCookie(req, res, token);
      res.status(201).json({ ok: true, user: { email, role: 'admin' }, site: siteMeta });
    } catch {
      res.status(500).json({ error: 'Không thể khởi tạo tài khoản quản trị.' });
    }
  });

  // Sign in (bcrypt verify + PASETO v3.local session cookie)
  app.post('/api/auth/login', async (req, res) => {
    if (!requireSameOrigin(req, res)) return;
    if (adminAccount === null) {
      res.status(400).json({ error: 'Chưa có tài khoản quản trị. Vui lòng thiết lập trước.', needsSetup: true });
      return;
    }
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) {
      res.status(400).json({ error: 'Vui lòng nhập đầy đủ email và mật khẩu.' });
      return;
    }
    const passwordMatch = await bcrypt.compare(password, adminAccount.passwordHash);
    const emailBuf = Buffer.from(crypto.createHash('sha256').update(email).digest());
    const expectedBuf = Buffer.from(crypto.createHash('sha256').update(adminAccount.email).digest());
    const emailMatch = crypto.timingSafeEqual(emailBuf, expectedBuf);
    if (!emailMatch || !passwordMatch) {
      res.status(401).json({ error: 'Email hoặc mật khẩu không đúng.' });
      return;
    }
    const token = await signSessionToken(adminAccount.email);
    setSessionCookie(req, res, token);
    res.json({ ok: true, user: { email: adminAccount.email, role: 'admin' } });
  });

  // Sign out
  app.post('/api/auth/logout', (req, res) => {
    if (!requireSameOrigin(req, res)) return;
    setSessionCookie(req, res, '', true);
    res.json({ ok: true });
  });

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

  // D1: save site draft state (protected)
  app.put('/api/d1/site', async (req, res) => {
    if (!(await requireAuth(req, res))) return;
    const body = req.body;
    if (!body || typeof body !== 'object' || !Array.isArray(body.pages)) {
      res.status(400).json({ error: 'Invalid site payload' });
      return;
    }

    const now = new Date().toISOString();
    d1SiteState = {
      siteName: String(body.siteName || 'cffse'),
      domain: String(body.domain || 'cffse.pages.dev'),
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

  // KV: purge all or a single key (protected)
  app.delete('/api/kv', async (req, res) => {
    if (!(await requireAuth(req, res))) return;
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
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'custom',
    });
    // Serve a WebSocket-free /@vite/client module so CSS/HMR imports work without
    // attempting a blocked HMR WebSocket connection in the preview environment.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (!url || (!url.startsWith('.') && !url.startsWith('/'))) return url;
  const [pathname, hash] = url.split('#');
  const [base, search] = pathname.split('?');
  return base + '?' + queryToInject + (search ? '&' + search : '') + (hash ? '#' + hash : '');
}
export class ErrorOverlay {}
`);
    });
    app.use(vite.middlewares);
    app.use(async (req, res, next) => {
      if (
        req.method !== 'GET' ||
        req.path.startsWith('/api/') ||
        req.path.startsWith('/edge/') ||
        req.path.startsWith('/docs') ||
        req.path.includes('.')
      ) {
        next();
        return;
      }
      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        let html = fs.readFileSync(templatePath, 'utf-8');
        html = await vite.transformIndexHtml(req.originalUrl, html);
        // Remove Vite's HMR client loader since WebSocket HMR is disabled in this environment
        html = html.replace(
          /<script\s+type="module"\s+src="\/@vite\/client"><\/script>\s*/g,
          '',
        );
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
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
