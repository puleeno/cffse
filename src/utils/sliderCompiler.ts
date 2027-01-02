import type { SiteTheme, SliderProps } from '../types/site';
import { resolveResponsive } from './responsive';
import { renderContentHtml } from './richText';

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHref(value: string): string {
  const t = value.trim();
  if (
    t.startsWith('/') ||
    t.startsWith('#') ||
    t.startsWith('https://') ||
    t.startsWith('http://') ||
    t.startsWith('data:image/') ||
    t.startsWith('mailto:')
  ) {
    return esc(t);
  }
  return '#';
}

export const SLIDER_BASE_CSS = `
.cf-slider{position:relative;contain:layout style;outline:none}
.cf-sl-vp{position:relative;overflow:hidden;width:100%;height:var(--h);touch-action:pan-y}
.cf-sl-track{display:flex;height:100%;gap:var(--gap);will-change:transform}
.cf-sl-slide{position:relative;height:100%;overflow:hidden;border-radius:var(--r);flex:0 0 auto;background:#18181b}
.cf-sl-stage .cf-sl-slide{position:absolute;inset:0;width:100%!important;opacity:0;pointer-events:none;transition:transform var(--dur) var(--ease),opacity var(--dur) var(--ease),clip-path var(--dur) var(--ease)}
.cf-sl-stage .cf-sl-slide.is-active{opacity:1;pointer-events:auto;z-index:2;transform:none;clip-path:inset(0 0 0 0)}
.cf-sl-bg{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.cf-sl-bg img{width:100%;height:100%;display:block;object-fit:cover}
.cf-sl-scrim{position:absolute;inset:0;pointer-events:none}
.cf-sl-content{position:relative;z-index:1;height:100%;display:flex;flex-direction:column;padding:var(--cp)}
.cf-sl-nav{position:absolute;top:50%;transform:translateY(-50%);left:10px;right:10px;display:flex;justify-content:space-between;pointer-events:none;z-index:10}
.cf-sl-btn{pointer-events:auto;width:38px;height:38px;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:rgba(9,9,11,.48);color:#fff;cursor:pointer;font-size:18px;line-height:1;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(8px)}
.cf-sl-dots{display:flex;align-items:center;gap:6px;justify-content:center}
.cf-sl-dots.is-in{position:absolute;bottom:14px;left:50%;transform:translateX(-50%);z-index:10}
.cf-sl-dots.is-out{margin-top:14px}
.cf-sl-dot{border:0;cursor:pointer;background:rgba(255,255,255,.45);transition:all .25s ease}
.cf-sl-dots.is-out .cf-sl-dot{background:#d4d4d8}
.cf-sl-dot.is-active{background:#c2410c!important}
.cf-sl-thumbs{display:flex;gap:8px;overflow-x:auto;margin-top:12px}
.cf-sl-thumb{flex:0 0 76px;height:48px;border-radius:6px;overflow:hidden;border:2px solid transparent;padding:0;cursor:pointer;opacity:.6;background:#27272a}
.cf-sl-thumb.is-active{border-color:#c2410c;opacity:1}
.cf-sl-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.cf-sl-prog{position:absolute;top:0;left:0;right:0;height:3px;background:rgba(255,255,255,.15);z-index:10}
.cf-sl-prog>span{display:block;height:100%;background:#c2410c;transform-origin:left;transform:scaleX(0)}
.cf-sl-cnt{position:absolute;top:12px;right:14px;z-index:10;font:500 11px/1 ui-monospace,monospace;color:#fff;background:rgba(9,9,11,.5);padding:5px 8px;border-radius:4px}
@keyframes cfSlProg{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@media(prefers-reduced-motion:reduce){.cf-sl-slide,.cf-sl-track{transition:none!important}.cf-sl-prog>span{animation:none!important}}
`;

export const SLIDER_RUNTIME_JS = `
(function(){
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.cf-slider').forEach(function(root){
    var vp = root.querySelector('.cf-sl-vp');
    var track = root.querySelector('.cf-sl-track');
    var slides = Array.prototype.slice.call(root.querySelectorAll('.cf-sl-slide'));
    var dots = Array.prototype.slice.call(root.querySelectorAll('.cf-sl-dot'));
    var thumbs = Array.prototype.slice.call(root.querySelectorAll('.cf-sl-thumb'));
    var counter = root.querySelector('.cf-sl-cnt');
    var prog = root.querySelector('.cf-sl-prog > span');
    var prev = root.querySelector('[data-sl-prev]');
    var next = root.querySelector('[data-sl-next]');
    if(!vp || slides.length < 2) return;
    var mode = root.getAttribute('data-mode') || 'stage';
    var center = root.getAttribute('data-center') === '1';
    var loop = root.getAttribute('data-loop') === '1';
    var autoplay = root.getAttribute('data-autoplay') === '1';
    var delay = parseInt(root.getAttribute('data-delay') || '5500', 10);
    var dur = reduce ? 0 : parseInt(root.getAttribute('data-dur') || '650', 10);
    var ease = root.getAttribute('data-ease') || 'cubic-bezier(0.22,1,0.36,1)';
    var parallax = !reduce && root.getAttribute('data-parallax') === '1';
    var pInt = parseFloat(root.getAttribute('data-p-int') || '0.35');
    var idx = 0, paused = false, timer = null, startX = null, dx = 0;

    function vars(){
      var cs = getComputedStyle(root);
      return {
        spv: Math.max(1, parseInt(cs.getPropertyValue('--spv') || '1', 10)),
        peek: Math.max(0, parseFloat(cs.getPropertyValue('--peek') || '0')),
        gap: Math.max(0, parseFloat(cs.getPropertyValue('--gap') || '0'))
      };
    }

    function layout(noAnim){
      var v = vars();
      var maxIdx = mode === 'track' ? (center ? slides.length - 1 : Math.max(0, slides.length - v.spv)) : slides.length - 1;
      if(idx > maxIdx) idx = maxIdx;
      if(mode === 'track' && track){
        var w = vp.clientWidth || 960;
        var sw = center
          ? Math.max(160, (w - (v.peek > 0 ? v.peek * 2 : w * 0.16) - v.gap * (v.spv - 1)) / v.spv)
          : Math.max(160, v.peek > 0 ? (w - v.peek - v.gap * v.spv) / v.spv : (w - v.gap * (v.spv - 1)) / v.spv);
        var shift = -idx * (sw + v.gap) + (center ? (w - (sw * v.spv + v.gap * (v.spv - 1))) / 2 : 0) + dx;
        slides.forEach(function(s, i){
          s.style.width = sw + 'px';
          var vis = i >= idx && i < idx + v.spv;
          if(center){ s.style.transform = vis ? 'scale(1)' : 'scale(.93)'; s.style.opacity = vis ? '1' : '.72'; }
        });
        track.style.transition = noAnim ? 'none' : 'transform ' + dur + 'ms ' + ease;
        track.style.transform = 'translate3d(' + shift + 'px,0,0)';
      } else {
        slides.forEach(function(s, i){ s.classList.toggle('is-active', i === idx); });
      }
      dots.forEach(function(d, i){ d.classList.toggle('is-active', i === idx); d.setAttribute('aria-selected', i === idx ? 'true' : 'false'); });
      thumbs.forEach(function(t, i){ t.classList.toggle('is-active', i === idx); });
      if(counter) counter.textContent = String(idx + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
      if(prog && autoplay && !reduce){
        prog.style.animation = 'none';
        void prog.offsetWidth;
        prog.style.animation = 'cfSlProg ' + delay + 'ms linear forwards';
        prog.style.animationPlayState = paused ? 'paused' : 'running';
      }
    }

    function go(n){
      var v = vars();
      var maxIdx = mode === 'track' ? (center ? slides.length - 1 : Math.max(0, slides.length - v.spv)) : slides.length - 1;
      if(loop){ idx = n > maxIdx ? 0 : (n < 0 ? maxIdx : n); }
      else { idx = Math.max(0, Math.min(maxIdx, n)); }
      layout(false);
    }

    if(prev) prev.addEventListener('click', function(){ go(idx - 1); });
    if(next) next.addEventListener('click', function(){ go(idx + 1); });
    dots.forEach(function(d, i){ d.addEventListener('click', function(){ go(i); }); });
    thumbs.forEach(function(t, i){ t.addEventListener('click', function(){ go(i); }); });
    root.addEventListener('keydown', function(e){
      if(e.key === 'ArrowRight') go(idx + 1);
      else if(e.key === 'ArrowLeft') go(idx - 1);
    });
    root.addEventListener('mouseenter', function(){ paused = true; if(prog) prog.style.animationPlayState = 'paused'; });
    root.addEventListener('mouseleave', function(){ paused = false; if(prog) prog.style.animationPlayState = 'running'; });
    vp.addEventListener('pointerdown', function(e){ if(e.target.closest('a,button')) return; startX = e.clientX; dx = 0; });
    vp.addEventListener('pointermove', function(e){ if(startX === null) return; dx = e.clientX - startX; if(mode === 'track') layout(true); });
    function end(){ if(startX === null) return; var d = dx; startX = null; dx = 0; if(d <= -60) go(idx + 1); else if(d >= 60) go(idx - 1); else layout(false); }
    vp.addEventListener('pointerup', end); vp.addEventListener('pointercancel', end);
    if(autoplay && !reduce){
      timer = setInterval(function(){ if(!paused && document.visibilityState === 'visible') go(idx + 1); }, delay);
    }
    if(parallax){
      var raf = 0;
      function pRun(){
        raf = 0;
        var rect = root.getBoundingClientRect();
        var vh = window.innerHeight || 800;
        var n = Math.max(-1.2, Math.min(1.2, (rect.top + rect.height/2 - vh/2) / vh));
        slides.forEach(function(s){
          var img = s.querySelector('.cf-sl-bg img');
          if(!img) return;
          var sp = parseFloat(img.getAttribute('data-ps') || '0.25');
          img.style.transform = 'translate3d(0,' + (n * sp * pInt * 140) + 'px,0) scale(1.16)';
        });
      }
      window.addEventListener('scroll', function(){ if(!raf) raf = requestAnimationFrame(pRun); }, { passive: true });
      pRun();
    }
    if(typeof ResizeObserver !== 'undefined') new ResizeObserver(function(){ layout(true); }).observe(vp);
    else window.addEventListener('resize', function(){ layout(true); });
    layout(true);
  });
})();
`;

export function buildSliderCssVars(safeId: string, p: SliderProps): string {
  const bps: { bp: 'mobile' | 'tablet' | 'desktop' | 'ultrawide'; media?: string }[] = [
    { bp: 'mobile' },
    { bp: 'tablet', media: '@media (min-width: 640px)' },
    { bp: 'desktop', media: '@media (min-width: 1024px)' },
    { bp: 'ultrawide', media: '@media (min-width: 1440px)' },
  ];
  return bps
    .map(({ bp, media }) => {
      const spv = resolveResponsive(p.slidesPerView, bp);
      const peek = resolveResponsive(p.peekPx, bp);
      const gap = resolveResponsive(p.gapPx, bp);
      const h = resolveResponsive(p.heightPx, bp);
      const r = resolveResponsive(p.slideRadius, bp);
      const cp = resolveResponsive(p.contentPadding, bp);
      const decl = `.blk-${safeId} .cf-slider{--spv:${spv};--peek:${peek}px;--gap:${gap}px;--h:${h}px;--r:${r}px;--cp:${cp}px;--dur:${p.durationMs}ms;--ease:${p.easing};}`;
      return media ? `${media}{${decl}}` : decl;
    })
    .join('');
}

export function renderSliderHtml(p: SliderProps, theme: SiteTheme): string {
  const slides = p.slides || [];
  if (slides.length === 0) return '';
  const spvD = resolveResponsive(p.slidesPerView, 'desktop');
  const peekD = resolveResponsive(p.peekPx, 'desktop');
  const isTrack = p.transition === 'slide' || spvD > 1 || peekD > 0 || p.centerMode;

  const slidesHtml = slides
    .map((s, idx) => {
      const align = s.contentAlign === 'center' ? 'center' : s.contentAlign === 'right' ? 'flex-end' : 'flex-start';
      const justify = s.verticalAlign === 'center' ? 'center' : s.verticalAlign === 'end' ? 'flex-end' : 'flex-start';
      const textAlign = s.contentAlign;
      const Tag = p.usePrimaryHeading && idx === 0 ? 'h1' : 'h2';
      const bg = s.gradientEnabled
        ? `background:linear-gradient(${s.gradientAngle}deg,${esc(s.gradientFrom)},${esc(s.gradientTo)});`
        : `background-color:${esc(s.backgroundColor || '#18181b')};`;
      const imgAttrs = `src="${safeHref(s.imageUrl)}" alt="${esc(s.imageAlt)}" loading="${idx === 0 || !p.lazyLoad ? 'eager' : 'lazy'}" decoding="${idx === 0 ? 'sync' : 'async'}" fetchpriority="${idx === 0 ? 'high' : 'auto'}" data-ps="${s.parallaxSpeed ?? 0.25}"`;
      const scrim =
        s.overlayOpacity > 0
          ? `<div class="cf-sl-scrim" style="background:${esc(s.overlayColor || '#09090b')};opacity:${s.overlayOpacity};"></div>`
          : '';
      return `<article class="cf-sl-slide${idx === 0 ? ' is-active' : ''}" style="${bg}">
        ${s.imageUrl ? `<div class="cf-sl-bg" aria-hidden="true"><img ${imgAttrs} style="object-fit:${s.imageFit || 'cover'};object-position:${s.imagePosition || 'center'};" /></div>` : ''}
        ${scrim}
        <div class="cf-sl-content" style="align-items:${align};justify-content:${justify};text-align:${textAlign};">
          <div style="max-width:${p.contentMaxWidth || 680}px;width:100%;">
            ${s.kicker ? `<p style="margin:0 0 8px;font-size:12px;color:${esc(s.textColor || '#e4e4e7')};opacity:.9;">${esc(s.kicker)}</p>` : ''}
            <${Tag} style="margin:0 0 12px;font-family:'${esc(theme.headingFont)}',sans-serif;font-size:clamp(22px,3.2vw,44px);line-height:1.12;color:${esc(s.headingColor || '#fff')};">${esc(s.heading)}</${Tag}>
            ${s.body ? `<div class="rich-content" style="margin:0 0 18px;font-size:15px;line-height:1.6;color:${esc(s.textColor || '#e4e4e7')};">${renderContentHtml(s.body)}</div>` : ''}
            ${s.primaryLabel ? `<a href="${safeHref(s.primaryHref)}" style="display:inline-block;padding:10px 18px;border-radius:6px;background:${esc(s.accentColor || theme.accentColor)};color:#fff;text-decoration:none;font-size:13px;font-weight:600;">${esc(s.primaryLabel)}</a>` : ''}
          </div>
        </div>
      </article>`;
    })
    .join('');

  const arrows =
    p.arrowStyle !== 'none' && slides.length > 1
      ? `<div class="cf-sl-nav"><button type="button" class="cf-sl-btn" data-sl-prev aria-label="Previous slide">&lsaquo;</button><button type="button" class="cf-sl-btn" data-sl-next aria-label="Next slide">&rsaquo;</button></div>`
      : '';

  const dotsOutside = p.dotsPosition === 'outside';
  const dotsHtml =
    p.dotsStyle !== 'none' && slides.length > 1
      ? `<div class="cf-sl-dots ${dotsOutside ? 'is-out' : 'is-in'}" role="tablist">${slides
          .map((_, i) => {
            const shape =
              p.dotsStyle === 'lines' || p.dotsStyle === 'bars'
                ? `width:${i === 0 ? 28 : 14}px;height:6px;border-radius:999px;`
                : `width:10px;height:10px;border-radius:999px;`;
            return `<button type="button" role="tab" aria-label="Slide ${i + 1}" class="cf-sl-dot${i === 0 ? ' is-active' : ''}" style="${shape}"></button>`;
          })
          .join('')}</div>`
      : '';

  const thumbsHtml =
    p.showThumbnails && slides.length > 1
      ? `<div class="cf-sl-thumbs">${slides
          .map(
            (s, i) =>
              `<button type="button" class="cf-sl-thumb${i === 0 ? ' is-active' : ''}" aria-label="Go to slide ${i + 1}">${s.imageUrl ? `<img src="${safeHref(s.thumbnailUrl || s.imageUrl)}" alt="" loading="lazy" decoding="async" />` : ''}</button>`,
          )
          .join('')}</div>`
      : '';

  const counterHtml =
    p.showSlideCounter && slides.length > 1
      ? `<div class="cf-sl-cnt">01 / ${String(slides.length).padStart(2, '0')}</div>`
      : '';

  const progHtml =
    p.showProgressBar && p.autoplay && slides.length > 1
      ? `<div class="cf-sl-prog" aria-hidden="true"><span></span></div>`
      : '';

  const inner = isTrack
    ? `<div class="cf-sl-track">${slidesHtml}</div>`
    : `<div class="cf-sl-stage" style="position:relative;width:100%;height:100%;">${slidesHtml}</div>`;

  return `<div class="cf-slider" role="region" aria-roledescription="carousel" aria-label="${esc(p.ariaLabel || 'Slider')}" tabindex="0" data-mode="${isTrack ? 'track' : 'stage'}" data-center="${p.centerMode ? '1' : '0'}" data-loop="${p.loop ? '1' : '0'}" data-autoplay="${p.autoplay ? '1' : '0'}" data-delay="${p.autoplayDelayMs || 5500}" data-dur="${p.durationMs || 650}" data-ease="${esc(p.easing)}" data-parallax="${p.parallaxEnabled ? '1' : '0'}" data-p-int="${p.parallaxIntensity ?? 0.35}">
    <div class="cf-sl-vp">${inner}${progHtml}${counterHtml}${arrows}${dotsOutside ? '' : dotsHtml}</div>
    ${dotsOutside ? dotsHtml : ''}
    ${thumbsHtml}
  </div>`;
}
