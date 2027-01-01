import { Plus, Trash2 } from 'lucide-react';
import type {
  BlockAlign,
  BlockBackground,
  BlockPadding,
  CtaProps,
  EditorialSplitProps,
  FeatureGridProps,
  FooterPart,
  HeaderPart,
  HeroProps,
  ImageBannerProps,
  MediaAsset,
  QuoteProps,
  RichTextProps,
  SiteBlock,
  SitePage,
  SiteTheme,
  SpacerProps,
} from '../types/site';
import { nextId } from '../data/defaultSite';

export type SelectionTarget =
  | { kind: 'block'; id: string }
  | { kind: 'header' }
  | { kind: 'footer' }
  | { kind: 'page' }
  | { kind: 'theme' };

interface InspectorPanelProps {
  target: SelectionTarget;
  page: SitePage;
  header: HeaderPart;
  footer: FooterPart;
  theme: SiteTheme;
  media: MediaAsset[];
  onUpdateBlock: (blockId: string, updater: (block: SiteBlock) => SiteBlock) => void;
  onUpdateHeader: (header: HeaderPart) => void;
  onUpdateFooter: (footer: FooterPart) => void;
  onUpdatePage: (page: SitePage) => void;
  onUpdateTheme: (theme: SiteTheme) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-md text-zinc-900 focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 transition-colors';
const labelCls = 'block text-xs font-medium text-zinc-600 mb-1.5';

function ImagePicker({
  value,
  media,
  onChange,
}: {
  value: string;
  media: MediaAsset[];
  onChange: (url: string, alt?: string) => void;
}) {
  return (
    <div className="space-y-2">
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Asset URL or pick from R2 below"
        className={inputCls}
      />
      {media.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {media.slice(0, 6).map((asset) => {
            const selected = asset.url === value;
            return (
              <button
                key={asset.id}
                type="button"
                onClick={() => onChange(asset.url, asset.alt)}
                title={asset.name}
                className={`relative aspect-4/3 rounded-md overflow-hidden border transition-colors ${
                  selected
                    ? 'border-orange-600 ring-2 ring-orange-600/20'
                    : 'border-zinc-200 hover:border-zinc-400'
                }`}
              >
                <img
                  src={asset.url}
                  alt={asset.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function InspectorPanel({
  target,
  page,
  header,
  footer,
  theme,
  media,
  onUpdateBlock,
  onUpdateHeader,
  onUpdateFooter,
  onUpdatePage,
  onUpdateTheme,
}: InspectorPanelProps) {
  if (target.kind === 'theme') {
    return (
      <div className="space-y-5">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">Global theme</h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Design tokens apply across every page and compiled HTML snapshot.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Accent color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={theme.accentColor}
                onChange={(e) => onUpdateTheme({ ...theme, accentColor: e.target.value })}
                className="w-9 h-9 rounded border border-zinc-200 cursor-pointer bg-white p-0.5"
              />
              <input
                type="text"
                value={theme.accentColor}
                onChange={(e) => onUpdateTheme({ ...theme, accentColor: e.target.value })}
                className={`${inputCls} font-mono text-xs`}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Subtle surface</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={theme.surfaceColor}
                onChange={(e) => onUpdateTheme({ ...theme, surfaceColor: e.target.value })}
                className="w-9 h-9 rounded border border-zinc-200 cursor-pointer bg-white p-0.5"
              />
              <input
                type="text"
                value={theme.surfaceColor}
                onChange={(e) => onUpdateTheme({ ...theme, surfaceColor: e.target.value })}
                className={`${inputCls} font-mono text-xs`}
              />
            </div>
          </div>
        </div>

        <div>
          <label className={labelCls}>Heading font</label>
          <select
            value={theme.headingFont}
            onChange={(e) =>
              onUpdateTheme({
                ...theme,
                headingFont: e.target.value as SiteTheme['headingFont'],
              })
            }
            className={inputCls}
          >
            <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
            <option value="Public Sans">Public Sans</option>
            <option value="IBM Plex Mono">IBM Plex Mono</option>
          </select>
        </div>

        <div>
          <label className={labelCls}>Body font</label>
          <select
            value={theme.bodyFont}
            onChange={(e) =>
              onUpdateTheme({
                ...theme,
                bodyFont: e.target.value as SiteTheme['bodyFont'],
              })
            }
            className={inputCls}
          >
            <option value="Public Sans">Public Sans</option>
            <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
          </select>
        </div>

        <div>
          <label className={labelCls}>Corner radius</label>
          <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-100 rounded-md">
            {(['none', 'sm', 'md', 'lg'] as const).map((rad) => (
              <button
                key={rad}
                type="button"
                onClick={() => onUpdateTheme({ ...theme, borderRadius: rad })}
                className={`py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  theme.borderRadius === rad
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {rad}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className={labelCls}>Content width</label>
          <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-100 rounded-md">
            {(['narrow', 'standard', 'wide'] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => onUpdateTheme({ ...theme, containerWidth: w })}
                className={`py-1.5 text-xs font-medium rounded capitalize transition-colors whitespace-nowrap ${
                  theme.containerWidth === w
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {w}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (target.kind === 'page') {
    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">Page settings</h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Stored in D1 and compiled to <span className="font-mono">page:html:{page.slug}</span>.
          </p>
        </div>

        <div>
          <label className={labelCls}>Title</label>
          <input
            type="text"
            value={page.title}
            onChange={(e) => onUpdatePage({ ...page, title: e.target.value })}
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>Route slug</label>
          <input
            type="text"
            value={page.slug}
            onChange={(e) => {
              const raw = e.target.value.trim();
              const normalized = raw.startsWith('/') ? raw : `/${raw}`;
              onUpdatePage({ ...page, slug: normalized || '/' });
            }}
            className={`${inputCls} font-mono text-xs`}
          />
        </div>

        <div>
          <label className={labelCls}>Meta description</label>
          <textarea
            rows={3}
            value={page.description}
            onChange={(e) => onUpdatePage({ ...page, description: e.target.value })}
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>Status</label>
          <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-md">
            {(['draft', 'published'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => onUpdatePage({ ...page, status })}
                className={`py-1.5 text-xs font-medium rounded capitalize transition-colors ${
                  page.status === status
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (target.kind === 'header') {
    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">Header part</h3>
          <p className="text-xs text-zinc-500 mt-0.5">Shared navigation across all routes.</p>
        </div>

        <div>
          <label className={labelCls}>Site title</label>
          <input
            type="text"
            value={header.siteTitle}
            onChange={(e) => onUpdateHeader({ ...header, siteTitle: e.target.value })}
            className={inputCls}
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-zinc-700 cursor-pointer">
          <input
            type="checkbox"
            checked={header.sticky}
            onChange={(e) => onUpdateHeader({ ...header, sticky: e.target.checked })}
            className="rounded border-zinc-300 text-orange-600 focus:ring-orange-600"
          />
          Sticky header on scroll
        </label>

        <div className="space-y-2 pt-2 border-t border-zinc-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-600">Navigation links</span>
            <button
              type="button"
              onClick={() =>
                onUpdateHeader({
                  ...header,
                  navItems: [
                    ...header.navItems,
                    { id: nextId('nav'), label: 'New link', slug: '/' },
                  ],
                })
              }
              className="inline-flex items-center gap-1 text-xs font-medium text-orange-700 hover:text-orange-800"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
          {header.navItems.map((item) => (
            <div key={item.id} className="grid grid-cols-[1fr_1fr_auto] gap-1.5 items-center">
              <input
                type="text"
                value={item.label}
                onChange={(e) =>
                  onUpdateHeader({
                    ...header,
                    navItems: header.navItems.map((n) =>
                      n.id === item.id ? { ...n, label: e.target.value } : n,
                    ),
                  })
                }
                placeholder="Label"
                className={`${inputCls} px-2 py-1.5 text-xs`}
              />
              <input
                type="text"
                value={item.slug}
                onChange={(e) =>
                  onUpdateHeader({
                    ...header,
                    navItems: header.navItems.map((n) =>
                      n.id === item.id ? { ...n, slug: e.target.value } : n,
                    ),
                  })
                }
                placeholder="/path"
                className={`${inputCls} px-2 py-1.5 text-xs font-mono`}
              />
              <button
                type="button"
                onClick={() =>
                  onUpdateHeader({
                    ...header,
                    navItems: header.navItems.filter((n) => n.id !== item.id),
                  })
                }
                aria-label="Remove navigation link"
                className="p-1.5 text-zinc-400 hover:text-red-600 rounded"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="pt-2 border-t border-zinc-200 grid grid-cols-2 gap-2">
          <div>
            <label className={labelCls}>Action label</label>
            <input
              type="text"
              value={header.ctaLabel}
              onChange={(e) => onUpdateHeader({ ...header, ctaLabel: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Action route</label>
            <input
              type="text"
              value={header.ctaSlug}
              onChange={(e) => onUpdateHeader({ ...header, ctaSlug: e.target.value })}
              className={`${inputCls} font-mono text-xs`}
            />
          </div>
        </div>
      </div>
    );
  }

  if (target.kind === 'footer') {
    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">Footer part</h3>
          <p className="text-xs text-zinc-500 mt-0.5">Shared footer across all routes.</p>
        </div>

        <div>
          <label className={labelCls}>Brand note</label>
          <textarea
            rows={2}
            value={footer.brandNote}
            onChange={(e) => onUpdateFooter({ ...footer, brandNote: e.target.value })}
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>Copyright line</label>
          <input
            type="text"
            value={footer.copyright}
            onChange={(e) => onUpdateFooter({ ...footer, copyright: e.target.value })}
            className={inputCls}
          />
        </div>

        <div className="space-y-2 pt-2 border-t border-zinc-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-600">Footer links</span>
            <button
              type="button"
              onClick={() =>
                onUpdateFooter({
                  ...footer,
                  links: [...footer.links, { id: nextId('foot'), label: 'Link', slug: '/' }],
                })
              }
              className="inline-flex items-center gap-1 text-xs font-medium text-orange-700 hover:text-orange-800"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
          {footer.links.map((item) => (
            <div key={item.id} className="grid grid-cols-[1fr_1fr_auto] gap-1.5 items-center">
              <input
                type="text"
                value={item.label}
                onChange={(e) =>
                  onUpdateFooter({
                    ...footer,
                    links: footer.links.map((l) =>
                      l.id === item.id ? { ...l, label: e.target.value } : l,
                    ),
                  })
                }
                className={`${inputCls} px-2 py-1.5 text-xs`}
              />
              <input
                type="text"
                value={item.slug}
                onChange={(e) =>
                  onUpdateFooter({
                    ...footer,
                    links: footer.links.map((l) =>
                      l.id === item.id ? { ...l, slug: e.target.value } : l,
                    ),
                  })
                }
                className={`${inputCls} px-2 py-1.5 text-xs font-mono`}
              />
              <button
                type="button"
                onClick={() =>
                  onUpdateFooter({
                    ...footer,
                    links: footer.links.filter((l) => l.id !== item.id),
                  })
                }
                aria-label="Remove footer link"
                className="p-1.5 text-zinc-400 hover:text-red-600 rounded"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const block = page.blocks.find((b) => b.id === target.id);
  if (!block) {
    return (
      <p className="text-xs text-zinc-500">
        Select a block on the canvas to edit its content and appearance.
      </p>
    );
  }

  const updateProps = <T extends object>(patch: Partial<T>) => {
    onUpdateBlock(block.id, (prev) => ({
      ...prev,
      props: { ...prev.props, ...patch },
    }));
  };

  const updateStyle = (patch: Partial<SiteBlock['styles']>) => {
    onUpdateBlock(block.id, (prev) => ({
      ...prev,
      styles: { ...prev.styles, ...patch },
    }));
  };

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-sm font-semibold text-zinc-900 capitalize">
          {block.type.replace('_', ' ')} block
        </h3>
        <p className="text-xs font-mono text-zinc-400 mt-0.5 truncate">{block.id}</p>
      </div>

      {/* Content controls */}
      <div className="space-y-3.5">
        {block.type === 'hero' && (() => {
          const p = block.props as HeroProps;
          return (
            <>
              <div>
                <label className={labelCls}>Intro line</label>
                <input
                  type="text"
                  value={p.kicker}
                  onChange={(e) => updateProps<HeroProps>({ kicker: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Heading</label>
                <textarea
                  rows={2}
                  value={p.heading}
                  onChange={(e) => updateProps<HeroProps>({ heading: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Body</label>
                <textarea
                  rows={3}
                  value={p.body}
                  onChange={(e) => updateProps<HeroProps>({ body: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Primary CTA</label>
                  <input
                    type="text"
                    value={p.primaryLabel}
                    onChange={(e) => updateProps<HeroProps>({ primaryLabel: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Route</label>
                  <input
                    type="text"
                    value={p.primaryHref}
                    onChange={(e) => updateProps<HeroProps>({ primaryHref: e.target.value })}
                    className={`${inputCls} font-mono text-xs`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Secondary CTA</label>
                  <input
                    type="text"
                    value={p.secondaryLabel}
                    onChange={(e) => updateProps<HeroProps>({ secondaryLabel: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Route</label>
                  <input
                    type="text"
                    value={p.secondaryHref}
                    onChange={(e) => updateProps<HeroProps>({ secondaryHref: e.target.value })}
                    className={`${inputCls} font-mono text-xs`}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Image</label>
                <ImagePicker
                  value={p.imageUrl}
                  media={media}
                  onChange={(url, alt) =>
                    updateProps<HeroProps>(alt ? { imageUrl: url, imageAlt: alt } : { imageUrl: url })
                  }
                />
              </div>
            </>
          );
        })()}

        {block.type === 'editorial_split' && (() => {
          const p = block.props as EditorialSplitProps;
          return (
            <>
              <div>
                <label className={labelCls}>Heading</label>
                <input
                  type="text"
                  value={p.heading}
                  onChange={(e) => updateProps<EditorialSplitProps>({ heading: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Body</label>
                <textarea
                  rows={4}
                  value={p.body}
                  onChange={(e) => updateProps<EditorialSplitProps>({ body: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Link label</label>
                  <input
                    type="text"
                    value={p.linkLabel}
                    onChange={(e) => updateProps<EditorialSplitProps>({ linkLabel: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Link route</label>
                  <input
                    type="text"
                    value={p.linkHref}
                    onChange={(e) => updateProps<EditorialSplitProps>({ linkHref: e.target.value })}
                    className={`${inputCls} font-mono text-xs`}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Image side</label>
                <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-md">
                  {(['left', 'right'] as const).map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => updateProps<EditorialSplitProps>({ imagePosition: pos })}
                      className={`py-1.5 text-xs font-medium rounded capitalize ${
                        p.imagePosition === pos ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className={labelCls}>Image</label>
                <ImagePicker
                  value={p.imageUrl}
                  media={media}
                  onChange={(url, alt) =>
                    updateProps<EditorialSplitProps>(
                      alt ? { imageUrl: url, imageAlt: alt } : { imageUrl: url },
                    )
                  }
                />
              </div>
            </>
          );
        })()}

        {block.type === 'feature_grid' && (() => {
          const p = block.props as FeatureGridProps;
          return (
            <>
              <div>
                <label className={labelCls}>Heading</label>
                <input
                  type="text"
                  value={p.heading}
                  onChange={(e) => updateProps<FeatureGridProps>({ heading: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Subtitle</label>
                <input
                  type="text"
                  value={p.subtitle}
                  onChange={(e) => updateProps<FeatureGridProps>({ subtitle: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Columns</label>
                <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-md">
                  {([2, 3] as const).map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => updateProps<FeatureGridProps>({ columns: col })}
                      className={`py-1.5 text-xs font-medium rounded ${
                        p.columns === col ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                      }`}
                    >
                      {col} columns
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2 pt-2 border-t border-zinc-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-600">Items</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateProps<FeatureGridProps>({
                        items: [
                          ...p.items,
                          { id: nextId('feat'), title: 'New item', description: 'Short description.' },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-orange-700 hover:text-orange-800"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
                {p.items.map((item) => (
                  <div key={item.id} className="space-y-1.5 p-2.5 bg-zinc-50 border border-zinc-200 rounded-md">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) =>
                          updateProps<FeatureGridProps>({
                            items: p.items.map((i) =>
                              i.id === item.id ? { ...i, title: e.target.value } : i,
                            ),
                          })
                        }
                        className={`${inputCls} px-2 py-1 text-xs font-medium`}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateProps<FeatureGridProps>({
                            items: p.items.filter((i) => i.id !== item.id),
                          })
                        }
                        aria-label="Remove item"
                        className="p-1 text-zinc-400 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={item.description}
                      onChange={(e) =>
                        updateProps<FeatureGridProps>({
                          items: p.items.map((i) =>
                            i.id === item.id ? { ...i, description: e.target.value } : i,
                          ),
                        })
                      }
                      className={`${inputCls} px-2 py-1 text-xs`}
                    />
                  </div>
                ))}
              </div>
            </>
          );
        })()}

        {block.type === 'rich_text' && (() => {
          const p = block.props as RichTextProps;
          return (
            <>
              <div>
                <label className={labelCls}>Heading</label>
                <input
                  type="text"
                  value={p.heading}
                  onChange={(e) => updateProps<RichTextProps>({ heading: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Paragraphs (separate with blank line)</label>
                <textarea
                  rows={8}
                  value={p.body}
                  onChange={(e) => updateProps<RichTextProps>({ body: e.target.value })}
                  className={inputCls}
                />
              </div>
            </>
          );
        })()}

        {block.type === 'image_banner' && (() => {
          const p = block.props as ImageBannerProps;
          return (
            <>
              <div>
                <label className={labelCls}>Image</label>
                <ImagePicker
                  value={p.imageUrl}
                  media={media}
                  onChange={(url, alt) =>
                    updateProps<ImageBannerProps>(
                      alt ? { imageUrl: url, imageAlt: alt } : { imageUrl: url },
                    )
                  }
                />
              </div>
              <div>
                <label className={labelCls}>Caption</label>
                <input
                  type="text"
                  value={p.caption}
                  onChange={(e) => updateProps<ImageBannerProps>({ caption: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Aspect ratio</label>
                <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-md">
                  {(['wide', 'classic'] as const).map((aspect) => (
                    <button
                      key={aspect}
                      type="button"
                      onClick={() => updateProps<ImageBannerProps>({ aspect })}
                      className={`py-1.5 text-xs font-medium rounded capitalize ${
                        p.aspect === aspect ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                      }`}
                    >
                      {aspect === 'wide' ? '16:9 wide' : '4:3 classic'}
                    </button>
                  ))}
                </div>
              </div>
            </>
          );
        })()}

        {block.type === 'quote' && (() => {
          const p = block.props as QuoteProps;
          return (
            <>
              <div>
                <label className={labelCls}>Quote text</label>
                <textarea
                  rows={4}
                  value={p.text}
                  onChange={(e) => updateProps<QuoteProps>({ text: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Attribution</label>
                <input
                  type="text"
                  value={p.attribution}
                  onChange={(e) => updateProps<QuoteProps>({ attribution: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Role</label>
                <input
                  type="text"
                  value={p.role}
                  onChange={(e) => updateProps<QuoteProps>({ role: e.target.value })}
                  className={inputCls}
                />
              </div>
            </>
          );
        })()}

        {block.type === 'cta' && (() => {
          const p = block.props as CtaProps;
          return (
            <>
              <div>
                <label className={labelCls}>Heading</label>
                <input
                  type="text"
                  value={p.heading}
                  onChange={(e) => updateProps<CtaProps>({ heading: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Description</label>
                <textarea
                  rows={3}
                  value={p.body}
                  onChange={(e) => updateProps<CtaProps>({ body: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Button text</label>
                  <input
                    type="text"
                    value={p.buttonLabel}
                    onChange={(e) => updateProps<CtaProps>({ buttonLabel: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Route</label>
                  <input
                    type="text"
                    value={p.buttonHref}
                    onChange={(e) => updateProps<CtaProps>({ buttonHref: e.target.value })}
                    className={`${inputCls} font-mono text-xs`}
                  />
                </div>
              </div>
            </>
          );
        })()}

        {block.type === 'spacer' && (() => {
          const p = block.props as SpacerProps;
          return (
            <div>
              <label className={labelCls}>Height ({p.height}px)</label>
              <input
                type="range"
                min={16}
                max={160}
                step={8}
                value={p.height}
                onChange={(e) => updateProps<SpacerProps>({ height: Number(e.target.value) })}
                className="w-full accent-orange-600"
              />
            </div>
          );
        })()}
      </div>

      {/* Layout style controls */}
      <div className="pt-4 border-t border-zinc-200 space-y-3.5">
        <span className="text-xs font-semibold text-zinc-900">Appearance</span>

        <div>
          <label className={labelCls}>Surface</label>
          <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-100 rounded-md">
            {(['white', 'subtle', 'dark'] as BlockBackground[]).map((bg) => (
              <button
                key={bg}
                type="button"
                onClick={() => updateStyle({ background: bg })}
                className={`py-1.5 text-xs font-medium rounded capitalize ${
                  block.styles.background === bg
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600'
                }`}
              >
                {bg}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className={labelCls}>Vertical spacing</label>
          <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-100 rounded-md">
            {(['none', 'sm', 'md', 'lg'] as BlockPadding[]).map((pad) => (
              <button
                key={pad}
                type="button"
                onClick={() => updateStyle({ paddingY: pad })}
                className={`py-1.5 text-xs font-medium rounded ${
                  block.styles.paddingY === pad
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600'
                }`}
              >
                {pad}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className={labelCls}>Text alignment</label>
          <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-md">
            {(['left', 'center'] as BlockAlign[]).map((align) => (
              <button
                key={align}
                type="button"
                onClick={() => updateStyle({ align })}
                className={`py-1.5 text-xs font-medium rounded capitalize ${
                  block.styles.align === align
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600'
                }`}
              >
                {align}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
