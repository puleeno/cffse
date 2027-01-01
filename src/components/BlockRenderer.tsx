import { useState } from 'react';
import { ArrowRight, Image as ImageIcon } from 'lucide-react';
import type {
  SiteBlock,
  SiteTheme,
  HeroProps,
  EditorialSplitProps,
  FeatureGridProps,
  RichTextProps,
  ImageBannerProps,
  QuoteProps,
  CtaProps,
  SpacerProps,
} from '../types/site';

interface BlockRendererProps {
  block: SiteBlock;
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

function paddingClass(padding: SiteBlock['styles']['paddingY']): string {
  switch (padding) {
    case 'none':
      return 'py-0';
    case 'sm':
      return 'py-8';
    case 'md':
      return 'py-14';
    case 'lg':
      return 'py-20';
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

function SafeImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${className} bg-zinc-100 border border-zinc-200 flex flex-col items-center justify-center text-zinc-400 gap-2 p-6`}
      >
        <ImageIcon className="w-6 h-6" />
        <span className="text-xs text-center">{alt || 'Select an image in the inspector'}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function BlockRenderer({ block, theme, onNavigate }: BlockRendererProps) {
  const isDark = block.styles.background === 'dark';
  const bgStyle =
    block.styles.background === 'dark'
      ? { backgroundColor: '#18181b', color: '#f4f4f5' }
      : block.styles.background === 'subtle'
        ? { backgroundColor: theme.surfaceColor, color: theme.textColor }
        : { backgroundColor: theme.backgroundColor, color: theme.textColor };

  const mutedColor = isDark ? '#a1a1aa' : theme.mutedColor;
  const dividerColor = isDark ? '#3f3f46' : '#e4e4e7';
  const alignClass = block.styles.align === 'center' ? 'text-center' : 'text-left';
  const rad = radiusClass(theme.borderRadius);
  const pad = paddingClass(block.styles.paddingY);
  const maxW = containerClass(theme.containerWidth);
  const headingStyle = { fontFamily: `'${theme.headingFont}', sans-serif` };

  const handleLink = (e: React.MouseEvent, href: string) => {
    if (onNavigate && href.startsWith('/')) {
      e.preventDefault();
      onNavigate(href);
    }
  };

  if (block.type === 'spacer') {
    const p = block.props as SpacerProps;
    return (
      <div
        style={{ ...bgStyle, height: `${Math.max(8, Math.min(240, p.height))}px` }}
        aria-hidden="true"
      />
    );
  }

  return (
    <section style={bgStyle} className={`${pad} ${alignClass} transition-colors`}>
      <div className={`${maxW} mx-auto px-6`}>
        {block.type === 'hero' && (() => {
          const p = block.props as HeroProps;
          return (
            <div>
              {p.kicker && (
                <p className="text-sm mb-3" style={{ color: mutedColor }}>
                  {p.kicker}
                </p>
              )}
              <h1
                style={headingStyle}
                className={`text-3xl md:text-5xl font-semibold tracking-tight leading-[1.1] text-balance mb-4 ${
                  block.styles.align === 'center' ? 'max-w-3xl mx-auto' : 'max-w-3xl'
                }`}
              >
                {p.heading}
              </h1>
              <p
                style={{ color: mutedColor }}
                className={`text-base md:text-lg leading-relaxed max-w-2xl ${
                  block.styles.align === 'center' ? 'mx-auto' : ''
                }`}
              >
                {p.body}
              </p>
              <div
                className={`flex flex-wrap items-center gap-3 mt-7 ${
                  block.styles.align === 'center' ? 'justify-center' : 'justify-start'
                }`}
              >
                {p.primaryLabel && (
                  <a
                    href={p.primaryHref || '#'}
                    onClick={(e) => handleLink(e, p.primaryHref)}
                    style={{ backgroundColor: theme.accentColor }}
                    className={`px-5 py-2.5 text-sm font-medium text-white hover:opacity-90 transition-opacity whitespace-nowrap ${rad}`}
                  >
                    {p.primaryLabel}
                  </a>
                )}
                {p.secondaryLabel && (
                  <a
                    href={p.secondaryHref || '#'}
                    onClick={(e) => handleLink(e, p.secondaryHref)}
                    style={{ borderColor: dividerColor }}
                    className={`px-5 py-2.5 text-sm font-medium border hover:opacity-80 transition-opacity whitespace-nowrap ${rad}`}
                  >
                    {p.secondaryLabel}
                  </a>
                )}
              </div>
              {p.imageUrl && (
                <div className="mt-10">
                  <SafeImage
                    src={p.imageUrl}
                    alt={p.imageAlt}
                    className={`w-full aspect-16/9 max-h-[460px] object-cover ${rad}`}
                  />
                </div>
              )}
            </div>
          );
        })()}

        {block.type === 'editorial_split' && (() => {
          const p = block.props as EditorialSplitProps;
          const img = (
            <SafeImage
              src={p.imageUrl}
              alt={p.imageAlt}
              className={`w-full aspect-4/3 object-cover ${rad}`}
            />
          );
          const text = (
            <div className="flex flex-col justify-center text-left">
              <h2
                style={headingStyle}
                className="text-2xl md:text-3xl font-semibold tracking-tight leading-tight text-balance mb-4"
              >
                {p.heading}
              </h2>
              <p className="text-base leading-relaxed mb-6" style={{ color: mutedColor }}>
                {p.body}
              </p>
              {p.linkLabel && (
                <a
                  href={p.linkHref || '#'}
                  onClick={(e) => handleLink(e, p.linkHref)}
                  style={{ color: isDark ? '#fb923c' : theme.accentColor }}
                  className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline underline-offset-4 w-fit"
                >
                  <span>{p.linkLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              )}
            </div>
          );
          return (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center">
              {p.imagePosition === 'left' ? (
                <>
                  {img}
                  {text}
                </>
              ) : (
                <>
                  {text}
                  {img}
                </>
              )}
            </div>
          );
        })()}

        {block.type === 'feature_grid' && (() => {
          const p = block.props as FeatureGridProps;
          return (
            <div>
              <h2
                style={headingStyle}
                className="text-2xl md:text-3xl font-semibold tracking-tight text-balance mb-2"
              >
                {p.heading}
              </h2>
              {p.subtitle && (
                <p
                  style={{ color: mutedColor }}
                  className={`text-base mb-10 max-w-2xl ${
                    block.styles.align === 'center' ? 'mx-auto' : ''
                  }`}
                >
                  {p.subtitle}
                </p>
              )}
              <div
                className={`grid grid-cols-1 gap-x-8 gap-y-8 text-left ${
                  p.columns === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
                }`}
              >
                {p.items.map((item) => (
                  <div
                    key={item.id}
                    className="pt-5 border-t"
                    style={{ borderColor: dividerColor }}
                  >
                    <h3 style={headingStyle} className="text-base font-semibold mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed" style={{ color: mutedColor }}>
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {block.type === 'rich_text' && (() => {
          const p = block.props as RichTextProps;
          const paragraphs = p.body.split('\n\n').filter(Boolean);
          return (
            <div
              className={`max-w-2xl ${block.styles.align === 'center' ? 'mx-auto' : ''}`}
            >
              {p.heading && (
                <h2
                  style={headingStyle}
                  className="text-2xl md:text-3xl font-semibold tracking-tight text-balance mb-5"
                >
                  {p.heading}
                </h2>
              )}
              <div className="space-y-4">
                {paragraphs.map((para, index) => (
                  <p
                    key={index}
                    className="text-base leading-7"
                    style={{ color: mutedColor }}
                  >
                    {para}
                  </p>
                ))}
              </div>
            </div>
          );
        })()}

        {block.type === 'image_banner' && (() => {
          const p = block.props as ImageBannerProps;
          return (
            <figure>
              <SafeImage
                src={p.imageUrl}
                alt={p.imageAlt}
                className={`w-full object-cover ${
                  p.aspect === 'wide' ? 'aspect-16/9 max-h-[520px]' : 'aspect-4/3 max-h-[540px]'
                } ${rad}`}
              />
              {p.caption && (
                <figcaption className="text-xs mt-3" style={{ color: mutedColor }}>
                  {p.caption}
                </figcaption>
              )}
            </figure>
          );
        })()}

        {block.type === 'quote' && (() => {
          const p = block.props as QuoteProps;
          return (
            <blockquote
              className={`max-w-3xl ${block.styles.align === 'center' ? 'mx-auto' : ''}`}
            >
              <p
                style={headingStyle}
                className="text-xl md:text-2xl font-medium leading-snug text-balance mb-5"
              >
                &ldquo;{p.text}&rdquo;
              </p>
              <footer className="text-sm" style={{ color: mutedColor }}>
                <span>{p.attribution}</span>
                {p.role && (
                  <>
                    <span className="mx-2" aria-hidden="true">·</span>
                    <span>{p.role}</span>
                  </>
                )}
              </footer>
            </blockquote>
          );
        })()}

        {block.type === 'cta' && (() => {
          const p = block.props as CtaProps;
          return (
            <div
              className={`max-w-2xl ${block.styles.align === 'center' ? 'mx-auto' : ''}`}
            >
              <h2
                style={headingStyle}
                className="text-2xl md:text-3xl font-semibold tracking-tight text-balance mb-3"
              >
                {p.heading}
              </h2>
              <p className="text-base leading-relaxed mb-6" style={{ color: mutedColor }}>
                {p.body}
              </p>
              {p.buttonLabel && (
                <a
                  href={p.buttonHref || '#'}
                  onClick={(e) => handleLink(e, p.buttonHref)}
                  style={{ backgroundColor: theme.accentColor }}
                  className={`inline-block px-5 py-2.5 text-sm font-medium text-white hover:opacity-90 transition-opacity whitespace-nowrap ${rad}`}
                >
                  {p.buttonLabel}
                </a>
              )}
            </div>
          );
        })()}
      </div>
    </section>
  );
}
