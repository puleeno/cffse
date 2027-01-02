import { useEffect, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronRight, Menu, X } from 'lucide-react';
import { resolveHeaderStyle, resolveMobileConfig } from '../data/menuPresets';
import type {
  BorderRadiusToken,
  BoxShadowToken,
  Breakpoint,
  ContainerWidthToken,
  FooterPart,
  HeaderPart,
  NavItem,
  NavSubItem,
  SiteTheme,
} from '../types/site';
import { resolveResponsive } from '../utils/responsive';
import { renderContentHtml } from '../utils/richText';
import { MenuIcon } from './MenuIcon';

interface SiteHeaderProps {
  header: HeaderPart;
  theme: SiteTheme;
  viewport?: Breakpoint;
  allowSticky?: boolean;
  onNavigate?: (slug: string) => void;
}

interface SiteFooterProps {
  header: HeaderPart;
  footer: FooterPart;
  theme: SiteTheme;
  viewport?: Breakpoint;
  authenticated?: boolean;
  onOpenLogin?: () => void;
  onNavigate?: (slug: string) => void;
}

function radiusClass(radius: BorderRadiusToken): string {
  switch (radius) {
    case 'none':
      return 'rounded-none';
    case 'sm':
      return 'rounded-sm';
    case 'md':
      return 'rounded-lg';
    case 'lg':
      return 'rounded-2xl';
  }
}

function containerClass(width: ContainerWidthToken): string {
  switch (width) {
    case 'narrow':
      return 'max-w-4xl';
    case 'standard':
      return 'max-w-5xl';
    case 'wide':
      return 'max-w-7xl';
    case 'full':
      return 'max-w-none';
  }
}

function shadowCss(shadow?: BoxShadowToken): string | undefined {
  switch (shadow) {
    case 'sm':
      return '0 4px 12px rgba(0,0,0,0.06)';
    case 'md':
      return '0 10px 28px rgba(0,0,0,0.10)';
    case 'lg':
      return '0 20px 48px rgba(0,0,0,0.14)';
    default:
      return undefined;
  }
}

export function SiteHeaderPreview({
  header,
  theme,
  viewport = 'desktop',
  allowSticky = false,
  onNavigate,
}: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openDesktopId, setOpenDesktopId] = useState<string | null>(null);
  const [openMobileId, setOpenMobileId] = useState<string | null>(null);
  const [openFlyoutId, setOpenFlyoutId] = useState<string | null>(null);

  const styleCfg = resolveHeaderStyle(header);
  const mobileCfg = resolveMobileConfig(header);
  const maxW = containerClass(resolveResponsive(theme.containerWidth, viewport));
  const rad = radiusClass(resolveResponsive(theme.borderRadius, viewport));

  const isMobileMode =
    viewport === 'mobile' || (mobileCfg.breakpoint === 'tablet' && viewport === 'tablet');

  const isDarkPreset = styleCfg.preset === 'dark_bar';
  const bg = styleCfg.backgroundColor || (isDarkPreset ? '#18181b' : theme.backgroundColor);
  const fg = styleCfg.textColor || (isDarkPreset ? '#fafafa' : theme.textColor);
  const muted = styleCfg.mutedColor || (isDarkPreset ? '#a1a1aa' : theme.mutedColor);
  const accent = styleCfg.accentColor || theme.accentColor;
  const borderCol = styleCfg.borderColor || (isDarkPreset ? '#27272a' : '#e4e4e7');
  const panelBg = isDarkPreset ? '#18181b' : '#ffffff';
  const panelText = isDarkPreset ? '#fafafa' : '#18181b';
  const panelMuted = isDarkPreset ? '#a1a1aa' : '#52525b';
  const panelHover = isDarkPreset ? 'hover:bg-zinc-800/80' : 'hover:bg-zinc-50';

  const isFloatingPill = styleCfg.preset === 'floating_pill' && !isMobileMode;

  useEffect(() => {
    if (!menuOpen && !openDesktopId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setOpenDesktopId(null);
        setOpenFlyoutId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen, openDesktopId]);

  useEffect(() => {
    if (!isMobileMode && menuOpen) setMenuOpen(false);
  }, [isMobileMode, menuOpen]);

  const handleLink = (e: React.MouseEvent, slug: string, target?: '_self' | '_blank') => {
    if (target === '_blank') return;
    if (onNavigate && slug.startsWith('/')) {
      e.preventDefault();
      setMenuOpen(false);
      setOpenDesktopId(null);
      setOpenFlyoutId(null);
      onNavigate(slug);
    }
  };

  const navJustify =
    styleCfg.navAlign === 'left'
      ? 'justify-start'
      : styleCfg.navAlign === 'right'
        ? 'justify-end'
        : 'justify-center';

  const navItemHoverCls = (() => {
    switch (styleCfg.hoverStyle) {
      case 'underline':
        return 'hover:underline underline-offset-8 decoration-2';
      case 'pill':
        return isDarkPreset
          ? 'px-3 py-1.5 rounded-full hover:bg-zinc-800'
          : 'px-3 py-1.5 rounded-full hover:bg-zinc-100';
      case 'border':
        return isDarkPreset
          ? 'px-3 py-1.5 rounded-md border border-transparent hover:border-zinc-700'
          : 'px-3 py-1.5 rounded-md border border-transparent hover:border-zinc-200';
      default:
        return 'hover:opacity-75';
    }
  })();

  const renderSubItem = (sub: NavSubItem, isFlyoutParent: boolean) => {
    if (sub.type === 'divider') {
      return <hr key={sub.id} className="my-1.5" style={{ borderColor: borderCol }} />;
    }
    if (sub.type === 'heading') {
      return (
        <div
          key={sub.id}
          className="px-2.5 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: panelMuted }}
        >
          {sub.label}
        </div>
      );
    }
    if (sub.type === 'card') {
      return (
        <a
          key={sub.id}
          href={sub.slug}
          target={sub.target}
          onClick={(e) => handleLink(e, sub.slug, sub.target)}
          className={`group block rounded-lg overflow-hidden border transition-colors ${panelHover}`}
          style={{ borderColor: borderCol }}
        >
          {sub.imageUrl && (
            <div className="aspect-16/9 overflow-hidden bg-zinc-200">
              <img
                src={sub.imageUrl}
                alt={sub.label}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
              />
            </div>
          )}
          <div className="p-2.5">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold" style={{ color: panelText }}>{sub.label}</span>
              {sub.badge && (
                <span
                  className="px-1.5 py-0.5 text-[9px] font-semibold rounded text-white"
                  style={{ backgroundColor: accent }}
                >
                  {sub.badge}
                </span>
              )}
            </div>
            {sub.description && (
              <p className="text-[11px] leading-snug mt-1" style={{ color: panelMuted }}>
                {sub.description}
              </p>
            )}
          </div>
        </a>
      );
    }
    if (sub.type === 'cta') {
      return (
        <a
          key={sub.id}
          href={sub.slug}
          target={sub.target}
          onClick={(e) => handleLink(e, sub.slug, sub.target)}
          className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-white text-xs font-semibold hover:opacity-90 transition-opacity"
          style={{ backgroundColor: accent }}
        >
          <span className="flex items-center gap-2 min-w-0">
            <MenuIcon name={sub.icon} className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{sub.label}</span>
          </span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
        </a>
      );
    }

    const hasNested = isFlyoutParent && sub.children && sub.children.length > 0;
    return (
      <div
        key={sub.id}
        className="relative"
        onMouseEnter={() => hasNested && setOpenFlyoutId(sub.id)}
        onMouseLeave={() => hasNested && setOpenFlyoutId((prev) => (prev === sub.id ? null : prev))}
      >
        <a
          href={sub.slug}
          target={sub.target}
          onClick={(e) => handleLink(e, sub.slug, sub.target)}
          className={`flex items-start gap-2.5 px-2.5 py-2 rounded-md transition-colors ${panelHover}`}
        >
          {sub.icon && sub.icon !== 'none' && (
            <span className="mt-0.5 shrink-0" style={{ color: accent }}>
              <MenuIcon name={sub.icon} className="w-4 h-4" />
            </span>
          )}
          <span className="flex-1 min-w-0">
            <span className="flex items-center gap-1.5">
              <span className="text-xs font-medium truncate" style={{ color: panelText }}>
                {sub.label}
              </span>
              {sub.badge && (
                <span
                  className="px-1.5 py-0.5 text-[9px] font-semibold rounded text-white shrink-0"
                  style={{ backgroundColor: accent }}
                >
                  {sub.badge}
                </span>
              )}
            </span>
            {sub.description && (
              <span className="block text-[11px] leading-snug mt-0.5" style={{ color: panelMuted }}>
                {sub.description}
              </span>
            )}
          </span>
          {hasNested && <ChevronRight className="w-3.5 h-3.5 mt-1 shrink-0 opacity-60" />}
        </a>

        {/* Level-3 Flyout Panel */}
        {hasNested && openFlyoutId === sub.id && (
          <div
            className="absolute left-full top-0 ml-1.5 min-w-[210px] p-1.5 border z-50"
            style={{
              backgroundColor: panelBg,
              borderColor: borderCol,
              borderRadius: `${styleCfg.submenuRadiusPx}px`,
              boxShadow: shadowCss(styleCfg.submenuShadow),
            }}
          >
            {(sub.children ?? []).map((child) => (
              <a
                key={child.id}
                href={child.slug}
                target={child.target}
                onClick={(e) => handleLink(e, child.slug, child.target)}
                className={`block px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${panelHover}`}
                style={{ color: panelText }}
              >
                {child.label}
              </a>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderDesktopSubmenu = (item: NavItem) => {
    const layout = item.submenuLayout || 'none';
    const children = item.children ?? [];
    if (layout === 'none' || children.length === 0) return null;
    const cols = item.submenuColumns || 2;
    const hasPromo = layout === 'mega' && Boolean(item.submenuPromo?.enabled);
    const widthStyle =
      layout === 'dropdown' || layout === 'flyout'
        ? 'w-64'
        : item.submenuWidth === 'md'
          ? 'w-[540px]'
          : item.submenuWidth === 'lg'
            ? 'w-[740px]'
            : item.submenuWidth === 'full'
              ? 'w-[92vw] max-w-5xl'
              : 'w-[640px]';
    const isWide = layout === 'mega' || layout === 'grid';
    const gridColsCls =
      cols === 1
        ? 'grid-cols-1'
        : cols === 3
          ? 'grid-cols-3'
          : cols === 4
            ? 'grid-cols-4'
            : 'grid-cols-2';

    return (
      <div
        className={`absolute top-full pt-2 z-50 ${
          isWide ? 'left-1/2 -translate-x-1/2' : 'left-0'
        } ${widthStyle}`}
      >
        <div
          className="border p-3"
          style={{
            backgroundColor: panelBg,
            borderColor: borderCol,
            borderRadius: `${styleCfg.submenuRadiusPx}px`,
            boxShadow: shadowCss(styleCfg.submenuShadow),
          }}
        >
          {isWide ? (
            <div className={hasPromo ? 'grid grid-cols-[minmax(0,1fr)_220px] gap-3' : ''}>
              <div className={`grid ${gridColsCls} gap-1.5 content-start`}>
                {children.map((sub) => renderSubItem(sub, false))}
              </div>
              {hasPromo && item.submenuPromo && (
                <a
                  href={item.submenuPromo.ctaSlug}
                  onClick={(e) => handleLink(e, item.submenuPromo!.ctaSlug)}
                  className="flex flex-col rounded-lg overflow-hidden border p-3 transition-colors"
                  style={{
                    borderColor: borderCol,
                    backgroundColor: isDarkPreset ? '#27272a' : '#f4f4f5',
                  }}
                >
                  {item.submenuPromo.imageUrl && (
                    <img
                      src={item.submenuPromo.imageUrl}
                      alt={item.submenuPromo.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full aspect-16/9 object-cover rounded mb-2.5"
                    />
                  )}
                  <div className="text-xs font-semibold" style={{ color: panelText }}>
                    {item.submenuPromo.title}
                  </div>
                  <p className="text-[11px] leading-snug mt-1 mb-2.5 flex-1" style={{ color: panelMuted }}>
                    {item.submenuPromo.body}
                  </p>
                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-semibold"
                    style={{ color: accent }}
                  >
                    {item.submenuPromo.ctaLabel}
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </a>
              )}
            </div>
          ) : (
            <div className="space-y-0.5">
              {children.map((sub) => renderSubItem(sub, layout === 'flyout'))}
            </div>
          )}
        </div>
      </div>
    );
  };

  const brandEl = (
    <a
      href="/"
      onClick={(e) => handleLink(e, '/')}
      style={{ fontFamily: `'${theme.headingFont}', sans-serif`, color: fg }}
      className="text-lg font-bold tracking-tight whitespace-nowrap shrink-0"
    >
      {header.siteTitle}
    </a>
  );

  const navEl = (
    <nav
      className={`flex items-center min-w-0 flex-1 ${navJustify}`}
      style={{ gap: `${styleCfg.itemGapPx}px` }}
      aria-label="Main navigation"
    >
      {header.navItems.map((item) => {
        const hasSub =
          item.submenuLayout && item.submenuLayout !== 'none' && (item.children?.length ?? 0) > 0;
        const isOpen = openDesktopId === item.id;
        const isClick = item.submenuTrigger === 'click';

        return (
          <div
            key={item.id}
            className="relative"
            onMouseEnter={() => hasSub && !isClick && setOpenDesktopId(item.id)}
            onMouseLeave={() =>
              hasSub && !isClick && setOpenDesktopId((prev) => (prev === item.id ? null : prev))
            }
          >
            <a
              href={item.slug}
              target={item.target}
              aria-haspopup={hasSub ? 'true' : undefined}
              aria-expanded={hasSub ? isOpen : undefined}
              onClick={(e) => {
                if (hasSub && isClick) {
                  e.preventDefault();
                  setOpenDesktopId((prev) => (prev === item.id ? null : item.id));
                  return;
                }
                handleLink(e, item.slug, item.target);
              }}
              style={{ color: muted, borderRadius: `${styleCfg.itemRadiusPx}px` }}
              className={`inline-flex items-center gap-1.5 text-sm font-medium transition-all whitespace-nowrap shrink-0 ${navItemHoverCls}`}
            >
              <MenuIcon name={item.icon} className="w-3.5 h-3.5 shrink-0 opacity-80" />
              <span>{item.label}</span>
              {item.badge && (
                <span
                  className="px-1.5 py-0.5 text-[9px] font-semibold rounded text-white"
                  style={{ backgroundColor: accent }}
                >
                  {item.badge}
                </span>
              )}
              {hasSub && (
                <ChevronDown
                  className={`w-3.5 h-3.5 opacity-70 transition-transform duration-150 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              )}
            </a>

            {hasSub && isOpen && renderDesktopSubmenu(item)}
          </div>
        );
      })}
    </nav>
  );

  const ctaEl = header.ctaLabel ? (
    <a
      href={header.ctaSlug}
      onClick={(e) => handleLink(e, header.ctaSlug)}
      style={{ backgroundColor: accent }}
      className={`px-4 py-2 text-xs font-medium text-white hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 ${rad}`}
    >
      {header.ctaLabel}
    </a>
  ) : null;

  const mobileToggleEl = (
    <button
      type="button"
      onClick={() => setMenuOpen((prev) => !prev)}
      aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
      aria-expanded={menuOpen}
      style={{ color: fg, borderColor: borderCol }}
      className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
        mobileCfg.hamburgerStyle === 'minimal'
          ? 'p-2 rounded-md hover:opacity-75'
          : 'px-2.5 py-2 rounded-md border hover:opacity-80'
      }`}
    >
      {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
      {mobileCfg.hamburgerStyle === 'label' && (
        <span className="text-xs font-medium">{mobileCfg.hamburgerLabel || 'Menu'}</span>
      )}
    </button>
  );

  const drawerBg = mobileCfg.drawerBackgroundColor || panelBg;
  const drawerFg = mobileCfg.drawerTextColor || panelText;

  const renderMobileDrawerContent = () => (
    <div className="flex flex-col h-full">
      {mobileCfg.showLogoInDrawer && mobileCfg.drawerStyle !== 'dropdown' && (
        <div
          className="flex items-center justify-between px-5 shrink-0 border-b"
          style={{ height: `${styleCfg.heightPx}px`, borderColor: borderCol }}
        >
          <span
            className="text-base font-bold tracking-tight"
            style={{ fontFamily: `'${theme.headingFont}', sans-serif`, color: drawerFg }}
          >
            {header.siteTitle}
          </span>
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
            className="p-2 rounded-md hover:opacity-75"
            style={{ color: drawerFg }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-5 py-4 space-y-1" aria-label="Mobile navigation">
        {header.navItems.map((item) => {
          const hasSub =
            item.submenuLayout && item.submenuLayout !== 'none' && (item.children?.length ?? 0) > 0;
          const expanded = mobileCfg.accordionSubmenus ? openMobileId === item.id : true;

          return (
            <div key={item.id} className="border-b last:border-b-0 pb-1" style={{ borderColor: borderCol }}>
              <div className="flex items-center justify-between gap-2">
                <a
                  href={item.slug}
                  target={item.target}
                  onClick={(e) => handleLink(e, item.slug, item.target)}
                  className="flex-1 flex items-center gap-2 py-2.5 text-sm font-medium"
                  style={{ color: drawerFg }}
                >
                  <MenuIcon name={item.icon} className="w-4 h-4 shrink-0 opacity-75" />
                  <span>{item.label}</span>
                  {mobileCfg.showBadges && item.badge && (
                    <span
                      className="px-1.5 py-0.5 text-[9px] font-semibold rounded text-white"
                      style={{ backgroundColor: accent }}
                    >
                      {item.badge}
                    </span>
                  )}
                </a>
                {hasSub && mobileCfg.accordionSubmenus && (
                  <button
                    type="button"
                    onClick={() => setOpenMobileId(expanded ? null : item.id)}
                    aria-label={`Toggle ${item.label} submenu`}
                    aria-expanded={expanded}
                    className="p-2 opacity-70"
                    style={{ color: drawerFg }}
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-150 ${
                        expanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                )}
              </div>

              {hasSub && expanded && (
                <div className="pl-3 pb-2.5 space-y-1">
                  {(item.children ?? []).map((sub) => {
                    if (sub.type === 'divider') {
                      return <hr key={sub.id} className="my-1.5" style={{ borderColor: borderCol }} />;
                    }
                    if (sub.type === 'heading') {
                      return (
                        <div
                          key={sub.id}
                          className="pt-2 pb-0.5 text-[10px] font-semibold uppercase tracking-wider opacity-60"
                          style={{ color: drawerFg }}
                        >
                          {sub.label}
                        </div>
                      );
                    }
                    return (
                      <div key={sub.id}>
                        <a
                          href={sub.slug}
                          target={sub.target}
                          onClick={(e) => handleLink(e, sub.slug, sub.target)}
                          className="flex items-start gap-2.5 py-1.5 text-xs"
                          style={{ color: drawerFg }}
                        >
                          {sub.icon && sub.icon !== 'none' && (
                            <span className="mt-0.5 shrink-0" style={{ color: accent }}>
                              <MenuIcon name={sub.icon} className="w-3.5 h-3.5" />
                            </span>
                          )}
                          <span className="flex-1 min-w-0">
                            <span className="flex items-center gap-1.5 font-medium">
                              <span>{sub.label}</span>
                              {mobileCfg.showBadges && sub.badge && (
                                <span
                                  className="px-1 py-0.5 text-[9px] font-semibold rounded text-white"
                                  style={{ backgroundColor: accent }}
                                >
                                  {sub.badge}
                                </span>
                              )}
                            </span>
                            {mobileCfg.showDescriptions && sub.description && (
                              <span className="block text-[11px] opacity-65 mt-0.5">
                                {sub.description}
                              </span>
                            )}
                            {sub.type === 'card' && sub.imageUrl && (
                              <img
                                src={sub.imageUrl}
                                alt=""
                                loading={mobileCfg.lazyLoadImages ? 'lazy' : 'eager'}
                                decoding="async"
                                className="mt-1.5 w-full aspect-16/9 object-cover rounded"
                              />
                            )}
                          </span>
                        </a>
                        {sub.children && sub.children.length > 0 && (
                          <div className="pl-5 space-y-1 pb-1">
                            {sub.children.map((c) => (
                              <a
                                key={c.id}
                                href={c.slug}
                                onClick={(e) => handleLink(e, c.slug, c.target)}
                                className="block py-1 text-xs opacity-75"
                                style={{ color: drawerFg }}
                              >
                                {c.label}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {mobileCfg.showCtaInDrawer && header.ctaLabel && (
        <div className="p-4 border-t shrink-0" style={{ borderColor: borderCol }}>
          <a
            href={header.ctaSlug}
            onClick={(e) => handleLink(e, header.ctaSlug)}
            style={{ backgroundColor: accent }}
            className="block w-full text-center py-2.5 text-sm font-semibold text-white rounded-md hover:opacity-90"
          >
            {header.ctaLabel}
          </a>
        </div>
      )}
    </div>
  );

  return (
    <>
      <header
        style={{
          backgroundColor: isFloatingPill ? 'transparent' : bg,
          borderColor: borderCol,
          color: fg,
          height: `${styleCfg.heightPx + (isFloatingPill ? 16 : 0)}px`,
        }}
        className={`${
          !isFloatingPill && styleCfg.showBorderBottom ? 'border-b' : ''
        } ${styleCfg.glassBlur && !isFloatingPill ? 'backdrop-blur-md' : ''} ${
          allowSticky && header.sticky ? 'sticky top-0 z-30' : 'relative z-20'
        } ${isFloatingPill ? 'px-4 py-2' : ''}`}
      >
        <div
          style={
            isFloatingPill
              ? {
                  backgroundColor: bg,
                  borderColor: borderCol,
                  height: `${styleCfg.heightPx}px`,
                  boxShadow: shadowCss('md'),
                }
              : { height: `${styleCfg.heightPx}px` }
          }
          className={`${maxW} mx-auto flex items-center justify-between gap-6 ${
            isFloatingPill
              ? `px-5 rounded-full border ${styleCfg.glassBlur ? 'backdrop-blur-md' : ''}`
              : 'px-6'
          }`}
        >
          {isMobileMode ? (
            <>
              {brandEl}
              <div className="flex items-center gap-2 shrink-0">
                {mobileCfg.showCtaInTopBar && ctaEl}
                {mobileToggleEl}
              </div>
            </>
          ) : styleCfg.preset === 'centered' ? (
            <>
              <div className="flex-1 flex items-center min-w-0">{navEl}</div>
              {brandEl}
              <div className="flex-1 flex items-center justify-end gap-3 shrink-0">{ctaEl}</div>
            </>
          ) : styleCfg.preset === 'split' ? (
            <>
              <div className="flex items-center gap-8 min-w-0 flex-1">
                {brandEl}
                {navEl}
              </div>
              <div className="flex items-center gap-2 shrink-0">{ctaEl}</div>
            </>
          ) : (
            <>
              {brandEl}
              {navEl}
              <div className="flex items-center gap-2 shrink-0">{ctaEl}</div>
            </>
          )}
        </div>

        {/* Inline Dropdown Sheet for mobile */}
        {isMobileMode && menuOpen && mobileCfg.drawerStyle === 'dropdown' && (
          <div
            className="absolute inset-x-0 top-full border-b shadow-lg z-40 max-h-[75vh] overflow-y-auto"
            style={{ backgroundColor: drawerBg, borderColor: borderCol }}
          >
            {renderMobileDrawerContent()}
          </div>
        )}
      </header>

      {/* Slide / Fullscreen Mobile Drawer */}
      {isMobileMode && menuOpen && mobileCfg.drawerStyle !== 'dropdown' && (
        <div className="fixed inset-0 z-50 flex">
          <div
            aria-hidden="true"
            onClick={() => setMenuOpen(false)}
            className={`absolute inset-0 bg-zinc-950/45 ${
              mobileCfg.backdropBlur ? 'backdrop-blur-[2px]' : ''
            }`}
          />
          <aside
            className={`relative z-10 h-full shadow-2xl ${
              mobileCfg.drawerStyle === 'fullscreen'
                ? 'w-full'
                : mobileCfg.drawerStyle === 'slide-left'
                  ? 'w-[86%] max-w-sm mr-auto'
                  : 'w-[86%] max-w-sm ml-auto'
            }`}
            style={{ backgroundColor: drawerBg }}
          >
            {renderMobileDrawerContent()}
          </aside>
        </div>
      )}
    </>
  );
}

export function SiteFooterPreview({
  header,
  footer,
  theme,
  viewport = 'desktop',
  authenticated = false,
  onOpenLogin,
  onNavigate,
}: SiteFooterProps) {
  const maxW = containerClass(resolveResponsive(theme.containerWidth, viewport));
  const brandHtml = renderContentHtml(footer.brandNote);
  const isStacked = viewport === 'mobile' || viewport === 'tablet';

  const handleLink = (e: React.MouseEvent, slug: string) => {
    if (onNavigate && slug.startsWith('/')) {
      e.preventDefault();
      onNavigate(slug);
    }
  };

  return (
    <footer
      style={{
        backgroundColor: theme.surfaceColor,
        borderColor: '#e4e4e7',
        color: theme.textColor,
      }}
      className="w-full border-t overflow-hidden"
    >
      <div className={`${maxW} mx-auto ${isStacked ? 'px-5 py-8' : 'px-6 py-10'}`}>
        <div
          className={`flex ${
            isStacked
              ? 'flex-col items-start gap-6'
              : 'flex-wrap items-start justify-between gap-x-10 gap-y-6'
          }`}
        >
          <div className={isStacked ? 'w-full min-w-0 break-words' : 'flex-1 basis-[260px] min-w-0 max-w-md break-words'}>
            <div
              style={{ fontFamily: `'${theme.headingFont}', sans-serif` }}
              className="text-sm font-semibold mb-1.5"
            >
              {header.siteTitle}
            </div>
            <div
              className="text-xs leading-relaxed rich-content"
              style={{ color: theme.mutedColor }}
              dangerouslySetInnerHTML={{ __html: brandHtml }}
            />
          </div>

          <nav
            aria-label="Footer navigation"
            className={`flex flex-wrap items-center gap-x-6 gap-y-2.5 min-w-0 max-w-full ${
              isStacked ? 'justify-start' : 'justify-end pt-0.5'
            }`}
          >
            {footer.links.map((item) => (
              <a
                key={item.id}
                href={item.slug}
                onClick={(e) => handleLink(e, item.slug)}
                style={{ color: theme.mutedColor }}
                className="text-xs hover:underline underline-offset-4 whitespace-nowrap transition-opacity hover:opacity-100 opacity-90"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        <div
          style={{ borderColor: '#e4e4e7', color: theme.mutedColor }}
          className="mt-7 pt-5 border-t flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs"
        >
          <span className="tabular-nums min-w-0 break-words">{footer.copyright}</span>
          {!authenticated && onOpenLogin && (
            <button
              type="button"
              onClick={onOpenLogin}
              className="shrink-0 hover:underline underline-offset-4 cursor-pointer opacity-80 hover:opacity-100 transition-opacity"
            >
              Sign in
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
