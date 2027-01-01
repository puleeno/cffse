import { useState } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import type { SiteData } from '../types/site';
import { formatBytes, formatRelativeDate, generateD1SchemaSql } from '../utils/compiler';

interface DataViewProps {
  site: SiteData;
  onWarmKv: () => void;
  onPurgeKv: (key?: string) => void;
}

type DataTab = 'd1' | 'kv' | 'schema';

export function DataView({ site, onWarmKv, onPurgeKv }: DataViewProps) {
  const [tab, setTab] = useState<DataTab>('d1');
  const [selectedTable, setSelectedTable] = useState<'pages' | 'media' | 'deployments'>('pages');
  const [selectedKvKey, setSelectedKvKey] = useState<string | null>(site.kvCache[0]?.key ?? null);

  const selectedKv = site.kvCache.find((entry) => entry.key === selectedKvKey) ?? site.kvCache[0] ?? null;
  const totalKvBytes = site.kvCache.reduce((sum, entry) => sum + entry.sizeBytes, 0);

  return (
    <div className="flex-1 overflow-y-auto bg-zinc-50">
      <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Data & cache</h1>
            <p className="text-sm text-zinc-500 mt-1 tabular-nums">
              In-memory D1 tables ({site.pages.length} pages) · KV cache ({site.kvCache.length} keys ·{' '}
              {formatBytes(totalKvBytes)})
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-zinc-200/70 rounded-md w-fit">
            {(
              [
                { id: 'd1', label: 'D1 tables' },
                { id: 'kv', label: 'KV cache' },
                { id: 'schema', label: 'SQL schema' },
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

        {tab === 'd1' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-200 pb-2">
              {(['pages', 'media', 'deployments'] as const).map((tbl) => (
                <button
                  key={tbl}
                  type="button"
                  onClick={() => setSelectedTable(tbl)}
                  className={`px-3 py-1.5 text-xs font-mono rounded-md transition-colors ${
                    selectedTable === tbl
                      ? 'bg-zinc-900 text-white'
                      : 'text-zinc-600 hover:bg-zinc-200/70'
                  }`}
                >
                  {tbl}
                </button>
              ))}
            </div>

            <div className="bg-white border border-zinc-200 rounded-lg overflow-x-auto">
              {selectedTable === 'pages' && (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500">
                      <th className="py-2.5 px-4 font-medium">Slug</th>
                      <th className="py-2.5 px-4 font-medium">Title</th>
                      <th className="py-2.5 px-4 font-medium">Status</th>
                      <th className="py-2.5 px-4 font-medium text-right">Blocks</th>
                      <th className="py-2.5 px-4 font-medium text-right">Updated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {site.pages.map((page) => (
                      <tr key={page.id} className="hover:bg-zinc-50">
                        <td className="py-2.5 px-4 font-mono text-xs text-zinc-900">{page.slug}</td>
                        <td className="py-2.5 px-4 text-zinc-900">{page.title}</td>
                        <td className="py-2.5 px-4 text-xs text-zinc-600 capitalize">{page.status}</td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-zinc-700">
                          {page.blocks.length}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-xs text-zinc-500">
                          {formatRelativeDate(page.updatedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {selectedTable === 'media' && (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500">
                      <th className="py-2.5 px-4 font-medium">R2 key</th>
                      <th className="py-2.5 px-4 font-medium">MIME</th>
                      <th className="py-2.5 px-4 font-medium text-right">Dimensions</th>
                      <th className="py-2.5 px-4 font-medium text-right">Size</th>
                      <th className="py-2.5 px-4 font-medium text-right">Uploaded</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {site.media.map((asset) => (
                      <tr key={asset.id} className="hover:bg-zinc-50">
                        <td className="py-2.5 px-4 font-mono text-xs text-zinc-900">{asset.key}</td>
                        <td className="py-2.5 px-4 font-mono text-xs text-zinc-600">{asset.mimeType}</td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-xs text-zinc-700">
                          {asset.width}×{asset.height}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-xs text-zinc-700">
                          {formatBytes(asset.sizeBytes)}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-xs text-zinc-500">
                          {formatRelativeDate(asset.uploadedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {selectedTable === 'deployments' && (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500">
                      <th className="py-2.5 px-4 font-medium">Version</th>
                      <th className="py-2.5 px-4 font-medium">Note</th>
                      <th className="py-2.5 px-4 font-medium text-right">Pages</th>
                      <th className="py-2.5 px-4 font-medium text-right">Snapshot size</th>
                      <th className="py-2.5 px-4 font-medium text-right">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {site.deployments.map((dep) => (
                      <tr key={dep.id} className="hover:bg-zinc-50">
                        <td className="py-2.5 px-4 font-mono text-xs text-zinc-900">
                          v{dep.version}
                          {dep.version === site.activeVersion ? ' · active' : ''}
                        </td>
                        <td className="py-2.5 px-4 text-zinc-800">{dep.note}</td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-zinc-700">
                          {dep.pageCount}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-zinc-700">
                          {formatBytes(dep.totalBytes)}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-xs text-zinc-500">
                          {formatRelativeDate(dep.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {tab === 'kv' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-zinc-500">
                Worker routes read pre-rendered HTML and JSON payloads from these namespace keys.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onWarmKv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-zinc-200 rounded-md text-zinc-800 hover:bg-zinc-100"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Rebuild cache
                </button>
                <button
                  type="button"
                  onClick={() => onPurgeKv()}
                  disabled={site.kvCache.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-zinc-200 rounded-md text-red-700 hover:bg-red-50 disabled:opacity-40"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Purge all
                </button>
              </div>
            </div>

            {site.kvCache.length === 0 ? (
              <div className="bg-white border border-zinc-200 rounded-lg py-14 px-6 text-center">
                <p className="text-sm font-medium text-zinc-900">KV cache is empty</p>
                <p className="text-xs text-zinc-500 mt-1 mb-4">
                  Rebuild the cache or publish the site to compile HTML and JSON entries.
                </p>
                <button
                  type="button"
                  onClick={onWarmKv}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-orange-700 text-white rounded-md hover:bg-orange-800"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Rebuild cache
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-4 items-start">
                <div className="bg-white border border-zinc-200 rounded-lg divide-y divide-zinc-100 overflow-hidden">
                  {site.kvCache.map((entry) => {
                    const active = selectedKv?.key === entry.key;
                    return (
                      <div
                        key={entry.key}
                        className={`flex items-center justify-between gap-2 px-3 py-2.5 ${
                          active ? 'bg-orange-50' : 'hover:bg-zinc-50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedKvKey(entry.key)}
                          className="flex-1 text-left min-w-0"
                        >
                          <div className="font-mono text-xs text-zinc-900 truncate">{entry.key}</div>
                          <div className="text-[11px] text-zinc-500 tabular-nums mt-0.5">
                            {entry.contentType.split(';')[0]} · {formatBytes(entry.sizeBytes)}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => onPurgeKv(entry.key)}
                          aria-label={`Purge ${entry.key}`}
                          className="p-1.5 text-zinc-400 hover:text-red-600 rounded shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {selectedKv && (
                  <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-zinc-200 bg-zinc-50 flex items-center justify-between gap-3">
                      <span className="font-mono text-xs font-medium text-zinc-900 truncate">
                        {selectedKv.key}
                      </span>
                      <span className="text-[11px] text-zinc-500 tabular-nums shrink-0">
                        {formatBytes(selectedKv.sizeBytes)} · {formatRelativeDate(selectedKv.updatedAt)}
                      </span>
                    </div>
                    <pre className="p-4 text-xs font-mono text-zinc-800 overflow-x-auto max-h-[480px] leading-relaxed whitespace-pre-wrap break-all">
                      {selectedKv.value}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'schema' && (
          <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 border-b border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-700">
              schema.sql (Cloudflare D1)
            </div>
            <pre className="p-5 text-xs font-mono text-zinc-800 overflow-x-auto leading-relaxed">
              {generateD1SchemaSql()}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
