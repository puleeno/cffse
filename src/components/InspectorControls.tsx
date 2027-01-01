import { useState } from 'react';
import { ChevronDown, Link2, RotateCcw, Unlink } from 'lucide-react';
import type {
  BoxSpacing,
  FontWeightToken,
  TextTransformToken,
  TypographyStyle,
} from '../types/site';

export const DEFAULT_BOX_SPACING: BoxSpacing = {
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  linked: false,
};

export const DEFAULT_TYPOGRAPHY: TypographyStyle = {
  fontFamily: 'inherit',
  fontSize: 0,
  fontWeight: '400',
  lineHeight: 0,
  letterSpacing: 0,
  textTransform: 'none',
};

const miniInputCls =
  'w-full px-2 py-1.5 text-xs bg-white border border-zinc-200 rounded text-zinc-900 tabular-nums focus:outline-none focus:border-orange-600 focus:ring-1 focus:ring-orange-600/20';

export function AccordionSection({
  title,
  defaultOpen = true,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-zinc-200 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between py-3 text-left text-xs font-semibold text-zinc-900 hover:text-orange-700 transition-colors"
      >
        <span>{title}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>
      {open && <div className="pb-4 space-y-3.5">{children}</div>}
    </div>
  );
}

export function SpacingBoxControl({
  value,
  onChange,
  allowNegative = false,
}: {
  value: BoxSpacing;
  onChange: (next: BoxSpacing) => void;
  allowNegative?: boolean;
}) {
  const sides: { key: 'top' | 'right' | 'bottom' | 'left'; label: string }[] = [
    { key: 'top', label: 'Top' },
    { key: 'right', label: 'Right' },
    { key: 'bottom', label: 'Bottom' },
    { key: 'left', label: 'Left' },
  ];

  const handleSide = (key: 'top' | 'right' | 'bottom' | 'left', raw: string) => {
    const parsed = Number(raw);
    const num = Number.isNaN(parsed) ? 0 : allowNegative ? parsed : Math.max(0, parsed);
    if (value.linked) {
      onChange({ top: num, right: num, bottom: num, left: num, linked: true });
    } else {
      onChange({ ...value, [key]: num });
    }
  };

  return (
    <div className="grid grid-cols-[repeat(4,minmax(0,1fr))_auto] gap-1 items-end">
      {sides.map((side) => (
        <label key={side.key} className="block text-center">
          <input
            type="number"
            value={value[side.key]}
            onChange={(e) => handleSide(side.key, e.target.value)}
            className={`${miniInputCls} text-center px-1`}
          />
          <span className="block text-[10px] text-zinc-400 mt-0.5">{side.label}</span>
        </label>
      ))}
      <button
        type="button"
        onClick={() => {
          if (value.linked) {
            onChange({ ...value, linked: false });
          } else {
            const seed = value.top;
            onChange({ top: seed, right: seed, bottom: seed, left: seed, linked: true });
          }
        }}
        title={value.linked ? 'All sides linked' : 'Link all 4 sides'}
        aria-label={value.linked ? 'Unlink all sides' : 'Link all sides'}
        className={`mb-4 p-1.5 rounded border transition-colors ${
          value.linked
            ? 'bg-orange-50 border-orange-200 text-orange-700'
            : 'bg-white border-zinc-200 text-zinc-400 hover:text-zinc-700'
        }`}
      >
        {value.linked ? <Link2 className="w-3.5 h-3.5" /> : <Unlink className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
}

export function ColorPickerRow({
  label,
  value,
  placeholder = '#18181b',
  onChange,
}: {
  label: string;
  value?: string;
  placeholder?: string;
  onChange: (next: string) => void;
}) {
  const safeSwatch = value && /^#[0-9a-fA-F]{3,8}$/.test(value) ? value : placeholder;

  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-zinc-600 truncate">{label}</span>
      <div className="flex items-center gap-1.5 shrink-0">
        <input
          type="color"
          value={safeSwatch}
          onChange={(e) => onChange(e.target.value)}
          className="w-7 h-7 rounded border border-zinc-200 cursor-pointer bg-white p-0.5"
        />
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Auto"
          className="w-20 px-2 py-1 text-xs font-mono bg-white border border-zinc-200 rounded text-zinc-900 focus:outline-none focus:border-orange-600"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            title="Reset to theme default"
            aria-label={`Reset ${label}`}
            className="p-1 text-zinc-400 hover:text-zinc-800 rounded"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
}

export function TypographyControl({
  value,
  onChange,
}: {
  value: TypographyStyle;
  onChange: (next: TypographyStyle) => void;
}) {
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="block text-[10px] text-zinc-500 mb-1">Family</span>
          <select
            value={value.fontFamily}
            onChange={(e) =>
              onChange({
                ...value,
                fontFamily: e.target.value as TypographyStyle['fontFamily'],
              })
            }
            className={miniInputCls}
          >
            <option value="inherit">Theme default</option>
            <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
            <option value="Public Sans">Public Sans</option>
            <option value="IBM Plex Mono">IBM Plex Mono</option>
          </select>
        </label>

        <label className="block">
          <span className="block text-[10px] text-zinc-500 mb-1">Weight</span>
          <select
            value={value.fontWeight}
            onChange={(e) =>
              onChange({ ...value, fontWeight: e.target.value as FontWeightToken })
            }
            className={miniInputCls}
          >
            <option value="400">Regular (400)</option>
            <option value="500">Medium (500)</option>
            <option value="600">SemiBold (600)</option>
            <option value="700">Bold (700)</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <label className="block">
          <span className="block text-[10px] text-zinc-500 mb-1">Size (px)</span>
          <input
            type="number"
            min={0}
            max={120}
            value={value.fontSize}
            placeholder="Auto"
            onChange={(e) =>
              onChange({ ...value, fontSize: Math.max(0, Number(e.target.value) || 0) })
            }
            className={miniInputCls}
          />
        </label>

        <label className="block">
          <span className="block text-[10px] text-zinc-500 mb-1">Line height</span>
          <input
            type="number"
            min={0}
            max={3}
            step={0.05}
            value={value.lineHeight}
            onChange={(e) =>
              onChange({ ...value, lineHeight: Math.max(0, Number(e.target.value) || 0) })
            }
            className={miniInputCls}
          />
        </label>

        <label className="block">
          <span className="block text-[10px] text-zinc-500 mb-1">Tracking</span>
          <input
            type="number"
            min={-4}
            max={12}
            step={0.25}
            value={value.letterSpacing}
            onChange={(e) =>
              onChange({ ...value, letterSpacing: Number(e.target.value) || 0 })
            }
            className={miniInputCls}
          />
        </label>
      </div>

      <div>
        <span className="block text-[10px] text-zinc-500 mb-1">Transform</span>
        <div className="grid grid-cols-4 gap-1 p-0.5 bg-zinc-100 rounded">
          {(
            [
              { id: 'none', label: 'Default' },
              { id: 'uppercase', label: 'AA' },
              { id: 'lowercase', label: 'aa' },
              { id: 'capitalize', label: 'Aa' },
            ] as { id: TextTransformToken; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange({ ...value, textTransform: item.id })}
              className={`py-1 text-[11px] font-medium rounded transition-colors ${
                value.textTransform === item.id
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
