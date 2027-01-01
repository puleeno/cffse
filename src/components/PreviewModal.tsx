import { useState } from 'react';
import { Monitor, Smartphone, Tablet, X } from 'lucide-react';
import type { SiteData, ViewportSize } from '../types/site';
import { BlockRenderer } from './BlockRenderer';
import { SiteFooterPreview, SiteHeaderPreview } from './SiteChrome';

interface PreviewModalProps {
  site: SiteData;
  initialSlug: string;
  onClose: () => void;
}

export function PreviewModal({ site, initialSlug, onClose }: PreviewModalProps) {
  const [slug, setSlug] = useState(initialSlug);
  const [viewport, setViewport] = useState<ViewportSize>('desktop');

  const page = site.pages.find((p) => p.slug === slug) ?? site.pages[0];

  const handleNavigate = (nextSlug: string) => {
    if (site.pages.some((p) => p.slug === nextSlug)) {
      setSlug(nextSlug);
    }
  };

  const widthCls =
    viewport === 'mobile'
      ? 'max-w-[390px] mx-auto my-6 border border-zinc-300 rounded-xl shadow-md'
      : viewport === 'tablet'
        ? 'max-w-[768px] mx-auto my-6 border border-zinc-300 rounded-lg shadow-sm'
        : 'w-full';

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-zinc-100">
      <div className="flex items-center justify-between gap-4 px-4 py-2.5 bg-white border-b border-zinc-200 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-sm font-semibold text-zinc-900 whitespace-nowrap">Preview</span>
          <span className="text-xs font-mono text-zinc-500 truncate">{page.slug}</span>
        </div>

        <div className="flex items-center gap-1 p-0.5 bg-zinc-100 rounded-md">
          {(
            [
              { id: 'desktop', icon: Monitor, label: 'Desktop' },
              { id: 'tablet', icon: Tablet, label: 'Tablet' },
              { id: 'mobile', icon: Smartphone, label: 'Mobile' },
            ] as const
          ).map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewport(id)}
              aria-label={label}
              className={`p-1.5 rounded transition-colors ${
                viewport === id ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-zinc-900 text-white rounded-md hover:bg-zinc-800 whitespace-nowrap"
        >
          <X className="w-3.5 h-3.5" /> Close
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div
          className={`${widthCls} bg-white overflow-hidden min-h-full`}
          style={{ fontFamily: `'${site.theme.bodyFont}', sans-serif` }}
        >
          <SiteHeaderPreview
            header={site.header}
            theme={site.theme}
            onNavigate={handleNavigate}
          />
          <main>
            {page.blocks.map((block) => (
              <BlockRenderer
                key={block.id}
                block={block}
                theme={site.theme}
                onNavigate={handleNavigate}
              />
            ))}
          </main>
          <SiteFooterPreview
            header={site.header}
            footer={site.footer}
            theme={site.theme}
            onNavigate={handleNavigate}
          />
        </div>
      </div>
    </div>
  );
}
