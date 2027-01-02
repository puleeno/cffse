import { useEffect, useState } from 'react';
import { LogOut, Pencil } from 'lucide-react';
import type { Breakpoint, SiteData, SitePage } from '../types/site';
import { BlockRenderer } from './BlockRenderer';
import type { AuthUser } from '../types/auth';
import { SiteFooterPreview, SiteHeaderPreview } from './SiteChrome';

interface LiveSiteViewProps {
  site: SiteData;
  page: SitePage;
  user: AuthUser | null;
  onNavigate: (slug: string) => void;
  onOpenLogin: () => void;
  onEnterEditor: () => void;
  onLogout: () => void;
}

function detectBreakpoint(width: number): Breakpoint {
  if (width < 640) return 'mobile';
  if (width < 1024) return 'tablet';
  if (width >= 1440) return 'ultrawide';
  return 'desktop';
}

export function LiveSiteView({
  site,
  page,
  user,
  onNavigate,
  onOpenLogin,
  onEnterEditor,
  onLogout,
}: LiveSiteViewProps) {
  const [viewport, setViewport] = useState<Breakpoint>(() =>
    typeof window !== 'undefined' ? detectBreakpoint(window.innerWidth) : 'desktop',
  );

  useEffect(() => {
    const onResize = () => setViewport(detectBreakpoint(window.innerWidth));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    document.title = `${page.title} — ${site.header.siteTitle}`;
  }, [page.title, site.header.siteTitle]);

  return (
    <div
      className="min-h-full flex flex-col bg-white"
      style={{
        backgroundColor: site.theme.backgroundColor,
        color: site.theme.textColor,
        fontFamily: `'${site.theme.bodyFont}', sans-serif`,
      }}
    >
      <SiteHeaderPreview
        header={site.header}
        theme={site.theme}
        viewport={viewport}
        allowSticky
        onNavigate={onNavigate}
      />

      <main className="flex-1">
        {page.blocks.map((block) => (
          <BlockRenderer
            key={block.id}
            block={block}
            theme={site.theme}
            viewport={viewport}
            onNavigate={onNavigate}
          />
        ))}
      </main>

      <SiteFooterPreview
        header={site.header}
        footer={site.footer}
        theme={site.theme}
        viewport={viewport}
        authenticated={Boolean(user)}
        onOpenLogin={onOpenLogin}
        onNavigate={onNavigate}
      />

      {/* Floating edit button: ONLY visible after signing in */}
      {user && (
        <div
          className="fixed bottom-5 right-5 z-40 flex items-center gap-1 p-1 bg-zinc-900 text-white rounded-full shadow-lg border border-zinc-800"
          role="toolbar"
          aria-label="Admin actions"
        >
          <button
            type="button"
            onClick={onEnterEditor}
            className="inline-flex items-center gap-2 pl-4 pr-3.5 py-2 text-xs font-medium bg-orange-700 hover:bg-orange-600 text-white rounded-full transition-colors cursor-pointer whitespace-nowrap"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Edit page</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            title={`Sign out (${user.email})`}
            aria-label="Sign out"
            className="p-2 text-zinc-300 hover:text-white hover:bg-zinc-800 rounded-full transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
