import { useRef, useState } from 'react';
import { Copy, Search, Trash2, Upload } from 'lucide-react';
import type { MediaAsset } from '../types/site';
import { formatBytes, formatRelativeDate } from '../utils/compiler';
import { nextId } from '../data/defaultSite';

interface MediaViewProps {
  media: MediaAsset[];
  onAddMedia: (asset: MediaAsset) => void;
  onUpdateMediaAlt: (id: string, alt: string) => void;
  onDeleteMedia: (id: string) => void;
}

export function MediaView({
  media,
  onAddMedia,
  onUpdateMediaAlt,
  onDeleteMedia,
}: MediaViewProps) {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(media[0]?.id ?? null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = media.filter(
    (item) =>
      item.name.toLowerCase().includes(query.toLowerCase()) ||
      item.key.toLowerCase().includes(query.toLowerCase()) ||
      item.alt.toLowerCase().includes(query.toLowerCase()),
  );

  const selected = media.find((m) => m.id === selectedId) ?? filtered[0] ?? null;

  const totalBytes = media.reduce((sum, m) => sum + m.sizeBytes, 0);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);

    if (!file.type.startsWith('image/')) {
      setUploadError('Select an image file (JPEG, PNG, WebP, or GIF).');
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      setUploadError('Keep images under 4 MB for browser storage.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const img = new Image();
      img.onload = () => {
        const cleanName = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
        const asset: MediaAsset = {
          id: nextId('media'),
          key: `assets/${cleanName}`,
          name: file.name,
          url: dataUrl,
          mimeType: file.type,
          sizeBytes: file.size,
          width: img.naturalWidth,
          height: img.naturalHeight,
          alt: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '),
          uploadedAt: new Date().toISOString(),
        };
        onAddMedia(asset);
        setSelectedId(asset.id);
      };
      img.onerror = () => {
        setUploadError('Could not read the selected image.');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCopyKey = async (asset: MediaAsset) => {
    try {
      await navigator.clipboard.writeText(asset.key);
      setCopiedId(asset.id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-zinc-50">
      <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Media library</h1>
            <p className="text-sm text-zinc-500 mt-1 tabular-nums">
              R2 bucket assets · {media.length} objects · {formatBytes(totalBytes)}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search assets"
                className="pl-9 pr-3 py-2 text-sm bg-white border border-zinc-200 rounded-md text-zinc-900 focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 w-52"
              />
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="sr-only"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-orange-700 text-white rounded-md hover:bg-orange-800 transition-colors whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              Upload image
            </button>
          </div>
        </div>

        {uploadError && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-4 py-2.5">
            {uploadError}
          </p>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
          {filtered.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-lg py-16 px-6 text-center">
              <p className="text-sm font-medium text-zinc-900">No matching assets</p>
              <p className="text-xs text-zinc-500 mt-1 mb-4">
                Upload an image to store it in the local R2 library and reuse it across blocks.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  fileInputRef.current?.click();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-zinc-900 text-white rounded-md hover:bg-zinc-800"
              >
                <Upload className="w-3.5 h-3.5" /> Upload first image
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {filtered.map((asset) => {
                const isSelected = selected?.id === asset.id;
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => setSelectedId(asset.id)}
                    className={`text-left bg-white border rounded-lg overflow-hidden transition-colors ${
                      isSelected
                        ? 'border-orange-600 ring-2 ring-orange-600/15'
                        : 'border-zinc-200 hover:border-zinc-300'
                    }`}
                  >
                    <div className="aspect-4/3 bg-zinc-100 overflow-hidden">
                      <img
                        src={asset.url}
                        alt={asset.alt}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-3">
                      <div className="text-xs font-medium text-zinc-900 truncate">{asset.name}</div>
                      <div className="text-[11px] text-zinc-500 tabular-nums mt-0.5">
                        {asset.width}×{asset.height} · {formatBytes(asset.sizeBytes)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {selected && (
            <aside className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
              <div className="aspect-4/3 bg-zinc-100">
                <img
                  src={selected.url}
                  alt={selected.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-zinc-900 break-all">{selected.name}</h2>
                  <p className="text-xs text-zinc-500 font-mono mt-0.5 break-all">{selected.key}</p>
                </div>

                <dl className="grid grid-cols-2 gap-y-2 text-xs border-t border-b border-zinc-100 py-3">
                  <dt className="text-zinc-500">Type</dt>
                  <dd className="text-zinc-900 text-right font-mono">{selected.mimeType}</dd>
                  <dt className="text-zinc-500">Size</dt>
                  <dd className="text-zinc-900 text-right tabular-nums">
                    {formatBytes(selected.sizeBytes)}
                  </dd>
                  <dt className="text-zinc-500">Dimensions</dt>
                  <dd className="text-zinc-900 text-right tabular-nums">
                    {selected.width}×{selected.height}
                  </dd>
                  <dt className="text-zinc-500">Uploaded</dt>
                  <dd className="text-zinc-900 text-right tabular-nums">
                    {formatRelativeDate(selected.uploadedAt)}
                  </dd>
                </dl>

                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1.5">Alt text</label>
                  <textarea
                    rows={2}
                    value={selected.alt}
                    onChange={(e) => onUpdateMediaAlt(selected.id, e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-zinc-200 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyKey(selected)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-zinc-100 text-zinc-900 rounded-md hover:bg-zinc-200 transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copiedId === selected.id ? 'Copied key' : 'Copy R2 key'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteMedia(selected.id)}
                    aria-label="Delete asset"
                    className="p-2 text-zinc-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors border border-zinc-200"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
