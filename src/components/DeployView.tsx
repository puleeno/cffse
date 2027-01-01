import { useState } from 'react';
import { Copy, Download, RotateCcw } from 'lucide-react';
import type { SiteData } from '../types/site';
import {
  compilePageHtml,
  formatBytes,
  formatRelativeDate,
  generateWranglerToml,
} from '../utils/compiler';

interface DeployViewProps {
  site: SiteData;
  onUpdateSiteMeta: (siteName: string, domain: string) => void;
  onRollback: (version: number) => void;
  onPublish: (note: string) => void;
}

function triggerDownload(filename: string, content: string, contentType: string) {
  const blob = new Blob([content], { type: contentType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function DeployView({
  site,
  onUpdateSiteMeta,
  onRollback,
  onPublish,
}: DeployViewProps) {
  const [note, setNote] = useState('');
  const [copiedToml, setCopiedToml] = useState(false);

  const wranglerToml = generateWranglerToml(site);

  const handlePublishSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onPublish(note.trim() || `Snapshot v${site.activeVersion + 1}`);
    setNote('');
  };

  const handleCopyToml = async () => {
    try {
      await navigator.clipboard.writeText(wranglerToml);
      setCopiedToml(true);
      window.setTimeout(() => setCopiedToml(false), 1600);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-zinc-50">
      <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Deploy & export
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Compile snapshots for Cloudflare Pages, export standalone HTML, or roll back to a prior version.
          </p>
        </div>

        {/* Publish & site binding settings */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handlePublishSubmit}
            className="bg-white border border-zinc-200 rounded-lg p-5 space-y-4"
          >
            <div>
              <h2 className="text-sm font-semibold text-zinc-900">Create new snapshot</h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Marks all pages ready, compiles HTML, refreshes KV cache, and stores a rollback version.
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                Release note
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={`Update home hero and footer links`}
                className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600"
              />
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-zinc-500 tabular-nums">
                Active version: v{site.activeVersion}
              </span>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium bg-orange-700 text-white rounded-md hover:bg-orange-800 transition-colors"
              >
                Publish snapshot
              </button>
            </div>
          </form>

          <div className="bg-white border border-zinc-200 rounded-lg p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900">Project bindings</h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Updates generated <span className="font-mono">wrangler.toml</span> output.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                  Site name
                </label>
                <input
                  type="text"
                  value={site.siteName}
                  onChange={(e) => onUpdateSiteMeta(e.target.value, site.domain)}
                  className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                  Domain
                </label>
                <input
                  type="text"
                  value={site.domain}
                  onChange={(e) => onUpdateSiteMeta(site.siteName, e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-zinc-200 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  triggerDownload(
                    `${site.siteName || 'cffse'}-site.json`,
                    JSON.stringify(site, null, 2),
                    'application/json',
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-zinc-200 rounded-md text-zinc-800 hover:bg-zinc-100"
              >
                <Download className="w-3.5 h-3.5" /> Export JSON
              </button>
            </div>
          </div>
        </div>

        {/* Compiled page downloads */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-zinc-900">Compiled pages</h2>
          <div className="bg-white border border-zinc-200 rounded-lg divide-y divide-zinc-100">
            {site.pages.map((page) => {
              const html = compilePageHtml(page, site.header, site.footer, site.theme);
              const bytes = new TextEncoder().encode(html).length;
              const fileName =
                page.slug === '/'
                  ? 'index.html'
                  : `${page.slug.replace(/^\/+|\/+$/g, '').replace(/\//g, '-')}.html`;
              return (
                <div
                  key={page.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-zinc-900">{page.title}</div>
                    <div className="text-xs text-zinc-500 font-mono mt-0.5 tabular-nums">
                      {page.slug} · {formatBytes(bytes)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerDownload(fileName, html, 'text/html; charset=utf-8')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-zinc-100 text-zinc-900 rounded-md hover:bg-zinc-200 transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" /> Download {fileName}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Deployment history */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-zinc-900">Snapshots</h2>
          <div className="bg-white border border-zinc-200 rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500">
                  <th className="py-2.5 px-4 font-medium">Version</th>
                  <th className="py-2.5 px-4 font-medium">Release note</th>
                  <th className="py-2.5 px-4 font-medium text-right">Pages</th>
                  <th className="py-2.5 px-4 font-medium text-right">Size</th>
                  <th className="py-2.5 px-4 font-medium text-right">Created</th>
                  <th className="py-2.5 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {site.deployments.map((dep) => {
                  const isCurrent = dep.version === site.activeVersion;
                  return (
                    <tr key={dep.id} className="hover:bg-zinc-50">
                      <td className="py-2.5 px-4 font-mono text-xs text-zinc-900 whitespace-nowrap">
                        v{dep.version}
                        {isCurrent ? ' (active)' : ''}
                      </td>
                      <td className="py-2.5 px-4 text-zinc-800">{dep.note}</td>
                      <td className="py-2.5 px-4 text-right tabular-nums text-zinc-700">
                        {dep.pageCount}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums text-zinc-700">
                        {formatBytes(dep.totalBytes)}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums text-xs text-zinc-500 whitespace-nowrap">
                        {formatRelativeDate(dep.createdAt)}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        {isCurrent ? (
                          <span className="text-xs text-zinc-400">Current</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onRollback(dep.version)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-orange-700 hover:text-orange-800"
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> Restore
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Wrangler config */}
        <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 border-b border-zinc-200 bg-zinc-50 flex items-center justify-between">
            <span className="text-xs font-mono font-medium text-zinc-700">wrangler.toml</span>
            <button
              type="button"
              onClick={handleCopyToml}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 hover:text-zinc-900"
            >
              <Copy className="w-3.5 h-3.5" />
              {copiedToml ? 'Copied' : 'Copy config'}
            </button>
          </div>
          <pre className="p-5 text-xs font-mono text-zinc-800 overflow-x-auto leading-relaxed">
            {wranglerToml}
          </pre>
        </div>
      </div>
    </div>
  );
}
