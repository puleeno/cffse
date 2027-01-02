import { useCallback, useEffect, useRef, useState } from 'react';
import { DataView } from './components/DataView';
import { DeployView } from './components/DeployView';
import { EditorView } from './components/EditorView';
import type { SelectionTarget } from './components/InspectorPanel';
import { LiveSiteView } from './components/LiveSiteView';
import { LoginPage } from './components/LoginPage';
import { MediaView } from './components/MediaView';
import { PreviewModal } from './components/PreviewModal';
import { SeoView } from './components/SeoView';
import { SetupPage } from './components/SetupPage';
import type { AuthUser, SiteBootstrapMeta } from './types/auth';
import {
  createDefaultBlock,
  createDefaultSiteData,
  nextId,
} from './data/defaultSite';
import type {
  BlockType,
  FooterPart,
  HeaderPart,
  MediaAsset,
  SiteBlock,
  SiteData,
  SitePage,
  SiteSnapshot,
  SiteTheme,
  ViewMode,
  ViewportSize,
} from './types/site';
import { buildKvEntries } from './utils/compiler';

const STORAGE_KEY = 'cffse_studio_state_v2';
const MAX_HISTORY = 40;
type RouteMode = 'site' | 'setup' | 'login' | 'editor';

function getSafeNextPath(): string | null {
  const raw = new URLSearchParams(window.location.search).get('next');
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return null;
  return raw;
}

function extractSnapshot(site: SiteData): SiteSnapshot {
  return {
    siteName: site.siteName,
    domain: site.domain,
    theme: structuredClone(site.theme),
    header: structuredClone(site.header),
    footer: structuredClone(site.footer),
    pages: structuredClone(site.pages),
  };
}

function loadInitialSite(): SiteData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SiteData>;
      if (Array.isArray(parsed.pages) && parsed.pages.length > 0 && parsed.theme && parsed.header && parsed.footer) {
        return {
          ...createDefaultSiteData(),
          ...parsed,
        } as SiteData;
      }
    }
  } catch {
    // Ignore corrupted storage and fall back to default site
  }
  return createDefaultSiteData();
}

function resolvePageFromPath(pages: SitePage[], pathname: string): SitePage {
  const normalized = pathname !== '/' && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  return pages.find((p) => p.slug === normalized) ?? pages[0];
}

export function App() {
  const [site, setSite] = useState<SiteData>(loadInitialSite);
  const [routeMode, setRouteMode] = useState<RouteMode>('site');
  const [view, setView] = useState<ViewMode>('editor');
  const [activePageId, setActivePageId] = useState<string>(() => {
    const initial = loadInitialSite();
    const matched = resolvePageFromPath(initial.pages, window.location.pathname);
    return matched?.id ?? 'page-home';
  });
  const [selection, setSelection] = useState<SelectionTarget>(() => {
    const initial = loadInitialSite();
    const matched = resolvePageFromPath(initial.pages, window.location.pathname);
    const firstBlock = matched?.blocks[0];
    return firstBlock ? { kind: 'block', id: firstBlock.id } : { kind: 'page' };
  });
  const [viewport, setViewport] = useState<ViewportSize>('desktop');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [authLoading, setAuthLoading] = useState(true);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);

  const historyRef = useRef<{ past: SiteSnapshot[]; future: SiteSnapshot[] }>({
    past: [],
    future: [],
  });
  const [historyMeta, setHistoryMeta] = useState({ canUndo: false, canRedo: false });
  const noticeTimerRef = useRef<number | null>(null);

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 2600);
  }, []);

  const syncServer = useCallback(async (nextSite: SiteData) => {
    try {
      await fetch('/api/d1/site', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'cffse',
        },
        credentials: 'same-origin',
        body: JSON.stringify(nextSite),
      });
    } catch {
      // Backend stub unavailable; localStorage remains active
    }
  }, []);

  const navigateToLogin = useCallback((nextPath?: string) => {
    const target = nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login';
    if (`${window.location.pathname}${window.location.search}` !== target) {
      window.history.pushState({}, '', target);
    }
    setRouteMode('login');
    window.scrollTo({ top: 0 });
  }, []);

  // Check authentication status & hydrate public site from backend on initial load
  useEffect(() => {
    let active = true;

    const init = async () => {
      try {
        const res = await fetch('/api/auth/status', { credentials: 'same-origin' });
        if (res.ok && active) {
          const data = (await res.json()) as {
            authenticated?: boolean;
            user?: AuthUser | null;
            needsSetup?: boolean;
            siteMeta?: SiteBootstrapMeta | null;
          };
          if (data.siteMeta?.siteName) {
            const meta = data.siteMeta;
            setSite((prev) => ({
              ...prev,
              siteName: meta.siteName,
              domain: meta.domain || prev.domain,
              header: {
                ...prev.header,
                siteTitle: meta.siteName,
              },
              footer: {
                ...prev.footer,
                brandNote: meta.tagline || prev.footer.brandNote,
              },
              pages: prev.pages.map((p, idx) =>
                idx === 0 && meta.tagline ? { ...p, description: meta.tagline } : p,
              ),
            }));
          }
          const requiresSetup = Boolean(data.needsSetup);
          setNeedsSetup(requiresSetup);

          const pathname = window.location.pathname;
          if (requiresSetup) {
            setAuthUser(null);
            if (pathname !== '/setup') {
              window.history.replaceState({}, '', '/setup');
            }
            setRouteMode('setup');
          } else if (data.authenticated && data.user) {
            setAuthUser(data.user);
            if (pathname === '/admin' || pathname === '/editor') {
              setRouteMode('editor');
            } else if (pathname === '/login' || pathname === '/setup') {
              const nextPath = getSafeNextPath();
              if (nextPath === '/editor' || nextPath === '/admin') {
                window.history.replaceState({}, '', '/editor');
                setRouteMode('editor');
              } else {
                const target = nextPath || '/';
                window.history.replaceState({}, '', target);
                setRouteMode('site');
              }
            } else {
              setRouteMode('site');
            }
          } else {
            setAuthUser(null);
            if (pathname === '/admin' || pathname === '/editor') {
              window.history.replaceState({}, '', '/login?next=/editor');
              setRouteMode('login');
            } else if (pathname === '/login') {
              setRouteMode('login');
            } else if (pathname === '/setup') {
              window.history.replaceState({}, '', '/login');
              setRouteMode('login');
            } else {
              setRouteMode('site');
            }
          }
        }
      } catch {
        // Ignore offline auth status check error
      } finally {
        if (active) setAuthLoading(false);
      }

      try {
        const siteRes = await fetch('/api/d1/site');
        if (siteRes.ok && active) {
          const data = (await siteRes.json()) as {
            site?: Partial<SiteData> | null;
            kvCache?: SiteData['kvCache'];
          };
          if (data.site && Array.isArray(data.site.pages) && data.site.pages.length > 0) {
            setSite((prev) => ({
              ...prev,
              ...data.site,
              kvCache: Array.isArray(data.kvCache) && data.kvCache.length > 0 ? data.kvCache : prev.kvCache,
            }));
          }
        }
      } catch {
        // Keep localStorage state
      }
    };

    void init();
    return () => {
      active = false;
    };
  }, []);

  // Mirror state to localStorage when edits occur
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(site));
    } catch {
      // Quota exceeded; ignore silently
    }
  }, [site]);

  // Browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      if (needsSetup) {
        if (window.location.pathname !== '/setup') {
          window.history.replaceState({}, '', '/setup');
        }
        setRouteMode('setup');
        return;
      }

      const path = window.location.pathname;
      if (path === '/admin' || path === '/editor') {
        if (authUser) {
          setRouteMode('editor');
        } else {
          window.history.replaceState({}, '', '/login?next=/editor');
          setRouteMode('login');
        }
        return;
      }
      if (path === '/login') {
        if (authUser) {
          window.history.replaceState({}, '', '/');
          setRouteMode('site');
        } else {
          setRouteMode('login');
        }
        return;
      }
      if (path === '/setup') {
        window.history.replaceState({}, '', authUser ? '/' : '/login');
        setRouteMode(authUser ? 'site' : 'login');
        return;
      }
      setRouteMode('site');
      const matched = resolvePageFromPath(site.pages, path);
      if (matched) setActivePageId(matched.id);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [authUser, needsSetup, site.pages]);

  // Optional shortcut: Ctrl/Cmd + Shift + E to toggle editor (or navigate to /login)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        if (needsSetup) {
          setRouteMode('setup');
          return;
        }
        if (authUser) {
          setRouteMode((prev) => {
            const next = prev === 'editor' ? 'site' : 'editor';
            window.history.pushState({}, '', next === 'editor' ? '/editor' : '/');
            return next;
          });
        } else {
          navigateToLogin('/editor');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authUser, needsSetup, navigateToLogin]);

  const commitChange = useCallback((updater: (prev: SiteData) => SiteData) => {
    setSite((prev) => {
      const next = updater(prev);
      historyRef.current.past.push(extractSnapshot(prev));
      if (historyRef.current.past.length > MAX_HISTORY) {
        historyRef.current.past.shift();
      }
      historyRef.current.future = [];
      setHistoryMeta({
        canUndo: historyRef.current.past.length > 0,
        canRedo: false,
      });
      setDirty(true);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    const past = historyRef.current.past;
    if (past.length === 0) return;
    setSite((prev) => {
      const snapshot = past.pop();
      if (!snapshot) return prev;
      historyRef.current.future.push(extractSnapshot(prev));
      setHistoryMeta({
        canUndo: past.length > 0,
        canRedo: historyRef.current.future.length > 0,
      });
      setDirty(true);
      return { ...prev, ...snapshot };
    });
  }, []);

  const handleRedo = useCallback(() => {
    const future = historyRef.current.future;
    if (future.length === 0) return;
    setSite((prev) => {
      const snapshot = future.pop();
      if (!snapshot) return prev;
      historyRef.current.past.push(extractSnapshot(prev));
      setHistoryMeta({
        canUndo: historyRef.current.past.length > 0,
        canRedo: future.length > 0,
      });
      setDirty(true);
      return { ...prev, ...snapshot };
    });
  }, []);

  const activePage = site.pages.find((p) => p.id === activePageId) ?? site.pages[0];

  const handleSiteNavigate = (slug: string) => {
    const target = site.pages.find((p) => p.slug === slug);
    if (!target) return;
    setActivePageId(target.id);
    if (window.location.pathname !== slug) {
      window.history.pushState({}, '', slug);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEnterEditor = () => {
    if (!authUser) {
      navigateToLogin('/editor');
      return;
    }
    const firstBlock = activePage.blocks[0];
    setSelection(firstBlock ? { kind: 'block', id: firstBlock.id } : { kind: 'page' });
    setView('editor');
    if (window.location.pathname !== '/editor') {
      window.history.pushState({}, '', '/editor');
    }
    setRouteMode('editor');
  };

  const handleViewSite = () => {
    setRouteMode('site');
    if (window.location.pathname !== activePage.slug) {
      window.history.pushState({}, '', activePage.slug);
    }
    window.scrollTo({ top: 0 });
  };

  const handleSetupSuccess = (user: AuthUser, siteMeta: SiteBootstrapMeta) => {
    setAuthUser(user);
    setNeedsSetup(false);
    const updatedSite: SiteData = {
      ...site,
      siteName: siteMeta.siteName,
      domain: siteMeta.domain || site.domain,
      header: {
        ...site.header,
        siteTitle: siteMeta.siteName,
      },
      footer: {
        ...site.footer,
        brandNote: siteMeta.tagline || site.footer.brandNote,
      },
      pages: site.pages.map((p, idx) =>
        idx === 0 && siteMeta.tagline ? { ...p, description: siteMeta.tagline } : p,
      ),
    };
    setSite(updatedSite);
    void syncServer(updatedSite);
    const firstBlock = updatedSite.pages[0]?.blocks[0];
    setActivePageId(updatedSite.pages[0]?.id ?? activePage.id);
    setSelection(firstBlock ? { kind: 'block', id: firstBlock.id } : { kind: 'page' });
    setView('editor');
    window.history.replaceState({}, '', '/editor');
    setRouteMode('editor');
    showNotice(`Đã thiết lập ${siteMeta.siteName} (${user.email})`);
  };

  const handleLoginSuccess = (user: AuthUser) => {
    setAuthUser(user);
    setNeedsSetup(false);
    void syncServer(site);
    const nextPath = getSafeNextPath();
    if (nextPath === '/editor' || nextPath === '/admin') {
      const firstBlock = activePage.blocks[0];
      setSelection(firstBlock ? { kind: 'block', id: firstBlock.id } : { kind: 'page' });
      setView('editor');
      window.history.replaceState({}, '', '/editor');
      setRouteMode('editor');
    } else {
      const target = nextPath || activePage.slug;
      window.history.replaceState({}, '', target);
      const matched = resolvePageFromPath(site.pages, target);
      if (matched) setActivePageId(matched.id);
      setRouteMode('site');
    }
    showNotice(`Đã đăng nhập: ${user.email}`);
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'X-Requested-With': 'cffse' },
        credentials: 'same-origin',
      });
    } catch {
      // Clear local session state regardless
    }
    setAuthUser(null);
    setPreviewOpen(false);
    setRouteMode('site');
    window.history.replaceState({}, '', '/');
    setActivePageId(site.pages[0]?.id ?? activePageId);
    showNotice('Đã đăng xuất');
  };

  const handleSave = async () => {
    setSaving(true);
    const now = new Date().toISOString();
    const updated: SiteData = { ...site, lastSavedAt: now };
    setSite(updated);
    await syncServer(updated);
    setSaving(false);
    setDirty(false);
    showNotice('Draft saved to D1');
  };

  const handlePublish = async (customNote?: string) => {
    const now = new Date().toISOString();
    const nextVersion = site.activeVersion + 1;
    const publishedPages: SitePage[] = site.pages.map((p) => ({
      ...p,
      status: 'published',
      updatedAt: now,
    }));

    const snapshot: SiteSnapshot = {
      siteName: site.siteName,
      domain: site.domain,
      theme: structuredClone(site.theme),
      header: structuredClone(site.header),
      footer: structuredClone(site.footer),
      pages: structuredClone(publishedPages),
    };

    const kvCache = buildKvEntries(snapshot);
    const totalBytes = kvCache.reduce((sum, entry) => sum + entry.sizeBytes, 0);

    const nextSite: SiteData = {
      ...site,
      pages: publishedPages,
      kvCache,
      activeVersion: nextVersion,
      lastSavedAt: now,
      deployments: [
        {
          id: `dep-v${nextVersion}-${Date.now().toString(36)}`,
          version: nextVersion,
          note: customNote || `Published v${nextVersion}`,
          createdAt: now,
          pageCount: publishedPages.length,
          totalBytes,
          snapshot,
        },
        ...site.deployments,
      ],
    };

    setSite(nextSite);
    setDirty(false);
    await syncServer(nextSite);
    showNotice(`Published v${nextVersion} · ${kvCache.length} KV keys updated`);
  };

  const handleSelectPage = (pageId: string) => {
    setActivePageId(pageId);
    const targetPage = site.pages.find((p) => p.id === pageId);
    if (targetPage && targetPage.blocks[0]) {
      setSelection({ kind: 'block', id: targetPage.blocks[0].id });
    } else {
      setSelection({ kind: 'page' });
    }
  };

  const handleAddPage = (title: string, slug: string) => {
    const normalizedSlug = site.pages.some((p) => p.slug === slug) ? `${slug}-${site.pages.length + 1}` : slug;
    const hero = createDefaultBlock('hero');
    const newPage: SitePage = {
      id: nextId('page'),
      title,
      slug: normalizedSlug,
      description: `${title} page built with cffse.`,
      status: 'draft',
      updatedAt: new Date().toISOString(),
      blocks: [hero],
    };
    commitChange((prev) => ({
      ...prev,
      pages: [...prev.pages, newPage],
    }));
    setActivePageId(newPage.id);
    setSelection({ kind: 'block', id: hero.id });
    showNotice(`Added page ${normalizedSlug}`);
  };

  const handleDeletePage = (pageId: string) => {
    if (site.pages.length <= 1) return;
    commitChange((prev) => ({
      ...prev,
      pages: prev.pages.filter((p) => p.id !== pageId),
    }));
    if (activePageId === pageId) {
      const fallback = site.pages.find((p) => p.id !== pageId);
      if (fallback) {
        setActivePageId(fallback.id);
        setSelection({ kind: 'page' });
      }
    }
  };

  const handleAddBlock = (type: BlockType) => {
    const block = createDefaultBlock(type);
    const now = new Date().toISOString();
    commitChange((prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.id === activePage.id
          ? { ...p, blocks: [...p.blocks, block], updatedAt: now }
          : p,
      ),
    }));
    setSelection({ kind: 'block', id: block.id });
  };

  const handleUpdateBlock = (blockId: string, updater: (block: SiteBlock) => SiteBlock) => {
    const now = new Date().toISOString();
    commitChange((prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.id === activePage.id
          ? {
              ...p,
              updatedAt: now,
              blocks: p.blocks.map((b) => (b.id === blockId ? updater(b) : b)),
            }
          : p,
      ),
    }));
  };

  const handleMoveBlock = (blockId: string, direction: -1 | 1) => {
    commitChange((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => {
        if (p.id !== activePage.id) return p;
        const idx = p.blocks.findIndex((b) => b.id === blockId);
        const nextIdx = idx + direction;
        if (idx === -1 || nextIdx < 0 || nextIdx >= p.blocks.length) return p;
        const blocks = [...p.blocks];
        const [moved] = blocks.splice(idx, 1);
        blocks.splice(nextIdx, 0, moved);
        return { ...p, blocks, updatedAt: new Date().toISOString() };
      }),
    }));
  };

  const handleDuplicateBlock = (blockId: string) => {
    let duplicatedId: string | null = null;
    commitChange((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => {
        if (p.id !== activePage.id) return p;
        const idx = p.blocks.findIndex((b) => b.id === blockId);
        if (idx === -1) return p;
        const clone: SiteBlock = structuredClone(p.blocks[idx]);
        clone.id = nextId(clone.type);
        duplicatedId = clone.id;
        const blocks = [...p.blocks];
        blocks.splice(idx + 1, 0, clone);
        return { ...p, blocks, updatedAt: new Date().toISOString() };
      }),
    }));
    if (duplicatedId) {
      setSelection({ kind: 'block', id: duplicatedId });
    }
  };

  const handleDeleteBlock = (blockId: string) => {
    commitChange((prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.id === activePage.id
          ? {
              ...p,
              blocks: p.blocks.filter((b) => b.id !== blockId),
              updatedAt: new Date().toISOString(),
            }
          : p,
      ),
    }));
    setSelection({ kind: 'page' });
  };

  const handleUpdateHeader = (header: HeaderPart) => {
    commitChange((prev) => ({ ...prev, header }));
  };

  const handleUpdateFooter = (footer: FooterPart) => {
    commitChange((prev) => ({ ...prev, footer }));
  };

  const handleUpdatePage = (updatedPage: SitePage) => {
    commitChange((prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.id === updatedPage.id
          ? { ...updatedPage, updatedAt: new Date().toISOString() }
          : p,
      ),
    }));
  };

  const handleUpdateTheme = (theme: SiteTheme) => {
    commitChange((prev) => ({ ...prev, theme }));
  };

  const handleAddMedia = (asset: MediaAsset) => {
    const nextSite: SiteData = { ...site, media: [asset, ...site.media] };
    setSite(nextSite);
    void syncServer(nextSite);
    showNotice(`Uploaded ${asset.name} to R2`);
  };

  const handleUpdateMediaAlt = (id: string, alt: string) => {
    setSite((prev) => ({
      ...prev,
      media: prev.media.map((m) => (m.id === id ? { ...m, alt } : m)),
    }));
  };

  const handleDeleteMedia = (id: string) => {
    const nextSite: SiteData = {
      ...site,
      media: site.media.filter((m) => m.id !== id),
    };
    setSite(nextSite);
    void syncServer(nextSite);
    showNotice('Removed asset from R2');
  };

  const handleWarmKv = () => {
    const kvCache = buildKvEntries(extractSnapshot(site));
    const nextSite: SiteData = { ...site, kvCache };
    setSite(nextSite);
    void syncServer(nextSite);
    showNotice(`Rebuilt ${kvCache.length} KV cache entries`);
  };

  const handlePurgeKv = async (key?: string) => {
    const nextKv = key ? site.kvCache.filter((e) => e.key !== key) : [];
    setSite((prev) => ({ ...prev, kvCache: nextKv }));
    try {
      await fetch(key ? `/api/kv?key=${encodeURIComponent(key)}` : '/api/kv', {
        method: 'DELETE',
        headers: { 'X-Requested-With': 'cffse' },
        credentials: 'same-origin',
      });
    } catch {
      // Ignore stub network error
    }
    showNotice(key ? `Purged ${key}` : 'Purged KV cache');
  };

  const handleRollback = (version: number) => {
    const target = site.deployments.find((d) => d.version === version);
    if (!target) return;
    const restoredSnapshot = structuredClone(target.snapshot);
    const kvCache = buildKvEntries(restoredSnapshot);
    const nextSite: SiteData = {
      ...site,
      ...restoredSnapshot,
      kvCache,
      activeVersion: version,
      lastSavedAt: new Date().toISOString(),
    };
    setSite(nextSite);
    setActivePageId(restoredSnapshot.pages[0]?.id ?? activePageId);
    setSelection({ kind: 'page' });
    setDirty(false);
    void syncServer(nextSite);
    showNotice(`Restored snapshot v${version}`);
  };

  const handleUpdateSiteMeta = (siteName: string, domain: string) => {
    commitChange((prev) => ({ ...prev, siteName, domain }));
  };

  const navLinks: { id: ViewMode; label: string }[] = [
    { id: 'editor', label: 'Editor' },
    { id: 'media', label: 'Media' },
    { id: 'data', label: 'Data' },
    { id: 'deploy', label: 'Deploy' },
    { id: 'seo', label: 'SEO' },
  ];

  // Initial auth check gate (prevents frontend flash before redirecting to /setup)
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 text-zinc-500">
        <div className="flex items-center gap-3 text-sm font-medium">
          <span className="w-4 h-4 rounded-full border-2 border-zinc-300 border-t-orange-700 animate-spin" />
          <span>Đang kiểm tra trạng thái hệ thống...</span>
        </div>
      </div>
    );
  }

  // First-run setup screen when no real admin account exists yet
  if (needsSetup || routeMode === 'setup') {
    return (
      <SetupPage
        initialSiteName={site.siteName}
        initialDomain={site.domain}
        initialTagline={site.footer.brandNote || site.pages[0]?.description || ''}
        onSuccess={handleSetupSuccess}
      />
    );
  }

  // Standalone /login route
  if (routeMode === 'login' && !authUser) {
    return (
      <LoginPage
        siteName={site.siteName}
        onSuccess={handleLoginSuccess}
        onBackToSite={handleViewSite}
        onNeedsSetup={() => {
          setNeedsSetup(true);
          window.history.replaceState({}, '', '/setup');
          setRouteMode('setup');
        }}
      />
    );
  }

  // Default public frontend view (no editor UI until authenticated and Edit clicked)
  if (routeMode === 'site' || !authUser) {
    return (
      <>
        <LiveSiteView
          site={site}
          page={activePage}
          user={authUser}
          onNavigate={handleSiteNavigate}
          onOpenLogin={() => navigateToLogin()}
          onEnterEditor={handleEnterEditor}
          onLogout={() => void handleLogout()}
        />

        {notice && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-4 left-4 z-50 px-4 py-2.5 text-xs font-medium bg-zinc-900 text-white rounded-md shadow-md"
          >
            {notice}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white text-zinc-900">
      {/* Top Bar Contract: single wordmark | concise nav links | 1 primary CTA */}
      <header className="flex items-center justify-between gap-8 px-5 h-14 border-b border-zinc-200 bg-white shrink-0">
        <button
          type="button"
          onClick={handleViewSite}
          title="Back to live site"
          className="font-display text-lg font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          cffse
        </button>

        <nav className="flex items-center gap-6 overflow-x-auto" aria-label="Workspace">
          {navLinks.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  active
                    ? 'text-zinc-900 border-orange-700'
                    : 'text-zinc-500 border-transparent hover:text-zinc-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => void handlePublish()}
            className="px-4 py-2 text-xs font-medium text-white bg-orange-700 rounded-md hover:bg-orange-800 transition-colors whitespace-nowrap shrink-0"
          >
            Publish
          </button>
        </div>
      </header>

      {/* Main workspace view */}
      {view === 'editor' && (
        <EditorView
          pages={site.pages}
          activePageId={activePage.id}
          header={site.header}
          footer={site.footer}
          theme={site.theme}
          media={site.media}
          viewport={viewport}
          canUndo={historyMeta.canUndo}
          canRedo={historyMeta.canRedo}
          dirty={dirty}
          saving={saving}
          selection={selection}
          onSelectPage={handleSelectPage}
          onAddPage={handleAddPage}
          onDeletePage={handleDeletePage}
          onSelectTarget={setSelection}
          onAddBlock={handleAddBlock}
          onMoveBlock={handleMoveBlock}
          onDuplicateBlock={handleDuplicateBlock}
          onDeleteBlock={handleDeleteBlock}
          onUpdateBlock={handleUpdateBlock}
          onUpdateHeader={handleUpdateHeader}
          onUpdateFooter={handleUpdateFooter}
          onUpdatePage={handleUpdatePage}
          onUpdateTheme={handleUpdateTheme}
          onViewportChange={setViewport}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onSave={() => void handleSave()}
          onPreview={() => setPreviewOpen(true)}
          onViewSite={handleViewSite}
          onLogout={() => void handleLogout()}
        />
      )}

      {view === 'media' && (
        <MediaView
          media={site.media}
          onAddMedia={handleAddMedia}
          onUpdateMediaAlt={handleUpdateMediaAlt}
          onDeleteMedia={handleDeleteMedia}
        />
      )}

      {view === 'data' && (
        <DataView
          site={site}
          onWarmKv={handleWarmKv}
          onPurgeKv={(key) => void handlePurgeKv(key)}
        />
      )}

      {view === 'deploy' && (
        <DeployView
          site={site}
          onUpdateSiteMeta={handleUpdateSiteMeta}
          onRollback={handleRollback}
          onPublish={(note) => void handlePublish(note)}
        />
      )}

      {view === 'seo' && <SeoView site={site} />}

      {previewOpen && (
        <PreviewModal
          site={site}
          initialSlug={activePage.slug}
          onClose={() => setPreviewOpen(false)}
        />
      )}

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 px-4 py-2.5 text-xs font-medium bg-zinc-900 text-white rounded-md shadow-md"
        >
          {notice}
        </div>
      )}
    </div>
  );
}

export default App;
