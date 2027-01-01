import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  Layers,
  LogOut,
  Monitor,
  Palette,
  Plus,
  Redo2,
  Save,
  Smartphone,
  Tablet,
  Trash2,
  Tv,
  Undo2,
} from 'lucide-react';
import { BLOCK_LIBRARY } from '../data/defaultSite';
import { BREAKPOINT_WIDTH_HINT } from '../utils/responsive';
import type {
  BlockType,
  FooterPart,
  HeaderPart,
  MediaAsset,
  SiteBlock,
  SitePage,
  SiteTheme,
  ViewportSize,
} from '../types/site';
import { BlockRenderer } from './BlockRenderer';
import { InspectorPanel, type SelectionTarget } from './InspectorPanel';
import { SiteFooterPreview, SiteHeaderPreview } from './SiteChrome';

interface EditorViewProps {
  pages: SitePage[];
  activePageId: string;
  header: HeaderPart;
  footer: FooterPart;
  theme: SiteTheme;
  media: MediaAsset[];
  viewport: ViewportSize;
  canUndo: boolean;
  canRedo: boolean;
  dirty: boolean;
  saving: boolean;
  selection: SelectionTarget;
  onSelectPage: (pageId: string) => void;
  onAddPage: (title: string, slug: string) => void;
  onDeletePage: (pageId: string) => void;
  onSelectTarget: (target: SelectionTarget) => void;
  onAddBlock: (type: BlockType) => void;
  onMoveBlock: (blockId: string, direction: -1 | 1) => void;
  onDuplicateBlock: (blockId: string) => void;
  onDeleteBlock: (blockId: string) => void;
  onUpdateBlock: (blockId: string, updater: (block: SiteBlock) => SiteBlock) => void;
  onUpdateHeader: (header: HeaderPart) => void;
  onUpdateFooter: (footer: FooterPart) => void;
  onUpdatePage: (page: SitePage) => void;
  onUpdateTheme: (theme: SiteTheme) => void;
  onViewportChange: (viewport: ViewportSize) => void;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void;
  onPreview: () => void;
  onViewSite?: () => void;
  onLogout?: () => void;
}

type LeftTab = 'pages' | 'blocks' | 'parts';

export function EditorView({
  pages,
  activePageId,
  header,
  footer,
  theme,
  media,
  viewport,
  canUndo,
  canRedo,
  dirty,
  saving,
  selection,
  onSelectPage,
  onAddPage,
  onDeletePage,
  onSelectTarget,
  onAddBlock,
  onMoveBlock,
  onDuplicateBlock,
  onDeleteBlock,
  onUpdateBlock,
  onUpdateHeader,
  onUpdateFooter,
  onUpdatePage,
  onUpdateTheme,
  onViewportChange,
  onUndo,
  onRedo,
  onSave,
  onPreview,
  onViewSite,
  onLogout,
}: EditorViewProps) {
  const [leftTab, setLeftTab] = useState<LeftTab>('blocks');
  const [creatingPage, setCreatingPage] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSlug, setNewSlug] = useState('');

  const activePage = pages.find((p) => p.id === activePageId) ?? pages[0];

  const handleCreatePage = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    const rawSlug =
      newSlug.trim() ||
      `/${title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')}`;
    const slug = rawSlug.startsWith('/') ? rawSlug : `/${rawSlug}`;
    onAddPage(title, slug);
    setNewTitle('');
    setNewSlug('');
    setCreatingPage(false);
  };

  const canvasMaxWidth =
    viewport === 'mobile'
      ? 'max-w-[390px]'
      : viewport === 'tablet'
        ? 'max-w-[768px]'
        : viewport === 'ultrawide'
          ? 'max-w-[1440px]'
          : 'max-w-[1160px]';

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Workspace sub-toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-zinc-50 border-b border-zinc-200">
        <div className="flex items-center gap-3 min-w-0">
          <label className="sr-only" htmlFor="active-page-select">
            Active page
          </label>
          <select
            id="active-page-select"
            value={activePage.id}
            onChange={(e) => onSelectPage(e.target.value)}
            className="px-2.5 py-1.5 text-xs font-medium bg-white border border-zinc-200 rounded-md text-zinc-900 focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600"
          >
            {pages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.slug})
              </option>
            ))}
          </select>
          <span className="text-xs text-zinc-500 whitespace-nowrap hidden sm:inline">
            {activePage.status === 'published' ? 'Published' : 'Draft'}
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span className="tabular-nums">{activePage.blocks.length} blocks</span>
          </span>
        </div>

        {/* Viewport selector: 4 breakpoints */}
        <div className="flex items-center gap-1 p-0.5 bg-zinc-200/70 rounded-md" role="group" aria-label="Canvas width">
          {(
            [
              { id: 'mobile', label: 'Mobile (390px)', icon: Smartphone },
              { id: 'tablet', label: 'Tablet (768px)', icon: Tablet },
              { id: 'desktop', label: 'Desktop (1160px)', icon: Monitor },
              { id: 'ultrawide', label: 'Ultrawide (1440px)', icon: Tv },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onViewportChange(id)}
              title={label}
              aria-label={label}
              className={`p-1.5 rounded transition-colors ${
                viewport === id
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
            </button>
          ))}
          <span className="hidden md:inline text-[11px] font-mono text-zinc-500 px-1.5 tabular-nums">
            {BREAKPOINT_WIDTH_HINT[viewport]}
          </span>
        </div>

        {/* History & actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo"
            title="Undo"
            className="p-1.5 rounded-md border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Redo"
            title="Redo"
            className="p-1.5 rounded-md border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <div className="w-px h-5 bg-zinc-200 mx-1" aria-hidden="true" />
          <button
            type="button"
            onClick={onPreview}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-zinc-200 rounded-md text-zinc-700 hover:bg-zinc-100 transition-colors whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-zinc-200 rounded-md text-zinc-900 hover:bg-zinc-100 disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving…' : dirty ? 'Save draft' : 'Saved'}</span>
          </button>
          {onViewSite && (
            <button
              type="button"
              onClick={onViewSite}
              title="Back to live site"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-white border border-zinc-200 rounded-md text-zinc-700 hover:bg-zinc-100 transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">View site</span>
            </button>
          )}
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              title="Sign out"
              aria-label="Sign out"
              className="p-1.5 rounded-md border border-zinc-200 bg-white text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 3-pane workspace */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)_300px]">
        {/* Left sidebar: Pages / Blocks / Template Parts */}
        <aside className="flex flex-col min-h-0 border-b lg:border-b-0 lg:border-r border-zinc-200 bg-white">
          <div className="grid grid-cols-3 border-b border-zinc-200 p-1 gap-1 bg-zinc-50">
            {(
              [
                { id: 'blocks', label: 'Blocks' },
                { id: 'pages', label: 'Pages' },
                { id: 'parts', label: 'Parts' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLeftTab(tab.id)}
                className={`py-1.5 text-xs font-medium rounded transition-colors ${
                  leftTab === tab.id
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            {leftTab === 'blocks' && (
              <>
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-zinc-500 px-1">Add block to page</p>
                  <div className="space-y-1">
                    {BLOCK_LIBRARY.map((item) => (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => onAddBlock(item.type)}
                        className="w-full text-left px-3 py-2 rounded-md border border-transparent hover:border-zinc-200 hover:bg-zinc-50 transition-colors group"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-zinc-900">{item.label}</span>
                          <Plus className="w-3.5 h-3.5 text-zinc-400 group-hover:text-orange-700 shrink-0" />
                        </div>
                        <p className="text-[11px] text-zinc-500 mt-0.5 leading-snug">
                          {item.description}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-zinc-200 space-y-1">
                  <p className="text-xs font-medium text-zinc-500 px-1 mb-2">Outline</p>
                  {activePage.blocks.map((block, index) => {
                    const selected = selection.kind === 'block' && selection.id === block.id;
                    return (
                      <button
                        key={block.id}
                        type="button"
                        onClick={() => onSelectTarget({ kind: 'block', id: block.id })}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded-md transition-colors ${
                          selected
                            ? 'bg-orange-50 text-orange-900 font-medium'
                            : 'text-zinc-700 hover:bg-zinc-100'
                        }`}
                      >
                        <span className="capitalize truncate">
                          {index + 1}. {block.type.replace('_', ' ')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {leftTab === 'pages' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-medium text-zinc-500">Routes</span>
                  <button
                    type="button"
                    onClick={() => setCreatingPage((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-orange-700 hover:text-orange-800"
                  >
                    <Plus className="w-3.5 h-3.5" /> New page
                  </button>
                </div>

                {creatingPage && (
                  <form
                    onSubmit={handleCreatePage}
                    className="p-2.5 bg-zinc-50 border border-zinc-200 rounded-md space-y-2"
                  >
                    <input
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="Page title"
                      required
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded focus:outline-none focus:border-orange-600"
                    />
                    <input
                      type="text"
                      value={newSlug}
                      onChange={(e) => setNewSlug(e.target.value)}
                      placeholder="/route-slug"
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-zinc-200 rounded focus:outline-none focus:border-orange-600"
                    />
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setCreatingPage(false)}
                        className="px-2.5 py-1 text-xs text-zinc-600 hover:text-zinc-900"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-2.5 py-1 text-xs font-medium bg-orange-700 text-white rounded hover:bg-orange-800"
                      >
                        Create
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-1">
                  {pages.map((p) => {
                    const isActive = p.id === activePage.id;
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between gap-1 rounded-md px-2.5 py-2 transition-colors ${
                          isActive ? 'bg-orange-50 text-orange-950' : 'hover:bg-zinc-50 text-zinc-800'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectPage(p.id);
                            onSelectTarget({ kind: 'page' });
                          }}
                          className="flex-1 text-left min-w-0"
                        >
                          <div className="text-xs font-medium truncate">{p.title}</div>
                          <div className="text-[11px] text-zinc-500 font-mono truncate">
                            {p.slug} · {p.status}
                          </div>
                        </button>
                        {pages.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeletePage(p.id)}
                            aria-label={`Delete ${p.title}`}
                            className="p-1 text-zinc-400 hover:text-red-600 rounded shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {leftTab === 'parts' && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-zinc-500 px-1 mb-2">Global template parts</p>
                {(
                  [
                    { target: { kind: 'header' } as SelectionTarget, label: 'Header navigation', icon: Layers, active: selection.kind === 'header' },
                    { target: { kind: 'footer' } as SelectionTarget, label: 'Footer links & note', icon: Layers, active: selection.kind === 'footer' },
                    { target: { kind: 'theme' } as SelectionTarget, label: 'Global theme tokens', icon: Palette, active: selection.kind === 'theme' },
                    { target: { kind: 'page' } as SelectionTarget, label: 'Page metadata', icon: FileText, active: selection.kind === 'page' },
                  ]
                ).map(({ target, label, icon: Icon, active }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => onSelectTarget(target)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs rounded-md transition-colors ${
                      active
                        ? 'bg-orange-50 text-orange-950 font-medium'
                        : 'text-zinc-700 hover:bg-zinc-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Center canvas */}
        <main className="overflow-y-auto bg-zinc-100/80 p-4 md:p-8 min-h-[420px]">
          <div
            className={`${canvasMaxWidth} mx-auto bg-white border border-zinc-200 rounded-md shadow-xs overflow-hidden transition-[max-width] duration-200`}
            style={{ fontFamily: `'${theme.bodyFont}', sans-serif` }}
          >
            {/* Header template part */}
            <div
              onClick={() => onSelectTarget({ kind: 'header' })}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') onSelectTarget({ kind: 'header' });
              }}
              className={`relative cursor-pointer group ${
                selection.kind === 'header'
                  ? 'ring-2 ring-inset ring-orange-600'
                  : 'hover:ring-1 hover:ring-inset hover:ring-orange-400'
              }`}
            >
              <SiteHeaderPreview header={header} theme={theme} viewport={viewport} />
            </div>

            {/* Page blocks */}
            {activePage.blocks.length === 0 ? (
              <div className="py-20 px-6 text-center">
                <p className="text-sm font-medium text-zinc-900">This page has no blocks yet</p>
                <p className="text-xs text-zinc-500 mt-1 mb-4">
                  Choose a block from the left panel or start with a hero section.
                </p>
                <button
                  type="button"
                  onClick={() => onAddBlock('hero')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-orange-700 text-white rounded-md hover:bg-orange-800"
                >
                  <Plus className="w-3.5 h-3.5" /> Add hero section
                </button>
              </div>
            ) : (
              <div>
                {activePage.blocks.map((block, index) => {
                  const selected = selection.kind === 'block' && selection.id === block.id;
                  return (
                    <div
                      key={block.id}
                      onClick={() => onSelectTarget({ kind: 'block', id: block.id })}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          onSelectTarget({ kind: 'block', id: block.id });
                        }
                      }}
                      className={`relative cursor-pointer group ${
                        selected
                          ? 'ring-2 ring-inset ring-orange-600'
                          : 'hover:ring-1 hover:ring-inset hover:ring-orange-400/70'
                      }`}
                    >
                      {selected && (
                        <div
                          className="absolute top-2 right-2 z-10 flex items-center gap-0.5 bg-zinc-900 text-white rounded-md p-0.5 shadow-sm"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span className="px-2 text-[11px] font-medium capitalize text-zinc-300">
                            {block.type.replace('_', ' ')}
                          </span>
                          <button
                            type="button"
                            onClick={() => onMoveBlock(block.id, -1)}
                            disabled={index === 0}
                            aria-label="Move block up"
                            className="p-1.5 hover:bg-zinc-700 rounded disabled:opacity-35"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onMoveBlock(block.id, 1)}
                            disabled={index === activePage.blocks.length - 1}
                            aria-label="Move block down"
                            className="p-1.5 hover:bg-zinc-700 rounded disabled:opacity-35"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateBlock(block.id)}
                            aria-label="Duplicate block"
                            className="p-1.5 hover:bg-zinc-700 rounded"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteBlock(block.id)}
                            aria-label="Delete block"
                            className="p-1.5 hover:bg-red-600 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                      <BlockRenderer block={block} theme={theme} viewport={viewport} isEditor />
                    </div>
                  );
                })}
              </div>
            )}

            {/* Footer template part */}
            <div
              onClick={() => onSelectTarget({ kind: 'footer' })}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') onSelectTarget({ kind: 'footer' });
              }}
              className={`relative cursor-pointer ${
                selection.kind === 'footer'
                  ? 'ring-2 ring-inset ring-orange-600'
                  : 'hover:ring-1 hover:ring-inset hover:ring-orange-400'
              }`}
            >
              <SiteFooterPreview header={header} footer={footer} theme={theme} viewport={viewport} />
            </div>
          </div>
        </main>

        {/* Right inspector */}
        <aside className="border-t lg:border-t-0 lg:border-l border-zinc-200 bg-white overflow-y-auto p-4">
          <InspectorPanel
            target={selection}
            page={activePage}
            header={header}
            footer={footer}
            theme={theme}
            media={media}
            viewport={viewport}
            onViewportChange={onViewportChange}
            onUpdateBlock={onUpdateBlock}
            onUpdateHeader={onUpdateHeader}
            onUpdateFooter={onUpdateFooter}
            onUpdatePage={onUpdatePage}
            onUpdateTheme={onUpdateTheme}
          />
        </aside>
      </div>
    </div>
  );
}
