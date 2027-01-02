import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Image as ImageIcon } from 'lucide-react';
import type {
  BoxShadowToken,
  Breakpoint,
  SiteTheme,
  SlideAnimation,
  SliderItem,
  SliderProps,
} from '../types/site';
import { resolveResponsive } from '../utils/responsive';
import { renderContentHtml } from '../utils/richText';

interface SliderBlockProps {
  props: SliderProps;
  theme: SiteTheme;
  viewport: Breakpoint;
  isEditor?: boolean;
  onNavigate?: (slug: string) => void;
}

function shadowValue(shadow?: BoxShadowToken): string | undefined {
  switch (shadow) {
    case 'sm':
      return '0 2px 8px rgba(0,0,0,0.08)';
    case 'md':
      return '0 10px 28px rgba(0,0,0,0.12)';
    case 'lg':
      return '0 20px 48px rgba(0,0,0,0.18)';
    default:
      return undefined;
  }
}

function getHiddenLayerTransform(anim: SlideAnimation): string {
  switch (anim) {
    case 'fade-up':
      return 'translate3d(0, 22px, 0)';
    case 'fade-down':
      return 'translate3d(0, -22px, 0)';
    case 'fade-left':
      return 'translate3d(28px, 0, 0)';
    case 'fade-right':
      return 'translate3d(-28px, 0, 0)';
    case 'zoom-in':
      return 'scale(0.94)';
    case 'none':
    default:
      return 'none';
  }
}

export function SliderBlock({
  props,
  theme,
  viewport,
  isEditor = false,
  onNavigate,
}: SliderBlockProps) {
  const slides = props.slides && props.slides.length > 0 ? props.slides : [];
  const total = slides.length;

  const spv = Math.max(1, Math.min(5, Math.round(resolveResponsive(props.slidesPerView, viewport) || 1)));
  const peek = Math.max(0, resolveResponsive(props.peekPx, viewport) || 0);
  const gap = Math.max(0, resolveResponsive(props.gapPx, viewport) || 0);
  const heightPx = Math.max(220, Math.min(920, resolveResponsive(props.heightPx, viewport) || 480));
  const slideRadius = Math.max(0, resolveResponsive(props.slideRadius, viewport) || 0);
  const contentPad = Math.max(16, Math.min(96, resolveResponsive(props.contentPadding, viewport) || 32));

  const isTrackMode =
    props.transition === 'slide' || spv > 1 || peek > 0 || props.centerMode;

  const maxIndex = isTrackMode
    ? props.centerMode
      ? Math.max(0, total - 1)
      : Math.max(0, total - spv)
    : Math.max(0, total - 1);

  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [hovered, setHovered] = useState(false);
  const [dragDelta, setDragDelta] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [containerWidth, setContainerWidth] = useState(0);
  const [parallaxProgress, setParallaxProgress] = useState(0);
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);
  const [progressCycle, setProgressCycle] = useState(0);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; moved: boolean } | null>(null);
  const wheelLockRef = useRef(0);

  const safeIndex = Math.min(activeIndex, maxIndex);

  useEffect(() => {
    if (activeIndex > maxIndex) {
      setActiveIndex(maxIndex);
    }
  }, [activeIndex, maxIndex]);

  // Respect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Measure container width for exact GPU carousel/peek geometry
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const update = () => setContainerWidth(el.clientWidth);
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // Passive scroll-linked parallax throttled via requestAnimationFrame
  useEffect(() => {
    if (!props.parallaxEnabled || reducedMotion) {
      setParallaxProgress(0);
      return;
    }
    let raf = 0;
    const compute = () => {
      raf = 0;
      const el = rootRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const center = rect.top + rect.height / 2;
      const normalized = Math.max(-1.2, Math.min(1.2, (center - vh / 2) / vh));
      setParallaxProgress(normalized);
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(compute);
    };
    compute();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [props.parallaxEnabled, reducedMotion]);

  const goTo = useCallback(
    (next: number, dir?: 1 | -1) => {
      if (total <= 1) return;
      let target = next;
      if (props.loop) {
        if (next > maxIndex) target = 0;
        else if (next < 0) target = maxIndex;
      } else {
        target = Math.max(0, Math.min(maxIndex, next));
      }
      setDirection(dir ?? (target >= safeIndex ? 1 : -1));
      setActiveIndex(target);
      setProgressCycle((c) => c + 1);
    },
    [maxIndex, props.loop, safeIndex, total],
  );

  const step = Math.max(1, Math.min(props.slidesPerGroup || 1, spv));

  const goNext = useCallback(() => goTo(safeIndex + step, 1), [goTo, safeIndex, step]);
  const goPrev = useCallback(() => goTo(safeIndex - step, -1), [goTo, safeIndex, step]);

  // Autoplay paused on hover or hidden browser tab
  useEffect(() => {
    if (!props.autoplay || total <= 1 || reducedMotion) return;
    if (props.pauseOnHover && hovered) return;
    if (dragging) return;
    const delay = Math.max(1500, Math.min(15000, props.autoplayDelayMs || 5500));
    const id = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      goNext();
    }, delay);
    return () => window.clearInterval(id);
  }, [dragging, goNext, hovered, props.autoplay, props.autoplayDelayMs, props.pauseOnHover, reducedMotion, total]);

  // Carousel / peek geometry (pure px translate3d for zero subpixel jitter)
  const trackMetrics = useMemo(() => {
    const w = containerWidth || 1000;
    if (props.centerMode) {
      const sidePeek = peek > 0 ? peek : Math.round(w * 0.08);
      const slideW = Math.max(
        180,
        (w - sidePeek * 2 - gap * (spv - 1)) / spv,
      );
      const totalShift = safeIndex * (slideW + gap);
      const centerOffset = (w - (slideW * spv + gap * (spv - 1))) / 2;
      const translateX = centerOffset - totalShift + dragDelta;
      return { slideW, translateX };
    }
    const effectivePeek = peek > 0 ? peek : 0;
    const slideW = Math.max(
      180,
      effectivePeek > 0
        ? (w - effectivePeek - gap * spv) / spv
        : (w - gap * (spv - 1)) / spv,
    );
    const translateX = -safeIndex * (slideW + gap) + dragDelta;
    return { slideW, translateX };
  }, [containerWidth, dragDelta, gap, peek, props.centerMode, safeIndex, spv]);

  // Pointer drag / touch swipe
  const onPointerDown = (e: React.PointerEvent) => {
    if (!props.dragSwipe || total <= 1) return;
    const target = e.target as HTMLElement;
    if (target.closest('a, button')) return;
    dragStartRef.current = { x: e.clientX, moved: false };
    setDragging(true);
    setDragDelta(0);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (props.mouseParallax && !reducedMotion && rootRef.current) {
      const rect = rootRef.current.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      setMouseOffset({ x: nx, y: ny });
    }
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    if (Math.abs(dx) > 6) {
      dragStartRef.current.moved = true;
    }
    setDragDelta(dx);
  };

  const endDrag = () => {
    if (!dragStartRef.current) return;
    const dx = dragDelta;
    const threshold = Math.min(80, (containerWidth || 600) * 0.14);
    if (dx <= -threshold) {
      goNext();
    } else if (dx >= threshold) {
      goPrev();
    }
    dragStartRef.current = null;
    setDragging(false);
    setDragDelta(0);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!props.keyboardNav) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    }
  };

  const onWheel = (e: React.WheelEvent) => {
    if (!props.wheelNav || total <= 1) return;
    const now = Date.now();
    if (now - wheelLockRef.current < 450) return;
    const dominant = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(dominant) < 28) return;
    e.preventDefault();
    wheelLockRef.current = now;
    if (dominant > 0) goNext();
    else goPrev();
  };

  const handleLink = (e: React.MouseEvent, href: string) => {
    if (isEditor) {
      e.preventDefault();
      return;
    }
    if (onNavigate && href.startsWith('/')) {
      e.preventDefault();
      onNavigate(href);
    }
  };

  if (total === 0) {
    return (
      <div className="py-16 px-6 text-center bg-zinc-100 rounded-lg border border-dashed border-zinc-300">
        <ImageIcon className="w-6 h-6 text-zinc-400 mx-auto mb-2" />
        <p className="text-sm font-medium text-zinc-700">No slides added yet</p>
        <p className="text-xs text-zinc-500 mt-1">Add slides from the Inspector panel.</p>
      </div>
    );
  }

  const stageStyle: React.CSSProperties =
    props.aspectRatio !== 'custom'
      ? { aspectRatio: props.aspectRatio, minHeight: `${Math.min(heightPx, 360)}px` }
      : { height: `${heightPx}px` };

  const dur = reducedMotion ? 0 : Math.max(180, props.durationMs || 650);
  const ease = props.easing || 'cubic-bezier(0.22, 1, 0.36, 1)';
  const shadow = shadowValue(props.slideShadow);

  const renderSlide = (slide: SliderItem, idx: number, isActive: boolean, inTrack: boolean) => {
    const isEditorialSplit = props.preset === 'editorial_split';
    const anim = slide.animation || props.contentAnimation || 'none';
    const animDur = reducedMotion ? 0 : Math.max(200, props.contentAnimationDurationMs || 600);
    const stagger = reducedMotion ? 0 : Math.max(0, props.contentAnimationStaggerMs || 70);

    const alignCls =
      slide.contentAlign === 'center'
        ? 'text-center items-center'
        : slide.contentAlign === 'right'
          ? 'text-right items-end'
          : 'text-left items-start';
    const justifyCls =
      slide.verticalAlign === 'center'
        ? 'justify-center'
        : slide.verticalAlign === 'end'
          ? 'justify-end'
          : 'justify-start';
    const btnJustify =
      slide.contentAlign === 'center'
        ? 'justify-center'
        : slide.contentAlign === 'right'
          ? 'justify-end'
          : 'justify-start';

    const bgStyle: React.CSSProperties = {
      backgroundColor: slide.backgroundColor || '#18181b',
    };
    if (slide.gradientEnabled) {
      bgStyle.backgroundImage = `linear-gradient(${slide.gradientAngle}deg, ${slide.gradientFrom}, ${slide.gradientTo})`;
    }

    const parallaxShift =
      props.parallaxEnabled && !reducedMotion
        ? parallaxProgress * (slide.parallaxSpeed ?? 0.25) * (props.parallaxIntensity ?? 0.35) * 160
        : 0;
    const mx = props.mouseParallax && !reducedMotion ? mouseOffset.x * 14 : 0;
    const my = props.mouseParallax && !reducedMotion ? mouseOffset.y * 10 : 0;
    const hasParallaxMotion = (props.parallaxEnabled || props.mouseParallax) && !reducedMotion;

    const layerStyle = (stepIdx: number): React.CSSProperties => {
      if (anim === 'none' || reducedMotion) return {};
      return {
        opacity: isActive ? 1 : 0,
        transform: isActive ? 'translate3d(0,0,0) scale(1)' : getHiddenLayerTransform(anim),
        transition: `opacity ${animDur}ms ${ease} ${isActive ? stepIdx * stagger : 0}ms, transform ${animDur}ms ${ease} ${isActive ? stepIdx * stagger : 0}ms`,
        willChange: isActive ? 'auto' : 'transform, opacity',
      };
    };

    const btnBg = slide.accentColor || theme.accentColor;
    const primaryBtnStyle: React.CSSProperties =
      slide.buttonStyle === 'outline'
        ? { border: `1px solid ${slide.headingColor || '#ffffff'}`, color: slide.headingColor || '#ffffff', backgroundColor: 'transparent' }
        : slide.buttonStyle === 'ghost'
          ? { color: slide.headingColor || '#ffffff', backgroundColor: 'rgba(255,255,255,0.12)' }
          : { backgroundColor: btnBg, color: '#ffffff' };

    const isPrimaryH1 = props.usePrimaryHeading && idx === 0;
    const HeadingTag = isPrimaryH1 ? 'h1' : 'h2';

    // Editorial split layout
    if (isEditorialSplit) {
      return (
        <article
          key={slide.id}
          aria-hidden={!isActive}
          style={{
            ...bgStyle,
            borderRadius: `${slideRadius}px`,
            boxShadow: shadow,
            height: '100%',
            overflow: 'hidden',
          }}
          className={`grid ${viewport === 'mobile' ? 'grid-cols-1' : 'grid-cols-2'} w-full`}
        >
          <div className="relative overflow-hidden bg-zinc-200 min-h-[200px]">
            {slide.imageUrl ? (
              <img
                src={slide.imageUrl}
                alt={slide.imageAlt}
                loading={idx === 0 || !props.lazyLoad ? 'eager' : 'lazy'}
                decoding={idx === 0 ? 'sync' : 'async'}
                fetchPriority={idx === 0 ? 'high' : 'auto'}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                style={{
                  objectFit: slide.imageFit || 'cover',
                  objectPosition: slide.imagePosition || 'center',
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-zinc-400">
                <ImageIcon className="w-8 h-8" />
              </div>
            )}
          </div>
          <div
            className={`flex flex-col ${justifyCls} ${alignCls}`}
            style={{ padding: `${contentPad}px` }}
          >
            {slide.kicker && (
              <p style={{ ...layerStyle(0), color: slide.textColor || '#d4d4d8' }} className="text-xs font-medium tracking-wide uppercase mb-2">
                {slide.kicker}
              </p>
            )}
            <HeadingTag
              style={{
                ...layerStyle(1),
                color: slide.headingColor || '#ffffff',
                fontFamily: `'${theme.headingFont}', sans-serif`,
              }}
              className="text-2xl md:text-3xl font-semibold tracking-tight leading-tight mb-3 text-balance"
            >
              {slide.heading}
            </HeadingTag>
            {slide.body && (
              <div
                style={{ ...layerStyle(2), color: slide.textColor || '#e4e4e7' }}
                className="text-sm leading-relaxed rich-content mb-5 max-w-md"
                dangerouslySetInnerHTML={{ __html: renderContentHtml(slide.body) }}
              />
            )}
            <div style={layerStyle(3)} className={`flex flex-wrap gap-2.5 ${btnJustify}`}>
              {slide.primaryLabel && (
                <a
                  href={slide.primaryHref || '#'}
                  onClick={(e) => handleLink(e, slide.primaryHref)}
                  style={primaryBtnStyle}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md hover:opacity-90 transition-opacity"
                >
                  <span>{slide.primaryLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              )}
              {slide.secondaryLabel && (
                <a
                  href={slide.secondaryHref || '#'}
                  onClick={(e) => handleLink(e, slide.secondaryHref)}
                  style={{ color: slide.headingColor || '#ffffff', borderColor: 'rgba(255,255,255,0.35)' }}
                  className="px-4 py-2 text-xs font-medium rounded-md border hover:opacity-85 transition-opacity"
                >
                  {slide.secondaryLabel}
                </a>
              )}
            </div>
          </div>
        </article>
      );
    }

    // Standard full-bleed / carousel / peek / parallax slide
    const isCardCompact = spv >= 2 || heightPx <= 380;
    const isKenBurns = props.kenBurns && isActive && !reducedMotion && !hasParallaxMotion;

    return (
      <article
        key={slide.id}
        aria-hidden={inTrack ? undefined : !isActive}
        style={{
          ...bgStyle,
          borderRadius: `${slideRadius}px`,
          boxShadow: shadow,
          height: '100%',
          overflow: 'hidden',
        }}
        className="relative w-full select-none"
      >
        {/* Background media layer with GPU parallax / Ken Burns */}
        {slide.imageUrl && (
          <div
            aria-hidden="true"
            className="absolute inset-0 overflow-hidden pointer-events-none"
          >
            <img
              src={slide.imageUrl}
              alt={slide.imageAlt}
              loading={idx === 0 || !props.lazyLoad ? 'eager' : 'lazy'}
              decoding={idx === 0 ? 'sync' : 'async'}
              fetchPriority={idx === 0 ? 'high' : 'auto'}
              referrerPolicy="no-referrer"
              className={`w-full h-full ${isKenBurns ? 'cffse-ken-burns-active' : ''}`}
              style={{
                objectFit: slide.imageFit || 'cover',
                objectPosition: slide.imagePosition || 'center',
                transform: hasParallaxMotion
                  ? `translate3d(${mx}px, ${parallaxShift + my}px, 0) scale(1.16)`
                  : undefined,
                transition: props.mouseParallax && !props.parallaxEnabled ? 'transform 180ms ease-out' : undefined,
                willChange: hasParallaxMotion && props.gpuAccelerated ? 'transform' : 'auto',
              }}
            />
          </div>
        )}

        {/* Overlay scrim */}
        {slide.overlayOpacity > 0 && (
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundColor: slide.overlayColor || '#09090b',
              opacity: slide.overlayOpacity,
            }}
          />
        )}

        {/* Subtle legibility gradient for bottom-aligned text */}
        {slide.verticalAlign === 'end' && (
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-2/3 pointer-events-none"
            style={{
              background: 'linear-gradient(to top, rgba(9,9,11,0.55), transparent)',
            }}
          />
        )}

        {/* Slide content layers */}
        <div
          className={`relative z-[1] h-full flex flex-col ${justifyCls} ${alignCls}`}
          style={{ padding: `${isCardCompact ? Math.min(contentPad, 28) : contentPad}px` }}
        >
          <div
            className={props.contentBackdropBlur ? 'backdrop-blur-md bg-zinc-950/35 border border-white/15 rounded-xl p-5 md:p-7' : ''}
            style={{ maxWidth: `${props.contentMaxWidth || 680}px`, width: '100%' }}
          >
            {(slide.badge || slide.kicker) && (
              <div
                style={layerStyle(0)}
                className={`flex items-center gap-2 mb-2.5 flex-wrap ${btnJustify}`}
              >
                {slide.badge && (
                  <span
                    className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded text-white"
                    style={{ backgroundColor: slide.accentColor || theme.accentColor }}
                  >
                    {slide.badge}
                  </span>
                )}
                {slide.kicker && (
                  <span className="text-xs font-medium opacity-90" style={{ color: slide.textColor || '#e4e4e7' }}>
                    {slide.kicker}
                  </span>
                )}
              </div>
            )}

            <HeadingTag
              style={{
                ...layerStyle(1),
                color: slide.headingColor || '#ffffff',
                fontFamily: `'${theme.headingFont}', sans-serif`,
              }}
              className={`${
                isCardCompact
                  ? 'text-lg md:text-xl'
                  : viewport === 'mobile'
                    ? 'text-2xl'
                    : 'text-3xl md:text-5xl'
              } font-semibold tracking-tight leading-[1.12] text-balance mb-3`}
            >
              {slide.heading}
            </HeadingTag>

            {slide.body && (
              <div
                style={{ ...layerStyle(2), color: slide.textColor || '#e4e4e7' }}
                className={`${
                  isCardCompact ? 'text-xs leading-relaxed line-clamp-3' : 'text-sm md:text-base leading-relaxed'
                } rich-content mb-5`}
                dangerouslySetInnerHTML={{ __html: renderContentHtml(slide.body) }}
              />
            )}

            {(slide.primaryLabel || slide.secondaryLabel) && (
              <div style={layerStyle(3)} className={`flex flex-wrap items-center gap-2.5 ${btnJustify}`}>
                {slide.primaryLabel && (
                  <a
                    href={slide.primaryHref || '#'}
                    onClick={(e) => handleLink(e, slide.primaryHref)}
                    style={primaryBtnStyle}
                    className={`${
                      isCardCompact ? 'px-3.5 py-2 text-xs' : 'px-5 py-2.5 text-sm'
                    } font-semibold rounded-md hover:opacity-90 transition-opacity whitespace-nowrap`}
                  >
                    {slide.primaryLabel}
                  </a>
                )}
                {slide.secondaryLabel && (
                  <a
                    href={slide.secondaryHref || '#'}
                    onClick={(e) => handleLink(e, slide.secondaryHref)}
                    style={{
                      color: slide.headingColor || '#ffffff',
                      borderColor: 'rgba(255,255,255,0.4)',
                    }}
                    className={`${
                      isCardCompact ? 'px-3.5 py-2 text-xs' : 'px-5 py-2.5 text-sm'
                    } font-medium rounded-md border hover:opacity-85 transition-opacity whitespace-nowrap`}
                  >
                    {slide.secondaryLabel}
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </article>
    );
  };

  // Single-slide stage transition CSS
  const getStageItemStyle = (idx: number): React.CSSProperties => {
    const active = idx === safeIndex;
    const base: React.CSSProperties = {
      position: 'absolute',
      inset: 0,
      transitionProperty: 'transform, opacity, clip-path',
      transitionDuration: `${dur}ms`,
      transitionTimingFunction: ease,
      zIndex: active ? 2 : 1,
      pointerEvents: active ? 'auto' : 'none',
      willChange: props.gpuAccelerated ? 'transform, opacity' : 'auto',
    };

    switch (props.transition) {
      case 'scale':
        return {
          ...base,
          opacity: active ? 1 : 0,
          transform: active ? 'scale(1)' : idx < safeIndex ? 'scale(0.92)' : 'scale(1.08)',
        };
      case 'cube':
        return {
          ...base,
          opacity: active ? 1 : 0,
          transformOrigin: direction > 0 ? 'left center' : 'right center',
          transform: active
            ? 'perspective(1200px) rotateY(0deg)'
            : `perspective(1200px) rotateY(${idx < safeIndex ? -24 : 24}deg) translate3d(${idx < safeIndex ? '-12%' : '12%'},0,0)`,
        };
      case 'clip':
        return {
          ...base,
          opacity: active ? 1 : 0.99,
          zIndex: active ? 3 : 1,
          clipPath: active
            ? 'inset(0 0 0 0)'
            : direction > 0
              ? 'inset(0 0 0 100%)'
              : 'inset(0 100% 0 0)',
        };
      case 'stack':
        return {
          ...base,
          opacity: active ? 1 : idx < safeIndex ? 0 : 0.45,
          transform: active
            ? 'translate3d(0,0,0) scale(1)'
            : idx < safeIndex
              ? 'translate3d(-10%,0,0) scale(0.92)'
              : 'translate3d(6%,0,0) scale(0.95)',
        };
      case 'fade':
      default:
        return {
          ...base,
          opacity: active ? 1 : 0,
        };
    }
  };

  // Navigation arrow styling
  const arrowBtnCls = (() => {
    switch (props.arrowStyle) {
      case 'circle':
        return 'w-10 h-10 rounded-full bg-white text-zinc-900 shadow-md hover:bg-zinc-50';
      case 'square':
        return 'w-10 h-10 rounded-md bg-zinc-900 text-white hover:bg-zinc-800 shadow-sm';
      case 'glass':
        return 'w-10 h-10 rounded-full bg-zinc-950/45 backdrop-blur-md text-white border border-white/20 hover:bg-zinc-950/65';
      case 'minimal':
        return 'w-9 h-9 rounded-md text-white drop-shadow hover:bg-black/20';
      default:
        return '';
    }
  })();

  const renderArrows = () => {
    if (props.arrowStyle === 'none' || total <= 1) return null;
    if (props.arrowPosition === 'bottom-right' || props.arrowPosition === 'bottom-left') {
      const side = props.arrowPosition === 'bottom-right' ? 'right-4' : 'left-4';
      return (
        <div className={`absolute bottom-4 ${side} z-20 flex items-center gap-1.5`}>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous slide"
            className={`${arrowBtnCls} flex items-center justify-center transition-colors cursor-pointer`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next slide"
            className={`${arrowBtnCls} flex items-center justify-center transition-colors cursor-pointer`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      );
    }

    const offset = props.arrowPosition === 'inside' ? 'left-5 right-5' : 'left-2.5 right-2.5';
    return (
      <div className={`pointer-events-none absolute top-1/2 -translate-y-1/2 ${offset} z-20 flex items-center justify-between`}>
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous slide"
          className={`pointer-events-auto ${arrowBtnCls} flex items-center justify-center transition-colors cursor-pointer`}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label="Next slide"
          className={`pointer-events-auto ${arrowBtnCls} flex items-center justify-center transition-colors cursor-pointer`}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    );
  };

  const renderDots = (outside: boolean) => {
    if (props.dotsStyle === 'none' || maxIndex === 0) return null;
    const count = maxIndex + 1;
    const posCls = outside
      ? 'mt-4 flex justify-center'
      : props.dotsPosition === 'bottom-left'
        ? 'absolute bottom-4 left-5 z-20 flex'
        : props.dotsPosition === 'bottom-right'
          ? 'absolute bottom-4 right-5 z-20 flex'
          : 'absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex';

    return (
      <div className={`${posCls} items-center gap-1.5`} role="tablist" aria-label="Slide pagination">
        {Array.from({ length: count }).map((_, i) => {
          const active = i === safeIndex;
          const label = `Go to slide ${i + 1}`;
          if (props.dotsStyle === 'numbers') {
            return (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={label}
                onClick={() => goTo(i)}
                className={`w-7 h-7 text-[11px] font-mono rounded transition-colors cursor-pointer ${
                  active
                    ? 'bg-orange-700 text-white font-semibold'
                    : outside
                      ? 'bg-zinc-200 text-zinc-700 hover:bg-zinc-300'
                      : 'bg-black/45 text-white/80 hover:bg-black/65'
                }`}
              >
                {String(i + 1).padStart(2, '0')}
              </button>
            );
          }
          if (props.dotsStyle === 'lines' || props.dotsStyle === 'bars') {
            return (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={label}
                onClick={() => goTo(i)}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  props.dotsStyle === 'bars' ? (active ? 'w-10' : 'w-5') : active ? 'w-8' : 'w-3'
                } ${
                  active
                    ? 'bg-orange-600'
                    : outside
                      ? 'bg-zinc-300 hover:bg-zinc-400'
                      : 'bg-white/45 hover:bg-white/75'
                }`}
              />
            );
          }
          return (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={label}
              onClick={() => goTo(i)}
              className={`w-2.5 h-2.5 rounded-full transition-all cursor-pointer ${
                active
                  ? 'bg-orange-600 scale-110'
                  : outside
                    ? 'bg-zinc-300 hover:bg-zinc-400'
                    : 'bg-white/50 hover:bg-white/80'
              }`}
            />
          );
        })}
      </div>
    );
  };

  const renderThumbnails = () => {
    if (!props.showThumbnails || total <= 1) return null;
    const overlay = props.thumbnailPosition === 'overlay';
    return (
      <div
        className={
          overlay
            ? 'absolute bottom-12 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 p-1.5 bg-zinc-950/55 backdrop-blur-md rounded-lg border border-white/15 max-w-[90%] overflow-x-auto'
            : 'mt-3 flex items-center gap-2 overflow-x-auto pb-1'
        }
      >
        {slides.map((s, idx) => {
          const active = idx === safeIndex;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => goTo(idx)}
              aria-label={`Preview slide ${idx + 1}: ${s.heading}`}
              aria-current={active ? 'true' : undefined}
              className={`relative shrink-0 w-20 h-12 rounded-md overflow-hidden border-2 transition-all cursor-pointer ${
                active
                  ? 'border-orange-600 opacity-100 scale-[1.03]'
                  : 'border-transparent opacity-60 hover:opacity-90'
              }`}
            >
              {s.thumbnailUrl || s.imageUrl ? (
                <img
                  src={s.thumbnailUrl || s.imageUrl}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-zinc-700" />
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div
      ref={rootRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={props.ariaLabel || 'Image and content slider'}
      tabIndex={props.keyboardNav ? 0 : undefined}
      onKeyDown={onKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setMouseOffset({ x: 0, y: 0 });
        if (dragging) endDrag();
      }}
      onWheel={onWheel}
      className="relative w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-600/50 rounded-md"
      style={{ contain: 'layout style' }}
    >
      {/* Viewport container */}
      <div
        ref={viewportRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{
          ...stageStyle,
          borderRadius: isTrackMode ? undefined : `${slideRadius}px`,
          cursor: props.dragSwipe && total > 1 ? (dragging ? 'grabbing' : 'grab') : undefined,
          touchAction: 'pan-y',
        }}
        className="relative w-full overflow-hidden"
      >
        {isTrackMode ? (
          <div
            className="flex h-full"
            style={{
              gap: `${gap}px`,
              transform: `translate3d(${trackMetrics.translateX}px, 0, 0)`,
              transition: dragging ? 'none' : `transform ${dur}ms ${ease}`,
              willChange: props.gpuAccelerated ? 'transform' : 'auto',
            }}
          >
            {slides.map((slide, idx) => {
              const isVisible =
                idx >= safeIndex && idx < safeIndex + spv;
              const dimPeek = props.centerMode && !isVisible;
              return (
                <div
                  key={slide.id}
                  style={{
                    width: `${trackMetrics.slideW}px`,
                    minWidth: `${trackMetrics.slideW}px`,
                    height: '100%',
                    transform: dimPeek ? 'scale(0.93)' : 'scale(1)',
                    opacity: dimPeek ? 0.72 : 1,
                    transition: `transform ${dur}ms ${ease}, opacity ${dur}ms ${ease}`,
                  }}
                >
                  {renderSlide(slide, idx, isVisible, true)}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="relative w-full h-full">
            {slides.map((slide, idx) => (
              <div key={slide.id} style={getStageItemStyle(idx)}>
                {renderSlide(slide, idx, idx === safeIndex, false)}
              </div>
            ))}
          </div>
        )}

        {/* Autoplay progress bar (GPU scaleX) */}
        {props.showProgressBar && props.autoplay && total > 1 && !reducedMotion && (
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-white/15 z-20 overflow-hidden">
            <div
              key={`${progressCycle}-${hovered ? 'paused' : 'run'}`}
              className="h-full bg-orange-600 origin-left"
              style={{
                animation: `cffse-progress ${Math.max(1500, props.autoplayDelayMs || 5500)}ms linear forwards`,
                animationPlayState: props.pauseOnHover && hovered ? 'paused' : 'running',
              }}
            />
          </div>
        )}

        {/* Slide counter */}
        {props.showSlideCounter && total > 1 && (
          <div className="absolute top-3.5 right-4 z-20 px-2.5 py-1 text-[11px] font-mono tabular-nums text-white bg-zinc-950/50 backdrop-blur-md rounded border border-white/15">
            {String(safeIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </div>
        )}

        {renderArrows()}
        {props.dotsPosition !== 'outside' && renderDots(false)}
        {props.showThumbnails && props.thumbnailPosition === 'overlay' && renderThumbnails()}
      </div>

      {props.dotsPosition === 'outside' && renderDots(true)}
      {props.showThumbnails && props.thumbnailPosition === 'bottom' && renderThumbnails()}
    </div>
  );
}
