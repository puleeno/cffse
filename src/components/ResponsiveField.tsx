import { Link2, Monitor, Smartphone, Tablet, Tv, Unlink } from 'lucide-react';
import type { Breakpoint, ResponsiveValue } from '../types/site';
import {
  BREAKPOINT_LABELS,
  BREAKPOINTS,
  isResponsiveLinked,
} from '../utils/responsive';

interface ResponsiveFieldProps<T> {
  label: string;
  value: ResponsiveValue<T>;
  activeBreakpoint: Breakpoint;
  onChangeBreakpoint: (bp: Breakpoint) => void;
  onToggleLink: () => void;
  children: React.ReactNode;
}

const BP_ICONS: Record<Breakpoint, React.ComponentType<{ className?: string }>> = {
  mobile: Smartphone,
  tablet: Tablet,
  desktop: Monitor,
  ultrawide: Tv,
};

export function ResponsiveField<T>({
  label,
  value,
  activeBreakpoint,
  onChangeBreakpoint,
  onToggleLink,
  children,
}: ResponsiveFieldProps<T>) {
  const linked = isResponsiveLinked(value);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-zinc-600 truncate">
          {label}
          {!linked && (
            <span className="ml-1.5 text-[11px] font-normal text-orange-700">
              {BREAKPOINT_LABELS[activeBreakpoint]}
            </span>
          )}
        </span>

        <button
          type="button"
          onClick={onToggleLink}
          title={
            linked
              ? 'Linked across all 4 breakpoints — click to customize per breakpoint'
              : `Custom per breakpoint — click to sync all to ${BREAKPOINT_LABELS[activeBreakpoint]}`
          }
          aria-label={linked ? `Unlink ${label} breakpoints` : `Link ${label} breakpoints`}
          className={`p-1 rounded transition-colors shrink-0 ${
            linked
              ? 'text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100'
              : 'text-orange-700 bg-orange-50 hover:bg-orange-100'
          }`}
        >
          {linked ? <Link2 className="w-3.5 h-3.5" /> : <Unlink className="w-3.5 h-3.5" />}
        </button>
      </div>

      {!linked && (
        <div
          className="grid grid-cols-4 border-b border-zinc-200 mb-1"
          role="tablist"
          aria-label={`${label} breakpoints`}
        >
          {BREAKPOINTS.map((bp) => {
            const Icon = BP_ICONS[bp];
            const active = bp === activeBreakpoint;
            return (
              <button
                key={bp}
                type="button"
                role="tab"
                aria-selected={active}
                title={BREAKPOINT_LABELS[bp]}
                onClick={() => onChangeBreakpoint(bp)}
                className={`flex items-center justify-center py-1.5 border-b-2 transition-colors ${
                  active
                    ? 'border-orange-700 text-orange-700'
                    : 'border-transparent text-zinc-400 hover:text-zinc-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            );
          })}
        </div>
      )}

      {children}
    </div>
  );
}
