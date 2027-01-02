import { resolveHeaderStyle, resolveMobileConfig } from '../data/menuPresets';
import type { HeaderPart, NavSubItem, SiteTheme } from '../types/site';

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

export function buildMenuCss(header: HeaderPart, theme: SiteTheme, maxW: string): string {
  const s = resolveHeaderStyle(header);
  const m = resolveMobileConfig(header);
  const isDark = s.preset === 'dark_bar';
  const bg = s.backgroundColor || (isDark ? '#18181b' : theme.backgroundColor);
  const fg = s.textColor || (isDark ? '#fafafa' : theme.textColor);
  const muted = s.mutedColor || (isDark ? '#a1a1aa' : theme.mutedColor);
  const accent = s.accentColor || theme.accentColor;
  const border = s.borderColor || (isDark ? '#27272a' : '#e4e4e7');
  const panelBg = isDark ? '#18181b' : '#ffffff';
  const panelFg = isDark ? '#fafafa' : '#18181b';
  const bpMax = m.breakpoint === 'tablet' ? '1023px' : '639px';
  const drawerBg = m.drawerBackgroundColor || panelBg;
  const drawerFg = m.drawerTextColor || panelFg;

  return `
.cf-hdr{height:${s.heightPx}px;background:${bg};color:${fg};${s.showBorderBottom ? `border-bottom:1px solid ${border};` : ''}${s.glassBlur ? 'backdrop-filter:blur(12px);' : ''}${header.sticky ? 'position:sticky;top:0;z-index:30;' : 'position:relative;z-index:20;'}}
.cf-hdr-in{max-width:${maxW};margin:0 auto;height:${s.heightPx}px;padding:0 24px;display:flex;align-items:center;justify-content:space-between;gap:24px;}
.cf-nav{display:flex;align-items:center;gap:${s.itemGapPx}px;flex:1;justify-content:${s.navAlign === 'left' ? 'flex-start' : s.navAlign === 'right' ? 'flex-end' : 'center'};}
.cf-nav-item{position:relative;}
.cf-nav-link{display:inline-flex;align-items:center;gap:6px;color:${muted};text-decoration:none;font-size:14px;font-weight:500;white-space:nowrap;border-radius:${s.itemRadiusPx}px;padding:6px 10px;transition:all .15s ease;}
.cf-nav-link:hover{color:${fg};${s.hoverStyle === 'underline' ? 'text-decoration:underline;text-underline-offset:6px;' : s.hoverStyle === 'pill' ? `background:${isDark ? '#27272a' : '#f4f4f5'};` : ''}}
.cf-sub{position:absolute;top:100%;left:0;padding-top:8px;opacity:0;visibility:hidden;transform:translate3d(0,6px,0);transition:opacity .16s ease,transform .16s ease,visibility .16s ease;z-index:50;}
.cf-sub.is-wide{left:50%;transform:translate3d(-50%,6px,0);}
.cf-nav-item:hover>.cf-sub,.cf-nav-item:focus-within>.cf-sub,.cf-nav-item.is-open>.cf-sub{opacity:1;visibility:visible;transform:translate3d(0,0,0);}
.cf-nav-item:hover>.cf-sub.is-wide,.cf-nav-item:focus-within>.cf-sub.is-wide,.cf-nav-item.is-open>.cf-sub.is-wide{transform:translate3d(-50%,0,0);}
.cf-sub-box{background:${panelBg};color:${panelFg};border:1px solid ${border};border-radius:${s.submenuRadiusPx}px;padding:12px;box-shadow:0 18px 44px rgba(0,0,0,.14);min-width:240px;}
.cf-sub-grid{display:grid;gap:6px;}
.cf-sub-a{display:block;padding:8px 10px;border-radius:6px;color:${panelFg};text-decoration:none;font-size:13px;}
.cf-sub-a:hover{background:${isDark ? '#27272a' : '#f4f4f5'};}
.cf-sub-desc{display:block;font-size:11px;color:${muted};margin-top:2px;}
.cf-sub-hd{padding:6px 10px 2px;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;color:${muted};}
.cf-sub-div{border:0;border-top:1px solid ${border};margin:6px 0;}
.cf-badge{display:inline-block;padding:1px 5px;font-size:9px;font-weight:600;border-radius:4px;background:${accent};color:#fff;}
.cf-fly{position:relative;}
.cf-fly-panel{position:absolute;left:100%;top:0;margin-left:6px;min-width:200px;background:${panelBg};border:1px solid ${border};border-radius:${s.submenuRadiusPx}px;padding:6px;box-shadow:0 14px 36px rgba(0,0,0,.14);opacity:0;visibility:hidden;transform:translate3d(4px,0,0);transition:all .15s ease;}
.cf-fly:hover>.cf-fly-panel,.cf-fly:focus-within>.cf-fly-panel{opacity:1;visibility:visible;transform:translate3d(0,0,0);}
.cf-mob-btn{display:none;align-items:center;gap:6px;padding:7px 10px;border:1px solid ${border};border-radius:6px;background:transparent;color:${fg};cursor:pointer;font-size:12px;font-weight:500;}
.cf-mob-drawer{display:none;position:fixed;inset:0;z-index:60;}
.cf-mob-drawer.is-open{display:flex;}
.cf-mob-backdrop{position:absolute;inset:0;background:rgba(9,9,11,.45);${m.backdropBlur ? 'backdrop-filter:blur(2px);' : ''}}
.cf-mob-panel{position:relative;z-index:1;width:${m.drawerStyle === 'fullscreen' ? '100%' : '86%'};max-width:${m.drawerStyle === 'fullscreen' ? 'none' : '380px'};height:100%;background:${drawerBg};color:${drawerFg};${m.drawerStyle === 'slide-left' ? 'margin-right:auto;' : 'margin-left:auto;'}display:flex;flex-direction:column;overflow-y:auto;}
.cf-mob-acc-btn{background:transparent;border:0;color:${drawerFg};padding:8px;cursor:pointer;font-size:14px;}
.cf-mob-sub{display:none;padding:0 0 10px 12px;}
.cf-mob-sub.is-open{display:block;}
@media (max-width:${bpMax}){.cf-nav{display:none!important;}.cf-mob-btn{display:inline-flex!important;}${!m.showCtaInTopBar ? '.cf-hdr-cta{display:none!important;}' : ''}}
@media (prefers-reduced-motion:reduce){.cf-sub,.cf-fly-panel,.cf-nav-link{transition:none!important;}}
`;
}

export const MENU_RUNTIME_JS = `
(function(){
  var btn = document.querySelector('[data-cf-mob-open]');
  var drawer = document.querySelector('[data-cf-mob-drawer]');
  var closeBtns = document.querySelectorAll('[data-cf-mob-close]');
  function setMob(open){
    if(!drawer) return;
    drawer.classList.toggle('is-open', open);
    if(btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if(btn) btn.addEventListener('click', function(){ setMob(!drawer.classList.contains('is-open')); });
  closeBtns.forEach(function(el){ el.addEventListener('click', function(){ setMob(false); }); });
  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape'){
      setMob(false);
      document.querySelectorAll('.cf-nav-item.is-open').forEach(function(n){ n.classList.remove('is-open'); });
    }
  });
  document.querySelectorAll('[data-cf-acc]').forEach(function(b){
    b.addEventListener('click', function(){
      var target = document.getElementById(b.getAttribute('data-cf-acc'));
      if(!target) return;
      var open = target.classList.toggle('is-open');
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });
  document.querySelectorAll('[data-cf-click-toggle]').forEach(function(a){
    a.addEventListener('click', function(e){
      var item = a.closest('.cf-nav-item');
      if(!item) return;
      e.preventDefault();
      var open = !item.classList.contains('is-open');
      document.querySelectorAll('.cf-nav-item.is-open').forEach(function(n){ n.classList.remove('is-open'); });
      if(open) item.classList.add('is-open');
    });
  });
})();
`;

function renderSubItemHtml(sub: NavSubItem, isFlyout: boolean): string {
  if (sub.type === 'divider') return '<hr class="cf-sub-div" />';
  if (sub.type === 'heading') return `<div class="cf-sub-hd">${esc(sub.label)}</div>`;
  const hasNested = isFlyout && sub.children && sub.children.length > 0;
  const badge = sub.badge ? ` <span class="cf-badge">${esc(sub.badge)}</span>` : '';
  const desc = sub.description ? `<span class="cf-sub-desc">${esc(sub.description)}</span>` : '';
  const img =
    sub.type === 'card' && sub.imageUrl
      ? `<img src="${safeHref(sub.imageUrl)}" alt="${esc(sub.label)}" loading="lazy" decoding="async" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:4px;margin-bottom:6px;display:block;" />`
      : '';
  const inner = `<a class="cf-sub-a" href="${safeHref(sub.slug)}">${img}<strong>${esc(sub.label)}</strong>${badge}${desc}</a>`;
  if (!hasNested) return inner;
  const nestedHtml = (sub.children ?? [])
    .map((c) => `<a class="cf-sub-a" href="${safeHref(c.slug)}">${esc(c.label)}</a>`)
    .join('');
  return `<div class="cf-fly">${inner}<div class="cf-fly-panel">${nestedHtml}</div></div>`;
}

export function renderHeaderHtml(header: HeaderPart, theme: SiteTheme, rad: string): string {
  const s = resolveHeaderStyle(header);
  const m = resolveMobileConfig(header);
  const accent = s.accentColor || theme.accentColor;

  const navHtml = header.navItems
    .map((item) => {
      const hasSub =
        item.submenuLayout && item.submenuLayout !== 'none' && (item.children?.length ?? 0) > 0;
      const isWide = item.submenuLayout === 'mega' || item.submenuLayout === 'grid';
      const cols = item.submenuColumns || 2;
      const widthPx =
        item.submenuWidth === 'md'
          ? '540px'
          : item.submenuWidth === 'lg'
            ? '740px'
            : item.submenuWidth === 'full'
              ? '92vw'
              : '640px';
      const badge = item.badge ? ` <span class="cf-badge">${esc(item.badge)}</span>` : '';
      const clickAttr = hasSub && item.submenuTrigger === 'click' ? ' data-cf-click-toggle="1"' : '';
      const subHtml = hasSub
        ? `<div class="cf-sub${isWide ? ' is-wide' : ''}"${isWide ? ` style="width:${widthPx};max-width:94vw;"` : ''}>
            <div class="cf-sub-box">
              <div class="${isWide ? 'cf-sub-grid' : ''}"${isWide ? ` style="grid-template-columns:repeat(${cols},minmax(0,1fr));"` : ''}>
                ${(item.children ?? []).map((sub) => renderSubItemHtml(sub, item.submenuLayout === 'flyout')).join('')}
              </div>
            </div>
          </div>`
        : '';
      return `<div class="cf-nav-item"><a class="cf-nav-link" href="${safeHref(item.slug)}"${hasSub ? ' aria-haspopup="true"' : ''}${clickAttr}>${esc(item.label)}${badge}${hasSub ? ' <span aria-hidden="true" style="font-size:10px;opacity:.7;">&#9662;</span>' : ''}</a>${subHtml}</div>`;
    })
    .join('');

  const mobileNavHtml = header.navItems
    .map((item, i) => {
      const hasSub =
        item.submenuLayout && item.submenuLayout !== 'none' && (item.children?.length ?? 0) > 0;
      const accId = `cf-mob-sub-${i}`;
      const subHtml = hasSub
        ? `<div id="${accId}" class="cf-mob-sub${m.accordionSubmenus ? '' : ' is-open'}">${(item.children ?? [])
            .filter((sub) => sub.type !== 'divider' && sub.type !== 'heading')
            .map(
              (sub) =>
                `<a href="${safeHref(sub.slug)}" style="display:block;padding:6px 0;font-size:13px;color:inherit;text-decoration:none;">${esc(sub.label)}${m.showDescriptions && sub.description ? `<span class="cf-sub-desc">${esc(sub.description)}</span>` : ''}</a>`,
            )
            .join('')}</div>`
        : '';
      return `<div style="border-bottom:1px solid rgba(128,128,128,.2);padding:4px 0;">
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <a href="${safeHref(item.slug)}" style="flex:1;padding:10px 0;font-size:14px;font-weight:500;color:inherit;text-decoration:none;">${esc(item.label)}</a>
          ${hasSub && m.accordionSubmenus ? `<button type="button" class="cf-mob-acc-btn" data-cf-acc="${accId}" aria-expanded="false" aria-label="Toggle submenu">&#9662;</button>` : ''}
        </div>
        ${subHtml}
      </div>`;
    })
    .join('');

  const cta = header.ctaLabel
    ? `<a class="cf-hdr-cta" href="${safeHref(header.ctaSlug)}" style="padding:9px 16px;background:${accent};color:#fff;text-decoration:none;border-radius:${rad};font-size:13px;font-weight:600;white-space:nowrap;">${esc(header.ctaLabel)}</a>`
    : '';

  return `<header class="cf-hdr">
    <div class="cf-hdr-in">
      <a href="/" style="font-family:'${esc(theme.headingFont)}',sans-serif;font-weight:700;font-size:18px;color:inherit;text-decoration:none;white-space:nowrap;">${esc(header.siteTitle)}</a>
      <nav class="cf-nav" aria-label="Main navigation">${navHtml}</nav>
      <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
        ${cta}
        <button type="button" class="cf-mob-btn" data-cf-mob-open aria-expanded="false" aria-label="Open menu">&#9776;${m.hamburgerStyle === 'label' ? ` ${esc(m.hamburgerLabel)}` : ''}</button>
      </div>
    </div>
  </header>
  <div class="cf-mob-drawer" data-cf-mob-drawer role="dialog" aria-modal="true" aria-label="Mobile menu">
    <div class="cf-mob-backdrop" data-cf-mob-close></div>
    <aside class="cf-mob-panel">
      <div style="display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid rgba(128,128,128,.2);">
        ${m.showLogoInDrawer ? `<strong>${esc(header.siteTitle)}</strong>` : '<span></span>'}
        <button type="button" data-cf-mob-close aria-label="Close menu" style="background:transparent;border:0;color:inherit;font-size:20px;cursor:pointer;">&times;</button>
      </div>
      <nav style="flex:1;padding:12px 20px;" aria-label="Mobile navigation">${mobileNavHtml}</nav>
      ${m.showCtaInDrawer && header.ctaLabel ? `<div style="padding:16px 20px;border-top:1px solid rgba(128,128,128,.2);"><a href="${safeHref(header.ctaSlug)}" style="display:block;text-align:center;padding:10px 16px;background:${accent};color:#fff;text-decoration:none;border-radius:${rad};font-size:14px;font-weight:600;">${esc(header.ctaLabel)}</a></div>` : ''}
    </aside>
  </div>`;
}
