import { STARTER_ASSETS } from './assets';
import {
  createSampleFlyoutSubmenu,
  createSampleMegaSubmenu,
  createSampleSliderDropdown,
} from './menuPresets';
import { applySliderPreset, createDefaultSliderProps } from './sliderPresets';
import { buildKvEntries } from '../utils/compiler';
import type {
  BlockType,
  SiteBlock,
  SiteData,
  SiteSnapshot,
} from '../types/site';

let idCounter = 100;
export function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`;
}

export const BLOCK_LIBRARY: {
  type: BlockType;
  label: string;
  description: string;
  group: 'Layout' | 'Content' | 'Media';
}[] = [
  { type: 'hero', label: 'Hero Section', description: 'Headline, lead text, actions, and wide image', group: 'Layout' },
  { type: 'slider', label: 'Master Slider', description: 'Presets, carousel, peek, parallax, thumbnails & CWV', group: 'Media' },
  { type: 'editorial_split', label: 'Editorial Split', description: 'Two-column image paired with prose', group: 'Layout' },
  { type: 'feature_grid', label: 'Feature Grid', description: 'Structured multi-column capability list', group: 'Layout' },
  { type: 'rich_text', label: 'Text Section', description: 'Heading and multi-paragraph editorial prose', group: 'Content' },
  { type: 'quote', label: 'Pull Quote', description: 'Featured statement with attribution', group: 'Content' },
  { type: 'cta', label: 'Call to Action', description: 'Focused prompt with primary action button', group: 'Content' },
  { type: 'image_banner', label: 'Image Frame', description: 'Full-width photograph with caption', group: 'Media' },
  { type: 'spacer', label: 'Spacer', description: 'Adjustable vertical breathing room', group: 'Layout' },
];

export function createDefaultBlock(type: BlockType): SiteBlock {
  const id = nextId(type);
  switch (type) {
    case 'hero':
      return {
        id,
        type: 'hero',
        props: {
          kicker: 'Full Site Editing trên Cloudflare Edge',
          heading: 'Xây dựng website toàn diện, xuất bản thẳng ra biên toàn cầu',
          body: 'Biên tập bố cục trực quan, quản lý dữ liệu với D1, cache HTML tĩnh trên KV và tối ưu hình ảnh bằng R2 — không còn gánh nặng CMS truyền thống.',
          primaryLabel: 'Khám phá kiến trúc',
          primaryHref: '/architecture',
          secondaryLabel: 'Xem Slider Lab',
          secondaryHref: '/sliders',
          imageUrl: STARTER_ASSETS.cffseEdgeNetwork,
          imageAlt: 'Không gian kiến trúc tối giản với tấm kính mờ và trụ nhôm ánh sáng cam dịu',
        },
        styles: { paddingY: 'lg', background: 'white', align: 'left' },
      };
    case 'slider':
      return {
        id,
        type: 'slider',
        props: createDefaultSliderProps(),
        styles: { paddingY: 'sm', background: 'white', align: 'left' },
      };
    case 'editorial_split':
      return {
        id,
        type: 'editorial_split',
        props: {
          heading: 'Bố cục đồng bộ trên cả 4 breakpoint responsive',
          body: 'Header, footer, bảng màu, font chữ và các khối nội dung luôn liên kết chặt chẽ giữa Mobile, Tablet, Desktop và Ultrawide. Hủy liên kết khi cần tinh chỉnh riêng từng màn hình.',
          linkLabel: 'Xem cách hoạt động',
          linkHref: '/architecture',
          imageUrl: STARTER_ASSETS.cffseDesignStudio,
          imageAlt: 'Bố cục mô-đun đá travertine, khung lưới kim loại và mảng màu terracotta',
          imagePosition: 'right',
        },
        styles: { paddingY: 'md', background: 'subtle', align: 'left' },
      };
    case 'feature_grid':
      return {
        id,
        type: 'feature_grid',
        props: {
          heading: 'Nền tảng sẵn sàng cho tốc độ và SEO',
          subtitle: 'Mỗi thành phần đều ánh xạ gọn gàng tới một dịch vụ Cloudflare native.',
          columns: 3,
          items: [
            { id: nextId('feat'), title: 'D1 Database', description: 'Lưu trữ cấu trúc trang, block JSON, menu đa tầng và lịch sử bản chụp phiên bản.' },
            { id: nextId('feat'), title: 'KV Edge Cache', description: 'Biên dịch sẵn HTML ngữ nghĩa và payload JSON theo đường dẫn để đọc tức thì tại edge.' },
            { id: nextId('feat'), title: 'R2 Storage', description: 'Lưu trữ ảnh và tài nguyên tĩnh với chi phí egress bằng 0.' },
          ],
        },
        styles: { paddingY: 'md', background: 'white', align: 'left' },
      };
    case 'rich_text':
      return {
        id,
        type: 'rich_text',
        props: {
          heading: 'Biên dịch HTML sạch cho Core Web Vitals tối đa',
          body: 'Mọi trang thiết kế trong trình chỉnh sửa đều được xuất ra HTML ngữ nghĩa gọn nhẹ thay vì bundle JavaScript cồng kềnh.\n\nKhi xuất bản, hệ thống tạo một bản chụp phiên bản mới và làm mới các khóa cache KV để người truy cập nhận nội dung mới ngay lập tức.',
        },
        styles: { paddingY: 'md', background: 'white', align: 'left' },
      };
    case 'image_banner':
      return {
        id,
        type: 'image_banner',
        props: {
          imageUrl: STARTER_ASSETS.cardWorkspaceDesk,
          imageAlt: 'Bàn làm việc tối giản với laptop và sổ tay lưới',
          caption: 'Quản lý tài nguyên trong mục Media và gắn trực tiếp vào mọi khối hình ảnh hoặc slider.',
          aspect: 'wide',
        },
        styles: { paddingY: 'sm', background: 'subtle', align: 'left' },
      };
    case 'quote':
      return {
        id,
        type: 'quote',
        props: {
          text: 'Tách biệt giao diện biên tập khỏi lớp HTML tĩnh tại edge giúp website luôn nhanh, dễ kiểm tra và an toàn tuyệt đối.',
          attribution: 'Đội ngũ phát triển cffse',
          role: 'Kiến trúc xuất bản tại biên',
        },
        styles: { paddingY: 'lg', background: 'subtle', align: 'center' },
      };
    case 'cta':
      return {
        id,
        type: 'cta',
        props: {
          heading: 'Sẵn sàng triển khai lên cffse.pages.dev?',
          body: 'Xuất bản bản chụp để tái tạo HTML toàn site, kiểm tra khóa KV, hoặc triển khai ngay trên hạ tầng Cloudflare Pages.',
          buttonLabel: 'Xem hướng dẫn kiến trúc',
          buttonHref: '/architecture',
        },
        styles: { paddingY: 'lg', background: 'dark', align: 'center' },
      };
    case 'spacer':
      return {
        id,
        type: 'spacer',
        props: { height: 48 },
        styles: { paddingY: 'none', background: 'white', align: 'left' },
      };
  }
}

export function createDefaultSiteData(): SiteData {
  const now = new Date().toISOString();

  const homePeekSlider = applySliderPreset(createDefaultSliderProps(), 'peek_center');
  homePeekSlider.ariaLabel = 'Trình diễn các tính năng nổi bật của cffse';

  const homeParallaxSlider = applySliderPreset(createDefaultSliderProps(), 'parallax_banner');
  homeParallaxSlider.ariaLabel = 'Sức mạnh hạ tầng Cloudflare Edge và hiệu năng SEO';
  homeParallaxSlider.slides = [
    {
      id: 'sld-edge-1',
      badge: 'Edge Speed',
      kicker: 'Cloudflare KV + Pages',
      heading: 'Phục vụ nội dung tĩnh tại hơn 300 trung tâm dữ liệu toàn cầu',
      body: 'Trang được biên dịch thành HTML ngữ nghĩa gọn nhẹ, giúp giảm TTFB tối đa và đạt chuẩn SEO ngay từ lần tải đầu tiên.',
      primaryLabel: 'Khám phá kiến trúc',
      primaryHref: '/architecture',
      secondaryLabel: 'Bắt đầu ngay',
      secondaryHref: '/contact',
      imageUrl: STARTER_ASSETS.cffseSpeedMotion,
      imageAlt: 'Dải bê tông trắng đón ánh nắng chiều tượng trưng cho tốc độ mượt mà',
      backgroundColor: '#0f172a',
      gradientEnabled: false,
      gradientFrom: '#0f172a',
      gradientTo: '#1e293b',
      gradientAngle: 135,
      overlayColor: '#09090b',
      overlayOpacity: 0.45,
      headingColor: '#ffffff',
      textColor: '#f4f4f5',
      accentColor: '#c2410c',
      buttonStyle: 'solid',
      contentAlign: 'left',
      verticalAlign: 'center',
      imageFit: 'cover',
      imagePosition: 'center',
      parallaxSpeed: 0.45,
      animation: 'fade-up',
    },
    {
      id: 'sld-edge-2',
      badge: 'Security',
      kicker: 'PASETO v4.local · bcrypt',
      heading: 'Bảo mật phiên đăng nhập chuẩn hiện đại ngay từ mặc định',
      body: 'Không dùng JWT dễ cấu hình sai: phiên làm việc được mã hóa XChaCha20 + BLAKE2b trong HttpOnly cookie và mật khẩu băm bằng bcrypt cost 12.',
      primaryLabel: 'Xem cơ chế bảo mật',
      primaryHref: '/architecture',
      secondaryLabel: '',
      secondaryHref: '',
      imageUrl: STARTER_ASSETS.heroEdgeStudio,
      imageAlt: 'Công trình bê tông và kính tối giản đón ánh sáng buổi sáng',
      backgroundColor: '#18181b',
      gradientEnabled: false,
      gradientFrom: '#18181b',
      gradientTo: '#27272a',
      gradientAngle: 135,
      overlayColor: '#09090b',
      overlayOpacity: 0.52,
      headingColor: '#ffffff',
      textColor: '#e4e4e7',
      accentColor: '#ea580c',
      buttonStyle: 'outline',
      contentAlign: 'center',
      verticalAlign: 'center',
      imageFit: 'cover',
      imagePosition: 'center',
      parallaxSpeed: 0.4,
      animation: 'zoom-in',
    },
    {
      id: 'sld-edge-3',
      badge: 'Workflow',
      kicker: 'Snapshot & Rollback',
      heading: 'Xuất bản tự tin với khả năng khôi phục phiên bản tức thì',
      body: 'Mỗi lần bấm Publish là một bản chụp bất biến trong D1. Bạn có thể kiểm tra dung lượng KV, xem trước đa thiết bị và quay lại phiên bản cũ bất cứ lúc nào.',
      primaryLabel: 'Thử Slider Lab',
      primaryHref: '/sliders',
      secondaryLabel: '',
      secondaryHref: '',
      imageUrl: STARTER_ASSETS.cffseEdgeNetwork,
      imageAlt: 'Dãy tấm kính mờ và trụ nhôm tối giản phản chiếu ánh sáng ấm',
      backgroundColor: '#18181b',
      gradientEnabled: false,
      gradientFrom: '#18181b',
      gradientTo: '#09090b',
      gradientAngle: 135,
      overlayColor: '#09090b',
      overlayOpacity: 0.5,
      headingColor: '#ffffff',
      textColor: '#f4f4f5',
      accentColor: '#c2410c',
      buttonStyle: 'solid',
      contentAlign: 'left',
      verticalAlign: 'end',
      imageFit: 'cover',
      imagePosition: 'center',
      parallaxSpeed: 0.38,
      animation: 'fade-right',
    },
  ];

  const labHeroSlider = applySliderPreset(createDefaultSliderProps(), 'hero_showcase');
  labHeroSlider.ariaLabel = 'Slider Lab — Hero Showcase';

  const labCarouselSlider = applySliderPreset(createDefaultSliderProps(), 'carousel');
  labCarouselSlider.ariaLabel = 'Slider Lab — Multi-Column Carousel';

  const labSplitSlider = applySliderPreset(createDefaultSliderProps(), 'editorial_split');
  labSplitSlider.ariaLabel = 'Slider Lab — Editorial Split';

  const snapshot: SiteSnapshot = {
    siteName: 'cffse',
    domain: 'cffse.pages.dev',
    theme: {
      accentColor: '#c2410c',
      backgroundColor: '#ffffff',
      surfaceColor: '#f4f4f5',
      textColor: '#18181b',
      mutedColor: '#52525b',
      headingFont: 'Plus Jakarta Sans',
      bodyFont: 'Public Sans',
      borderRadius: 'md',
      containerWidth: 'standard',
    },
    header: {
      siteTitle: 'cffse',
      sticky: true,
      styleConfig: {
        preset: 'glass',
        heightPx: 64,
        navAlign: 'center',
        itemGapPx: 24,
        itemRadiusPx: 8,
        hoverStyle: 'pill',
        submenuShadow: 'lg',
        submenuRadiusPx: 14,
        backgroundColor: 'rgba(255,255,255,0.88)',
        textColor: '#18181b',
        mutedColor: '#52525b',
        borderColor: 'rgba(228,228,231,0.85)',
        glassBlur: true,
        showBorderBottom: true,
      },
      navItems: [
        { id: 'nav-home', label: 'Trang chủ', slug: '/' },
        {
          id: 'nav-features',
          label: 'Tính năng',
          slug: '/architecture',
          badge: 'Mới',
          ...createSampleMegaSubmenu(),
        },
        {
          id: 'nav-stack',
          label: 'Hạ tầng',
          slug: '/architecture',
          ...createSampleFlyoutSubmenu(),
        },
        {
          id: 'nav-sliders',
          label: 'Slider Lab',
          slug: '/sliders',
          ...createSampleSliderDropdown(),
        },
        { id: 'nav-contact', label: 'Liên hệ', slug: '/contact' },
      ],
      ctaLabel: 'Bắt đầu ngay',
      ctaSlug: '/contact',
    },
    footer: {
      brandNote:
        'Nền tảng Full Site Editing mã nguồn mở trên Cloudflare D1, KV, R2, Workers và Pages — tối ưu SEO, Core Web Vitals 100/100 và bảo mật PASETO v4.',
      links: [
        { id: 'foot-home', label: 'Trang chủ', slug: '/' },
        { id: 'foot-arch', label: 'Kiến trúc & SEO', slug: '/architecture' },
        { id: 'foot-sliders', label: 'Slider Lab', slug: '/sliders' },
        { id: 'foot-contact', label: 'Liên hệ', slug: '/contact' },
      ],
      copyright: '© 2026 cffse · Full Site Editing trên Cloudflare Edge',
    },
    pages: [
      {
        id: 'page-home',
        title: 'cffse — Full Site Editing trên Cloudflare Edge',
        slug: '/',
        description:
          'Nền tảng thiết kế website trực quan chuẩn SEO & Core Web Vitals 100/100 trên Cloudflare D1, KV, R2, tích hợp Master Slider, Mega Menu, Flyout 3 cấp và bảo mật PASETO v4.',
        status: 'published',
        updatedAt: now,
        blocks: [
          {
            id: 'blk-home-hero',
            type: 'hero',
            props: {
              kicker: 'Cloudflare Full Site Editing · PASETO v4 · CWV 100/100',
              heading: 'Xây dựng website đẳng cấp, xuất bản thẳng ra biên Cloudflare',
              body: 'Trình biên tập khối trực quan hỗ trợ 4 breakpoint, Master Slider siêu mượt, Mega Menu & Flyout 3 cấp, cùng trình soạn thảo Markdown/HTML — biên dịch sẵn HTML tĩnh lên KV cache để đạt tốc độ tức thì và SEO tối đa.',
              primaryLabel: 'Khám phá tính năng',
              primaryHref: '/architecture',
              secondaryLabel: 'Xem Slider Lab',
              secondaryHref: '/sliders',
              imageUrl: STARTER_ASSETS.cffseEdgeNetwork,
              imageAlt: 'Không gian kiến trúc tối giản với tấm kính mờ và trụ nhôm ánh sáng cam dịu',
            },
            styles: { paddingY: 'lg', background: 'white', align: 'left' },
          },
          {
            id: 'blk-home-slider',
            type: 'slider',
            props: homePeekSlider,
            styles: { paddingY: 'md', background: 'subtle', align: 'left', contentWidth: 'wide' },
          },
          {
            id: 'blk-home-features',
            type: 'feature_grid',
            props: {
              heading: 'Mọi công cụ mạnh mẽ trong một nền tảng gọn nhẹ',
              subtitle:
                'Từ biên tập giao diện trực quan kiểu Elementor đến hạ tầng edge tốc độ cao và xác thực hiện đại.',
              columns: 3,
              items: [
                {
                  id: 'f-editor',
                  title: 'Inspector 4 Breakpoint',
                  description:
                    'Tùy biến Content, Style và Advanced với chế độ liên kết mặc định giữa Mobile, Tablet, Desktop và Ultrawide — tách riêng mượt mà, không vỡ layout.',
                },
                {
                  id: 'f-slider',
                  title: 'Master Slider Studio',
                  description:
                    '6 preset dựng sẵn, carousel nhiều cột, chế độ peek/center, parallax theo cuộn & chuột, Ken Burns, thumbnails và tối ưu LCP/CLS = 0.',
                },
                {
                  id: 'f-menu',
                  title: 'Mega Menu & Flyout 3 cấp',
                  description:
                    'Xây dựng menu nhiều cột kèm thẻ promo, menu con dạng flyout đa tầng, grid, dropdown và mobile drawer cấu hình riêng cho Core Web Vitals.',
                },
                {
                  id: 'f-wysiwyg',
                  title: 'WYSIWYG Markdown & HTML',
                  description:
                    'Chuyển đổi mượt mà giữa trình soạn thảo trực quan, Markdown và mã HTML thô ngay trong thanh thuộc tính.',
                },
                {
                  id: 'f-edge',
                  title: 'D1 · KV · R2 Native',
                  description:
                    'Lưu trữ JSON có cấu trúc trên D1, cache HTML tĩnh theo từng slug trên KV và phục vụ ảnh tốc độ cao không phí egress qua R2.',
                },
                {
                  id: 'f-security',
                  title: 'PASETO v4.local & bcrypt',
                  description:
                    'Quy trình khởi tạo /setup và trang đăng nhập /login tách biệt, mật khẩu băm bcrypt cost 12 và phiên làm việc mã hóa XChaCha20 + BLAKE2b.',
                },
              ],
            },
            styles: { paddingY: 'md', background: 'white', align: 'left' },
          },
          {
            id: 'blk-home-split-design',
            type: 'editorial_split',
            props: {
              heading: 'Thiết kế tinh gọn trên Desktop, sắc nét trên từng màn hình nhỏ',
              body: 'Mỗi điều khiển đều tôn trọng nhịp điệu thiết kế: mặc định chỉ hiện giao diện frontend thực sự cho khách truy cập. Chỉ khi quản trị viên đăng nhập mới xuất hiện nút chỉnh sửa nổi để bước vào studio biên tập toàn trang.',
              linkLabel: 'Xem Slider & Menu Lab',
              linkHref: '/sliders',
              imageUrl: STARTER_ASSETS.cffseDesignStudio,
              imageAlt: 'Bố cục mô-đun đá travertine, khung lưới kim loại và mảng màu terracotta',
              imagePosition: 'right',
            },
            styles: { paddingY: 'md', background: 'subtle', align: 'left' },
          },
          {
            id: 'blk-home-parallax',
            type: 'slider',
            props: homeParallaxSlider,
            styles: { paddingY: 'none', background: 'dark', align: 'left', contentWidth: 'full' },
          },
          {
            id: 'blk-home-split-arch',
            type: 'editorial_split',
            props: {
              heading: 'Tối ưu SEO tự nhiên và xuất bản không gián đoạn',
              body: 'Không giống các page builder nặng nề khiến điểm tốc độ sụt giảm, cffse biên dịch mọi block, slider và mega menu thành HTML ngữ nghĩa gọn sạch kèm kiểm soát thẻ meta và URL chuẩn.',
              linkLabel: 'Đọc sâu về kiến trúc edge',
              linkHref: '/architecture',
              imageUrl: STARTER_ASSETS.cardWorkspaceDesk,
              imageAlt: 'Bàn làm việc tối giản với máy tính xách tay và sổ tay lưới',
              imagePosition: 'left',
            },
            styles: { paddingY: 'md', background: 'white', align: 'left' },
          },
          {
            id: 'blk-home-quote',
            type: 'quote',
            props: {
              text: 'Hiệu năng 100/100 và khả năng biên tập linh hoạt không phải là hai lựa chọn đối lập — khi xuất bản thẳng ra Cloudflare Edge, bạn có cả hai.',
              attribution: 'cffse',
              role: 'Triết lý thiết kế Full Site Editing',
            },
            styles: { paddingY: 'lg', background: 'subtle', align: 'center' },
          },
          {
            id: 'blk-home-cta',
            type: 'cta',
            props: {
              heading: 'Sẵn sàng trải nghiệm sức mạnh của cffse?',
              body: 'Rê chuột lên mục Tính năng để thử Mega Menu, mục Hạ tầng để xem Flyout 3 cấp, hoặc ghé Slider Lab để xem toàn bộ các chế độ trình chiếu.',
              buttonLabel: 'Mở Slider & Menu Lab',
              buttonHref: '/sliders',
            },
            styles: { paddingY: 'lg', background: 'dark', align: 'center' },
          },
        ],
      },
      {
        id: 'page-sliders',
        title: 'Slider & Menu Lab',
        slug: '/sliders',
        description:
          'Trình diễn trực tiếp các preset của Master Slider (Hero Showcase, Carousel, Peek/Center, Parallax, Editorial Split) và Menu Builder (Mega Menu, Flyout 3 cấp).',
        status: 'published',
        updatedAt: now,
        blocks: [
          {
            id: 'blk-lab-intro',
            type: 'rich_text',
            props: {
              heading: 'Slider & Menu Lab — Trình diễn trực tiếp không cần plugin',
              body: 'Toàn bộ slider bên dưới chạy bằng bộ máy GPU siêu nhẹ tích hợp sẵn trong cffse: zero-CLS, preload LCP cho slide đầu, hỗ trợ vuốt cảm ứng, phím mũi tên và tự động tạm dừng khi rê chuột.\n\nBạn có thể nhấn vào nút chỉnh sửa sau khi đăng nhập để đổi preset, tốc độ parallax, số lượng slide hiển thị trên từng breakpoint hoặc thêm thẻ promo vào Mega Menu.',
            },
            styles: { paddingY: 'md', background: 'white', align: 'left' },
          },
          {
            id: 'blk-lab-hero-slider',
            type: 'slider',
            props: labHeroSlider,
            styles: { paddingY: 'sm', background: 'white', align: 'left', contentWidth: 'wide' },
          },
          {
            id: 'blk-lab-carousel',
            type: 'slider',
            props: labCarouselSlider,
            styles: { paddingY: 'md', background: 'subtle', align: 'left', contentWidth: 'wide' },
          },
          {
            id: 'blk-lab-split-slider',
            type: 'slider',
            props: labSplitSlider,
            styles: { paddingY: 'md', background: 'white', align: 'left', contentWidth: 'wide' },
          },
          {
            id: 'blk-lab-menu-grid',
            type: 'feature_grid',
            props: {
              heading: 'Các chế độ điều hướng trong Menu Builder',
              subtitle: 'Tất cả đã được kích hoạt ngay trên thanh menu phía trên để bạn trải nghiệm.',
              columns: 4,
              items: [
                {
                  id: 'm-mega',
                  title: 'Mega Menu',
                  description: 'Mục “Tính năng” mở bảng 2 cột kèm icon, badge và thẻ promo nổi bật.',
                },
                {
                  id: 'm-flyout',
                  title: 'Flyout 3 cấp',
                  description: 'Mục “Hạ tầng” mở menu xếp tầng có submenu cấp 3 trượt sang ngang.',
                },
                {
                  id: 'm-drop',
                  title: 'Rich Dropdown',
                  description: 'Mục “Slider Lab” kết hợp thẻ hình ảnh (card) và liên kết mô tả.',
                },
                {
                  id: 'm-mobile',
                  title: 'Mobile Drawer',
                  description: 'Chuyển đổi thông minh thành ngăn kéo accordion tối ưu Core Web Vitals.',
                },
              ],
            },
            styles: { paddingY: 'md', background: 'subtle', align: 'left' },
          },
          {
            id: 'blk-lab-cta',
            type: 'cta',
            props: {
              heading: 'Muốn triển khai kiến trúc này cho dự án của bạn?',
              body: 'Xem chi tiết cách cffse kết nối D1, KV, R2 và xác thực PASETO v4 trên Cloudflare Pages.',
              buttonLabel: 'Xem Kiến trúc & SEO',
              buttonHref: '/architecture',
            },
            styles: { paddingY: 'lg', background: 'dark', align: 'center' },
          },
        ],
      },
      {
        id: 'page-arch',
        title: 'Kiến trúc & SEO',
        slug: '/architecture',
        description:
          'Cách Cloudflare D1, KV, R2, Workers, Pages, HTML compiler và PASETO v4.local phối hợp trong cffse để đạt SEO và Core Web Vitals tối đa.',
        status: 'published',
        updatedAt: now,
        blocks: [
          {
            id: 'blk-arch-text',
            type: 'rich_text',
            props: {
              heading: 'Chu trình xuất bản hiện đại tại biên Cloudflare',
              body: 'Khi biên tập viên chỉnh sửa trên giao diện trực quan, toàn bộ trang được lưu dưới dạng cây block JSON có kiểu dữ liệu rõ ràng trong Cloudflare D1 cùng các template part toàn cục (Header, Footer, Theme).\n\nNgay khi bấm Publish, trình biên dịch của cffse chuyển từng trang — bao gồm toàn bộ Mega Menu, Flyout và Master Slider — thành HTML ngữ nghĩa độc lập và ghi vào khóa cache deterministic trên Cloudflare KV. Nhờ vậy, khách truy cập nhận được trang siêu nhanh từ CDN toàn cầu mà không phải tải framework nặng.',
            },
            styles: { paddingY: 'lg', background: 'white', align: 'left' },
          },
          {
            id: 'blk-arch-banner',
            type: 'image_banner',
            props: {
              imageUrl: STARTER_ASSETS.cffseEdgeNetwork,
              imageAlt: 'Không gian kiến trúc tối giản với tấm kính mờ và trụ nhôm ánh sáng cam dịu',
              caption: 'Biên dịch HTML tĩnh kết hợp KV cache và hình ảnh lưu trên R2 cho độ trễ tối thiểu.',
              aspect: 'wide',
            },
            styles: { paddingY: 'sm', background: 'subtle', align: 'left' },
          },
          {
            id: 'blk-arch-grid',
            type: 'feature_grid',
            props: {
              heading: '6 trụ cột kỹ thuật của cffse',
              subtitle: 'Mọi quyết định kiến trúc đều phục vụ tốc độ, khả năng bảo trì và độ an toàn.',
              columns: 3,
              items: [
                {
                  id: 'a-d1',
                  title: 'D1 SQL & Snapshots',
                  description: 'Lưu cấu trúc trang, media index và bản chụp bất biến cho phép rollback chỉ với 1 click.',
                },
                {
                  id: 'a-kv',
                  title: 'KV Deterministic Keys',
                  description: 'Lưu HTML và JSON theo khóa page:html:<slug> để làm mới cache chính xác từng đường dẫn.',
                },
                {
                  id: 'a-r2',
                  title: 'R2 Zero-Egress Media',
                  description: 'Phục vụ ảnh gốc và tài nguyên thiết kế trực tiếp từ R2 không tốn băng thông tải ra.',
                },
                {
                  id: 'a-cwv',
                  title: 'Core Web Vitals 100/100',
                  description: 'Cố định tỷ lệ khung hình chống giật CLS, ưu tiên fetch LCP và lazy load ảnh phía dưới.',
                },
                {
                  id: 'a-seo',
                  title: 'Semantic SEO',
                  description: 'Cấu trúc heading rõ ràng, mô tả meta riêng từng trang và liên kết điều hướng thân thiện bot.',
                },
                {
                  id: 'a-paseto',
                  title: 'PASETO v4.local & bcrypt',
                  description: 'Khóa k4.local mã hóa XChaCha20 + BLAKE2b trong HttpOnly cookie, chống giả mạo và CSRF.',
                },
              ],
            },
            styles: { paddingY: 'md', background: 'white', align: 'left' },
          },
          {
            id: 'blk-arch-cta',
            type: 'cta',
            props: {
              heading: 'Bắt đầu với tên miền riêng trên Cloudflare Pages',
              body: 'Xem hướng dẫn cấu hình biến môi trường, D1, KV, R2 và triển khai lên cffse.pages.dev.',
              buttonLabel: 'Liên hệ & Bắt đầu',
              buttonHref: '/contact',
            },
            styles: { paddingY: 'lg', background: 'dark', align: 'center' },
          },
        ],
      },
      {
        id: 'page-contact',
        title: 'Liên hệ',
        slug: '/contact',
        description:
          'Bắt đầu triển khai cffse trên Cloudflare Pages, nhận tư vấn kiến trúc hoặc tùy chỉnh template cho thương hiệu của bạn.',
        status: 'published',
        updatedAt: now,
        blocks: [
          {
            id: 'blk-contact-text',
            type: 'rich_text',
            props: {
              heading: 'Bắt đầu hành trình với cffse',
              body: 'Bạn có thể tự triển khai cffse lên Cloudflare Pages (như cffse.pages.dev) trong vài phút bằng file wrangler.toml và schema.sql có sẵn trong mã nguồn.\n\nCấu hình các biến môi trường ADMIN_EMAIL, ADMIN_PASSWORD (chuẩn bcrypt) và PASETO_KEY trong Cloudflare Pages Secrets để vận hành hệ thống với độ bảo mật cao nhất.',
            },
            styles: { paddingY: 'lg', background: 'white', align: 'left' },
          },
          {
            id: 'blk-contact-grid',
            type: 'feature_grid',
            props: {
              heading: 'Quy trình triển khai 3 bước',
              subtitle: 'Sẵn sàng phục vụ người dùng toàn cầu ngay trong buổi đầu.',
              columns: 3,
              items: [
                {
                  id: 'c-step1',
                  title: '1. Kết nối Cloudflare',
                  description: 'Tạo D1 database, KV namespace và R2 bucket rồi gắn binding vào dự án Pages.',
                },
                {
                  id: 'c-step2',
                  title: '2. Khởi tạo tài khoản',
                  description: 'Mở /setup trên lần chạy đầu để thiết lập thông tin website và tài khoản quản trị bcrypt.',
                },
                {
                  id: 'c-step3',
                  title: '3. Biên tập & Xuất bản',
                  description: 'Thiết kế bằng Master Slider, Mega Menu và nhấn Publish để làm ấm KV cache toàn cầu.',
                },
              ],
            },
            styles: { paddingY: 'md', background: 'subtle', align: 'left' },
          },
          {
            id: 'blk-contact-quote',
            type: 'quote',
            props: {
              text: 'Mỗi mili-giây tiết kiệm được ở edge đều mang lại trải nghiệm mượt mà hơn và thứ hạng SEO tốt hơn cho thương hiệu của bạn.',
              attribution: 'cffse',
              role: 'cffse.pages.dev',
            },
            styles: { paddingY: 'md', background: 'white', align: 'center' },
          },
        ],
      },
    ],
  };

  const kvCache = buildKvEntries(snapshot);
  const totalBytes = kvCache.reduce((sum, entry) => sum + entry.sizeBytes, 0);

  return {
    ...snapshot,
    media: [
      {
        id: 'media-1',
        key: 'assets/cffse-edge-network.jpg',
        name: 'cffse-edge-network.jpg',
        url: STARTER_ASSETS.cffseEdgeNetwork,
        mimeType: 'image/jpeg',
        sizeBytes: 214500,
        width: 1600,
        height: 900,
        alt: 'Không gian kiến trúc tối giản với tấm kính mờ và trụ nhôm ánh sáng cam dịu',
        uploadedAt: now,
      },
      {
        id: 'media-2',
        key: 'assets/cffse-design-studio.jpg',
        name: 'cffse-design-studio.jpg',
        url: STARTER_ASSETS.cffseDesignStudio,
        mimeType: 'image/jpeg',
        sizeBytes: 198420,
        width: 1600,
        height: 900,
        alt: 'Bố cục mô-đun đá travertine, khung lưới kim loại và mảng màu terracotta',
        uploadedAt: now,
      },
      {
        id: 'media-3',
        key: 'assets/cffse-speed-motion.jpg',
        name: 'cffse-speed-motion.jpg',
        url: STARTER_ASSETS.cffseSpeedMotion,
        mimeType: 'image/jpeg',
        sizeBytes: 205180,
        width: 1600,
        height: 900,
        alt: 'Dải bê tông trắng uốn lượn đón nắng vàng chiều tà trên nền trời xanh sẫm',
        uploadedAt: now,
      },
      {
        id: 'media-4',
        key: 'assets/hero-edge-studio.jpg',
        name: 'hero-edge-studio.jpg',
        url: STARTER_ASSETS.heroEdgeStudio,
        mimeType: 'image/jpeg',
        sizeBytes: 184320,
        width: 1600,
        height: 900,
        alt: 'Công trình bê tông và kính tối giản đón ánh sáng buổi sáng',
        uploadedAt: now,
      },
      {
        id: 'media-5',
        key: 'assets/card-modular-blocks.jpg',
        name: 'card-modular-blocks.jpg',
        url: STARTER_ASSETS.cardModularBlocks,
        mimeType: 'image/jpeg',
        sizeBytes: 129400,
        width: 1200,
        height: 900,
        alt: 'Khối kiến trúc hình học bằng gốm, đá và nhôm trên nền tối giản',
        uploadedAt: now,
      },
      {
        id: 'media-6',
        key: 'assets/card-workspace-desk.jpg',
        name: 'card-workspace-desk.jpg',
        url: STARTER_ASSETS.cardWorkspaceDesk,
        mimeType: 'image/jpeg',
        sizeBytes: 146810,
        width: 1200,
        height: 900,
        alt: 'Bàn làm việc tối giản với máy tính xách tay và sổ tay lưới',
        uploadedAt: now,
      },
    ],
    deployments: [
      {
        id: 'dep-v1',
        version: 1,
        note: 'Bản demo marketing & SEO chính thức cho cffse',
        createdAt: now,
        pageCount: snapshot.pages.length,
        totalBytes,
        snapshot: structuredClone(snapshot),
      },
    ],
    kvCache,
    activeVersion: 1,
    lastSavedAt: now,
  };
}
