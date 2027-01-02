import { useState } from 'react';
import { ArrowRight, Image as ImageIcon } from 'lucide-react';
import type {
  BlockPadding,
  BorderRadiusToken,
  BoxShadowToken,
  Breakpoint,
  ContainerWidthToken,
  CtaProps,
  EditorialSplitProps,
  FeatureGridProps,
  HeadingScaleToken,
  HeroProps,
  ImageBannerProps,
  QuoteProps,
  RichTextProps,
  SiteBlock,
  SiteTheme,
  SliderProps,
  SpacerProps,
  TypographyStyle,
} from '../types/site';
import { resolveResponsive } from '../utils/responsive';
import { renderContentHtml } from '../utils/richText';
import { SliderBlock } from './SliderBlock';

interface BlockRendererProps {
  block: SiteBlock;
  theme: SiteTheme;
  viewport?: Breakpoint;
  isEditor?: boolean;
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

function paddingClass(padding: BlockPadding): string {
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

function shadowValue(shadow?: BoxShadowToken): string | undefined {
  switch (shadow) {
    case 'sm':
      return '0 1px 3px rgba(0,0,0,0.08)';
    case 'md':
      return '0 8px 24px rgba(0,0,0,0.10)';
    case 'lg':
      return '0 18px 40px rgba(0,0,0,0.16)';
    default:
      return undefined;
  }
}

function heroHeadingSize(scale: HeadingScaleToken, viewport: Breakpoint): string {
  if (viewport === 'mobile') {
    return scale === 'sm' ? 'text-2xl' : scale === 'lg' ? 'text-4xl' : 'text-3xl';
  }
  if (viewport === 'tablet') {
    return scale === 'sm' ? 'text-3xl' : scale === 'lg' ? 'text-5xl' : 'text-4xl';
  }
  if (viewport === 'ultrawide') {
    return scale === 'sm' ? 'text-5xl' : scale === 'lg' ? 'text-6xl' : 'text-5xl';
  }
  return scale === 'sm' ? 'text-4xl' : scale === 'lg' ? 'text-6xl' : 'text-5xl';
}

function buildTypoStyle(typo: TypographyStyle | undefined, fallbackFont: string, color?: string): React.CSSProperties {
  const out: React.CSSProperties = { fontFamily: `'${fallbackFont}', sans-serif` };
  if (color) out.color = color;
  if (!typo) return out;
  if (typo.fontFamily && typo.fontFamily !== 'inherit') {
    out.fontFamily = `'${typo.fontFamily}', sans-serif`;
  }
  if (typo.fontSize > 0) out.fontSize = `${typo.fontSize}px`;
  if (typo.fontWeight) out.fontWeight = typo.fontWeight;
  if (typo.lineHeight > 0) out.lineHeight = typo.lineHeight;
  if (typo.letterSpacing !== 0) out.letterSpacing = `${typo.letterSpacing}px`;
  if (typo.textTransform && typo.textTransform !== 'none') out.textTransform = typo.textTransform;
  return out;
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

export function BlockRenderer({
  block,
  theme,
  viewport = 'desktop',
  isEditor = false,
  onNavigate,
}: BlockRendererProps) {
  const background = resolveResponsive(block.styles.background, viewport);
  const paddingY = resolveResponsive(block.styles.paddingY, viewport);
  const align = resolveResponsive(block.styles.align, viewport);
  const borderRadius = resolveResponsive(theme.borderRadius, viewport);
  const containerWidth = resolveResponsive(block.styles.contentWidth ?? theme.containerWidth, viewport);
  const headingScale = resolveResponsive(theme.headingScale ?? 'md', viewport);
  const minHeight = resolveResponsive(block.styles.minHeight ?? 0, viewport);
  const verticalAlign = resolveResponsive(block.styles.verticalAlign ?? 'start', viewport);
  const customPad = block.styles.padding ? resolveResponsive(block.styles.padding, viewport) : null;
  const customMargin = block.styles.margin ? resolveResponsive(block.styles.margin, viewport) : null;
  const border = block.styles.border ? resolveResponsive(block.styles.border, viewport) : null;
  const headingTypo = block.styles.headingTypography
    ? resolveResponsive(block.styles.headingTypography, viewport)
    : undefined;
  const bodyTypo = block.styles.bodyTypography
    ? resolveResponsive(block.styles.bodyTypography, viewport)
    : undefined;

  const isHiddenHere = Boolean(block.styles.hideOn?.[viewport]);
  if (isHiddenHere && !isEditor) {
    return null;
  }

  const isDark = background === 'dark';
  const baseBg =
    background === 'custom'
      ? block.styles.backgroundColor || theme.backgroundColor
      : background === 'dark'
        ? '#18181b'
        : background === 'subtle'
          ? theme.surfaceColor
          : theme.backgroundColor;

  const baseTextColor = block.styles.textColor || (isDark ? '#f4f4f5' : theme.textColor);
  const headingColor = block.styles.headingColor || baseTextColor;
  const mutedColor = block.styles.mutedColor || (isDark ? '#a1a1aa' : theme.mutedColor);
  const dividerColor = isDark ? '#3f3f46' : '#e4e4e7';

  const alignClass =
    align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left';
  const justifyItems =
    align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start';
  const flexAlign =
    verticalAlign === 'center' ? 'center' : verticalAlign === 'end' ? 'flex-end' : 'flex-start';

  const rad = radiusClass(borderRadius);
  const maxW = containerClass(containerWidth);

  const hasCustomPad =
    customPad && (customPad.top > 0 || customPad.right > 0 || customPad.bottom > 0 || customPad.left > 0);
  const padClass = hasCustomPad ? '' : paddingClass(paddingY);

  const sectionStyle: React.CSSProperties = {
    position: 'relative',
    backgroundColor: baseBg,
    color: baseTextColor,
    opacity: isHiddenHere ? 0.35 : block.styles.opacity ?? 1,
    zIndex: block.styles.zIndex ?? undefined,
    overflow: block.styles.overflow ?? 'visible',
    boxShadow: shadowValue(block.styles.boxShadow),
    display: minHeight > 0 ? 'flex' : undefined,
    flexDirection: minHeight > 0 ? 'column' : undefined,
    justifyContent: minHeight > 0 ? flexAlign : undefined,
    minHeight: minHeight > 0 ? `${minHeight}px` : undefined,
  };

  if (block.styles.backgroundGradient?.enabled) {
    const g = block.styles.backgroundGradient;
    sectionStyle.backgroundImage = `linear-gradient(${g.angle}deg, ${g.from}, ${g.to})`;
  }

  if (block.styles.backgroundImage) {
    const imgUrl = `url("${block.styles.backgroundImage.replace(/"/g, '%22')}")`;
    sectionStyle.backgroundImage = block.styles.backgroundGradient?.enabled
      ? `${sectionStyle.backgroundImage}, ${imgUrl}`
      : imgUrl;
    sectionStyle.backgroundSize = block.styles.backgroundSize || 'cover';
    sectionStyle.backgroundPosition = block.styles.backgroundPosition || 'center';
    sectionStyle.backgroundRepeat = 'no-repeat';
  }

  if (hasCustomPad && customPad) {
    sectionStyle.padding = `${customPad.top}px ${customPad.right}px ${customPad.bottom}px ${customPad.left}px`;
  }

  if (customMargin && (customMargin.top || customMargin.right || customMargin.bottom || customMargin.left)) {
    sectionStyle.margin = `${customMargin.top}px ${customMargin.right}px ${customMargin.bottom}px ${customMargin.left}px`;
  }

  if (border && border.style !== 'none') {
    sectionStyle.border = `${border.width}px ${border.style} ${border.color}`;
    if (border.radius > 0) sectionStyle.borderRadius = `${border.radius}px`;
  }

  const headingStyle = buildTypoStyle(headingTypo, theme.headingFont, headingColor);
  const bodyStyle = buildTypoStyle(bodyTypo, theme.bodyFont, mutedColor);

  const handleLink = (e: React.MouseEvent, href: string) => {
    if (onNavigate && href.startsWith('/')) {
      e.preventDefault();
      onNavigate(href);
    }
  };

  if (block.type === 'spacer') {
    const p = block.props as SpacerProps;
    const height = resolveResponsive(p.height, viewport);
    return (
      <div
        id={block.styles.anchorId || undefined}
        className={block.styles.cssClasses || undefined}
        style={{ ...sectionStyle, height: `${Math.max(8, Math.min(240, height))}px` }}
        aria-hidden="true"
      />
    );
  }

  const overlay = block.styles.backgroundOverlay;
  const showOverlay = Boolean(block.styles.backgroundImage && overlay && overlay.opacity > 0);

  return (
    <section
      id={block.styles.anchorId || undefined}
      style={sectionStyle}
      className={`${padClass} ${alignClass} transition-colors ${block.styles.cssClasses || ''}`}
    >
      {showOverlay && overlay && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: overlay.color,
            opacity: overlay.opacity,
            pointerEvents: 'none',
          }}
        />
      )}

      {isHiddenHere && isEditor && (
        <div className="absolute top-2 left-2 z-10 px-2 py-0.5 text-[10px] font-medium bg-zinc-900/80 text-white rounded">
          Hidden on {viewport}
        </div>
      )}

      <div className={`${maxW} w-full mx-auto px-6 relative z-[1]`}>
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
                className={`${heroHeadingSize(headingScale, viewport)} font-semibold tracking-tight leading-[1.1] text-balance mb-4 ${
                  align === 'center' ? 'max-w-3xl mx-auto' : align === 'right' ? 'max-w-3xl ml-auto' : 'max-w-3xl'
                }`}
              >
                {p.heading}
              </h1>
              <div
                style={bodyStyle}
                className={`text-base md:text-lg leading-relaxed max-w-2xl rich-content ${
                  align === 'center' ? 'mx-auto' : align === 'right' ? 'ml-auto' : ''
                }`}
                dangerouslySetInnerHTML={{ __html: renderContentHtml(p.body) }}
              />
              <div className={`flex flex-wrap items-center gap-3 mt-7 ${justifyItems}`}>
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

        {block.type === 'slider' && (
          <SliderBlock
            props={block.props as SliderProps}
            theme={theme}
            viewport={viewport}
            isEditor={isEditor}
            onNavigate={onNavigate}
          />
        )}

        {block.type === 'editorial_split' && (() => {
          const p = block.props as EditorialSplitProps;
          const imagePosition = resolveResponsive(p.imagePosition, viewport);
          const isSingleCol = viewport === 'mobile';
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
              <div
                className="text-base leading-relaxed mb-6 rich-content"
                style={bodyStyle}
                dangerouslySetInnerHTML={{ __html: renderContentHtml(p.body) }}
              />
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
            <div
              className={`grid gap-8 items-center ${
                isSingleCol ? 'grid-cols-1' : 'grid-cols-2 md:gap-12'
              }`}
            >
              {imagePosition === 'left' ? (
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
          const cols = resolveResponsive(p.columns, viewport);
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
                  style={bodyStyle}
                  className={`text-base mb-10 max-w-2xl ${
                    align === 'center' ? 'mx-auto' : align === 'right' ? 'ml-auto' : ''
                  }`}
                >
                  {p.subtitle}
                </p>
              )}
              <div
                className="grid gap-x-8 gap-y-8 text-left"
                style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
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
                    <div
                      className="text-sm leading-relaxed rich-content"
                      style={bodyStyle}
                      dangerouslySetInnerHTML={{ __html: renderContentHtml(item.description) }}
                    />
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {block.type === 'rich_text' && (() => {
          const p = block.props as RichTextProps;
          return (
            <div
              className={`max-w-2xl ${
                align === 'center' ? 'mx-auto' : align === 'right' ? 'ml-auto' : ''
              }`}
            >
              {p.heading && (
                <h2
                  style={headingStyle}
                  className="text-2xl md:text-3xl font-semibold tracking-tight text-balance mb-5"
                >
                  {p.heading}
                </h2>
              )}
              <div
                className="text-base leading-7 rich-content"
                style={bodyStyle}
                dangerouslySetInnerHTML={{ __html: renderContentHtml(p.body) }}
              />
            </div>
          );
        })()}

        {block.type === 'image_banner' && (() => {
          const p = block.props as ImageBannerProps;
          const aspect = resolveResponsive(p.aspect, viewport);
          return (
            <figure>
              <SafeImage
                src={p.imageUrl}
                alt={p.imageAlt}
                className={`w-full object-cover ${
                  aspect === 'wide' ? 'aspect-16/9 max-h-[520px]' : 'aspect-4/3 max-h-[540px]'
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
              className={`max-w-3xl ${
                align === 'center' ? 'mx-auto' : align === 'right' ? 'ml-auto' : ''
              }`}
            >
              <div
                style={headingStyle}
                className="text-xl md:text-2xl font-medium leading-snug text-balance mb-5 rich-content"
                dangerouslySetInnerHTML={{ __html: renderContentHtml(p.text) }}
              />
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
              className={`max-w-2xl ${
                align === 'center' ? 'mx-auto' : align === 'right' ? 'ml-auto' : ''
              }`}
            >
              <h2
                style={headingStyle}
                className="text-2xl md:text-3xl font-semibold tracking-tight text-balance mb-3"
              >
                {p.heading}
              </h2>
              <div
                className="text-base leading-relaxed mb-6 rich-content"
                style={bodyStyle}
                dangerouslySetInnerHTML={{ __html: renderContentHtml(p.body) }}
              />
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
