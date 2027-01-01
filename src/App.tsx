import { useCallback, useEffect, useRef, useState } from 'react';
import { DataView } from './components/DataView';
import { DeployView } from './components/DeployView';
import { EditorView } from './components/EditorView';
import type { SelectionTarget } from './components/InspectorPanel';
import { MediaView } from './components/MediaView';
import { PreviewModal } from './components/PreviewModal';
import { SeoView } from './components/SeoView';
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

const STORAGE_KEY = 'cffse_studio_state_v1';
const MAX_HISTORY = 40;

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

export function App() {
  const [site, setSite] = useState<SiteData>(loadInitialSite);
  const [view, setView] = useState<ViewMode>('editor');
  const [activePageId, setActivePageId] = useState<string>(() => {
    const initial = loadInitialSite();
    return initial.pages[0]?.id ?? 'page-home';
  });
  const [selection, setSelection] = useState<SelectionTarget>(() => {
    const initial = loadInitialSite();
    const firstBlock = initial.pages[0]?.blocks[0];
    return firstBlock ? { kind: 'block', id: firstBlock.id } : { kind: 'page' };
  });
  const [viewport, setViewport] = useState<ViewportSize>('desktop');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextSite),
      });
    } catch {
      // Backend stub unavailable; localStorage remains active
    }
  }, []);

  // Hydrate backend stub on initial load
  useEffect(() => {
    void syncServer(site);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mirror state to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(site));
    } catch {
      // Quota exceeded; ignore silently
    }
  }, [site]);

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

  return (
    <div className="h-full flex flex-col bg-white text-zinc-900">
      {/* Top Bar Contract: single wordmark | 4 concise nav links | 1 primary CTA */}
      <header className="flex items-center justify-between gap-8 px-5 h-14 border-b border-zinc-200 bg-white shrink-0">
        <button
          type="button"
          onClick={() => setView('editor')}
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
