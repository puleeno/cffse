import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronRight,
  Copy,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  MENU_ICON_OPTIONS,
  MENU_PRESETS,
  applyMenuPreset,
  createSampleMegaSubmenu,
  createSubItem,
  resolveHeaderStyle,
  resolveMobileConfig,
} from '../data/menuPresets';
import type {
  BoxShadowToken,
  HeaderMobileConfig,
  HeaderPart,
  HeaderStyleConfig,
  MediaAsset,
  MenuIconKey,
  NavItem,
  NavSubItem,
  SubmenuItemType,
  SubmenuLayout,
} from '../types/site';
import { AccordionSection, ColorPickerRow } from './InspectorControls';

interface MenuBuilderInspectorProps {
  header: HeaderPart;
  media: MediaAsset[];
  onChange: (next: HeaderPart) => void;
}

const inputCls =
  'w-full px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-md text-zinc-900 focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 transition-colors';
const labelCls = 'block text-[11px] font-medium text-zinc-600 mb-1';

function ToggleRow({
  label,
  checked,
  hint,
  onChange,
}: {
  label: string;
  checked: boolean;
  hint?: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-start justify-between gap-3 cursor-pointer py-0.5">
      <div>
        <span className="block text-xs text-zinc-800">{label}</span>
        {hint && <span className="block text-[10px] text-zinc-400 leading-tight mt-0.5">{hint}</span>}
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 accent-orange-700 shrink-0"
      />
    </label>
  );
}

export function MenuBuilderInspector({
  header,
  media,
  onChange,
}: MenuBuilderInspectorProps) {
  const [selectedItemId, setSelectedItemId] = useState<string>(header.navItems[0]?.id ?? '');
  const [expandedSubId, setExpandedSubId] = useState<string | null>(null);

  const styleCfg = resolveHeaderStyle(header);
  const mobileCfg = resolveMobileConfig(header);
  const selectedItem = header.navItems.find((i) => i.id === selectedItemId) ?? header.navItems[0] ?? null;

  const patchStyle = (partial: Partial<HeaderStyleConfig>) => {
    onChange({
      ...header,
      styleConfig: { ...styleCfg, ...partial },
    });
  };

  const patchMobile = (partial: Partial<HeaderMobileConfig>) => {
    onChange({
      ...header,
      mobileConfig: { ...mobileCfg, ...partial },
    });
  };

  const updateNavItem = (id: string, updater: (item: NavItem) => NavItem) => {
    onChange({
      ...header,
      navItems: header.navItems.map((item) => (item.id === id ? updater(item) : item)),
    });
  };

  const addTopItem = () => {
    const newItem: NavItem = {
      id: `nav-${Date.now().toString(36)}`,
      label: `Item ${header.navItems.length + 1}`,
      slug: '/',
      submenuLayout: 'none',
      children: [],
    };
    onChange({ ...header, navItems: [...header.navItems, newItem] });
    setSelectedItemId(newItem.id);
  };

  const moveTopItem = (id: string, dir: -1 | 1) => {
    const idx = header.navItems.findIndex((i) => i.id === id);
    const target = idx + dir;
    if (idx === -1 || target < 0 || target >= header.navItems.length) return;
    const list = [...header.navItems];
    const [moved] = list.splice(idx, 1);
    list.splice(target, 0, moved);
    onChange({ ...header, navItems: list });
  };

  const duplicateTopItem = (item: NavItem) => {
    const clone: NavItem = {
      ...structuredClone(item),
      id: `nav-${Date.now().toString(36)}-${Math.floor(Math.random() * 999)}`,
    };
    const idx = header.navItems.findIndex((i) => i.id === item.id);
    const list = [...header.navItems];
    list.splice(idx + 1, 0, clone);
    onChange({ ...header, navItems: list });
    setSelectedItemId(clone.id);
  };

  const deleteTopItem = (id: string) => {
    const next = header.navItems.filter((i) => i.id !== id);
    onChange({ ...header, navItems: next });
    if (selectedItemId === id) {
      setSelectedItemId(next[0]?.id ?? '');
    }
  };

  const addSubItem = (itemId: string, type: SubmenuItemType) => {
    updateNavItem(itemId, (item) => {
      const current = item.children ?? [];
      const created = createSubItem(type, current.length + 1);
      setExpandedSubId(created.id);
      return {
        ...item,
        submenuLayout: !item.submenuLayout || item.submenuLayout === 'none' ? 'dropdown' : item.submenuLayout,
        children: [...current, created],
      };
    });
  };

  const updateSubItem = (itemId: string, subId: string, updater: (s: NavSubItem) => NavSubItem) => {
    updateNavItem(itemId, (item) => ({
      ...item,
      children: (item.children ?? []).map((s) => (s.id === subId ? updater(s) : s)),
    }));
  };

  const moveSubItem = (itemId: string, subId: string, dir: -1 | 1) => {
    updateNavItem(itemId, (item) => {
      const list = [...(item.children ?? [])];
      const idx = list.findIndex((s) => s.id === subId);
      const target = idx + dir;
      if (idx === -1 || target < 0 || target >= list.length) return item;
      const [moved] = list.splice(idx, 1);
      list.splice(target, 0, moved);
      return { ...item, children: list };
    });
  };

  const deleteSubItem = (itemId: string, subId: string) => {
    updateNavItem(itemId, (item) => ({
      ...item,
      children: (item.children ?? []).filter((s) => s.id !== subId),
    }));
    if (expandedSubId === subId) setExpandedSubId(null);
  };

  return (
    <div className="space-y-1">
      <div className="pb-2">
        <h3 className="text-sm font-semibold text-zinc-900">Menu Builder</h3>
        <p className="text-xs text-zinc-500 mt-0.5">
          Presets, mega menu, flyout, grid columns & mobile drawer.
        </p>
      </div>

      {/* 1. Presets & Brand */}
      <AccordionSection title="Presets & brand" defaultOpen>
        <div className="grid grid-cols-2 gap-1.5">
          {MENU_PRESETS.map((preset) => {
            const active = styleCfg.preset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange(applyMenuPreset(header, preset.id))}
                className={`text-left p-2 rounded-md border transition-colors cursor-pointer ${
                  active
                    ? 'border-orange-600 bg-orange-50/70'
                    : 'border-zinc-200 bg-white hover:bg-zinc-50'
                }`}
              >
                <div className={`text-[11px] font-semibold ${active ? 'text-orange-900' : 'text-zinc-900'}`}>
                  {preset.label}
                </div>
                <div className="text-[10px] text-zinc-500 leading-tight mt-0.5">{preset.description}</div>
              </button>
            );
          })}
        </div>

        <label className="block">
          <span className={labelCls}>Site title / logo text</span>
          <input
            type="text"
            value={header.siteTitle}
            onChange={(e) => onChange({ ...header, siteTitle: e.target.value })}
            className={inputCls}
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className={labelCls}>CTA button</span>
            <input
              type="text"
              value={header.ctaLabel}
              onChange={(e) => onChange({ ...header, ctaLabel: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="block">
            <span className={labelCls}>CTA link</span>
            <input
              type="text"
              value={header.ctaSlug}
              onChange={(e) => onChange({ ...header, ctaSlug: e.target.value })}
              className={`${inputCls} font-mono`}
            />
          </label>
        </div>

        <ToggleRow
          label="Sticky header on scroll"
          checked={header.sticky}
          onChange={(checked) => onChange({ ...header, sticky: checked })}
        />
      </AccordionSection>

      {/* 2. Menu Items & Submenus */}
      <AccordionSection title={`Menu items (${header.navItems.length})`} defaultOpen>
        <div className="space-y-1.5">
          {header.navItems.map((item, idx) => {
            const active = selectedItem?.id === item.id;
            const subCount = item.children?.length ?? 0;
            return (
              <div
                key={item.id}
                className={`flex items-center gap-1 px-2 py-1.5 rounded-md border transition-colors ${
                  active ? 'border-orange-500 bg-orange-50/60' : 'border-zinc-200 bg-white hover:bg-zinc-50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedItemId(item.id)}
                  className="flex-1 text-left min-w-0 cursor-pointer"
                >
                  <div className="text-[11px] font-medium text-zinc-900 truncate">
                    {item.label || 'Untitled'}
                  </div>
                  <div className="text-[10px] text-zinc-400 font-mono truncate">
                    {item.slug}
                    {item.submenuLayout && item.submenuLayout !== 'none'
                      ? ` · ${item.submenuLayout} (${subCount})`
                      : ''}
                  </div>
                </button>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveTopItem(item.id, -1)}
                    disabled={idx === 0}
                    aria-label="Move up"
                    className="p-1 text-zinc-400 hover:text-zinc-800 disabled:opacity-30"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveTopItem(item.id, 1)}
                    disabled={idx === header.navItems.length - 1}
                    aria-label="Move down"
                    className="p-1 text-zinc-400 hover:text-zinc-800 disabled:opacity-30"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateTopItem(item)}
                    aria-label="Duplicate"
                    className="p-1 text-zinc-400 hover:text-zinc-800"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTopItem(item.id)}
                    aria-label="Delete"
                    className="p-1 text-zinc-400 hover:text-red-600"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={addTopItem}
            className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-orange-700 bg-orange-50 border border-orange-200 rounded-md hover:bg-orange-100 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add menu item
          </button>
        </div>

        {/* Active menu item & submenu editor */}
        {selectedItem && (
          <div className="mt-3 pt-3 border-t border-zinc-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-zinc-700 truncate">
                Editing: {selectedItem.label}
              </span>
              {(!selectedItem.children || selectedItem.children.length === 0) && (
                <button
                  type="button"
                  onClick={() =>
                    updateNavItem(selectedItem.id, (it) => ({
                      ...it,
                      ...createSampleMegaSubmenu(),
                    }))
                  }
                  className="text-[10px] font-medium text-orange-700 hover:underline whitespace-nowrap"
                >
                  Load sample mega menu
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className={labelCls}>Label</span>
                <input
                  type="text"
                  value={selectedItem.label}
                  onChange={(e) =>
                    updateNavItem(selectedItem.id, (it) => ({ ...it, label: e.target.value }))
                  }
                  className={inputCls}
                />
              </label>
              <label className="block">
                <span className={labelCls}>URL / Slug</span>
                <input
                  type="text"
                  value={selectedItem.slug}
                  onChange={(e) =>
                    updateNavItem(selectedItem.id, (it) => ({ ...it, slug: e.target.value }))
                  }
                  className={`${inputCls} font-mono`}
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className={labelCls}>Badge</span>
                <input
                  type="text"
                  value={selectedItem.badge || ''}
                  onChange={(e) =>
                    updateNavItem(selectedItem.id, (it) => ({ ...it, badge: e.target.value }))
                  }
                  placeholder="Optional"
                  className={inputCls}
                />
              </label>
              <label className="block">
                <span className={labelCls}>Icon</span>
                <select
                  value={selectedItem.icon || 'none'}
                  onChange={(e) =>
                    updateNavItem(selectedItem.id, (it) => ({
                      ...it,
                      icon: e.target.value as MenuIconKey,
                    }))
                  }
                  className={inputCls}
                >
                  {MENU_ICON_OPTIONS.map((o) => (
                    <option key={o.key} value={o.key}>{o.label}</option>
                  ))}
                </select>
              </label>
            </div>

            {/* Submenu layout config */}
            <div className="p-2.5 bg-zinc-50 border border-zinc-200 rounded-md space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className={labelCls}>Submenu layout</span>
                  <select
                    value={selectedItem.submenuLayout || 'none'}
                    onChange={(e) =>
                      updateNavItem(selectedItem.id, (it) => ({
                        ...it,
                        submenuLayout: e.target.value as SubmenuLayout,
                      }))
                    }
                    className={inputCls}
                  >
                    <option value="none">None (simple link)</option>
                    <option value="dropdown">Dropdown list</option>
                    <option value="flyout">Flyout (nested)</option>
                    <option value="mega">Mega menu</option>
                    <option value="grid">Grid columns</option>
                  </select>
                </label>
                <label className="block">
                  <span className={labelCls}>Trigger</span>
                  <select
                    value={selectedItem.submenuTrigger || 'hover'}
                    onChange={(e) =>
                      updateNavItem(selectedItem.id, (it) => ({
                        ...it,
                        submenuTrigger: e.target.value as 'hover' | 'click',
                      }))
                    }
                    className={inputCls}
                  >
                    <option value="hover">Hover + focus</option>
                    <option value="click">Click toggle</option>
                  </select>
                </label>
              </div>

              {(selectedItem.submenuLayout === 'mega' || selectedItem.submenuLayout === 'grid') && (
                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className={labelCls}>Grid columns</span>
                    <select
                      value={selectedItem.submenuColumns || 2}
                      onChange={(e) =>
                        updateNavItem(selectedItem.id, (it) => ({
                          ...it,
                          submenuColumns: Number(e.target.value) as 1 | 2 | 3 | 4,
                        }))
                      }
                      className={inputCls}
                    >
                      <option value={1}>1 column</option>
                      <option value={2}>2 columns</option>
                      <option value={3}>3 columns</option>
                      <option value={4}>4 columns</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className={labelCls}>Panel width</span>
                    <select
                      value={selectedItem.submenuWidth || 'lg'}
                      onChange={(e) =>
                        updateNavItem(selectedItem.id, (it) => ({
                          ...it,
                          submenuWidth: e.target.value as NavItem['submenuWidth'],
                        }))
                      }
                      className={inputCls}
                    >
                      <option value="auto">Auto</option>
                      <option value="md">Medium (540px)</option>
                      <option value="lg">Large (760px)</option>
                      <option value="full">Full container</option>
                    </select>
                  </label>
                </div>
              )}

              {/* Add submenu item type buttons */}
              {selectedItem.submenuLayout && selectedItem.submenuLayout !== 'none' && (
                <>
                  <div>
                    <span className={labelCls}>Add submenu item</span>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { type: 'link', label: '+ Link' },
                          { type: 'card', label: '+ Card' },
                          { type: 'cta', label: '+ CTA' },
                          { type: 'heading', label: '+ Group' },
                          { type: 'divider', label: '+ Line' },
                        ] as { type: SubmenuItemType; label: string }[]
                      ).map((btn) => (
                        <button
                          key={btn.type}
                          type="button"
                          onClick={() => addSubItem(selectedItem.id, btn.type)}
                          className="py-1 text-[10px] font-medium bg-white border border-zinc-200 rounded hover:border-orange-400 hover:text-orange-700 transition-colors cursor-pointer"
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Submenu item list */}
                  <div className="space-y-1">
                    {(selectedItem.children ?? []).map((sub, sIdx) => {
                      const open = expandedSubId === sub.id;
                      return (
                        <div key={sub.id} className="bg-white border border-zinc-200 rounded">
                          <div className="flex items-center gap-1 px-2 py-1">
                            <button
                              type="button"
                              onClick={() => setExpandedSubId(open ? null : sub.id)}
                              className="flex-1 flex items-center gap-1 text-left min-w-0 cursor-pointer"
                            >
                              <ChevronRight
                                className={`w-3 h-3 text-zinc-400 shrink-0 transition-transform ${
                                  open ? 'rotate-90' : ''
                                }`}
                              />
                              <span className="text-[10px] uppercase font-mono text-zinc-400 shrink-0">
                                {sub.type}
                              </span>
                              <span className="text-[11px] text-zinc-800 truncate">
                                {sub.type === 'divider' ? '────────' : sub.label}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSubItem(selectedItem.id, sub.id, -1)}
                              disabled={sIdx === 0}
                              aria-label="Move submenu item up"
                              className="p-0.5 text-zinc-400 hover:text-zinc-800 disabled:opacity-30"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSubItem(selectedItem.id, sub.id, 1)}
                              disabled={sIdx === (selectedItem.children?.length ?? 1) - 1}
                              aria-label="Move submenu item down"
                              className="p-0.5 text-zinc-400 hover:text-zinc-800 disabled:opacity-30"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteSubItem(selectedItem.id, sub.id)}
                              aria-label="Delete submenu item"
                              className="p-0.5 text-zinc-400 hover:text-red-600"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>

                          {open && sub.type !== 'divider' && (
                            <div className="px-2 pb-2 pt-1 border-t border-zinc-100 space-y-2">
                              <div className="grid grid-cols-2 gap-1.5">
                                <input
                                  type="text"
                                  value={sub.label}
                                  placeholder="Label"
                                  onChange={(e) =>
                                    updateSubItem(selectedItem.id, sub.id, (s) => ({
                                      ...s,
                                      label: e.target.value,
                                    }))
                                  }
                                  className={inputCls}
                                />
                                {sub.type !== 'heading' && (
                                  <input
                                    type="text"
                                    value={sub.slug}
                                    placeholder="/slug"
                                    onChange={(e) =>
                                      updateSubItem(selectedItem.id, sub.id, (s) => ({
                                        ...s,
                                        slug: e.target.value,
                                      }))
                                    }
                                    className={`${inputCls} font-mono`}
                                  />
                                )}
                              </div>

                              {sub.type !== 'heading' && (
                                <>
                                  <input
                                    type="text"
                                    value={sub.description || ''}
                                    placeholder="Description (optional)"
                                    onChange={(e) =>
                                      updateSubItem(selectedItem.id, sub.id, (s) => ({
                                        ...s,
                                        description: e.target.value,
                                      }))
                                    }
                                    className={inputCls}
                                  />
                                  <div className="grid grid-cols-2 gap-1.5">
                                    <select
                                      value={sub.icon || 'none'}
                                      onChange={(e) =>
                                        updateSubItem(selectedItem.id, sub.id, (s) => ({
                                          ...s,
                                          icon: e.target.value as MenuIconKey,
                                        }))
                                      }
                                      className={inputCls}
                                    >
                                      {MENU_ICON_OPTIONS.map((o) => (
                                        <option key={o.key} value={o.key}>{o.label}</option>
                                      ))}
                                    </select>
                                    <input
                                      type="text"
                                      value={sub.badge || ''}
                                      placeholder="Badge"
                                      onChange={(e) =>
                                        updateSubItem(selectedItem.id, sub.id, (s) => ({
                                          ...s,
                                          badge: e.target.value,
                                        }))
                                      }
                                      className={inputCls}
                                    />
                                  </div>
                                </>
                              )}

                              {sub.type === 'card' && (
                                <div className="space-y-1.5">
                                  <input
                                    type="text"
                                    value={sub.imageUrl || ''}
                                    placeholder="Card image URL"
                                    onChange={(e) =>
                                      updateSubItem(selectedItem.id, sub.id, (s) => ({
                                        ...s,
                                        imageUrl: e.target.value,
                                      }))
                                    }
                                    className={inputCls}
                                  />
                                  {media.length > 0 && (
                                    <div className="grid grid-cols-3 gap-1">
                                      {media.slice(0, 3).map((asset) => (
                                        <button
                                          key={asset.id}
                                          type="button"
                                          onClick={() =>
                                            updateSubItem(selectedItem.id, sub.id, (s) => ({
                                              ...s,
                                              imageUrl: asset.url,
                                            }))
                                          }
                                          className="aspect-4/3 rounded overflow-hidden border border-zinc-200 hover:border-orange-500"
                                        >
                                          <img src={asset.url} alt="" className="w-full h-full object-cover" />
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* Level-3 nested flyout items */}
                              {selectedItem.submenuLayout === 'flyout' && sub.type === 'link' && (
                                <div className="pt-1.5 border-t border-zinc-100 space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-medium text-zinc-500">
                                      Nested flyout items ({sub.children?.length ?? 0})
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateSubItem(selectedItem.id, sub.id, (s) => ({
                                          ...s,
                                          children: [
                                            ...(s.children ?? []),
                                            createSubItem('link', (s.children?.length ?? 0) + 1),
                                          ],
                                        }))
                                      }
                                      className="text-[10px] font-medium text-orange-700 hover:underline"
                                    >
                                      + Add child
                                    </button>
                                  </div>
                                  {(sub.children ?? []).map((child) => (
                                    <div key={child.id} className="flex items-center gap-1">
                                      <input
                                        type="text"
                                        value={child.label}
                                        onChange={(e) =>
                                          updateSubItem(selectedItem.id, sub.id, (s) => ({
                                            ...s,
                                            children: (s.children ?? []).map((c) =>
                                              c.id === child.id ? { ...c, label: e.target.value } : c,
                                            ),
                                          }))
                                        }
                                        className={`${inputCls} py-1`}
                                      />
                                      <input
                                        type="text"
                                        value={child.slug}
                                        onChange={(e) =>
                                          updateSubItem(selectedItem.id, sub.id, (s) => ({
                                            ...s,
                                            children: (s.children ?? []).map((c) =>
                                              c.id === child.id ? { ...c, slug: e.target.value } : c,
                                            ),
                                          }))
                                        }
                                        className={`${inputCls} py-1 font-mono`}
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateSubItem(selectedItem.id, sub.id, (s) => ({
                                            ...s,
                                            children: (s.children ?? []).filter((c) => c.id !== child.id),
                                          }))
                                        }
                                        className="p-1 text-zinc-400 hover:text-red-600"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Mega menu promo card */}
                  {selectedItem.submenuLayout === 'mega' && (
                    <div className="pt-2 border-t border-zinc-200 space-y-2">
                      <ToggleRow
                        label="Show featured promo card"
                        checked={Boolean(selectedItem.submenuPromo?.enabled)}
                        onChange={(checked) =>
                          updateNavItem(selectedItem.id, (it) => ({
                            ...it,
                            submenuPromo: {
                              enabled: checked,
                              title: it.submenuPromo?.title || 'Featured update',
                              body: it.submenuPromo?.body || 'Highlight a key feature or launch.',
                              imageUrl: it.submenuPromo?.imageUrl || media[0]?.url || '',
                              ctaLabel: it.submenuPromo?.ctaLabel || 'Learn more',
                              ctaSlug: it.submenuPromo?.ctaSlug || '/architecture',
                            },
                          }))
                        }
                      />
                      {selectedItem.submenuPromo?.enabled && (
                        <div className="space-y-1.5 pl-2 border-l-2 border-orange-200">
                          <input
                            type="text"
                            value={selectedItem.submenuPromo.title}
                            placeholder="Promo title"
                            onChange={(e) =>
                              updateNavItem(selectedItem.id, (it) => ({
                                ...it,
                                submenuPromo: { ...it.submenuPromo!, title: e.target.value },
                              }))
                            }
                            className={inputCls}
                          />
                          <input
                            type="text"
                            value={selectedItem.submenuPromo.body}
                            placeholder="Short description"
                            onChange={(e) =>
                              updateNavItem(selectedItem.id, (it) => ({
                                ...it,
                                submenuPromo: { ...it.submenuPromo!, body: e.target.value },
                              }))
                            }
                            className={inputCls}
                          />
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              value={selectedItem.submenuPromo.ctaLabel}
                              placeholder="CTA"
                              onChange={(e) =>
                                updateNavItem(selectedItem.id, (it) => ({
                                  ...it,
                                  submenuPromo: { ...it.submenuPromo!, ctaLabel: e.target.value },
                                }))
                              }
                              className={inputCls}
                            />
                            <input
                              type="text"
                              value={selectedItem.submenuPromo.ctaSlug}
                              placeholder="/slug"
                              onChange={(e) =>
                                updateNavItem(selectedItem.id, (it) => ({
                                  ...it,
                                  submenuPromo: { ...it.submenuPromo!, ctaSlug: e.target.value },
                                }))
                              }
                              className={`${inputCls} font-mono`}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </AccordionSection>

      {/* 3. Desktop Styles */}
      <AccordionSection title="Desktop style" defaultOpen={false}>
        <label className="block">
          <span className={labelCls}>Fixed header height ({styleCfg.heightPx}px · CLS 0)</span>
          <input
            type="range"
            min={48}
            max={96}
            step={2}
            value={styleCfg.heightPx}
            onChange={(e) => patchStyle({ heightPx: Number(e.target.value) })}
            className="w-full accent-orange-700"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className={labelCls}>Nav align</span>
            <select
              value={styleCfg.navAlign}
              onChange={(e) =>
                patchStyle({ navAlign: e.target.value as HeaderStyleConfig['navAlign'] })
              }
              className={inputCls}
            >
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </label>
          <label className="block">
            <span className={labelCls}>Hover style</span>
            <select
              value={styleCfg.hoverStyle}
              onChange={(e) =>
                patchStyle({ hoverStyle: e.target.value as HeaderStyleConfig['hoverStyle'] })
              }
              className={inputCls}
            >
              <option value="color">Color shift</option>
              <option value="underline">Underline</option>
              <option value="pill">Soft pill</option>
              <option value="border">Border ring</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className={labelCls}>Item gap ({styleCfg.itemGapPx}px)</span>
            <input
              type="range"
              min={8}
              max={48}
              step={2}
              value={styleCfg.itemGapPx}
              onChange={(e) => patchStyle({ itemGapPx: Number(e.target.value) })}
              className="w-full accent-orange-700"
            />
          </label>
          <label className="block">
            <span className={labelCls}>Panel shadow</span>
            <select
              value={styleCfg.submenuShadow}
              onChange={(e) => patchStyle({ submenuShadow: e.target.value as BoxShadowToken })}
              className={inputCls}
            >
              <option value="none">None</option>
              <option value="sm">Soft</option>
              <option value="md">Medium</option>
              <option value="lg">Deep</option>
            </select>
          </label>
        </div>

        <label className="block">
          <span className={labelCls}>Submenu corner radius ({styleCfg.submenuRadiusPx}px)</span>
          <input
            type="range"
            min={0}
            max={24}
            step={2}
            value={styleCfg.submenuRadiusPx}
            onChange={(e) => patchStyle({ submenuRadiusPx: Number(e.target.value) })}
            className="w-full accent-orange-700"
          />
        </label>

        <ColorPickerRow
          label="Background"
          value={styleCfg.backgroundColor}
          placeholder="#ffffff"
          onChange={(val) => patchStyle({ backgroundColor: val || undefined })}
        />
        <ColorPickerRow
          label="Text / Brand"
          value={styleCfg.textColor}
          placeholder="#18181b"
          onChange={(val) => patchStyle({ textColor: val || undefined })}
        />
        <ColorPickerRow
          label="Nav links"
          value={styleCfg.mutedColor}
          placeholder="#52525b"
          onChange={(val) => patchStyle({ mutedColor: val || undefined })}
        />
        <ColorPickerRow
          label="Accent"
          value={styleCfg.accentColor}
          placeholder="#c2410c"
          onChange={(val) => patchStyle({ accentColor: val || undefined })}
        />
        <ColorPickerRow
          label="Border"
          value={styleCfg.borderColor}
          placeholder="#e4e4e7"
          onChange={(val) => patchStyle({ borderColor: val || undefined })}
        />

        <ToggleRow
          label="Backdrop blur (glass)"
          checked={styleCfg.glassBlur}
          onChange={(checked) => patchStyle({ glassBlur: checked })}
        />
        <ToggleRow
          label="Bottom border line"
          checked={styleCfg.showBorderBottom}
          onChange={(checked) => patchStyle({ showBorderBottom: checked })}
        />
      </AccordionSection>

      {/* 4. Mobile Menu & CWV Settings */}
      <AccordionSection title="Mobile menu & CWV" defaultOpen={false}>
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className={labelCls}>Collapse below</span>
            <select
              value={mobileCfg.breakpoint}
              onChange={(e) =>
                patchMobile({ breakpoint: e.target.value as HeaderMobileConfig['breakpoint'] })
              }
              className={inputCls}
            >
              <option value="mobile">Mobile (&lt;640px)</option>
              <option value="tablet">Tablet (&lt;1024px)</option>
            </select>
          </label>
          <label className="block">
            <span className={labelCls}>Drawer style</span>
            <select
              value={mobileCfg.drawerStyle}
              onChange={(e) =>
                patchMobile({ drawerStyle: e.target.value as HeaderMobileConfig['drawerStyle'] })
              }
              className={inputCls}
            >
              <option value="slide-right">Slide from right</option>
              <option value="slide-left">Slide from left</option>
              <option value="fullscreen">Fullscreen overlay</option>
              <option value="dropdown">Drop-down sheet</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className={labelCls}>Toggle button</span>
            <select
              value={mobileCfg.hamburgerStyle}
              onChange={(e) =>
                patchMobile({
                  hamburgerStyle: e.target.value as HeaderMobileConfig['hamburgerStyle'],
                })
              }
              className={inputCls}
            >
              <option value="lines">Icon boxed</option>
              <option value="minimal">Icon minimal</option>
              <option value="label">Icon + label</option>
            </select>
          </label>
          {mobileCfg.hamburgerStyle === 'label' && (
            <label className="block">
              <span className={labelCls}>Toggle label</span>
              <input
                type="text"
                value={mobileCfg.hamburgerLabel}
                onChange={(e) => patchMobile({ hamburgerLabel: e.target.value })}
                className={inputCls}
              />
            </label>
          )}
        </div>

        <ColorPickerRow
          label="Drawer background"
          value={mobileCfg.drawerBackgroundColor}
          placeholder="#ffffff"
          onChange={(val) => patchMobile({ drawerBackgroundColor: val || undefined })}
        />
        <ColorPickerRow
          label="Drawer ink"
          value={mobileCfg.drawerTextColor}
          placeholder="#18181b"
          onChange={(val) => patchMobile({ drawerTextColor: val || undefined })}
        />

        <ToggleRow
          label="Accordion submenus"
          hint="Smooth expand/collapse with zero layout shift"
          checked={mobileCfg.accordionSubmenus}
          onChange={(checked) => patchMobile({ accordionSubmenus: checked })}
        />
        <ToggleRow
          label="Show logo inside drawer"
          checked={mobileCfg.showLogoInDrawer}
          onChange={(checked) => patchMobile({ showLogoInDrawer: checked })}
        />
        <ToggleRow
          label="Show CTA in top bar"
          checked={mobileCfg.showCtaInTopBar}
          onChange={(checked) => patchMobile({ showCtaInTopBar: checked })}
        />
        <ToggleRow
          label="Show CTA inside drawer"
          checked={mobileCfg.showCtaInDrawer}
          onChange={(checked) => patchMobile({ showCtaInDrawer: checked })}
        />
        <ToggleRow
          label="Show item descriptions"
          hint="Disable for ultra-compact mobile menu"
          checked={mobileCfg.showDescriptions}
          onChange={(checked) => patchMobile({ showDescriptions: checked })}
        />
        <ToggleRow
          label="Show badges"
          checked={mobileCfg.showBadges}
          onChange={(checked) => patchMobile({ showBadges: checked })}
        />
        <ToggleRow
          label="Backdrop blur behind drawer"
          checked={mobileCfg.backdropBlur}
          onChange={(checked) => patchMobile({ backdropBlur: checked })}
        />
        <ToggleRow
          label="Lazy-load submenu images"
          hint="Protects LCP & mobile bandwidth"
          checked={mobileCfg.lazyLoadImages}
          onChange={(checked) => patchMobile({ lazyLoadImages: checked })}
        />
      </AccordionSection>
    </div>
  );
}
