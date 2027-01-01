import type { FooterPart, HeaderPart, SiteTheme } from '../types/site';

interface SiteHeaderProps {
  header: HeaderPart;
  theme: SiteTheme;
  onNavigate?: (slug: string) => void;
}

interface SiteFooterProps {
  header: HeaderPart;
  footer: FooterPart;
  theme: SiteTheme;
  onNavigate?: (slug: string) => void;
}

function radiusClass(radius: SiteTheme['borderRadius']): string {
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

function containerClass(width: SiteTheme['containerWidth']): string {
  switch (width) {
    case 'narrow':
      return 'max-w-4xl';
    case 'standard':
      return 'max-w-5xl';
    case 'wide':
      return 'max-w-6xl';
  }
}

export function SiteHeaderPreview({ header, theme, onNavigate }: SiteHeaderProps) {
  const maxW = containerClass(theme.containerWidth);
  const rad = radiusClass(theme.borderRadius);

  const handleLink = (e: React.MouseEvent, slug: string) => {
    if (onNavigate && slug.startsWith('/')) {
      e.preventDefault();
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
      className="border-b"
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

        <nav className="hidden sm:flex items-center gap-6 text-sm font-medium min-w-0">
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
      </div>
    </header>
  );
}

export function SiteFooterPreview({ header, footer, theme, onNavigate }: SiteFooterProps) {
  const maxW = containerClass(theme.containerWidth);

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
        className={`${maxW} mx-auto px-6 py-9 flex flex-col sm:flex-row sm:items-center justify-between gap-6`}
      >
        <div className="max-w-sm">
          <div
            style={{ fontFamily: `'${theme.headingFont}', sans-serif` }}
            className="text-sm font-semibold mb-1"
          >
            {header.siteTitle}
          </div>
          <p className="text-xs leading-relaxed" style={{ color: theme.mutedColor }}>
            {footer.brandNote}
          </p>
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

        <div className="text-xs tabular-nums whitespace-nowrap" style={{ color: theme.mutedColor }}>
          {footer.copyright}
        </div>
      </div>
    </footer>
  );
}
