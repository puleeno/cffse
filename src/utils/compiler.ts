import type {
  SiteBlock,
  SiteData,
  SitePage,
  SiteSnapshot,
  SiteTheme,
  HeaderPart,
  FooterPart,
  KvEntry,
  HeroProps,
  EditorialSplitProps,
  FeatureGridProps,
  RichTextProps,
  ImageBannerProps,
  QuoteProps,
  CtaProps,
  SpacerProps,
} from '../types/site';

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

function radiusValue(radius: SiteTheme['borderRadius']): string {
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

function containerMaxWidth(width: SiteTheme['containerWidth']): string {
  switch (width) {
    case 'narrow':
      return '920px';
    case 'standard':
      return '1120px';
    case 'wide':
      return '1280px';
  }
}

function paddingStyle(padding: SiteBlock['styles']['paddingY']): string {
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

function renderBlockHtml(block: SiteBlock, theme: SiteTheme): string {
  const bg =
    block.styles.background === 'dark'
      ? '#18181b'
      : block.styles.background === 'subtle'
        ? theme.surfaceColor
        : theme.backgroundColor;
  const fg = block.styles.background === 'dark' ? '#f4f4f5' : theme.textColor;
  const muted = block.styles.background === 'dark' ? '#a1a1aa' : theme.mutedColor;
  const align = block.styles.align;
  const pad = paddingStyle(block.styles.paddingY);
  const rad = radiusValue(theme.borderRadius);
  const maxW = containerMaxWidth(theme.containerWidth);

  const wrap = (inner: string) =>
    `<section style="background:${bg};color:${fg};padding:${pad};text-align:${align};"><div style="max-width:${maxW};margin:0 auto;padding:0 24px;">${inner}</div></section>`;

  switch (block.type) {
    case 'hero': {
      const p = block.props as HeroProps;
      const buttons = `<div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:${align === 'center' ? 'center' : 'flex-start'};margin-top:24px;">
        <a href="${safeUrl(p.primaryHref)}" style="display:inline-block;padding:12px 20px;background:${theme.accentColor};color:#ffffff;text-decoration:none;border-radius:${rad};font-weight:600;font-size:14px;">${escapeHtml(p.primaryLabel)}</a>
        ${p.secondaryLabel ? `<a href="${safeUrl(p.secondaryHref)}" style="display:inline-block;padding:12px 20px;border:1px solid #d4d4d8;color:${fg};text-decoration:none;border-radius:${rad};font-weight:500;font-size:14px;">${escapeHtml(p.secondaryLabel)}</a>` : ''}
      </div>`;
      const media = p.imageUrl
        ? `<div style="margin-top:36px;"><img src="${safeUrl(p.imageUrl)}" alt="${escapeHtml(p.imageAlt)}" style="width:100%;max-height:480px;object-fit:cover;border-radius:${rad};display:block;" /></div>`
        : '';
      return wrap(`
        ${p.kicker ? `<p style="font-size:13px;color:${muted};margin:0 0 12px;">${escapeHtml(p.kicker)}</p>` : ''}
        <h1 style="font-family:'${escapeHtml(theme.headingFont)}',sans-serif;font-size:clamp(32px,4.5vw,52px);line-height:1.1;letter-spacing:-0.025em;margin:0 0 16px;">${escapeHtml(p.heading)}</h1>
        <p style="font-size:17px;line-height:1.6;color:${muted};max-width:680px;${align === 'center' ? 'margin:0 auto;' : 'margin:0;'}">${escapeHtml(p.body)}</p>
        ${buttons}
        ${media}
      `);
    }
    case 'editorial_split': {
      const p = block.props as EditorialSplitProps;
      const img = `<img src="${safeUrl(p.imageUrl)}" alt="${escapeHtml(p.imageAlt)}" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:${rad};display:block;" />`;
      const text = `<div style="text-align:left;display:flex;flex-direction:column;justify-content:center;">
        <h2 style="font-family:'${escapeHtml(theme.headingFont)}',sans-serif;font-size:30px;line-height:1.2;margin:0 0 14px;">${escapeHtml(p.heading)}</h2>
        <p style="font-size:16px;line-height:1.65;color:${muted};margin:0 0 20px;">${escapeHtml(p.body)}</p>
        ${p.linkLabel ? `<a href="${safeUrl(p.linkHref)}" style="color:${theme.accentColor};text-decoration:none;font-weight:600;font-size:14px;">${escapeHtml(p.linkLabel)} &rarr;</a>` : ''}
      </div>`;
      return wrap(
        `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:40px;align-items:center;">${p.imagePosition === 'left' ? img + text : text + img}</div>`,
      );
    }
    case 'feature_grid': {
      const p = block.props as FeatureGridProps;
      const cards = p.items
        .map(
          (item) => `<div style="text-align:left;padding-top:16px;border-top:1px solid ${block.styles.background === 'dark' ? '#3f3f46' : '#e4e4e7'};">
            <h3 style="font-family:'${escapeHtml(theme.headingFont)}',sans-serif;font-size:17px;margin:0 0 8px;">${escapeHtml(item.title)}</h3>
            <p style="font-size:14px;line-height:1.6;color:${muted};margin:0;">${escapeHtml(item.description)}</p>
          </div>`,
        )
        .join('');
      return wrap(`
        <h2 style="font-family:'${escapeHtml(theme.headingFont)}',sans-serif;font-size:28px;margin:0 0 8px;">${escapeHtml(p.heading)}</h2>
        ${p.subtitle ? `<p style="font-size:15px;color:${muted};margin:0 0 32px;max-width:620px;${align === 'center' ? 'margin-left:auto;margin-right:auto;' : ''}">${escapeHtml(p.subtitle)}</p>` : ''}
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(${p.columns === 3 ? '220px' : '300px'},1fr));gap:28px;">${cards}</div>
      `);
    }
    case 'rich_text': {
      const p = block.props as RichTextProps;
      const paragraphs = p.body
        .split('\n\n')
        .filter(Boolean)
        .map((para) => `<p style="font-size:16px;line-height:1.7;color:${muted};margin:0 0 16px;">${escapeHtml(para)}</p>`)
        .join('');
      return wrap(
        `<div style="max-width:720px;${align === 'center' ? 'margin:0 auto;' : ''}">
          ${p.heading ? `<h2 style="font-family:'${escapeHtml(theme.headingFont)}',sans-serif;font-size:28px;margin:0 0 16px;">${escapeHtml(p.heading)}</h2>` : ''}
          ${paragraphs}
        </div>`,
      );
    }
    case 'image_banner': {
      const p = block.props as ImageBannerProps;
      return wrap(`<figure style="margin:0;">
        <img src="${safeUrl(p.imageUrl)}" alt="${escapeHtml(p.imageAlt)}" style="width:100%;aspect-ratio:${p.aspect === 'wide' ? '16/9' : '4/3'};object-fit:cover;border-radius:${rad};display:block;" />
        ${p.caption ? `<figcaption style="font-size:13px;color:${muted};margin-top:10px;">${escapeHtml(p.caption)}</figcaption>` : ''}
      </figure>`);
    }
    case 'quote': {
      const p = block.props as QuoteProps;
      return wrap(`<blockquote style="margin:0;max-width:740px;${align === 'center' ? 'margin:0 auto;' : ''}">
        <p style="font-family:'${escapeHtml(theme.headingFont)}',sans-serif;font-size:24px;line-height:1.45;margin:0 0 16px;">&ldquo;${escapeHtml(p.text)}&rdquo;</p>
        <footer style="font-size:14px;color:${muted};">${escapeHtml(p.attribution)}${p.role ? ` &middot; ${escapeHtml(p.role)}` : ''}</footer>
      </blockquote>`);
    }
    case 'cta': {
      const p = block.props as CtaProps;
      return wrap(`<div style="max-width:680px;${align === 'center' ? 'margin:0 auto;' : ''}">
        <h2 style="font-family:'${escapeHtml(theme.headingFont)}',sans-serif;font-size:30px;margin:0 0 12px;">${escapeHtml(p.heading)}</h2>
        <p style="font-size:16px;line-height:1.6;color:${muted};margin:0 0 24px;">${escapeHtml(p.body)}</p>
        <a href="${safeUrl(p.buttonHref)}" style="display:inline-block;padding:12px 22px;background:${theme.accentColor};color:#ffffff;text-decoration:none;border-radius:${rad};font-weight:600;font-size:14px;">${escapeHtml(p.buttonLabel)}</a>
      </div>`);
    }
    case 'spacer': {
      const p = block.props as SpacerProps;
      return `<div style="height:${Math.max(8, Math.min(240, p.height))}px;background:${bg};"></div>`;
    }
  }
}

export function compilePageHtml(
  page: SitePage,
  header: HeaderPart,
  footer: FooterPart,
  theme: SiteTheme,
): string {
  const maxW = containerMaxWidth(theme.containerWidth);
  const rad = radiusValue(theme.borderRadius);

  const navHtml = header.navItems
    .map(
      (item) =>
        `<a href="${safeUrl(item.slug)}" style="color:#52525b;text-decoration:none;font-size:14px;font-weight:500;">${escapeHtml(item.label)}</a>`,
    )
    .join('');

  const footerLinks = footer.links
    .map(
      (item) =>
        `<a href="${safeUrl(item.slug)}" style="color:#52525b;text-decoration:none;font-size:13px;">${escapeHtml(item.label)}</a>`,
    )
    .join('');

  const bodyHtml = page.blocks.map((block) => renderBlockHtml(block, theme)).join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(page.title)} — ${escapeHtml(header.siteTitle)}</title>
  <meta name="description" content="${escapeHtml(page.description)}" />
  <style>
    body { margin: 0; font-family: '${escapeHtml(theme.bodyFont)}', system-ui, sans-serif; background: ${theme.backgroundColor}; color: ${theme.textColor}; }
    * { box-sizing: border-box; }
  </style>
</head>
<body>
  <header style="border-bottom:1px solid #e4e4e7;background:${theme.backgroundColor};${header.sticky ? 'position:sticky;top:0;z-index:10;' : ''}">
    <div style="max-width:${maxW};margin:0 auto;padding:16px 24px;display:flex;align-items:center;justify-content:space-between;gap:24px;">
      <a href="/" style="font-family:'${escapeHtml(theme.headingFont)}',sans-serif;font-weight:700;font-size:18px;color:${theme.textColor};text-decoration:none;">${escapeHtml(header.siteTitle)}</a>
      <nav style="display:flex;gap:24px;align-items:center;">${navHtml}</nav>
      ${header.ctaLabel ? `<a href="${safeUrl(header.ctaSlug)}" style="padding:9px 16px;background:${theme.accentColor};color:#ffffff;text-decoration:none;border-radius:${rad};font-size:13px;font-weight:600;">${escapeHtml(header.ctaLabel)}</a>` : ''}
    </div>
  </header>
  <main>
    ${bodyHtml}
  </main>
  <footer style="border-top:1px solid #e4e4e7;background:${theme.surfaceColor};padding:36px 24px;">
    <div style="max-width:${maxW};margin:0 auto;display:flex;flex-wrap:wrap;gap:24px;align-items:center;justify-content:space-between;">
      <div>
        <div style="font-weight:600;font-size:14px;margin-bottom:4px;">${escapeHtml(header.siteTitle)}</div>
        <div style="font-size:13px;color:${theme.mutedColor};">${escapeHtml(footer.brandNote)}</div>
      </div>
      <div style="display:flex;gap:20px;">${footerLinks}</div>
      <div style="font-size:12px;color:${theme.mutedColor};">${escapeHtml(footer.copyright)}</div>
    </div>
  </footer>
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
  const safeName = site.siteName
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
