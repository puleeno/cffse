import type {
  BlockBackground,
  BlockPadding,
  BorderRadiusToken,
  BoxShadowToken,
  Breakpoint,
  ContainerWidthToken,
  CtaProps,
  EditorialSplitProps,
  FeatureGridProps,
  FooterPart,
  HeaderPart,
  HeroProps,
  ImageBannerProps,
  KvEntry,
  QuoteProps,
  RichTextProps,
  SiteBlock,
  SiteData,
  SitePage,
  SiteSnapshot,
  SiteTheme,
  SliderProps,
  SpacerProps,
  TypographyStyle,
} from '../types/site';
import { resolveResponsive } from './responsive';
import { renderContentHtml } from './richText';
import {
  SLIDER_BASE_CSS,
  SLIDER_RUNTIME_JS,
  buildSliderCssVars,
  renderSliderHtml,
} from './sliderCompiler';
import {
  MENU_RUNTIME_JS,
  buildMenuCss,
  renderHeaderHtml,
} from './menuCompiler';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeUrl(value: string): string {
  const trimmed = value.trim();
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('mailto:')
  ) {
    return escapeHtml(trimmed);
  }
  return '#';
}

function radiusValue(radius: BorderRadiusToken): string {
  switch (radius) {
    case 'none':
      return '0px';
    case 'sm':
      return '4px';
    case 'md':
      return '8px';
    case 'lg':
      return '14px';
  }
}

function containerMaxWidth(width: ContainerWidthToken): string {
  switch (width) {
    case 'narrow':
      return '920px';
    case 'standard':
      return '1120px';
    case 'wide':
      return '1280px';
    case 'full':
      return 'none';
  }
}

function shadowCss(shadow?: BoxShadowToken): string {
  switch (shadow) {
    case 'sm':
      return '0 1px 3px rgba(0,0,0,0.08)';
    case 'md':
      return '0 8px 24px rgba(0,0,0,0.10)';
    case 'lg':
      return '0 18px 40px rgba(0,0,0,0.16)';
    default:
      return '';
  }
}

function typographyCss(typo: TypographyStyle | undefined): string {
  if (!typo) return '';
  const parts: string[] = [];
  if (typo.fontFamily && typo.fontFamily !== 'inherit') {
    parts.push(`font-family:'${typo.fontFamily.replace(/'/g, '')}',sans-serif;`);
  }
  if (typo.fontSize > 0) parts.push(`font-size:${typo.fontSize}px;`);
  if (typo.fontWeight) parts.push(`font-weight:${typo.fontWeight};`);
  if (typo.lineHeight > 0) parts.push(`line-height:${typo.lineHeight};`);
  if (typo.letterSpacing !== 0) parts.push(`letter-spacing:${typo.letterSpacing}px;`);
  if (typo.textTransform && typo.textTransform !== 'none') {
    parts.push(`text-transform:${typo.textTransform};`);
  }
  return parts.join('');
}

function safeCssUrl(value: string): string {
  const trimmed = value.trim();
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/')
  ) {
    return trimmed.replace(/["'()\\\r\n]/g, (ch) => encodeURIComponent(ch));
  }
  return '';
}

function paddingStyle(padding: BlockPadding): string {
  switch (padding) {
    case 'none':
      return '0px 0px';
    case 'sm':
      return '32px 0px';
    case 'md':
      return '56px 0px';
    case 'lg':
      return '84px 0px';
  }
}

function bgHex(bg: BlockBackground, theme: SiteTheme, customColor?: string): string {
  if (bg === 'custom') return customColor || theme.backgroundColor;
  return bg === 'dark' ? '#18181b' : bg === 'subtle' ? theme.surfaceColor : theme.backgroundColor;
}

function buildResponsiveCss(block: SiteBlock, theme: SiteTheme): string {
  const safeId = block.id.replace(/[^a-zA-Z0-9_-]/g, '');
  const bpRules: { bp: Breakpoint; media?: string }[] = [
    { bp: 'mobile' },
    { bp: 'tablet', media: '@media (min-width: 640px)' },
    { bp: 'desktop', media: '@media (min-width: 1024px)' },
    { bp: 'ultrawide', media: '@media (min-width: 1440px)' },
  ];

  const bgLayers: string[] = [];
  if (block.styles.backgroundGradient?.enabled) {
    const g = block.styles.backgroundGradient;
    bgLayers.push(`linear-gradient(${g.angle}deg,${g.from},${g.to})`);
  }
  const safeBgImg = block.styles.backgroundImage ? safeCssUrl(block.styles.backgroundImage) : '';
  if (safeBgImg) {
    bgLayers.push(`url("${safeBgImg}")`);
  }
  const staticBgCss = bgLayers.length
    ? `background-image:${bgLayers.join(',')};${
        safeBgImg
          ? `background-size:${block.styles.backgroundSize || 'cover'};background-position:${block.styles.backgroundPosition || 'center'};background-repeat:no-repeat;`
          : ''
      }`
    : '';
  const boxShadow = shadowCss(block.styles.boxShadow);

  const chunks: string[] = [];
  for (const { bp, media } of bpRules) {
    const bg = resolveResponsive(block.styles.background, bp);
    const padPreset = resolveResponsive(block.styles.paddingY, bp);
    const customPad = block.styles.padding ? resolveResponsive(block.styles.padding, bp) : null;
    const customMargin = block.styles.margin ? resolveResponsive(block.styles.margin, bp) : null;
    const minHeight = resolveResponsive(block.styles.minHeight ?? 0, bp);
    const verticalAlign = resolveResponsive(block.styles.verticalAlign ?? 'start', bp);
    const border = block.styles.border ? resolveResponsive(block.styles.border, bp) : null;
    const align = resolveResponsive(block.styles.align, bp);
    const hidden = Boolean(block.styles.hideOn?.[bp]);
    const fg = block.styles.textColor || (bg === 'dark' ? '#f4f4f5' : theme.textColor);
    const headingFg = block.styles.headingColor || '';
    const hasPad =
      customPad && (customPad.top > 0 || customPad.right > 0 || customPad.bottom > 0 || customPad.left > 0);
    const padCss = hasPad
      ? `${customPad.top}px ${customPad.right}px ${customPad.bottom}px ${customPad.left}px`
      : paddingStyle(padPreset);
    const flexAlign =
      verticalAlign === 'center' ? 'center' : verticalAlign === 'end' ? 'flex-end' : 'flex-start';

    let propsCss = `position:relative;background-color:${bgHex(bg, theme, block.styles.backgroundColor)};${staticBgCss}color:${fg};padding:${padCss};text-align:${align};`;
    if (hidden) {
      propsCss += 'display:none;';
    } else if (minHeight > 0) {
      propsCss += `display:flex;flex-direction:column;justify-content:${flexAlign};min-height:${minHeight}px;`;
    }
    if (customMargin && (customMargin.top || customMargin.right || customMargin.bottom || customMargin.left)) {
      propsCss += `margin:${customMargin.top}px ${customMargin.right}px ${customMargin.bottom}px ${customMargin.left}px;`;
    }
    if (border && border.style !== 'none') {
      propsCss += `border:${border.width}px ${border.style} ${border.color};${border.radius > 0 ? `border-radius:${border.radius}px;` : ''}`;
    }
    if (boxShadow) {
      propsCss += `box-shadow:${boxShadow};`;
    }
    if (block.styles.opacity !== undefined && block.styles.opacity < 1) {
      propsCss += `opacity:${block.styles.opacity};`;
    }
    if (block.styles.zIndex !== undefined) {
      propsCss += `z-index:${block.styles.zIndex};`;
    }
    if (block.styles.overflow === 'hidden') {
      propsCss += 'overflow:hidden;';
    }

    let inner = `.blk-${safeId}{${propsCss}}`;
    if (block.type === 'spacer') {
      const p = block.props as SpacerProps;
      const h = Math.max(8, Math.min(240, resolveResponsive(p.height, bp)));
      inner = `.blk-${safeId}{position:relative;background-color:${bgHex(bg, theme, block.styles.backgroundColor)};${staticBgCss}height:${h}px;${boxShadow ? `box-shadow:${boxShadow};` : ''}${hidden ? 'display:none;' : ''}}`;
    } else {
      const headingTypo = block.styles.headingTypography
        ? resolveResponsive(block.styles.headingTypography, bp)
        : undefined;
      const bodyTypo = block.styles.bodyTypography
        ? resolveResponsive(block.styles.bodyTypography, bp)
        : undefined;
      const hCss = `${headingFg ? `color:${headingFg};` : ''}${typographyCss(headingTypo)}`;
      const bCss = typographyCss(bodyTypo);
      if (hCss) {
        inner += `.blk-${safeId} .cf-heading{${hCss}}`;
      }
      if (bCss) {
        inner += `.blk-${safeId} .cf-body{${bCss}}`;
      }
      const maxW = containerMaxWidth(resolveResponsive(block.styles.contentWidth ?? theme.containerWidth, bp));
      inner += `.blk-${safeId} .cf-inner{max-width:${maxW};}`;
    }

    if (block.type === 'feature_grid') {
      const p = block.props as FeatureGridProps;
      const cols = resolveResponsive(p.columns, bp);
      inner += `.blk-${safeId} .cf-grid{grid-template-columns:repeat(${cols},minmax(0,1fr));}`;
    }

    chunks.push(media ? `${media}{${inner}}` : inner);
  }

  if (block.type === 'slider') {
    chunks.push(buildSliderCssVars(safeId, block.props as SliderProps));
  }

  if (block.styles.customCss?.trim()) {
    chunks.push(`.blk-${safeId}{${block.styles.customCss.trim()}}`);
  }
  return chunks.join('');
}

function alignMarginCss(align: 'left' | 'center' | 'right'): string {
  if (align === 'center') return 'margin-left:auto;margin-right:auto;';
  if (align === 'right') return 'margin-left:auto;margin-right:0;';
  return '';
}

function renderBlockHtml(block: SiteBlock, theme: SiteTheme): string {
  const safeId = block.id.replace(/[^a-zA-Z0-9_-]/g, '');
  const bgDesktop = resolveResponsive(block.styles.background, 'desktop');
  const alignDesktop = resolveResponsive(block.styles.align, 'desktop');
  const rad = radiusValue(resolveResponsive(theme.borderRadius, 'desktop'));
  const maxW = containerMaxWidth(resolveResponsive(block.styles.contentWidth ?? theme.containerWidth, 'desktop'));
  const isDark = bgDesktop === 'dark';
  const muted = block.styles.mutedColor || (isDark ? '#a1a1aa' : theme.mutedColor);
  const fg = block.styles.textColor || (isDark ? '#f4f4f5' : theme.textColor);
  const headingFg = block.styles.headingColor || fg;
  const idAttr = block.styles.anchorId ? ` id="${escapeHtml(block.styles.anchorId)}"` : '';
  const extraCls = block.styles.cssClasses ? ` ${escapeHtml(block.styles.cssClasses)}` : '';

  if (block.type === 'spacer') {
    return `<div${idAttr} class="blk-${safeId}${extraCls}" aria-hidden="true"></div>`;
  }

  const overlay = block.styles.backgroundOverlay;
  const showOverlay = Boolean(block.styles.backgroundImage && overlay && overlay.opacity > 0);
  const overlayHtml =
    showOverlay && overlay
      ? `<div aria-hidden="true" style="position:absolute;inset:0;background-color:${escapeHtml(overlay.color)};opacity:${overlay.opacity};pointer-events:none;"></div>`
      : '';

  const wrap = (inner: string) =>
    `<section${idAttr} class="blk-${safeId}${extraCls}">${overlayHtml}<div class="cf-inner" style="position:relative;z-index:1;width:100%;max-width:${maxW};margin:0 auto;padding:0 24px;">${inner}</div></section>`;

  const justifyButtons =
    alignDesktop === 'center' ? 'center' : alignDesktop === 'right' ? 'flex-end' : 'flex-start';

  switch (block.type) {
    case 'hero': {
      const p = block.props as HeroProps;
      const buttons = `<div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:${justifyButtons};margin-top:24px;">
        <a href="${safeUrl(p.primaryHref)}" style="display:inline-block;padding:12px 20px;background:${theme.accentColor};color:#ffffff;text-decoration:none;border-radius:${rad};font-weight:600;font-size:14px;">${escapeHtml(p.primaryLabel)}</a>
        ${p.secondaryLabel ? `<a href="${safeUrl(p.secondaryHref)}" style="display:inline-block;padding:12px 20px;border:1px solid #d4d4d8;color:${fg};text-decoration:none;border-radius:${rad};font-weight:500;font-size:14px;">${escapeHtml(p.secondaryLabel)}</a>` : ''}
      </div>`;
      const media = p.imageUrl
        ? `<div style="margin-top:36px;"><img src="${safeUrl(p.imageUrl)}" alt="${escapeHtml(p.imageAlt)}" style="width:100%;max-height:480px;object-fit:cover;border-radius:${rad};display:block;" /></div>`
        : '';
      return wrap(`
        ${p.kicker ? `<p style="font-size:13px;color:${muted};margin:0 0 12px;">${escapeHtml(p.kicker)}</p>` : ''}
        <h1 class="cf-heading" style="font-family:'${escapeHtml(theme.headingFont)}',sans-serif;font-size:clamp(32px,4.5vw,52px);line-height:1.1;letter-spacing:-0.025em;color:${headingFg};margin:0 0 16px;">${escapeHtml(p.heading)}</h1>
        <div class="rich-content cf-body" style="font-size:17px;line-height:1.6;color:${muted};max-width:680px;${alignMarginCss(alignDesktop)}">${renderContentHtml(p.body)}</div>
        ${buttons}
        ${media}
      `);
    }
    case 'slider': {
      return wrap(renderSliderHtml(block.props as SliderProps, theme));
    }
    case 'editorial_split': {
      const p = block.props as EditorialSplitProps;
      const imgPos = resolveResponsive(p.imagePosition, 'desktop');
      const img = `<img src="${safeUrl(p.imageUrl)}" alt="${escapeHtml(p.imageAlt)}" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:${rad};display:block;" />`;
      const text = `<div style="text-align:left;display:flex;flex-direction:column;justify-content:center;">
        <h2 class="cf-heading" style="font-family:'${escapeHtml(theme.headingFont)}',sans-serif;font-size:30px;line-height:1.2;color:${headingFg};margin:0 0 14px;">${escapeHtml(p.heading)}</h2>
        <div class="rich-content cf-body" style="font-size:16px;line-height:1.65;color:${muted};margin:0 0 20px;">${renderContentHtml(p.body)}</div>
        ${p.linkLabel ? `<a href="${safeUrl(p.linkHref)}" style="color:${theme.accentColor};text-decoration:none;font-weight:600;font-size:14px;">${escapeHtml(p.linkLabel)} &rarr;</a>` : ''}
      </div>`;
      return wrap(
        `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:40px;align-items:center;">${imgPos === 'left' ? img + text : text + img}</div>`,
      );
    }
    case 'feature_grid': {
      const p = block.props as FeatureGridProps;
      const cards = p.items
        .map(
          (item) => `<div style="text-align:left;padding-top:16px;border-top:1px solid ${isDark ? '#3f3f46' : '#e4e4e7'};">
            <h3 class="cf-heading" style="font-family:'${escapeHtml(theme.headingFont)}',sans-serif;font-size:17px;color:${headingFg};margin:0 0 8px;">${escapeHtml(item.title)}</h3>
            <div class="rich-content cf-body" style="font-size:14px;line-height:1.6;color:${muted};margin:0;">${renderContentHtml(item.description)}</div>
          </div>`,
        )
        .join('');
      return wrap(`
        <h2 class="cf-heading" style="font-family:'${escapeHtml(theme.headingFont)}',sans-serif;font-size:28px;color:${headingFg};margin:0 0 8px;">${escapeHtml(p.heading)}</h2>
        ${p.subtitle ? `<p class="cf-body" style="font-size:15px;color:${muted};margin:0 0 32px;max-width:620px;${alignMarginCss(alignDesktop)}">${escapeHtml(p.subtitle)}</p>` : ''}
        <div class="cf-grid" style="display:grid;gap:28px;">${cards}</div>
      `);
    }
    case 'rich_text': {
      const p = block.props as RichTextProps;
      return wrap(
        `<div style="max-width:720px;${alignMarginCss(alignDesktop)}">
          ${p.heading ? `<h2 class="cf-heading" style="font-family:'${escapeHtml(theme.headingFont)}',sans-serif;font-size:28px;color:${headingFg};margin:0 0 16px;">${escapeHtml(p.heading)}</h2>` : ''}
          <div class="rich-content cf-body" style="font-size:16px;line-height:1.7;color:${muted};">${renderContentHtml(p.body)}</div>
        </div>`,
      );
    }
    case 'image_banner': {
      const p = block.props as ImageBannerProps;
      const aspect = resolveResponsive(p.aspect, 'desktop');
      return wrap(`<figure style="margin:0;">
        <img src="${safeUrl(p.imageUrl)}" alt="${escapeHtml(p.imageAlt)}" style="width:100%;aspect-ratio:${aspect === 'wide' ? '16/9' : '4/3'};object-fit:cover;border-radius:${rad};display:block;" />
        ${p.caption ? `<figcaption style="font-size:13px;color:${muted};margin-top:10px;">${escapeHtml(p.caption)}</figcaption>` : ''}
      </figure>`);
    }
    case 'quote': {
      const p = block.props as QuoteProps;
      return wrap(`<blockquote style="margin:0;max-width:740px;${alignMarginCss(alignDesktop)}">
        <div class="rich-content cf-heading" style="font-family:'${escapeHtml(theme.headingFont)}',sans-serif;font-size:24px;line-height:1.45;color:${headingFg};margin:0 0 16px;">${renderContentHtml(p.text)}</div>
        <footer style="font-size:14px;color:${muted};">${escapeHtml(p.attribution)}${p.role ? ` &middot; ${escapeHtml(p.role)}` : ''}</footer>
      </blockquote>`);
    }
    case 'cta': {
      const p = block.props as CtaProps;
      return wrap(`<div style="max-width:680px;${alignMarginCss(alignDesktop)}">
        <h2 class="cf-heading" style="font-family:'${escapeHtml(theme.headingFont)}',sans-serif;font-size:30px;color:${headingFg};margin:0 0 12px;">${escapeHtml(p.heading)}</h2>
        <div class="rich-content cf-body" style="font-size:16px;line-height:1.6;color:${muted};margin:0 0 24px;">${renderContentHtml(p.body)}</div>
        <a href="${safeUrl(p.buttonHref)}" style="display:inline-block;padding:12px 22px;background:${theme.accentColor};color:#ffffff;text-decoration:none;border-radius:${rad};font-weight:600;font-size:14px;">${escapeHtml(p.buttonLabel)}</a>
      </div>`);
    }
  }
}

export function compilePageHtml(
  page: SitePage,
  header: HeaderPart,
  footer: FooterPart,
  theme: SiteTheme,
): string {
  const maxW = containerMaxWidth(resolveResponsive(theme.containerWidth, 'desktop'));
  const rad = radiusValue(resolveResponsive(theme.borderRadius, 'desktop'));

  const footerLinks = footer.links
    .map(
      (item) =>
        `<a href="${safeUrl(item.slug)}" style="color:${theme.mutedColor};text-decoration:none;font-size:12px;white-space:nowrap;">${escapeHtml(item.label)}</a>`,
    )
    .join('');

  const hasSlider = page.blocks.some((b) => b.type === 'slider');
  const firstSlider = page.blocks.find((b) => b.type === 'slider');
  const lcpSlideUrl = firstSlider
    ? ((firstSlider.props as SliderProps).slides?.[0]?.imageUrl ?? '')
    : '';
  const preloadTag =
    lcpSlideUrl && (lcpSlideUrl.startsWith('https://') || lcpSlideUrl.startsWith('http://') || lcpSlideUrl.startsWith('/'))
      ? `<link rel="preload" as="image" href="${safeUrl(lcpSlideUrl)}" fetchpriority="high" />`
      : '';

  const menuCss = buildMenuCss(header, theme, maxW);
  const headerHtml = renderHeaderHtml(header, theme, rad);
  const responsiveCss = page.blocks.map((block) => buildResponsiveCss(block, theme)).join('\n');
  const bodyHtml = page.blocks.map((block) => renderBlockHtml(block, theme)).join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(page.title)} — ${escapeHtml(header.siteTitle)}</title>
  <meta name="description" content="${escapeHtml(page.description)}" />
  ${preloadTag}
  <style>
    body { margin: 0; font-family: '${escapeHtml(theme.bodyFont)}', system-ui, sans-serif; background: ${theme.backgroundColor}; color: ${theme.textColor}; }
    * { box-sizing: border-box; }
    .rich-content p { margin: 0 0 0.75em; }
    .rich-content p:last-child { margin-bottom: 0; }
    .rich-content h2 { font-size: 1.35em; margin: 1em 0 0.4em; }
    .rich-content h3 { font-size: 1.1em; margin: 0.8em 0 0.35em; }
    .rich-content ul, .rich-content ol { padding-left: 1.4em; margin: 0.5em 0 0.75em; }
    .rich-content blockquote { border-left: 2px solid #d4d4d8; padding-left: 1em; margin: 0.75em 0; opacity: 0.85; }
    .rich-content code { font-family: monospace; background: rgba(113,113,122,0.12); padding: 0.1em 0.35em; border-radius: 3px; }
    .rich-content pre { font-family: monospace; background: rgba(24,24,27,0.06); padding: 0.8em 1em; border-radius: 6px; overflow-x: auto; }
    .rich-content a { text-decoration: underline; }
    ${menuCss}
    ${hasSlider ? SLIDER_BASE_CSS : ''}
    ${responsiveCss}
  </style>
</head>
<body>
  ${headerHtml}
  <main>
    ${bodyHtml}
  </main>
  <footer style="border-top:1px solid #e4e4e7;background:${theme.surfaceColor};padding:40px 24px;overflow:hidden;">
    <div style="max-width:${maxW};margin:0 auto;">
      <div style="display:flex;flex-wrap:wrap;gap:24px 40px;align-items:flex-start;justify-content:space-between;">
        <div style="flex:1 1 280px;max-width:448px;min-width:0;overflow-wrap:anywhere;">
          <div style="font-weight:600;font-size:14px;margin-bottom:6px;">${escapeHtml(header.siteTitle)}</div>
          <div class="rich-content" style="font-size:12px;line-height:1.6;color:${theme.mutedColor};">${renderContentHtml(footer.brandNote)}</div>
        </div>
        <nav aria-label="Footer navigation" style="display:flex;flex-wrap:wrap;gap:10px 24px;align-items:center;min-width:0;">${footerLinks}</nav>
      </div>
      <div style="margin-top:28px;padding-top:20px;border-top:1px solid #e4e4e7;display:flex;flex-wrap:wrap;gap:8px 24px;align-items:center;justify-content:space-between;font-size:12px;color:${theme.mutedColor};">
        <span style="min-width:0;overflow-wrap:anywhere;">${escapeHtml(footer.copyright)}</span>
      </div>
    </div>
  </footer>
  <script>${MENU_RUNTIME_JS}</script>
  ${hasSlider ? `<script>${SLIDER_RUNTIME_JS}</script>` : ''}
</body>
</html>`;
}

export function buildKvEntries(snapshot: SiteSnapshot): KvEntry[] {
  const now = new Date().toISOString();
  const encoder = new TextEncoder();
  const entries: KvEntry[] = [];

  for (const page of snapshot.pages) {
    const html = compilePageHtml(page, snapshot.header, snapshot.footer, snapshot.theme);
    entries.push({
      key: `page:html:${page.slug}`,
      value: html,
      contentType: 'text/html; charset=utf-8',
      updatedAt: now,
      sizeBytes: encoder.encode(html).length,
    });

    const json = JSON.stringify({
      id: page.id,
      title: page.title,
      slug: page.slug,
      description: page.description,
      blocks: page.blocks,
    });
    entries.push({
      key: `page:json:${page.slug}`,
      value: json,
      contentType: 'application/json',
      updatedAt: now,
      sizeBytes: encoder.encode(json).length,
    });
  }

  const themeJson = JSON.stringify({
    theme: snapshot.theme,
    header: snapshot.header,
    footer: snapshot.footer,
  });
  entries.push({
    key: 'site:template-parts',
    value: themeJson,
    contentType: 'application/json',
    updatedAt: now,
    sizeBytes: encoder.encode(themeJson).length,
  });

  return entries;
}

export function generateWranglerToml(site: SiteData): string {
  const safeName =
    site.siteName
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '') || 'cffse-site';

  return `name = "${safeName}"
compatibility_date = "2025-01-01"
pages_build_output_dir = "./dist"

# Cloudflare D1 Database (pages, template parts, media index, deployments)
[[d1_databases]]
binding = "DB"
database_name = "${safeName}-d1"
database_id = "replace-with-d1-database-id"

# Cloudflare KV Namespace (compiled HTML & JSON edge cache)
[[kv_namespaces]]
binding = "PAGE_CACHE"
id = "replace-with-kv-namespace-id"

# Cloudflare R2 Storage (media uploads & static assets)
[[r2_buckets]]
binding = "MEDIA_BUCKET"
bucket_name = "${safeName}-r2"

[vars]
SITE_DOMAIN = "${site.domain}"
ACTIVE_VERSION = "${site.activeVersion}"
`;
}

export function generateD1SchemaSql(): string {
  return `CREATE TABLE IF NOT EXISTS sites (
  id TEXT PRIMARY KEY,
  site_name TEXT NOT NULL,
  domain TEXT NOT NULL,
  theme_json TEXT NOT NULL,
  header_json TEXT NOT NULL,
  footer_json TEXT NOT NULL,
  active_version INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pages (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft',
  blocks_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY,
  r2_key TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  width INTEGER NOT NULL DEFAULT 0,
  height INTEGER NOT NULL DEFAULT 0,
  alt TEXT NOT NULL DEFAULT '',
  uploaded_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS deployments (
  id TEXT PRIMARY KEY,
  version INTEGER NOT NULL,
  note TEXT NOT NULL,
  page_count INTEGER NOT NULL,
  total_bytes INTEGER NOT NULL,
  snapshot_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
