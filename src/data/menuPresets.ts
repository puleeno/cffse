import { STARTER_ASSETS } from './assets';
import type {
  HeaderMobileConfig,
  HeaderPart,
  HeaderStyleConfig,
  MenuIconKey,
  MenuPreset,
  NavItem,
  NavSubItem,
  SubmenuItemType,
} from '../types/site';

export interface MenuPresetMeta {
  id: MenuPreset;
  label: string;
  description: string;
}

export const MENU_PRESETS: MenuPresetMeta[] = [
  { id: 'classic', label: 'Classic Clean', description: 'Logo left, nav center, CTA right' },
  { id: 'centered', label: 'Centered Brand', description: 'Logo centered with balanced nav' },
  { id: 'split', label: 'Split Nav', description: 'Menu left, compact right actions' },
  { id: 'floating_pill', label: 'Floating Pill', description: 'Elevated rounded bar with margin' },
  { id: 'glass', label: 'Glass Blur', description: 'Translucent sticky frosted header' },
  { id: 'dark_bar', label: 'Dark Editorial', description: 'High-contrast charcoal navigation' },
];

export const MENU_ICON_OPTIONS: { key: MenuIconKey; label: string }[] = [
  { key: 'none', label: 'No icon' },
  { key: 'layers', label: 'Layers' },
  { key: 'zap', label: 'Zap' },
  { key: 'globe', label: 'Globe' },
  { key: 'database', label: 'Database' },
  { key: 'image', label: 'Image' },
  { key: 'code', label: 'Code' },
  { key: 'shield', label: 'Shield' },
  { key: 'book', label: 'Book' },
  { key: 'sparkles', label: 'Sparkles' },
  { key: 'rocket', label: 'Rocket' },
  { key: 'compass', label: 'Compass' },
  { key: 'mail', label: 'Mail' },
];

export const DEFAULT_HEADER_STYLE: HeaderStyleConfig = {
  preset: 'classic',
  heightPx: 64,
  navAlign: 'center',
  itemGapPx: 24,
  itemRadiusPx: 6,
  hoverStyle: 'color',
  submenuShadow: 'lg',
  submenuRadiusPx: 12,
  glassBlur: false,
  showBorderBottom: true,
};

export const DEFAULT_MOBILE_CONFIG: HeaderMobileConfig = {
  breakpoint: 'mobile',
  drawerStyle: 'slide-right',
  hamburgerStyle: 'lines',
  hamburgerLabel: 'Menu',
  showLogoInDrawer: true,
  showCtaInDrawer: true,
  showCtaInTopBar: true,
  showDescriptions: true,
  showBadges: true,
  accordionSubmenus: true,
  lazyLoadImages: true,
  backdropBlur: true,
};

export function resolveHeaderStyle(header: HeaderPart): HeaderStyleConfig {
  return { ...DEFAULT_HEADER_STYLE, ...(header.styleConfig ?? {}) };
}

export function resolveMobileConfig(header: HeaderPart): HeaderMobileConfig {
  return { ...DEFAULT_MOBILE_CONFIG, ...(header.mobileConfig ?? {}) };
}

export function applyMenuPreset(header: HeaderPart, preset: MenuPreset): HeaderPart {
  const current = resolveHeaderStyle(header);
  switch (preset) {
    case 'classic':
      return {
        ...header,
        styleConfig: {
          ...current,
          preset,
          heightPx: 64,
          navAlign: 'center',
          itemGapPx: 24,
          hoverStyle: 'color',
          backgroundColor: undefined,
          textColor: undefined,
          mutedColor: undefined,
          borderColor: undefined,
          glassBlur: false,
          showBorderBottom: true,
          submenuRadiusPx: 10,
          submenuShadow: 'md',
        },
      };
    case 'centered':
      return {
        ...header,
        styleConfig: {
          ...current,
          preset,
          heightPx: 72,
          navAlign: 'left',
          itemGapPx: 20,
          hoverStyle: 'underline',
          backgroundColor: undefined,
          textColor: undefined,
          mutedColor: undefined,
          borderColor: undefined,
          glassBlur: false,
          showBorderBottom: true,
          submenuRadiusPx: 12,
          submenuShadow: 'lg',
        },
      };
    case 'split':
      return {
        ...header,
        styleConfig: {
          ...current,
          preset,
          heightPx: 60,
          navAlign: 'left',
          itemGapPx: 18,
          hoverStyle: 'pill',
          backgroundColor: undefined,
          textColor: undefined,
          mutedColor: undefined,
          borderColor: undefined,
          glassBlur: false,
          showBorderBottom: true,
          submenuRadiusPx: 10,
          submenuShadow: 'md',
        },
      };
    case 'floating_pill':
      return {
        ...header,
        sticky: true,
        styleConfig: {
          ...current,
          preset,
          heightPx: 56,
          navAlign: 'center',
          itemGapPx: 14,
          itemRadiusPx: 999,
          hoverStyle: 'pill',
          backgroundColor: '#ffffff',
          textColor: '#18181b',
          mutedColor: '#52525b',
          borderColor: '#e4e4e7',
          glassBlur: true,
          showBorderBottom: false,
          submenuRadiusPx: 16,
          submenuShadow: 'lg',
        },
      };
    case 'glass':
      return {
        ...header,
        sticky: true,
        styleConfig: {
          ...current,
          preset,
          heightPx: 64,
          navAlign: 'center',
          itemGapPx: 24,
          hoverStyle: 'pill',
          backgroundColor: 'rgba(255,255,255,0.78)',
          textColor: '#18181b',
          mutedColor: '#52525b',
          borderColor: 'rgba(228,228,231,0.7)',
          glassBlur: true,
          showBorderBottom: true,
          submenuRadiusPx: 14,
          submenuShadow: 'lg',
        },
      };
    case 'dark_bar':
      return {
        ...header,
        styleConfig: {
          ...current,
          preset,
          heightPx: 64,
          navAlign: 'center',
          itemGapPx: 24,
          hoverStyle: 'underline',
          backgroundColor: '#18181b',
          textColor: '#fafafa',
          mutedColor: '#a1a1aa',
          borderColor: '#27272a',
          glassBlur: false,
          showBorderBottom: true,
          submenuRadiusPx: 12,
          submenuShadow: 'lg',
        },
      };
  }
}

export function createSubItem(type: SubmenuItemType, index: number): NavSubItem {
  const id = `sub-${Date.now().toString(36)}-${index}-${Math.floor(Math.random() * 999)}`;
  switch (type) {
    case 'heading':
      return { id, type: 'heading', label: 'Section group', slug: '#' };
    case 'divider':
      return { id, type: 'divider', label: '', slug: '#' };
    case 'cta':
      return {
        id,
        type: 'cta',
        label: 'Explore docs',
        slug: '/architecture',
        description: 'Read the full edge deployment guide',
        icon: 'rocket',
      };
    case 'card':
      return {
        id,
        type: 'card',
        label: 'Edge Showcase',
        slug: '/architecture',
        description: 'Zero-CLS layouts compiled straight to Cloudflare KV.',
        imageUrl: STARTER_ASSETS.cardModularBlocks,
        badge: 'New',
        icon: 'sparkles',
      };
    case 'link':
    default:
      return {
        id,
        type: 'link',
        label: `Sub item ${index}`,
        slug: '/architecture',
        description: 'Short helpful subtitle for visitors',
        icon: 'layers',
      };
  }
}

export function createSampleMegaSubmenu(): Partial<NavItem> {
  return {
    submenuLayout: 'mega',
    submenuColumns: 2,
    submenuWidth: 'lg',
    submenuTrigger: 'hover',
    submenuPromo: {
      enabled: true,
      title: 'cffse Edge Studio',
      body: 'Biên tập toàn bộ website trực quan, biên dịch HTML tĩnh lên Cloudflare D1, KV & R2.',
      imageUrl: STARTER_ASSETS.cffseEdgeNetwork,
      ctaLabel: 'Khám phá kiến trúc',
      ctaSlug: '/architecture',
    },
    children: [
      {
        id: 'sub-mega-editor',
        type: 'link',
        label: 'Visual Editor 4 Breakpoint',
        slug: '/architecture',
        description: 'Liên kết & tùy biến Mobile, Tablet, Desktop, Ultrawide',
        icon: 'layers',
        badge: 'Core',
      },
      {
        id: 'sub-mega-slider',
        type: 'link',
        label: 'Master Slider Studio',
        slug: '/sliders',
        description: '6 preset, carousel, peek, parallax & Ken Burns',
        icon: 'sparkles',
        badge: 'Pro',
      },
      {
        id: 'sub-mega-menu',
        type: 'link',
        label: 'Menu Builder đa tầng',
        slug: '/sliders',
        description: 'Mega menu, flyout 3 cấp, grid & mobile drawer',
        icon: 'compass',
        badge: 'New',
      },
      {
        id: 'sub-mega-rich',
        type: 'link',
        label: 'WYSIWYG Markdown & HTML',
        slug: '/architecture',
        description: 'Soạn thảo song song trực quan, Markdown và mã HTML',
        icon: 'code',
      },
    ],
  };
}

export function createSampleFlyoutSubmenu(): Partial<NavItem> {
  return {
    submenuLayout: 'flyout',
    submenuColumns: 1,
    submenuWidth: 'md',
    submenuTrigger: 'hover',
    children: [
      {
        id: 'sub-fly-edge',
        type: 'link',
        label: 'Hạ tầng Cloudflare',
        slug: '/architecture',
        description: 'D1 SQL, KV cache & R2 zero-egress',
        icon: 'database',
        children: [
          {
            id: 'sub-fly-d1',
            type: 'link',
            label: 'Cloudflare D1 Database',
            slug: '/architecture',
            description: 'Lưu trang, block JSON và bản chụp phiên bản',
            icon: 'database',
            badge: 'SQL',
          },
          {
            id: 'sub-fly-kv',
            type: 'link',
            label: 'Cloudflare KV Edge Cache',
            slug: '/architecture',
            description: 'Phục vụ HTML biên dịch sẵn dưới 20ms',
            icon: 'zap',
          },
          {
            id: 'sub-fly-r2',
            type: 'link',
            label: 'Cloudflare R2 Storage',
            slug: '/architecture',
            description: 'Kho ảnh và tài nguyên không phí egress',
            icon: 'image',
          },
        ],
      },
      {
        id: 'sub-fly-seo',
        type: 'link',
        label: 'SEO & Core Web Vitals',
        slug: '/architecture',
        description: 'CLS = 0, HTML ngữ nghĩa & LCP tối ưu',
        icon: 'rocket',
        children: [
          {
            id: 'sub-fly-cwv',
            type: 'link',
            label: 'Tối ưu 100/100 Web Vitals',
            slug: '/sliders',
            description: 'Lazy load slide phụ, ưu tiên LCP slide đầu',
            icon: 'sparkles',
            badge: '100',
          },
          {
            id: 'sub-fly-html',
            type: 'link',
            label: 'Biên dịch HTML tĩnh',
            slug: '/architecture',
            description: 'Không nhồi runtime JS nặng ra frontend',
            icon: 'code',
          },
        ],
      },
      {
        id: 'sub-fly-security',
        type: 'link',
        label: 'Bảo mật mặc định',
        slug: '/architecture',
        description: 'PASETO v4.local & bcrypt cost 12',
        icon: 'shield',
        children: [
          {
            id: 'sub-fly-paseto',
            type: 'link',
            label: 'PASETO v4.local Session',
            slug: '/architecture',
            description: 'Mã hóa XChaCha20 + BLAKE2b trong HttpOnly cookie',
            icon: 'shield',
            badge: 'v4',
          },
          {
            id: 'sub-fly-bcrypt',
            type: 'link',
            label: 'Băm mật khẩu bcrypt',
            slug: '/architecture',
            description: 'Không lưu mật khẩu gốc ở bất kỳ tầng nào',
            icon: 'shield',
          },
        ],
      },
      { id: 'sub-fly-div', type: 'divider', label: '', slug: '#' },
      {
        id: 'sub-fly-cta',
        type: 'cta',
        label: 'Xem tài liệu triển khai',
        slug: '/architecture',
        description: 'Hướng dẫn chạy trên cffse.pages.dev',
        icon: 'book',
      },
    ],
  };
}

export function createSampleSliderDropdown(): Partial<NavItem> {
  return {
    submenuLayout: 'dropdown',
    submenuColumns: 1,
    submenuWidth: 'md',
    submenuTrigger: 'hover',
    children: [
      {
        id: 'sub-sld-card',
        type: 'card',
        label: 'Bộ sưu tập Master Slider',
        slug: '/sliders',
        description: 'Xem trực tiếp 3 chế độ: Hero Showcase, Carousel và Editorial Split.',
        imageUrl: STARTER_ASSETS.cffseSpeedMotion,
        badge: 'Live',
        icon: 'sparkles',
      },
      {
        id: 'sub-sld-peek',
        type: 'link',
        label: 'Peek / Center Showcase',
        slug: '/',
        description: 'Trượt giữa màn hình hé lộ 2 slide kế cận',
        icon: 'layers',
      },
      {
        id: 'sub-sld-parallax',
        type: 'link',
        label: 'Parallax & Thumbnails',
        slug: '/sliders',
        description: 'Hiệu ứng chiều sâu mượt bằng GPU transform',
        icon: 'zap',
      },
    ],
  };
}
