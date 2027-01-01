import { useState } from 'react';
import { Copy, Download, Eye, Globe } from 'lucide-react';
import type { SiteData } from '../types/site';

interface SeoViewProps {
  site: SiteData;
}

function downloadText(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function SeoView({ site }: SeoViewProps) {
  const [tab, setTab] = useState<'overview' | 'pages-preview' | 'files'>('overview');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const canonicalBase = site.domain.startsWith('http')
    ? site.domain.replace(/\/+$/, '')
    : `https://${site.domain.replace(/\/+$/, '')}`;

  const homePage = site.pages.find((p) => p.slug === '/') ?? site.pages[0];
  const seoTitle = `${site.header.siteTitle} – Cloudflare Full Site Editing Studio (D1, KV, R2)`;
  const seoDesc =
    homePage?.description ||
    'Visual full site editing studio built around Cloudflare D1, KV, Workers, Pages, R2, and CDN.';

  const pagesWithDesc = site.pages.filter((p) => p.description.trim().length > 0).length;
  const mediaWithAlt = site.media.filter((m) => m.alt.trim().length > 0).length;

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${site.pages
  .map(
    (p) => `  <url>
    <loc>${canonicalBase}${p.slug === '/' ? '/' : p.slug}</loc>
    <lastmod>${p.updatedAt.slice(0, 10)}</lastmod>
    <changefreq>${p.slug === '/' ? 'weekly' : 'monthly'}</changefreq>
    <priority>${p.slug === '/' ? '1.0' : '0.8'}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>`;

  const robotsTxt = `User-agent: *\nAllow: /\n\nSitemap: ${canonicalBase}/sitemap.xml\n`;

  const jsonLd = JSON.stringify(
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: site.siteName,
      alternateName: 'Cloudflare Full Site Editing',
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'All',
      url: `${canonicalBase}/`,
      description: seoDesc,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    },
    null,
    2,
  );

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-zinc-50">
      <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
              SEO &amp; GitHub Pages
            </h1>
            <p className="text-sm text-zinc-500 mt-1">
              Search snippet previews, structured data, sitemap exports, and live preview of the standalone <code>/docs</code> marketing site.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-zinc-200/70 rounded-md w-fit">
            {(
              [
                { id: 'overview', label: 'Previews & audit' },
                { id: 'pages-preview', label: 'GitHub Pages site' },
                { id: 'files', label: 'Sitemap & JSON-LD' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  tab === item.id ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'overview' && (
          <div className="space-y-6">
            {/* Real factual checks */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-zinc-200 rounded-lg p-4">
                <div className="text-xs text-zinc-500">Title length</div>
                <div className="text-xl font-semibold text-zinc-900 tabular-nums mt-1">
                  {seoTitle.length} chars
                </div>
                <div className="text-xs text-zinc-500 mt-1">Target: 30–60 chars</div>
              </div>
              <div className="bg-white border border-zinc-200 rounded-lg p-4">
                <div className="text-xs text-zinc-500">Meta description</div>
                <div className="text-xl font-semibold text-zinc-900 tabular-nums mt-1">
                  {seoDesc.length} chars
                </div>
                <div className="text-xs text-zinc-500 mt-1">Target: 120–160 chars</div>
              </div>
              <div className="bg-white border border-zinc-200 rounded-lg p-4">
                <div className="text-xs text-zinc-500">Pages with descriptions</div>
                <div className="text-xl font-semibold text-zinc-900 tabular-nums mt-1">
                  {pagesWithDesc} / {site.pages.length}
                </div>
                <div className="text-xs text-zinc-500 mt-1">Indexed routes in sitemap</div>
              </div>
              <div className="bg-white border border-zinc-200 rounded-lg p-4">
                <div className="text-xs text-zinc-500">Media with alt text</div>
                <div className="text-xl font-semibold text-zinc-900 tabular-nums mt-1">
                  {mediaWithAlt} / {site.media.length}
                </div>
                <div className="text-xs text-zinc-500 mt-1">Accessibility &amp; image SEO</div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Search Result Preview */}
              <div className="bg-white border border-zinc-200 rounded-lg p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-zinc-900">Search snippet preview</h2>
                  <Globe className="w-4 h-4 text-zinc-400" />
                </div>
                <div className="p-4 rounded-md bg-zinc-50 border border-zinc-200 space-y-1.5">
                  <div className="text-xs text-zinc-600 truncate">{canonicalBase}/</div>
                  <div className="text-lg font-medium text-blue-700 leading-snug">
                    {seoTitle}
                  </div>
                  <p className="text-sm text-zinc-600 leading-relaxed line-clamp-2">
                    {seoDesc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('pages-preview')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-zinc-900 text-white rounded-md hover:bg-zinc-800"
                >
                  <Eye className="w-3.5 h-3.5" /> Open GitHub Pages preview
                </button>
              </div>

              {/* OpenGraph / Social Share Card */}
              <div className="bg-white border border-zinc-200 rounded-lg p-5 space-y-4">
                <h2 className="text-sm font-semibold text-zinc-900">Social share card (OpenGraph)</h2>
                <div className="border border-zinc-200 rounded-lg overflow-hidden bg-white">
                  <img
                    src="/og-cover.jpg"
                    alt="cffse OpenGraph social share cover"
                    className="w-full aspect-16/9 object-cover bg-zinc-100"
                  />
                  <div className="p-3.5 border-t border-zinc-100">
                    <div className="text-[11px] text-zinc-500 uppercase tracking-wide">
                      {canonicalBase.replace(/^https?:\/\//, '')}
                    </div>
                    <div className="text-sm font-semibold text-zinc-900 mt-0.5 truncate">
                      {seoTitle}
                    </div>
                    <p className="text-xs text-zinc-600 mt-1 line-clamp-2">{seoDesc}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* GitHub Pages setup reminder */}
            <div className="bg-white border border-zinc-200 rounded-lg p-5 space-y-3">
              <h2 className="text-sm font-semibold text-zinc-900">
                Publish marketing &amp; docs site on GitHub Pages
              </h2>
              <ol className="list-decimal list-inside text-sm text-zinc-600 space-y-1.5">
                <li>Push the generated <code>docs/</code> folder and <code>.github/workflows/pages.yml</code> to your GitHub repository.</li>
                <li>Open <strong>Settings → Pages</strong> and select <strong>GitHub Actions</strong> as the deployment source.</li>
                <li>Submit <code>https://puleeno.github.io/cffse/sitemap.xml</code> to Google Search Console.</li>
              </ol>
            </div>
          </div>
        )}

        {tab === 'pages-preview' && (
          <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-zinc-50 border-b border-zinc-200 flex items-center justify-between gap-4">
              <span className="font-mono text-xs text-zinc-700 truncate">
                /docs/index.html
              </span>
              <span className="text-xs text-zinc-500 whitespace-nowrap">
                Static GitHub Pages output (EN / VI)
              </span>
            </div>
            <iframe
              title="GitHub Pages SEO Landing Preview"
              src="/docs/index.html"
              className="w-full h-[680px] border-0 bg-white"
            />
          </div>
        )}

        {tab === 'files' && (
          <div className="space-y-5">
            {(
              [
                { id: 'sitemap', label: 'sitemap.xml', content: sitemapXml, mime: 'application/xml' },
                { id: 'robots', label: 'robots.txt', content: robotsTxt, mime: 'text/plain' },
                { id: 'jsonld', label: 'structured-data.jsonld', content: jsonLd, mime: 'application/ld+json' },
              ] as const
            ).map((file) => (
              <div key={file.id} className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 border-b border-zinc-200 bg-zinc-50 flex items-center justify-between gap-3">
                  <span className="font-mono text-xs font-medium text-zinc-700">{file.label}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopy(file.id, file.content)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 hover:text-zinc-900"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {copiedKey === file.id ? 'Copied' : 'Copy'}
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadText(file.label, file.content, file.mime)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-white border border-zinc-200 rounded text-zinc-800 hover:bg-zinc-100"
                    >
                      <Download className="w-3.5 h-3.5" /> Download
                    </button>
                  </div>
                </div>
                <pre className="p-4 text-xs font-mono text-zinc-800 overflow-x-auto leading-relaxed">
                  {file.content}
                </pre>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
