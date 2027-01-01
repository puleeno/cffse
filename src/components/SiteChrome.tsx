import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type {
  BorderRadiusToken,
  Breakpoint,
  ContainerWidthToken,
  FooterPart,
  HeaderPart,
  SiteTheme,
} from '../types/site';
import { resolveResponsive } from '../utils/responsive';
import { renderContentHtml } from '../utils/richText';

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

export function SiteHeaderPreview({
  header,
  theme,
  viewport = 'desktop',
  allowSticky = false,
  onNavigate,
}: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const maxW = containerClass(resolveResponsive(theme.containerWidth, viewport));
  const rad = radiusClass(resolveResponsive(theme.borderRadius, viewport));

  const handleLink = (e: React.MouseEvent, slug: string) => {
    if (onNavigate && slug.startsWith('/')) {
      e.preventDefault();
      setMenuOpen(false);
      onNavigate(slug);
    }
  };

  return (
    <header
      style={{
        backgroundColor: theme.backgroundColor,
        borderColor: '#e4e4e7',
        color: theme.textColor,
      }}
      className={`border-b ${allowSticky && header.sticky ? 'sticky top-0 z-30' : ''}`}
    >
      <div className={`${maxW} mx-auto px-6 py-4 flex items-center justify-between gap-6`}>
        <a
          href="/"
          onClick={(e) => handleLink(e, '/')}
          style={{ fontFamily: `'${theme.headingFont}', sans-serif` }}
          className="text-lg font-bold tracking-tight whitespace-nowrap shrink-0"
        >
          {header.siteTitle}
        </a>

        {viewport !== 'mobile' && (
          <nav className="flex items-center gap-6 text-sm font-medium min-w-0">
            {header.navItems.map((item) => (
              <a
                key={item.id}
                href={item.slug}
                onClick={(e) => handleLink(e, item.slug)}
                style={{ color: theme.mutedColor }}
                className="hover:opacity-75 transition-opacity whitespace-nowrap shrink-0"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-2 shrink-0">
          {header.ctaLabel && (
            <a
              href={header.ctaSlug}
              onClick={(e) => handleLink(e, header.ctaSlug)}
              style={{ backgroundColor: theme.accentColor }}
              className={`px-4 py-2 text-xs font-medium text-white hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 ${rad}`}
            >
              {header.ctaLabel}
            </a>
          )}

          {viewport === 'mobile' && onNavigate && header.navItems.length > 0 && (
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              className="p-2 rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-50 transition-colors"
            >
              {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {viewport === 'mobile' && menuOpen && onNavigate && (
        <nav
          className="border-t border-zinc-200 px-6 py-3 flex flex-col gap-2"
          style={{ backgroundColor: theme.backgroundColor }}
        >
          {header.navItems.map((item) => (
            <a
              key={item.id}
              href={item.slug}
              onClick={(e) => handleLink(e, item.slug)}
              style={{ color: theme.textColor }}
              className="py-2 text-sm font-medium border-b border-zinc-100 last:border-b-0"
            >
              {item.label}
            </a>
          ))}
        </nav>
      )}
    </header>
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
      className="border-t"
    >
      <div
        className={`${maxW} mx-auto px-6 py-9 flex ${
          viewport === 'mobile' ? 'flex-col items-start' : 'flex-col sm:flex-row sm:items-center'
        } justify-between gap-6`}
      >
        <div className="max-w-sm">
          <div
            style={{ fontFamily: `'${theme.headingFont}', sans-serif` }}
            className="text-sm font-semibold mb-1"
          >
            {header.siteTitle}
          </div>
          <div
            className="text-xs leading-relaxed rich-content"
            style={{ color: theme.mutedColor }}
            dangerouslySetInnerHTML={{ __html: brandHtml }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-5">
          {footer.links.map((item) => (
            <a
              key={item.id}
              href={item.slug}
              onClick={(e) => handleLink(e, item.slug)}
              style={{ color: theme.mutedColor }}
              className="text-xs hover:underline underline-offset-4 whitespace-nowrap"
            >
              {item.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs whitespace-nowrap" style={{ color: theme.mutedColor }}>
          <span className="tabular-nums">{footer.copyright}</span>
          {!authenticated && onOpenLogin && (
            <>
              <span aria-hidden="true" className="opacity-40">·</span>
              <button
                type="button"
                onClick={onOpenLogin}
                className="hover:underline underline-offset-4 cursor-pointer opacity-75 hover:opacity-100 transition-opacity"
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </footer>
  );
}
