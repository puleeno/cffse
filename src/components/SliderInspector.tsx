import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  SLIDER_PRESETS,
  applySliderPreset,
  createBlankSlide,
} from '../data/sliderPresets';
import type {
  BlockAlign,
  BoxShadowToken,
  Breakpoint,
  MediaAsset,
  SlideAnimation,
  SliderArrowPosition,
  SliderArrowStyle,
  SliderAspectRatio,
  SliderDotsPosition,
  SliderDotsStyle,
  SliderEasing,
  SliderItem,
  SliderProps,
  SliderTransition,
  VerticalAlignToken,
} from '../types/site';
import {
  resolveResponsive,
  toggleResponsiveLink,
  updateResponsive,
} from '../utils/responsive';
import { AccordionSection, ColorPickerRow } from './InspectorControls';
import { ResponsiveField } from './ResponsiveField';
import { RichEditor } from './RichEditor';

interface SliderInspectorProps {
  props: SliderProps;
  media: MediaAsset[];
  viewport: Breakpoint;
  onViewportChange: (bp: Breakpoint) => void;
  onChange: (next: SliderProps) => void;
}

const inputCls =
  'w-full px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-md text-zinc-900 focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 transition-colors';
const labelCls = 'block text-[11px] font-medium text-zinc-600 mb-1';

function ToggleRow({
  label,
  checked,
  hint,
  onChange,
}: {
  label: string;
  checked: boolean;
  hint?: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-start justify-between gap-3 cursor-pointer py-0.5">
      <div>
        <span className="block text-xs text-zinc-800">{label}</span>
        {hint && <span className="block text-[10px] text-zinc-400 leading-tight mt-0.5">{hint}</span>}
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 accent-orange-700 shrink-0"
      />
    </label>
  );
}

export function SliderInspector({
  props,
  media,
  viewport,
  onViewportChange,
  onChange,
}: SliderInspectorProps) {
  const [selectedSlideId, setSelectedSlideId] = useState<string>(props.slides[0]?.id ?? '');

  const activeSlide =
    props.slides.find((s) => s.id === selectedSlideId) ?? props.slides[0] ?? null;

  const patch = (partial: Partial<SliderProps>) => onChange({ ...props, ...partial });

  const updateSlide = (id: string, updater: (slide: SliderItem) => SliderItem) => {
    patch({
      slides: props.slides.map((s) => (s.id === id ? updater(s) : s)),
    });
  };

  const addSlide = () => {
    const next = createBlankSlide(props.slides.length + 1);
    patch({ slides: [...props.slides, next] });
    setSelectedSlideId(next.id);
  };

  const duplicateSlide = (slide: SliderItem) => {
    const clone: SliderItem = {
      ...structuredClone(slide),
      id: `slide-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`,
    };
    const idx = props.slides.findIndex((s) => s.id === slide.id);
    const list = [...props.slides];
    list.splice(idx + 1, 0, clone);
    patch({ slides: list });
    setSelectedSlideId(clone.id);
  };

  const moveSlide = (id: string, dir: -1 | 1) => {
    const idx = props.slides.findIndex((s) => s.id === id);
    const target = idx + dir;
    if (idx === -1 || target < 0 || target >= props.slides.length) return;
    const list = [...props.slides];
    const [moved] = list.splice(idx, 1);
    list.splice(target, 0, moved);
    patch({ slides: list });
  };

  const deleteSlide = (id: string) => {
    if (props.slides.length <= 1) return;
    const nextList = props.slides.filter((s) => s.id !== id);
    patch({ slides: nextList });
    if (selectedSlideId === id) {
      setSelectedSlideId(nextList[0]?.id ?? '');
    }
  };

  const spvVal = resolveResponsive(props.slidesPerView, viewport);
  const peekVal = resolveResponsive(props.peekPx, viewport);
  const gapVal = resolveResponsive(props.gapPx, viewport);
  const heightVal = resolveResponsive(props.heightPx, viewport);
  const radiusVal = resolveResponsive(props.slideRadius, viewport);
  const padVal = resolveResponsive(props.contentPadding, viewport);

  return (
    <div className="-mt-1">
      {/* 1. Layout Presets */}
      <AccordionSection title="Layout presets" defaultOpen>
        <div className="grid grid-cols-2 gap-1.5">
          {SLIDER_PRESETS.map((preset) => {
            const active = props.preset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange(applySliderPreset(props, preset.id))}
                className={`text-left p-2 rounded-md border transition-colors cursor-pointer ${
                  active
                    ? 'border-orange-600 bg-orange-50/70'
                    : 'border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50'
                }`}
              >
                <div className={`text-[11px] font-semibold ${active ? 'text-orange-900' : 'text-zinc-900'}`}>
                  {preset.label}
                </div>
                <div className="text-[10px] text-zinc-500 leading-tight mt-0.5 line-clamp-2">
                  {preset.description}
                </div>
              </button>
            );
          })}
        </div>
      </AccordionSection>

      {/* 2. Slides Manager */}
      <AccordionSection title={`Slides (${props.slides.length})`} defaultOpen>
        <div className="space-y-1.5">
          {props.slides.map((slide, idx) => {
            const selected = activeSlide?.id === slide.id;
            return (
              <div
                key={slide.id}
                className={`flex items-center gap-1.5 px-2 py-1.5 rounded-md border transition-colors ${
                  selected
                    ? 'border-orange-500 bg-orange-50/60'
                    : 'border-zinc-200 bg-white hover:bg-zinc-50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedSlideId(slide.id)}
                  className="flex-1 flex items-center gap-2 text-left min-w-0 cursor-pointer"
                >
                  <div className="w-8 h-6 rounded overflow-hidden bg-zinc-200 shrink-0">
                    {slide.imageUrl && (
                      <img
                        src={slide.imageUrl}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-zinc-900 truncate">
                      {idx + 1}. {slide.heading || 'Untitled slide'}
                    </div>
                  </div>
                </button>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveSlide(slide.id, -1)}
                    disabled={idx === 0}
                    aria-label="Move slide up"
                    className="p-1 text-zinc-400 hover:text-zinc-800 disabled:opacity-30"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSlide(slide.id, 1)}
                    disabled={idx === props.slides.length - 1}
                    aria-label="Move slide down"
                    className="p-1 text-zinc-400 hover:text-zinc-800 disabled:opacity-30"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateSlide(slide)}
                    aria-label="Duplicate slide"
                    className="p-1 text-zinc-400 hover:text-zinc-800"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  {props.slides.length > 1 && (
                    <button
                      type="button"
                      onClick={() => deleteSlide(slide.id)}
                      aria-label="Delete slide"
                      className="p-1 text-zinc-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={addSlide}
            className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-orange-700 bg-orange-50 border border-orange-200 rounded-md hover:bg-orange-100 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add slide
          </button>
        </div>

        {/* Active slide editor */}
        {activeSlide && (
          <div className="mt-3 pt-3 border-t border-zinc-200 space-y-3">
            <div className="text-[11px] font-semibold text-zinc-700">
              Editing slide #{props.slides.findIndex((s) => s.id === activeSlide.id) + 1}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className={labelCls}>Badge</span>
                <input
                  type="text"
                  value={activeSlide.badge || ''}
                  onChange={(e) =>
                    updateSlide(activeSlide.id, (s) => ({ ...s, badge: e.target.value }))
                  }
                  placeholder="Optional"
                  className={inputCls}
                />
              </label>
              <label className="block">
                <span className={labelCls}>Kicker</span>
                <input
                  type="text"
                  value={activeSlide.kicker}
                  onChange={(e) =>
                    updateSlide(activeSlide.id, (s) => ({ ...s, kicker: e.target.value }))
                  }
                  className={inputCls}
                />
              </label>
            </div>

            <label className="block">
              <span className={labelCls}>Heading</span>
              <input
                type="text"
                value={activeSlide.heading}
                onChange={(e) =>
                  updateSlide(activeSlide.id, (s) => ({ ...s, heading: e.target.value }))
                }
                className={inputCls}
              />
            </label>

            <div>
              <span className={labelCls}>Body (WYSIWYG / Markdown / HTML)</span>
              <RichEditor
                value={activeSlide.body}
                onChange={(val) =>
                  updateSlide(activeSlide.id, (s) => ({ ...s, body: val }))
                }
                compact
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className={labelCls}>Primary button</span>
                <input
                  type="text"
                  value={activeSlide.primaryLabel}
                  onChange={(e) =>
                    updateSlide(activeSlide.id, (s) => ({ ...s, primaryLabel: e.target.value }))
                  }
                  className={inputCls}
                />
              </label>
              <label className="block">
                <span className={labelCls}>Link</span>
                <input
                  type="text"
                  value={activeSlide.primaryHref}
                  onChange={(e) =>
                    updateSlide(activeSlide.id, (s) => ({ ...s, primaryHref: e.target.value }))
                  }
                  className={`${inputCls} font-mono`}
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className={labelCls}>Secondary button</span>
                <input
                  type="text"
                  value={activeSlide.secondaryLabel}
                  onChange={(e) =>
                    updateSlide(activeSlide.id, (s) => ({ ...s, secondaryLabel: e.target.value }))
                  }
                  className={inputCls}
                />
              </label>
              <label className="block">
                <span className={labelCls}>Link</span>
                <input
                  type="text"
                  value={activeSlide.secondaryHref}
                  onChange={(e) =>
                    updateSlide(activeSlide.id, (s) => ({ ...s, secondaryHref: e.target.value }))
                  }
                  className={`${inputCls} font-mono`}
                />
              </label>
            </div>

            <div className="space-y-2">
              <span className={labelCls}>Background image (R2 or URL)</span>
              <input
                type="text"
                value={activeSlide.imageUrl}
                onChange={(e) =>
                  updateSlide(activeSlide.id, (s) => ({ ...s, imageUrl: e.target.value }))
                }
                placeholder="https://... or select below"
                className={inputCls}
              />
              {media.length > 0 && (
                <div className="grid grid-cols-3 gap-1.5">
                  {media.slice(0, 6).map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() =>
                        updateSlide(activeSlide.id, (s) => ({
                          ...s,
                          imageUrl: asset.url,
                          imageAlt: asset.alt || s.imageAlt,
                        }))
                      }
                      className={`aspect-4/3 rounded overflow-hidden border ${
                        activeSlide.imageUrl === asset.url
                          ? 'border-orange-600 ring-2 ring-orange-600/20'
                          : 'border-zinc-200 hover:border-zinc-400'
                      }`}
                    >
                      <img src={asset.url} alt={asset.alt} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
              <input
                type="text"
                value={activeSlide.imageAlt}
                onChange={(e) =>
                  updateSlide(activeSlide.id, (s) => ({ ...s, imageAlt: e.target.value }))
                }
                placeholder="Image alt text (important for SEO)"
                className={inputCls}
              />
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className={labelCls}>Fit</span>
                  <select
                    value={activeSlide.imageFit}
                    onChange={(e) =>
                      updateSlide(activeSlide.id, (s) => ({
                        ...s,
                        imageFit: e.target.value as 'cover' | 'contain',
                      }))
                    }
                    className={inputCls}
                  >
                    <option value="cover">Cover</option>
                    <option value="contain">Contain</option>
                  </select>
                </label>
                <label className="block">
                  <span className={labelCls}>Position</span>
                  <select
                    value={activeSlide.imagePosition}
                    onChange={(e) =>
                      updateSlide(activeSlide.id, (s) => ({
                        ...s,
                        imagePosition: e.target.value as 'center' | 'top' | 'bottom',
                      }))
                    }
                    className={inputCls}
                  >
                    <option value="center">Center</option>
                    <option value="top">Top</option>
                    <option value="bottom">Bottom</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Per-slide styles */}
            <div className="pt-2 border-t border-zinc-100 space-y-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
                Slide style & motion
              </div>
              <ColorPickerRow
                label="Background"
                value={activeSlide.backgroundColor}
                placeholder="#18181b"
                onChange={(val) =>
                  updateSlide(activeSlide.id, (s) => ({ ...s, backgroundColor: val || '#18181b' }))
                }
              />
              <ColorPickerRow
                label="Heading ink"
                value={activeSlide.headingColor}
                placeholder="#ffffff"
                onChange={(val) =>
                  updateSlide(activeSlide.id, (s) => ({ ...s, headingColor: val || '#ffffff' }))
                }
              />
              <ColorPickerRow
                label="Body ink"
                value={activeSlide.textColor}
                placeholder="#e4e4e7"
                onChange={(val) =>
                  updateSlide(activeSlide.id, (s) => ({ ...s, textColor: val || '#e4e4e7' }))
                }
              />
              <ColorPickerRow
                label="Accent / CTA"
                value={activeSlide.accentColor}
                placeholder="#c2410c"
                onChange={(val) =>
                  updateSlide(activeSlide.id, (s) => ({ ...s, accentColor: val || '#c2410c' }))
                }
              />

              <ToggleRow
                label="Gradient background"
                checked={activeSlide.gradientEnabled}
                onChange={(checked) =>
                  updateSlide(activeSlide.id, (s) => ({ ...s, gradientEnabled: checked }))
                }
              />
              {activeSlide.gradientEnabled && (
                <div className="space-y-2 pl-2 border-l-2 border-zinc-200">
                  <ColorPickerRow
                    label="From"
                    value={activeSlide.gradientFrom}
                    placeholder="#18181b"
                    onChange={(val) =>
                      updateSlide(activeSlide.id, (s) => ({ ...s, gradientFrom: val || '#18181b' }))
                    }
                  />
                  <ColorPickerRow
                    label="To"
                    value={activeSlide.gradientTo}
                    placeholder="#3f3f46"
                    onChange={(val) =>
                      updateSlide(activeSlide.id, (s) => ({ ...s, gradientTo: val || '#3f3f46' }))
                    }
                  />
                  <label className="block">
                    <span className={labelCls}>Angle ({activeSlide.gradientAngle}°)</span>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      value={activeSlide.gradientAngle}
                      onChange={(e) =>
                        updateSlide(activeSlide.id, (s) => ({
                          ...s,
                          gradientAngle: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-orange-700"
                    />
                  </label>
                </div>
              )}

              <ColorPickerRow
                label="Overlay color"
                value={activeSlide.overlayColor}
                placeholder="#09090b"
                onChange={(val) =>
                  updateSlide(activeSlide.id, (s) => ({ ...s, overlayColor: val || '#09090b' }))
                }
              />
              <label className="block">
                <span className={labelCls}>
                  Overlay opacity ({Math.round(activeSlide.overlayOpacity * 100)}%)
                </span>
                <input
                  type="range"
                  min={0}
                  max={0.9}
                  step={0.05}
                  value={activeSlide.overlayOpacity}
                  onChange={(e) =>
                    updateSlide(activeSlide.id, (s) => ({
                      ...s,
                      overlayOpacity: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-orange-700"
                />
              </label>

              <div className="grid grid-cols-3 gap-1.5">
                <label className="block">
                  <span className={labelCls}>Align</span>
                  <select
                    value={activeSlide.contentAlign}
                    onChange={(e) =>
                      updateSlide(activeSlide.id, (s) => ({
                        ...s,
                        contentAlign: e.target.value as BlockAlign,
                      }))
                    }
                    className={inputCls}
                  >
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </label>
                <label className="block">
                  <span className={labelCls}>Vertical</span>
                  <select
                    value={activeSlide.verticalAlign}
                    onChange={(e) =>
                      updateSlide(activeSlide.id, (s) => ({
                        ...s,
                        verticalAlign: e.target.value as VerticalAlignToken,
                      }))
                    }
                    className={inputCls}
                  >
                    <option value="start">Top</option>
                    <option value="center">Middle</option>
                    <option value="end">Bottom</option>
                  </select>
                </label>
                <label className="block">
                  <span className={labelCls}>Button</span>
                  <select
                    value={activeSlide.buttonStyle}
                    onChange={(e) =>
                      updateSlide(activeSlide.id, (s) => ({
                        ...s,
                        buttonStyle: e.target.value as SliderItem['buttonStyle'],
                      }))
                    }
                    className={inputCls}
                  >
                    <option value="solid">Solid</option>
                    <option value="outline">Outline</option>
                    <option value="ghost">Ghost</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className={labelCls}>Entrance anim</span>
                  <select
                    value={activeSlide.animation || props.contentAnimation}
                    onChange={(e) =>
                      updateSlide(activeSlide.id, (s) => ({
                        ...s,
                        animation: e.target.value as SlideAnimation,
                      }))
                    }
                    className={inputCls}
                  >
                    <option value="none">None</option>
                    <option value="fade-up">Fade up</option>
                    <option value="fade-down">Fade down</option>
                    <option value="fade-left">Fade left</option>
                    <option value="fade-right">Fade right</option>
                    <option value="zoom-in">Zoom in</option>
                  </select>
                </label>
                <label className="block">
                  <span className={labelCls}>
                    Parallax ({Math.round((activeSlide.parallaxSpeed ?? 0.25) * 100)}%)
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={0.8}
                    step={0.05}
                    value={activeSlide.parallaxSpeed ?? 0.25}
                    onChange={(e) =>
                      updateSlide(activeSlide.id, (s) => ({
                        ...s,
                        parallaxSpeed: Number(e.target.value),
                      }))
                    }
                    className="w-full mt-2 accent-orange-700"
                  />
                </label>
              </div>
            </div>
          </div>
        )}
      </AccordionSection>

      {/* 3. Carousel & Peek */}
      <AccordionSection title="Carousel & peek" defaultOpen={false}>
        <ResponsiveField
          label="Slides per view"
          value={props.slidesPerView}
          activeBreakpoint={viewport}
          onChangeBreakpoint={onViewportChange}
          onToggleLink={() =>
            patch({ slidesPerView: toggleResponsiveLink(props.slidesPerView, viewport) })
          }
        >
          <div className="grid grid-cols-5 gap-1 p-0.5 bg-zinc-100 rounded">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() =>
                  patch({ slidesPerView: updateResponsive(props.slidesPerView, viewport, n) })
                }
                className={`py-1 text-xs font-medium rounded ${
                  spvVal === n ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </ResponsiveField>

        <ResponsiveField
          label={`Peek preview (${peekVal}px)`}
          value={props.peekPx}
          activeBreakpoint={viewport}
          onChangeBreakpoint={onViewportChange}
          onToggleLink={() => patch({ peekPx: toggleResponsiveLink(props.peekPx, viewport) })}
        >
          <input
            type="range"
            min={0}
            max={200}
            step={4}
            value={peekVal}
            onChange={(e) =>
              patch({ peekPx: updateResponsive(props.peekPx, viewport, Number(e.target.value)) })
            }
            className="w-full accent-orange-700"
          />
        </ResponsiveField>

        <ResponsiveField
          label={`Slide gap (${gapVal}px)`}
          value={props.gapPx}
          activeBreakpoint={viewport}
          onChangeBreakpoint={onViewportChange}
          onToggleLink={() => patch({ gapPx: toggleResponsiveLink(props.gapPx, viewport) })}
        >
          <input
            type="range"
            min={0}
            max={64}
            step={2}
            value={gapVal}
            onChange={(e) =>
              patch({ gapPx: updateResponsive(props.gapPx, viewport, Number(e.target.value)) })
            }
            className="w-full accent-orange-700"
          />
        </ResponsiveField>

        <ResponsiveField
          label={`Slider height (${heightVal}px)`}
          value={props.heightPx}
          activeBreakpoint={viewport}
          onChangeBreakpoint={onViewportChange}
          onToggleLink={() => patch({ heightPx: toggleResponsiveLink(props.heightPx, viewport) })}
        >
          <input
            type="range"
            min={240}
            max={840}
            step={10}
            value={heightVal}
            onChange={(e) =>
              patch({ heightPx: updateResponsive(props.heightPx, viewport, Number(e.target.value)) })
            }
            className="w-full accent-orange-700"
          />
        </ResponsiveField>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className={labelCls}>Aspect ratio (CLS 0)</span>
            <select
              value={props.aspectRatio}
              onChange={(e) => patch({ aspectRatio: e.target.value as SliderAspectRatio })}
              className={inputCls}
            >
              <option value="custom">Custom height (px)</option>
              <option value="16/9">16:9 Wide</option>
              <option value="21/9">21:9 Cinema</option>
              <option value="3/2">3:2 Editorial</option>
              <option value="4/3">4:3 Classic</option>
              <option value="1/1">1:1 Square</option>
            </select>
          </label>
          <label className="block">
            <span className={labelCls}>Slides per group</span>
            <input
              type="number"
              min={1}
              max={4}
              value={props.slidesPerGroup}
              onChange={(e) =>
                patch({ slidesPerGroup: Math.max(1, Math.min(4, Number(e.target.value) || 1)) })
              }
              className={inputCls}
            />
          </label>
        </div>

        <ToggleRow
          label="Center mode"
          hint="Centers active slide with peeking neighbors"
          checked={props.centerMode}
          onChange={(checked) => patch({ centerMode: checked })}
        />
        <ToggleRow
          label="Infinite loop"
          checked={props.loop}
          onChange={(checked) => patch({ loop: checked })}
        />
      </AccordionSection>

      {/* 4. Transitions & Parallax */}
      <AccordionSection title="Transitions & parallax" defaultOpen={false}>
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className={labelCls}>Transition</span>
            <select
              value={props.transition}
              onChange={(e) => patch({ transition: e.target.value as SliderTransition })}
              className={inputCls}
            >
              <option value="slide">Slide track</option>
              <option value="fade">Crossfade</option>
              <option value="scale">Scale zoom</option>
              <option value="cube">3D Cube tilt</option>
              <option value="clip">Clip reveal</option>
              <option value="stack">Layered stack</option>
            </select>
          </label>
          <label className="block">
            <span className={labelCls}>Duration (ms)</span>
            <input
              type="number"
              min={200}
              max={2000}
              step={50}
              value={props.durationMs}
              onChange={(e) => patch({ durationMs: Math.max(200, Number(e.target.value) || 650) })}
              className={inputCls}
            />
          </label>
        </div>

        <label className="block">
          <span className={labelCls}>Easing curve</span>
          <select
            value={props.easing}
            onChange={(e) => patch({ easing: e.target.value as SliderEasing })}
            className={inputCls}
          >
            <option value="cubic-bezier(0.22, 1, 0.36, 1)">Smooth expo out</option>
            <option value="cubic-bezier(0.65, 0, 0.35, 1)">Balanced ease-in-out</option>
            <option value="ease-out">Ease out</option>
            <option value="linear">Linear</option>
          </select>
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className={labelCls}>Default layer anim</span>
            <select
              value={props.contentAnimation}
              onChange={(e) => patch({ contentAnimation: e.target.value as SlideAnimation })}
              className={inputCls}
            >
              <option value="none">None</option>
              <option value="fade-up">Fade up</option>
              <option value="fade-down">Fade down</option>
              <option value="fade-left">Fade left</option>
              <option value="fade-right">Fade right</option>
              <option value="zoom-in">Zoom in</option>
            </select>
          </label>
          <label className="block">
            <span className={labelCls}>Stagger (ms)</span>
            <input
              type="number"
              min={0}
              max={300}
              step={10}
              value={props.contentAnimationStaggerMs}
              onChange={(e) =>
                patch({ contentAnimationStaggerMs: Math.max(0, Number(e.target.value) || 0) })
              }
              className={inputCls}
            />
          </label>
        </div>

        <ToggleRow
          label="Parallax background"
          hint="Scroll-linked GPU translate3d"
          checked={props.parallaxEnabled}
          onChange={(checked) => patch({ parallaxEnabled: checked })}
        />
        {props.parallaxEnabled && (
          <label className="block">
            <span className={labelCls}>
              Parallax intensity ({Math.round(props.parallaxIntensity * 100)}%)
            </span>
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={props.parallaxIntensity}
              onChange={(e) => patch({ parallaxIntensity: Number(e.target.value) })}
              className="w-full accent-orange-700"
            />
          </label>
        )}
        <ToggleRow
          label="Mouse micro-parallax"
          hint="Subtle pointer depth shift on desktop"
          checked={props.mouseParallax}
          onChange={(checked) => patch({ mouseParallax: checked })}
        />
        <ToggleRow
          label="Ken Burns zoom"
          hint="Slow editorial zoom on active image"
          checked={props.kenBurns}
          onChange={(checked) => patch({ kenBurns: checked })}
        />
      </AccordionSection>

      {/* 5. Autoplay & Interaction */}
      <AccordionSection title="Autoplay & interaction" defaultOpen={false}>
        <ToggleRow
          label="Autoplay"
          checked={props.autoplay}
          onChange={(checked) => patch({ autoplay: checked })}
        />
        {props.autoplay && (
          <label className="block">
            <span className={labelCls}>Delay (ms)</span>
            <input
              type="number"
              min={1500}
              max={15000}
              step={500}
              value={props.autoplayDelayMs}
              onChange={(e) =>
                patch({ autoplayDelayMs: Math.max(1500, Number(e.target.value) || 5500) })
              }
              className={inputCls}
            />
          </label>
        )}
        <ToggleRow
          label="Pause on hover"
          checked={props.pauseOnHover}
          onChange={(checked) => patch({ pauseOnHover: checked })}
        />
        <ToggleRow
          label="Touch drag & swipe"
          checked={props.dragSwipe}
          onChange={(checked) => patch({ dragSwipe: checked })}
        />
        <ToggleRow
          label="Keyboard arrows"
          checked={props.keyboardNav}
          onChange={(checked) => patch({ keyboardNav: checked })}
        />
        <ToggleRow
          label="Mouse wheel navigation"
          checked={props.wheelNav}
          onChange={(checked) => patch({ wheelNav: checked })}
        />
      </AccordionSection>

      {/* 6. Navigation & Chrome */}
      <AccordionSection title="Controls & chrome" defaultOpen={false}>
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className={labelCls}>Arrow style</span>
            <select
              value={props.arrowStyle}
              onChange={(e) => patch({ arrowStyle: e.target.value as SliderArrowStyle })}
              className={inputCls}
            >
              <option value="none">Hidden</option>
              <option value="glass">Glass circle</option>
              <option value="circle">Solid white</option>
              <option value="square">Dark square</option>
              <option value="minimal">Minimal</option>
            </select>
          </label>
          <label className="block">
            <span className={labelCls}>Arrow position</span>
            <select
              value={props.arrowPosition}
              onChange={(e) => patch({ arrowPosition: e.target.value as SliderArrowPosition })}
              className={inputCls}
            >
              <option value="edges">Edges</option>
              <option value="inside">Inside</option>
              <option value="bottom-right">Bottom right</option>
              <option value="bottom-left">Bottom left</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className={labelCls}>Pagination style</span>
            <select
              value={props.dotsStyle}
              onChange={(e) => patch({ dotsStyle: e.target.value as SliderDotsStyle })}
              className={inputCls}
            >
              <option value="none">Hidden</option>
              <option value="dots">Dots</option>
              <option value="lines">Lines</option>
              <option value="bars">Wide bars</option>
              <option value="numbers">Numbers (01)</option>
            </select>
          </label>
          <label className="block">
            <span className={labelCls}>Pagination position</span>
            <select
              value={props.dotsPosition}
              onChange={(e) => patch({ dotsPosition: e.target.value as SliderDotsPosition })}
              className={inputCls}
            >
              <option value="bottom-center">Bottom center</option>
              <option value="bottom-left">Bottom left</option>
              <option value="bottom-right">Bottom right</option>
              <option value="outside">Outside below</option>
            </select>
          </label>
        </div>

        <ResponsiveField
          label={`Slide radius (${radiusVal}px)`}
          value={props.slideRadius}
          activeBreakpoint={viewport}
          onChangeBreakpoint={onViewportChange}
          onToggleLink={() => patch({ slideRadius: toggleResponsiveLink(props.slideRadius, viewport) })}
        >
          <input
            type="range"
            min={0}
            max={32}
            step={2}
            value={radiusVal}
            onChange={(e) =>
              patch({ slideRadius: updateResponsive(props.slideRadius, viewport, Number(e.target.value)) })
            }
            className="w-full accent-orange-700"
          />
        </ResponsiveField>

        <ResponsiveField
          label={`Content padding (${padVal}px)`}
          value={props.contentPadding}
          activeBreakpoint={viewport}
          onChangeBreakpoint={onViewportChange}
          onToggleLink={() =>
            patch({ contentPadding: toggleResponsiveLink(props.contentPadding, viewport) })
          }
        >
          <input
            type="range"
            min={16}
            max={96}
            step={4}
            value={padVal}
            onChange={(e) =>
              patch({ contentPadding: updateResponsive(props.contentPadding, viewport, Number(e.target.value)) })
            }
            className="w-full accent-orange-700"
          />
        </ResponsiveField>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className={labelCls}>Slide shadow</span>
            <select
              value={props.slideShadow}
              onChange={(e) => patch({ slideShadow: e.target.value as BoxShadowToken })}
              className={inputCls}
            >
              <option value="none">None</option>
              <option value="sm">Soft</option>
              <option value="md">Medium</option>
              <option value="lg">Deep</option>
            </select>
          </label>
          <label className="block">
            <span className={labelCls}>Content max-w</span>
            <input
              type="number"
              min={320}
              max={1200}
              step={20}
              value={props.contentMaxWidth}
              onChange={(e) =>
                patch({ contentMaxWidth: Math.max(320, Number(e.target.value) || 680) })
              }
              className={inputCls}
            />
          </label>
        </div>

        <ToggleRow
          label="Progress bar"
          checked={props.showProgressBar}
          onChange={(checked) => patch({ showProgressBar: checked })}
        />
        <ToggleRow
          label="Slide counter (01 / 04)"
          checked={props.showSlideCounter}
          onChange={(checked) => patch({ showSlideCounter: checked })}
        />
        <ToggleRow
          label="Backdrop blur card"
          checked={props.contentBackdropBlur}
          onChange={(checked) => patch({ contentBackdropBlur: checked })}
        />
        <ToggleRow
          label="Thumbnails strip"
          checked={props.showThumbnails}
          onChange={(checked) => patch({ showThumbnails: checked })}
        />
        {props.showThumbnails && (
          <label className="block">
            <span className={labelCls}>Thumbnail position</span>
            <select
              value={props.thumbnailPosition}
              onChange={(e) =>
                patch({ thumbnailPosition: e.target.value as 'bottom' | 'overlay' })
              }
              className={inputCls}
            >
              <option value="bottom">Below slider</option>
              <option value="overlay">Overlay glass bar</option>
            </select>
          </label>
        )}
      </AccordionSection>

      {/* 7. SEO & Core Web Vitals */}
      <AccordionSection title="SEO & Core Web Vitals" defaultOpen={false}>
        <label className="block">
          <span className={labelCls}>Carousel aria-label</span>
          <input
            type="text"
            value={props.ariaLabel}
            onChange={(e) => patch({ ariaLabel: e.target.value })}
            placeholder="Featured highlights"
            className={inputCls}
          />
        </label>
        <ToggleRow
          label="Use primary <h1> on slide 1"
          hint="Enable only when this slider is the hero"
          checked={props.usePrimaryHeading}
          onChange={(checked) => patch({ usePrimaryHeading: checked })}
        />
        <ToggleRow
          label="Lazy-load slides 2..N"
          hint="Slide 1 stays eager + fetchPriority=high for LCP"
          checked={props.lazyLoad}
          onChange={(checked) => patch({ lazyLoad: checked })}
        />
        <ToggleRow
          label="GPU acceleration"
          hint="Promotes animated layers to compositor"
          checked={props.gpuAccelerated}
          onChange={(checked) => patch({ gpuAccelerated: checked })}
        />
      </AccordionSection>
    </div>
  );
}
