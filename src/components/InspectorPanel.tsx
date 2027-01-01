import { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  BlockAlign,
  BlockBackground,
  BlockPadding,
  BorderLineStyle,
  BorderRadiusToken,
  BorderStyle,
  BoxShadowToken,
  Breakpoint,
  ContainerWidthToken,
  CtaProps,
  EditorialSplitProps,
  FeatureGridProps,
  FooterPart,
  GridColumnsToken,
  HeaderPart,
  HeadingScaleToken,
  HeroProps,
  ImageAspectToken,
  ImageBannerProps,
  ImagePositionToken,
  MediaAsset,
  QuoteProps,
  RichTextProps,
  SiteBlock,
  SitePage,
  SiteTheme,
  SpacerProps,
  VerticalAlignToken,
} from '../types/site';
import { nextId } from '../data/defaultSite';
import {
  BREAKPOINT_LABELS,
  BREAKPOINTS,
  resolveResponsive,
  toggleResponsiveLink,
  updateResponsive,
} from '../utils/responsive';
import {
  AccordionSection,
  ColorPickerRow,
  DEFAULT_BOX_SPACING,
  DEFAULT_TYPOGRAPHY,
  SpacingBoxControl,
  TypographyControl,
} from './InspectorControls';
import { ResponsiveField } from './ResponsiveField';
import { RichEditor } from './RichEditor';

export type SelectionTarget =
  | { kind: 'block'; id: string }
  | { kind: 'header' }
  | { kind: 'footer' }
  | { kind: 'page' }
  | { kind: 'theme' };

type InspectorTab = 'content' | 'style' | 'advanced';

interface InspectorPanelProps {
  target: SelectionTarget;
  page: SitePage;
  header: HeaderPart;
  footer: FooterPart;
  theme: SiteTheme;
  media: MediaAsset[];
  viewport: Breakpoint;
  onViewportChange: (bp: Breakpoint) => void;
  onUpdateBlock: (blockId: string, updater: (block: SiteBlock) => SiteBlock) => void;
  onUpdateHeader: (header: HeaderPart) => void;
  onUpdateFooter: (footer: FooterPart) => void;
  onUpdatePage: (page: SitePage) => void;
  onUpdateTheme: (theme: SiteTheme) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-md text-zinc-900 focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 transition-colors';
const labelCls = 'block text-xs font-medium text-zinc-600 mb-1.5';

const DEFAULT_BORDER: BorderStyle = {
  style: 'none',
  width: 1,
  color: '#e4e4e7',
  radius: 0,
};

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
  viewport,
  onViewportChange,
  onUpdateBlock,
  onUpdateHeader,
  onUpdateFooter,
  onUpdatePage,
  onUpdateTheme,
}: InspectorPanelProps) {
  const [tab, setTab] = useState<InspectorTab>('content');

  if (target.kind === 'theme') {
    const radVal = resolveResponsive(theme.borderRadius, viewport);
    const widthVal = resolveResponsive(theme.containerWidth, viewport);
    const scaleVal = resolveResponsive(theme.headingScale ?? 'md', viewport);

    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">Global theme</h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Design tokens apply site-wide across all 4 breakpoints.
          </p>
        </div>

        <AccordionSection title="Colors" defaultOpen>
          <ColorPickerRow
            label="Accent"
            value={theme.accentColor}
            placeholder="#c2410c"
            onChange={(val) => onUpdateTheme({ ...theme, accentColor: val || '#c2410c' })}
          />
          <ColorPickerRow
            label="Background"
            value={theme.backgroundColor}
            placeholder="#ffffff"
            onChange={(val) => onUpdateTheme({ ...theme, backgroundColor: val || '#ffffff' })}
          />
          <ColorPickerRow
            label="Subtle surface"
            value={theme.surfaceColor}
            placeholder="#f4f4f5"
            onChange={(val) => onUpdateTheme({ ...theme, surfaceColor: val || '#f4f4f5' })}
          />
          <ColorPickerRow
            label="Primary ink"
            value={theme.textColor}
            placeholder="#18181b"
            onChange={(val) => onUpdateTheme({ ...theme, textColor: val || '#18181b' })}
          />
          <ColorPickerRow
            label="Muted text"
            value={theme.mutedColor}
            placeholder="#52525b"
            onChange={(val) => onUpdateTheme({ ...theme, mutedColor: val || '#52525b' })}
          />
        </AccordionSection>

        <AccordionSection title="Typography" defaultOpen>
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
          <ResponsiveField
            label="Heading scale"
            value={theme.headingScale ?? 'md'}
            activeBreakpoint={viewport}
            onChangeBreakpoint={onViewportChange}
            onToggleLink={() =>
              onUpdateTheme({
                ...theme,
                headingScale: toggleResponsiveLink(theme.headingScale ?? 'md', viewport),
              })
            }
          >
            <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-100 rounded-md">
              {(['sm', 'md', 'lg'] as HeadingScaleToken[]).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() =>
                    onUpdateTheme({
                      ...theme,
                      headingScale: updateResponsive(theme.headingScale ?? 'md', viewport, sc),
                    })
                  }
                  className={`py-1.5 text-xs font-medium rounded uppercase transition-colors ${
                    scaleVal === sc ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                  }`}
                >
                  {sc}
                </button>
              ))}
            </div>
          </ResponsiveField>
        </AccordionSection>

        <AccordionSection title="Layout & Shape" defaultOpen>
          <ResponsiveField
            label="Corner radius"
            value={theme.borderRadius}
            activeBreakpoint={viewport}
            onChangeBreakpoint={onViewportChange}
            onToggleLink={() =>
              onUpdateTheme({
                ...theme,
                borderRadius: toggleResponsiveLink(theme.borderRadius, viewport),
              })
            }
          >
            <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-100 rounded-md">
              {(['none', 'sm', 'md', 'lg'] as BorderRadiusToken[]).map((rad) => (
                <button
                  key={rad}
                  type="button"
                  onClick={() =>
                    onUpdateTheme({
                      ...theme,
                      borderRadius: updateResponsive(theme.borderRadius, viewport, rad),
                    })
                  }
                  className={`py-1.5 text-xs font-medium rounded transition-colors ${
                    radVal === rad ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                  }`}
                >
                  {rad}
                </button>
              ))}
            </div>
          </ResponsiveField>

          <ResponsiveField
            label="Content width"
            value={theme.containerWidth}
            activeBreakpoint={viewport}
            onChangeBreakpoint={onViewportChange}
            onToggleLink={() =>
              onUpdateTheme({
                ...theme,
                containerWidth: toggleResponsiveLink(theme.containerWidth, viewport),
              })
            }
          >
            <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-100 rounded-md">
              {(['narrow', 'standard', 'wide', 'full'] as ContainerWidthToken[]).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() =>
                    onUpdateTheme({
                      ...theme,
                      containerWidth: updateResponsive(theme.containerWidth, viewport, w),
                    })
                  }
                  className={`py-1.5 text-[11px] font-medium rounded capitalize transition-colors ${
                    widthVal === w ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </ResponsiveField>
        </AccordionSection>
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
          <label className={labelCls}>Meta description (plain text for SEO)</label>
          <input
            type="text"
            value={page.description}
            onChange={(e) => onUpdatePage({ ...page, description: e.target.value })}
            placeholder="120–160 characters for search snippets"
            className={inputCls}
          />
          <p className="text-[11px] text-zinc-400 mt-1 tabular-nums">
            {page.description.length} characters
          </p>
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
                  page.status === status ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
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
                  navItems: [...header.navItems, { id: nextId('nav'), label: 'New link', slug: '/' }],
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

        <RichEditor
          label="Brand note"
          value={footer.brandNote}
          onChange={(val) => onUpdateFooter({ ...footer, brandNote: val })}
          compact
        />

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
        Select a block on the canvas to edit its Content, Style, and Advanced settings.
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

  const bgVal = resolveResponsive(block.styles.background, viewport);
  const padPresetVal = resolveResponsive(block.styles.paddingY, viewport);
  const alignVal = resolveResponsive(block.styles.align, viewport);
  const widthVal = resolveResponsive(
    block.styles.contentWidth ?? theme.containerWidth,
    viewport,
  );
  const minHeightVal = resolveResponsive(block.styles.minHeight ?? 0, viewport);
  const vAlignVal = resolveResponsive(block.styles.verticalAlign ?? 'start', viewport);
  const padBoxVal = resolveResponsive(
    block.styles.padding ?? DEFAULT_BOX_SPACING,
    viewport,
  );
  const marginBoxVal = resolveResponsive(
    block.styles.margin ?? DEFAULT_BOX_SPACING,
    viewport,
  );
  const headingTypoVal = resolveResponsive(
    block.styles.headingTypography ?? DEFAULT_TYPOGRAPHY,
    viewport,
  );
  const bodyTypoVal = resolveResponsive(
    block.styles.bodyTypography ?? DEFAULT_TYPOGRAPHY,
    viewport,
  );
  const borderVal = resolveResponsive(block.styles.border ?? DEFAULT_BORDER, viewport);
  const gradient = block.styles.backgroundGradient ?? {
    enabled: false,
    from: '#ffffff',
    to: '#f4f4f5',
    angle: 135,
  };
  const overlay = block.styles.backgroundOverlay ?? { color: '#000000', opacity: 0 };

  return (
    <div className="space-y-3">
      {/* Block title */}
      <div>
        <h3 className="text-sm font-semibold text-zinc-900 capitalize">
          {block.type.replace('_', ' ')} block
        </h3>
        <p className="text-[11px] font-mono text-zinc-400 truncate">{block.id}</p>
      </div>

      {/* Elementor-style 3-tab bar */}
      <div className="grid grid-cols-3 border-b border-zinc-200 -mx-4 px-4">
        {(
          [
            { id: 'content', label: 'Content' },
            { id: 'style', label: 'Style' },
            { id: 'advanced', label: 'Advanced' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`py-2 text-xs font-medium border-b-2 transition-colors ${
              tab === item.id
                ? 'border-orange-700 text-zinc-900'
                : 'border-transparent text-zinc-500 hover:text-zinc-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: CONTENT */}
      {tab === 'content' && (
        <div className="space-y-3.5 pt-1">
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
                  <input
                    type="text"
                    value={p.heading}
                    onChange={(e) => updateProps<HeroProps>({ heading: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <RichEditor
                  label="Body"
                  value={p.body}
                  onChange={(val) => updateProps<HeroProps>({ body: val })}
                />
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
            const posVal = resolveResponsive(p.imagePosition, viewport);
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
                <RichEditor
                  label="Body"
                  value={p.body}
                  onChange={(val) => updateProps<EditorialSplitProps>({ body: val })}
                />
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
                <ResponsiveField
                  label="Image side"
                  value={p.imagePosition}
                  activeBreakpoint={viewport}
                  onChangeBreakpoint={onViewportChange}
                  onToggleLink={() =>
                    updateProps<EditorialSplitProps>({
                      imagePosition: toggleResponsiveLink(p.imagePosition, viewport),
                    })
                  }
                >
                  <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-md">
                    {(['left', 'right'] as ImagePositionToken[]).map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() =>
                          updateProps<EditorialSplitProps>({
                            imagePosition: updateResponsive(p.imagePosition, viewport, pos),
                          })
                        }
                        className={`py-1.5 text-xs font-medium rounded capitalize ${
                          posVal === pos ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                        }`}
                      >
                        {pos}
                      </button>
                    ))}
                  </div>
                </ResponsiveField>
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
            const colVal = resolveResponsive(p.columns, viewport);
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
                <ResponsiveField
                  label="Columns"
                  value={p.columns}
                  activeBreakpoint={viewport}
                  onChangeBreakpoint={onViewportChange}
                  onToggleLink={() =>
                    updateProps<FeatureGridProps>({
                      columns: toggleResponsiveLink(p.columns, viewport),
                    })
                  }
                >
                  <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-100 rounded-md">
                    {([1, 2, 3, 4] as GridColumnsToken[]).map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() =>
                          updateProps<FeatureGridProps>({
                            columns: updateResponsive(p.columns, viewport, col),
                          })
                        }
                        className={`py-1.5 text-xs font-medium rounded tabular-nums ${
                          colVal === col ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                        }`}
                      >
                        {col}
                      </button>
                    ))}
                  </div>
                </ResponsiveField>
                <div className="space-y-2.5 pt-2 border-t border-zinc-200">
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
                    <div
                      key={item.id}
                      className="space-y-2 p-2.5 bg-zinc-50 border border-zinc-200 rounded-md"
                    >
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
                      <RichEditor
                        compact
                        value={item.description}
                        onChange={(val) =>
                          updateProps<FeatureGridProps>({
                            items: p.items.map((i) =>
                              i.id === item.id ? { ...i, description: val } : i,
                            ),
                          })
                        }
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
                <RichEditor
                  label="Content (Visual / Markdown / HTML)"
                  value={p.body}
                  onChange={(val) => updateProps<RichTextProps>({ body: val })}
                />
              </>
            );
          })()}

          {block.type === 'image_banner' && (() => {
            const p = block.props as ImageBannerProps;
            const aspectVal = resolveResponsive(p.aspect, viewport);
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
                <ResponsiveField
                  label="Aspect ratio"
                  value={p.aspect}
                  activeBreakpoint={viewport}
                  onChangeBreakpoint={onViewportChange}
                  onToggleLink={() =>
                    updateProps<ImageBannerProps>({
                      aspect: toggleResponsiveLink(p.aspect, viewport),
                    })
                  }
                >
                  <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-md">
                    {(['wide', 'classic'] as ImageAspectToken[]).map((aspect) => (
                      <button
                        key={aspect}
                        type="button"
                        onClick={() =>
                          updateProps<ImageBannerProps>({
                            aspect: updateResponsive(p.aspect, viewport, aspect),
                          })
                        }
                        className={`py-1.5 text-xs font-medium rounded capitalize ${
                          aspectVal === aspect ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                        }`}
                      >
                        {aspect === 'wide' ? '16:9 wide' : '4:3 classic'}
                      </button>
                    ))}
                  </div>
                </ResponsiveField>
              </>
            );
          })()}

          {block.type === 'quote' && (() => {
            const p = block.props as QuoteProps;
            return (
              <>
                <RichEditor
                  label="Quote text"
                  value={p.text}
                  onChange={(val) => updateProps<QuoteProps>({ text: val })}
                  compact
                />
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
                <RichEditor
                  label="Description"
                  value={p.body}
                  onChange={(val) => updateProps<CtaProps>({ body: val })}
                />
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
            const heightVal = resolveResponsive(p.height, viewport);
            return (
              <ResponsiveField
                label={`Height (${heightVal}px)`}
                value={p.height}
                activeBreakpoint={viewport}
                onChangeBreakpoint={onViewportChange}
                onToggleLink={() =>
                  updateProps<SpacerProps>({
                    height: toggleResponsiveLink(p.height, viewport),
                  })
                }
              >
                <input
                  type="range"
                  min={16}
                  max={220}
                  step={8}
                  value={heightVal}
                  onChange={(e) =>
                    updateProps<SpacerProps>({
                      height: updateResponsive(p.height, viewport, Number(e.target.value)),
                    })
                  }
                  className="w-full accent-orange-600"
                />
              </ResponsiveField>
            );
          })()}
        </div>
      )}

      {/* TAB 2: STYLE (Elementor-grade) */}
      {tab === 'style' && (
        <div>
          <AccordionSection title="Layout" defaultOpen>
            <ResponsiveField
              label="Content width"
              value={block.styles.contentWidth ?? theme.containerWidth}
              activeBreakpoint={viewport}
              onChangeBreakpoint={onViewportChange}
              onToggleLink={() =>
                updateStyle({
                  contentWidth: toggleResponsiveLink(
                    block.styles.contentWidth ?? theme.containerWidth,
                    viewport,
                  ),
                })
              }
            >
              <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-100 rounded-md">
                {(['narrow', 'standard', 'wide', 'full'] as ContainerWidthToken[]).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() =>
                      updateStyle({
                        contentWidth: updateResponsive(
                          block.styles.contentWidth ?? theme.containerWidth,
                          viewport,
                          w,
                        ),
                      })
                    }
                    className={`py-1.5 text-[11px] font-medium rounded capitalize ${
                      widthVal === w ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </ResponsiveField>

            <ResponsiveField
              label={`Min height (${minHeightVal === 0 ? 'auto' : `${minHeightVal}px`})`}
              value={block.styles.minHeight ?? 0}
              activeBreakpoint={viewport}
              onChangeBreakpoint={onViewportChange}
              onToggleLink={() =>
                updateStyle({
                  minHeight: toggleResponsiveLink(block.styles.minHeight ?? 0, viewport),
                })
              }
            >
              <input
                type="range"
                min={0}
                max={800}
                step={20}
                value={minHeightVal}
                onChange={(e) =>
                  updateStyle({
                    minHeight: updateResponsive(
                      block.styles.minHeight ?? 0,
                      viewport,
                      Number(e.target.value),
                    ),
                  })
                }
                className="w-full accent-orange-600"
              />
            </ResponsiveField>

            <ResponsiveField
              label="Vertical align"
              value={block.styles.verticalAlign ?? 'start'}
              activeBreakpoint={viewport}
              onChangeBreakpoint={onViewportChange}
              onToggleLink={() =>
                updateStyle({
                  verticalAlign: toggleResponsiveLink(
                    block.styles.verticalAlign ?? 'start',
                    viewport,
                  ),
                })
              }
            >
              <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-100 rounded-md">
                {(['start', 'center', 'end'] as VerticalAlignToken[]).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() =>
                      updateStyle({
                        verticalAlign: updateResponsive(
                          block.styles.verticalAlign ?? 'start',
                          viewport,
                          v,
                        ),
                      })
                    }
                    className={`py-1.5 text-xs font-medium rounded capitalize ${
                      vAlignVal === v ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                    }`}
                  >
                    {v === 'start' ? 'Top' : v === 'center' ? 'Middle' : 'Bottom'}
                  </button>
                ))}
              </div>
            </ResponsiveField>

            <ResponsiveField
              label="Text align"
              value={block.styles.align}
              activeBreakpoint={viewport}
              onChangeBreakpoint={onViewportChange}
              onToggleLink={() =>
                updateStyle({
                  align: toggleResponsiveLink(block.styles.align, viewport),
                })
              }
            >
              <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-100 rounded-md">
                {(
                  [
                    { id: 'left', icon: AlignLeft, label: 'Left' },
                    { id: 'center', icon: AlignCenter, label: 'Center' },
                    { id: 'right', icon: AlignRight, label: 'Right' },
                  ] as { id: BlockAlign; icon: React.ComponentType<{ className?: string }>; label: string }[]
                ).map(({ id, icon: Icon, label }) => (
                  <button
                    key={id}
                    type="button"
                    title={label}
                    aria-label={label}
                    onClick={() =>
                      updateStyle({
                        align: updateResponsive(block.styles.align, viewport, id),
                      })
                    }
                    className={`flex items-center justify-center py-1.5 rounded ${
                      alignVal === id ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
            </ResponsiveField>
          </AccordionSection>

          <AccordionSection title="Background & Overlay" defaultOpen>
            <ResponsiveField
              label="Surface"
              value={block.styles.background}
              activeBreakpoint={viewport}
              onChangeBreakpoint={onViewportChange}
              onToggleLink={() =>
                updateStyle({
                  background: toggleResponsiveLink(block.styles.background, viewport),
                })
              }
            >
              <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-100 rounded-md">
                {(['white', 'subtle', 'dark', 'custom'] as BlockBackground[]).map((bg) => (
                  <button
                    key={bg}
                    type="button"
                    onClick={() =>
                      updateStyle({
                        background: updateResponsive(block.styles.background, viewport, bg),
                      })
                    }
                    className={`py-1.5 text-[11px] font-medium rounded capitalize ${
                      bgVal === bg ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                    }`}
                  >
                    {bg}
                  </button>
                ))}
              </div>
            </ResponsiveField>

            {bgVal === 'custom' && (
              <ColorPickerRow
                label="Custom color"
                value={block.styles.backgroundColor}
                placeholder="#f4f4f5"
                onChange={(val) => updateStyle({ backgroundColor: val })}
              />
            )}

            <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={gradient.enabled}
                onChange={(e) =>
                  updateStyle({
                    backgroundGradient: { ...gradient, enabled: e.target.checked },
                  })
                }
                className="rounded border-zinc-300 text-orange-600 focus:ring-orange-600"
              />
              Enable linear gradient
            </label>

            {gradient.enabled && (
              <div className="space-y-2.5 pl-1">
                <ColorPickerRow
                  label="Start color"
                  value={gradient.from}
                  placeholder="#ffffff"
                  onChange={(val) =>
                    updateStyle({ backgroundGradient: { ...gradient, from: val || '#ffffff' } })
                  }
                />
                <ColorPickerRow
                  label="End color"
                  value={gradient.to}
                  placeholder="#f4f4f5"
                  onChange={(val) =>
                    updateStyle({ backgroundGradient: { ...gradient, to: val || '#f4f4f5' } })
                  }
                />
                <div>
                  <span className="text-xs text-zinc-600">Angle ({gradient.angle}°)</span>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    step={15}
                    value={gradient.angle}
                    onChange={(e) =>
                      updateStyle({
                        backgroundGradient: { ...gradient, angle: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-orange-600 mt-1"
                  />
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-zinc-100 space-y-2">
              <span className="block text-xs font-medium text-zinc-600">Background image</span>
              <ImagePicker
                value={block.styles.backgroundImage || ''}
                media={media}
                onChange={(url) => updateStyle({ backgroundImage: url })}
              />
              {block.styles.backgroundImage && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={block.styles.backgroundSize || 'cover'}
                      onChange={(e) =>
                        updateStyle({
                          backgroundSize: e.target.value as 'cover' | 'contain' | 'auto',
                        })
                      }
                      className={`${inputCls} py-1.5 text-xs`}
                    >
                      <option value="cover">Cover</option>
                      <option value="contain">Contain</option>
                      <option value="auto">Auto</option>
                    </select>
                    <select
                      value={block.styles.backgroundPosition || 'center'}
                      onChange={(e) =>
                        updateStyle({
                          backgroundPosition: e.target.value as
                            | 'center'
                            | 'top'
                            | 'bottom'
                            | 'left'
                            | 'right',
                        })
                      }
                      className={`${inputCls} py-1.5 text-xs`}
                    >
                      <option value="center">Center</option>
                      <option value="top">Top</option>
                      <option value="bottom">Bottom</option>
                      <option value="left">Left</option>
                      <option value="right">Right</option>
                    </select>
                  </div>
                  <ColorPickerRow
                    label="Overlay color"
                    value={overlay.color}
                    placeholder="#000000"
                    onChange={(val) =>
                      updateStyle({
                        backgroundOverlay: { ...overlay, color: val || '#000000' },
                      })
                    }
                  />
                  <div>
                    <span className="text-xs text-zinc-600 tabular-nums">
                      Overlay opacity ({Math.round(overlay.opacity * 100)}%)
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={0.9}
                      step={0.05}
                      value={overlay.opacity}
                      onChange={(e) =>
                        updateStyle({
                          backgroundOverlay: { ...overlay, opacity: Number(e.target.value) },
                        })
                      }
                      className="w-full accent-orange-600 mt-1"
                    />
                  </div>
                </>
              )}
            </div>
          </AccordionSection>

          <AccordionSection title="Typography & Colors" defaultOpen={false}>
            <ColorPickerRow
              label="Heading color"
              value={block.styles.headingColor}
              placeholder="#18181b"
              onChange={(val) => updateStyle({ headingColor: val })}
            />
            <ColorPickerRow
              label="Body color"
              value={block.styles.textColor}
              placeholder="#18181b"
              onChange={(val) => updateStyle({ textColor: val })}
            />
            <ColorPickerRow
              label="Muted color"
              value={block.styles.mutedColor}
              placeholder="#52525b"
              onChange={(val) => updateStyle({ mutedColor: val })}
            />

            <div className="pt-2 border-t border-zinc-100">
              <ResponsiveField
                label="Heading typography"
                value={block.styles.headingTypography ?? DEFAULT_TYPOGRAPHY}
                activeBreakpoint={viewport}
                onChangeBreakpoint={onViewportChange}
                onToggleLink={() =>
                  updateStyle({
                    headingTypography: toggleResponsiveLink(
                      block.styles.headingTypography ?? DEFAULT_TYPOGRAPHY,
                      viewport,
                    ),
                  })
                }
              >
                <TypographyControl
                  value={headingTypoVal}
                  onChange={(next) =>
                    updateStyle({
                      headingTypography: updateResponsive(
                        block.styles.headingTypography ?? DEFAULT_TYPOGRAPHY,
                        viewport,
                        next,
                      ),
                    })
                  }
                />
              </ResponsiveField>
            </div>

            <div className="pt-2 border-t border-zinc-100">
              <ResponsiveField
                label="Body typography"
                value={block.styles.bodyTypography ?? DEFAULT_TYPOGRAPHY}
                activeBreakpoint={viewport}
                onChangeBreakpoint={onViewportChange}
                onToggleLink={() =>
                  updateStyle({
                    bodyTypography: toggleResponsiveLink(
                      block.styles.bodyTypography ?? DEFAULT_TYPOGRAPHY,
                      viewport,
                    ),
                  })
                }
              >
                <TypographyControl
                  value={bodyTypoVal}
                  onChange={(next) =>
                    updateStyle({
                      bodyTypography: updateResponsive(
                        block.styles.bodyTypography ?? DEFAULT_TYPOGRAPHY,
                        viewport,
                        next,
                      ),
                    })
                  }
                />
              </ResponsiveField>
            </div>
          </AccordionSection>

          <AccordionSection title="Border & Shadow" defaultOpen={false}>
            <ResponsiveField
              label="Border"
              value={block.styles.border ?? DEFAULT_BORDER}
              activeBreakpoint={viewport}
              onChangeBreakpoint={onViewportChange}
              onToggleLink={() =>
                updateStyle({
                  border: toggleResponsiveLink(block.styles.border ?? DEFAULT_BORDER, viewport),
                })
              }
            >
              <div className="space-y-2.5">
                <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-100 rounded-md">
                  {(['none', 'solid', 'dashed', 'dotted'] as BorderLineStyle[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        updateStyle({
                          border: updateResponsive(
                            block.styles.border ?? DEFAULT_BORDER,
                            viewport,
                            { ...borderVal, style: st },
                          ),
                        })
                      }
                      className={`py-1.5 text-[11px] font-medium rounded capitalize ${
                        borderVal.style === st ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                {borderVal.style !== 'none' && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block">
                        <span className="block text-[10px] text-zinc-500 mb-1">Width (px)</span>
                        <input
                          type="number"
                          min={0}
                          max={16}
                          value={borderVal.width}
                          onChange={(e) =>
                            updateStyle({
                              border: updateResponsive(
                                block.styles.border ?? DEFAULT_BORDER,
                                viewport,
                                { ...borderVal, width: Math.max(0, Number(e.target.value) || 0) },
                              ),
                            })
                          }
                          className={`${inputCls} py-1.5 text-xs tabular-nums`}
                        />
                      </label>
                      <label className="block">
                        <span className="block text-[10px] text-zinc-500 mb-1">Radius (px)</span>
                        <input
                          type="number"
                          min={0}
                          max={64}
                          value={borderVal.radius}
                          onChange={(e) =>
                            updateStyle({
                              border: updateResponsive(
                                block.styles.border ?? DEFAULT_BORDER,
                                viewport,
                                { ...borderVal, radius: Math.max(0, Number(e.target.value) || 0) },
                              ),
                            })
                          }
                          className={`${inputCls} py-1.5 text-xs tabular-nums`}
                        />
                      </label>
                    </div>
                    <ColorPickerRow
                      label="Border color"
                      value={borderVal.color}
                      placeholder="#e4e4e7"
                      onChange={(val) =>
                        updateStyle({
                          border: updateResponsive(
                            block.styles.border ?? DEFAULT_BORDER,
                            viewport,
                            { ...borderVal, color: val || '#e4e4e7' },
                          ),
                        })
                      }
                    />
                  </div>
                )}
              </div>
            </ResponsiveField>

            <div>
              <span className={labelCls}>Box shadow</span>
              <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-100 rounded-md">
                {(['none', 'sm', 'md', 'lg'] as BoxShadowToken[]).map((sh) => (
                  <button
                    key={sh}
                    type="button"
                    onClick={() => updateStyle({ boxShadow: sh })}
                    className={`py-1.5 text-xs font-medium rounded uppercase ${
                      (block.styles.boxShadow ?? 'none') === sh
                        ? 'bg-white text-zinc-900 shadow-xs'
                        : 'text-zinc-600'
                    }`}
                  >
                    {sh}
                  </button>
                ))}
              </div>
            </div>
          </AccordionSection>
        </div>
      )}

      {/* TAB 3: ADVANCED */}
      {tab === 'advanced' && (
        <div>
          <AccordionSection title="Spacing" defaultOpen>
            <ResponsiveField
              label="Quick vertical spacing"
              value={block.styles.paddingY}
              activeBreakpoint={viewport}
              onChangeBreakpoint={onViewportChange}
              onToggleLink={() =>
                updateStyle({
                  paddingY: toggleResponsiveLink(block.styles.paddingY, viewport),
                })
              }
            >
              <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-100 rounded-md">
                {(['none', 'sm', 'md', 'lg'] as BlockPadding[]).map((pad) => (
                  <button
                    key={pad}
                    type="button"
                    onClick={() =>
                      updateStyle({
                        paddingY: updateResponsive(block.styles.paddingY, viewport, pad),
                      })
                    }
                    className={`py-1.5 text-xs font-medium rounded ${
                      padPresetVal === pad ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                    }`}
                  >
                    {pad}
                  </button>
                ))}
              </div>
            </ResponsiveField>

            <ResponsiveField
              label="Custom padding (px)"
              value={block.styles.padding ?? DEFAULT_BOX_SPACING}
              activeBreakpoint={viewport}
              onChangeBreakpoint={onViewportChange}
              onToggleLink={() =>
                updateStyle({
                  padding: toggleResponsiveLink(
                    block.styles.padding ?? DEFAULT_BOX_SPACING,
                    viewport,
                  ),
                })
              }
            >
              <SpacingBoxControl
                value={padBoxVal}
                onChange={(next) =>
                  updateStyle({
                    padding: updateResponsive(
                      block.styles.padding ?? DEFAULT_BOX_SPACING,
                      viewport,
                      next,
                    ),
                  })
                }
              />
            </ResponsiveField>

            <ResponsiveField
              label="Margin (px)"
              value={block.styles.margin ?? DEFAULT_BOX_SPACING}
              activeBreakpoint={viewport}
              onChangeBreakpoint={onViewportChange}
              onToggleLink={() =>
                updateStyle({
                  margin: toggleResponsiveLink(
                    block.styles.margin ?? DEFAULT_BOX_SPACING,
                    viewport,
                  ),
                })
              }
            >
              <SpacingBoxControl
                value={marginBoxVal}
                allowNegative
                onChange={(next) =>
                  updateStyle({
                    margin: updateResponsive(
                      block.styles.margin ?? DEFAULT_BOX_SPACING,
                      viewport,
                      next,
                    ),
                  })
                }
              />
            </ResponsiveField>
          </AccordionSection>

          <AccordionSection title="Responsive Visibility" defaultOpen>
            <p className="text-[11px] text-zinc-500">
              Hidden blocks stay softly dimmed in the editor and disappear on the live site.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {BREAKPOINTS.map((bp) => {
                const hidden = Boolean(block.styles.hideOn?.[bp]);
                return (
                  <label
                    key={bp}
                    className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer py-1"
                  >
                    <input
                      type="checkbox"
                      checked={hidden}
                      onChange={(e) =>
                        updateStyle({
                          hideOn: { ...block.styles.hideOn, [bp]: e.target.checked },
                        })
                      }
                      className="rounded border-zinc-300 text-orange-600 focus:ring-orange-600"
                    />
                    Hide on {BREAKPOINT_LABELS[bp]}
                  </label>
                );
              })}
            </div>
          </AccordionSection>

          <AccordionSection title="Display & Position" defaultOpen={false}>
            <div>
              <span className="text-xs text-zinc-600 tabular-nums">
                Opacity ({Math.round((block.styles.opacity ?? 1) * 100)}%)
              </span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={block.styles.opacity ?? 1}
                onChange={(e) => updateStyle({ opacity: Number(e.target.value) })}
                className="w-full accent-orange-600 mt-1"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="block text-[10px] text-zinc-500 mb-1">Z-index</span>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={block.styles.zIndex ?? 0}
                  onChange={(e) =>
                    updateStyle({ zIndex: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className={`${inputCls} py-1.5 text-xs tabular-nums`}
                />
              </label>
              <label className="block">
                <span className="block text-[10px] text-zinc-500 mb-1">Overflow</span>
                <select
                  value={block.styles.overflow ?? 'visible'}
                  onChange={(e) =>
                    updateStyle({ overflow: e.target.value as 'visible' | 'hidden' })
                  }
                  className={`${inputCls} py-1.5 text-xs`}
                >
                  <option value="visible">Visible</option>
                  <option value="hidden">Hidden</option>
                </select>
              </label>
            </div>
          </AccordionSection>

          <AccordionSection title="Attributes & Custom CSS" defaultOpen={false}>
            <div>
              <label className={labelCls}>HTML Anchor ID</label>
              <input
                type="text"
                value={block.styles.anchorId || ''}
                onChange={(e) =>
                  updateStyle({ anchorId: e.target.value.replace(/[^a-zA-Z0-9_-]/g, '') })
                }
                placeholder="pricing-section"
                className={`${inputCls} font-mono text-xs`}
              />
            </div>
            <div>
              <label className={labelCls}>CSS Classes</label>
              <input
                type="text"
                value={block.styles.cssClasses || ''}
                onChange={(e) => updateStyle({ cssClasses: e.target.value })}
                placeholder="custom-hero featured"
                className={`${inputCls} font-mono text-xs`}
              />
            </div>
            <div>
              <label className={labelCls}>Custom CSS</label>
              <textarea
                rows={4}
                spellCheck={false}
                value={block.styles.customCss || ''}
                onChange={(e) => updateStyle({ customCss: e.target.value })}
                placeholder="/* Scoped to this block in compiled HTML */"
                className={`${inputCls} font-mono text-xs leading-relaxed`}
              />
            </div>
          </AccordionSection>
        </div>
      )}
    </div>
  );
}
