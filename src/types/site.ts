export type ViewMode = 'editor' | 'media' | 'data' | 'deploy' | 'seo';
export type Breakpoint = 'mobile' | 'tablet' | 'desktop' | 'ultrawide';
export type ViewportSize = Breakpoint;
export type BlockPadding = 'none' | 'sm' | 'md' | 'lg';
export type BlockBackground = 'white' | 'subtle' | 'dark' | 'custom';
export type BlockAlign = 'left' | 'center' | 'right';
export type VerticalAlignToken = 'start' | 'center' | 'end';
export type BorderRadiusToken = 'none' | 'sm' | 'md' | 'lg';
export type ContainerWidthToken = 'narrow' | 'standard' | 'wide' | 'full';
export type GridColumnsToken = 1 | 2 | 3 | 4;
export type ImageAspectToken = 'wide' | 'classic';
export type ImagePositionToken = 'left' | 'right';
export type HeadingScaleToken = 'sm' | 'md' | 'lg';
export type BoxShadowToken = 'none' | 'sm' | 'md' | 'lg';
export type BorderLineStyle = 'none' | 'solid' | 'dashed' | 'dotted';
export type TextTransformToken = 'none' | 'uppercase' | 'lowercase' | 'capitalize';
export type FontWeightToken = '400' | '500' | '600' | '700';

export interface ResponsiveObject<T> {
  linked: boolean;
  values: Record<Breakpoint, T>;
}

export type ResponsiveValue<T> = T | ResponsiveObject<T>;

export interface BoxSpacing {
  top: number;
  right: number;
  bottom: number;
  left: number;
  linked: boolean;
}

export interface TypographyStyle {
  fontFamily: 'inherit' | 'Plus Jakarta Sans' | 'Public Sans' | 'IBM Plex Mono';
  fontSize: number; // 0 = default theme size
  fontWeight: FontWeightToken;
  lineHeight: number; // 0 = default
  letterSpacing: number; // px
  textTransform: TextTransformToken;
}

export interface BorderStyle {
  style: BorderLineStyle;
  width: number;
  color: string;
  radius: number; // px
}

export interface GradientStyle {
  enabled: boolean;
  from: string;
  to: string;
  angle: number;
}

export interface OverlayStyle {
  color: string;
  opacity: number; // 0 to 0.9
}

export type BlockType =
  | 'hero'
  | 'slider'
  | 'editorial_split'
  | 'feature_grid'
  | 'rich_text'
  | 'image_banner'
  | 'quote'
  | 'cta'
  | 'spacer';

export type SliderPreset =
  | 'hero_showcase'
  | 'carousel'
  | 'peek_center'
  | 'editorial_split'
  | 'card_strip'
  | 'parallax_banner';

export type SliderTransition = 'slide' | 'fade' | 'scale' | 'cube' | 'clip' | 'stack';
export type SlideAnimation = 'none' | 'fade-up' | 'fade-down' | 'fade-left' | 'fade-right' | 'zoom-in';
export type SliderArrowStyle = 'none' | 'minimal' | 'circle' | 'square' | 'glass';
export type SliderArrowPosition = 'edges' | 'inside' | 'bottom-right' | 'bottom-left';
export type SliderDotsStyle = 'none' | 'dots' | 'lines' | 'numbers' | 'bars';
export type SliderDotsPosition = 'bottom-center' | 'bottom-left' | 'bottom-right' | 'outside';
export type SliderAspectRatio = 'custom' | '16/9' | '21/9' | '4/3' | '3/2' | '1/1';
export type SliderEasing =
  | 'ease-out'
  | 'cubic-bezier(0.22, 1, 0.36, 1)'
  | 'cubic-bezier(0.65, 0, 0.35, 1)'
  | 'linear';

export interface SliderItem {
  id: string;
  badge?: string;
  kicker: string;
  heading: string;
  body: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  imageUrl: string;
  imageAlt: string;
  thumbnailUrl?: string;
  backgroundColor: string;
  gradientEnabled: boolean;
  gradientFrom: string;
  gradientTo: string;
  gradientAngle: number;
  overlayColor: string;
  overlayOpacity: number;
  headingColor: string;
  textColor: string;
  accentColor: string;
  buttonStyle: 'solid' | 'outline' | 'ghost';
  contentAlign: BlockAlign;
  verticalAlign: VerticalAlignToken;
  imageFit: 'cover' | 'contain';
  imagePosition: 'center' | 'top' | 'bottom';
  parallaxSpeed: number;
  animation?: SlideAnimation;
}

export interface SliderProps {
  ariaLabel: string;
  preset: SliderPreset;
  transition: SliderTransition;
  durationMs: number;
  easing: SliderEasing;
  slidesPerView: ResponsiveValue<number>;
  slidesPerGroup: number;
  peekPx: ResponsiveValue<number>;
  gapPx: ResponsiveValue<number>;
  heightPx: ResponsiveValue<number>;
  aspectRatio: SliderAspectRatio;
  centerMode: boolean;
  loop: boolean;
  autoplay: boolean;
  autoplayDelayMs: number;
  pauseOnHover: boolean;
  dragSwipe: boolean;
  keyboardNav: boolean;
  wheelNav: boolean;
  parallaxEnabled: boolean;
  parallaxIntensity: number;
  mouseParallax: boolean;
  kenBurns: boolean;
  contentAnimation: SlideAnimation;
  contentAnimationDurationMs: number;
  contentAnimationStaggerMs: number;
  arrowStyle: SliderArrowStyle;
  arrowPosition: SliderArrowPosition;
  dotsStyle: SliderDotsStyle;
  dotsPosition: SliderDotsPosition;
  showProgressBar: boolean;
  showThumbnails: boolean;
  thumbnailPosition: 'bottom' | 'overlay';
  showSlideCounter: boolean;
  slideRadius: ResponsiveValue<number>;
  slideShadow: BoxShadowToken;
  contentMaxWidth: number;
  contentPadding: ResponsiveValue<number>;
  contentBackdropBlur: boolean;
  lazyLoad: boolean;
  gpuAccelerated: boolean;
  usePrimaryHeading: boolean;
  slides: SliderItem[];
}

export interface SiteTheme {
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  mutedColor: string;
  headingFont: 'Plus Jakarta Sans' | 'Public Sans' | 'IBM Plex Mono';
  bodyFont: 'Public Sans' | 'Plus Jakarta Sans';
  borderRadius: ResponsiveValue<BorderRadiusToken>;
  containerWidth: ResponsiveValue<ContainerWidthToken>;
  headingScale?: ResponsiveValue<HeadingScaleToken>;
}

export type MenuPreset =
  | 'classic'
  | 'centered'
  | 'split'
  | 'floating_pill'
  | 'glass'
  | 'dark_bar';

export type SubmenuLayout = 'none' | 'dropdown' | 'flyout' | 'mega' | 'grid';
export type SubmenuItemType = 'link' | 'heading' | 'divider' | 'card' | 'cta';
export type MenuIconKey =
  | 'none'
  | 'layers'
  | 'zap'
  | 'globe'
  | 'database'
  | 'image'
  | 'code'
  | 'shield'
  | 'book'
  | 'sparkles'
  | 'rocket'
  | 'compass'
  | 'mail';

export interface NavSubItem {
  id: string;
  type: SubmenuItemType;
  label: string;
  slug: string;
  description?: string;
  badge?: string;
  icon?: MenuIconKey;
  imageUrl?: string;
  target?: '_self' | '_blank';
  children?: NavSubItem[];
}

export interface NavSubmenuPromo {
  enabled: boolean;
  title: string;
  body: string;
  imageUrl?: string;
  ctaLabel: string;
  ctaSlug: string;
}

export interface NavItem {
  id: string;
  label: string;
  slug: string;
  badge?: string;
  icon?: MenuIconKey;
  description?: string;
  target?: '_self' | '_blank';
  submenuLayout?: SubmenuLayout;
  submenuColumns?: 1 | 2 | 3 | 4;
  submenuWidth?: 'auto' | 'md' | 'lg' | 'full';
  submenuTrigger?: 'hover' | 'click';
  submenuPromo?: NavSubmenuPromo;
  children?: NavSubItem[];
}

export interface HeaderStyleConfig {
  preset: MenuPreset;
  heightPx: number;
  navAlign: 'left' | 'center' | 'right';
  itemGapPx: number;
  itemRadiusPx: number;
  hoverStyle: 'color' | 'underline' | 'pill' | 'border';
  submenuShadow: BoxShadowToken;
  submenuRadiusPx: number;
  backgroundColor?: string;
  textColor?: string;
  mutedColor?: string;
  accentColor?: string;
  borderColor?: string;
  glassBlur: boolean;
  showBorderBottom: boolean;
}

export interface HeaderMobileConfig {
  breakpoint: 'mobile' | 'tablet';
  drawerStyle: 'slide-right' | 'slide-left' | 'fullscreen' | 'dropdown';
  hamburgerStyle: 'lines' | 'minimal' | 'label';
  hamburgerLabel: string;
  showLogoInDrawer: boolean;
  showCtaInDrawer: boolean;
  showCtaInTopBar: boolean;
  showDescriptions: boolean;
  showBadges: boolean;
  accordionSubmenus: boolean;
  lazyLoadImages: boolean;
  backdropBlur: boolean;
  drawerBackgroundColor?: string;
  drawerTextColor?: string;
}

export interface HeaderPart {
  siteTitle: string;
  navItems: NavItem[];
  ctaLabel: string;
  ctaSlug: string;
  sticky: boolean;
  styleConfig?: HeaderStyleConfig;
  mobileConfig?: HeaderMobileConfig;
}

export interface FooterPart {
  brandNote: string;
  links: NavItem[];
  copyright: string;
}

export interface BlockStyles {
  // Core layout
  paddingY: ResponsiveValue<BlockPadding>;
  padding?: ResponsiveValue<BoxSpacing>;
  margin?: ResponsiveValue<BoxSpacing>;
  contentWidth?: ResponsiveValue<ContainerWidthToken>;
  minHeight?: ResponsiveValue<number>;
  verticalAlign?: ResponsiveValue<VerticalAlignToken>;
  align: ResponsiveValue<BlockAlign>;

  // Background & overlay
  background: ResponsiveValue<BlockBackground>;
  backgroundColor?: string;
  backgroundGradient?: GradientStyle;
  backgroundImage?: string;
  backgroundSize?: 'cover' | 'contain' | 'auto';
  backgroundPosition?: 'center' | 'top' | 'bottom' | 'left' | 'right';
  backgroundOverlay?: OverlayStyle;

  // Colors & typography
  headingColor?: string;
  textColor?: string;
  mutedColor?: string;
  headingTypography?: ResponsiveValue<TypographyStyle>;
  bodyTypography?: ResponsiveValue<TypographyStyle>;

  // Border & elevation
  border?: ResponsiveValue<BorderStyle>;
  boxShadow?: BoxShadowToken;

  // Advanced
  opacity?: number;
  zIndex?: number;
  overflow?: 'visible' | 'hidden';
  hideOn?: Partial<Record<Breakpoint, boolean>>;
  anchorId?: string;
  cssClasses?: string;
  customCss?: string;
}

export interface FeatureItem {
  id: string;
  title: string;
  description: string;
}

export interface HeroProps {
  kicker: string;
  heading: string;
  body: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  imageUrl: string;
  imageAlt: string;
}

export interface EditorialSplitProps {
  heading: string;
  body: string;
  linkLabel: string;
  linkHref: string;
  imageUrl: string;
  imageAlt: string;
  imagePosition: ResponsiveValue<ImagePositionToken>;
}

export interface FeatureGridProps {
  heading: string;
  subtitle: string;
  columns: ResponsiveValue<GridColumnsToken>;
  items: FeatureItem[];
}

export interface RichTextProps {
  heading: string;
  body: string;
}

export interface ImageBannerProps {
  imageUrl: string;
  imageAlt: string;
  caption: string;
  aspect: ResponsiveValue<ImageAspectToken>;
}

export interface QuoteProps {
  text: string;
  attribution: string;
  role: string;
}

export interface CtaProps {
  heading: string;
  body: string;
  buttonLabel: string;
  buttonHref: string;
}

export interface SpacerProps {
  height: ResponsiveValue<number>;
}

export type BlockPropsMap = {
  hero: HeroProps;
  slider: SliderProps;
  editorial_split: EditorialSplitProps;
  feature_grid: FeatureGridProps;
  rich_text: RichTextProps;
  image_banner: ImageBannerProps;
  quote: QuoteProps;
  cta: CtaProps;
  spacer: SpacerProps;
};

export interface SiteBlock<T extends BlockType = BlockType> {
  id: string;
  type: T;
  props: BlockPropsMap[T];
  styles: BlockStyles;
}

export interface SitePage {
  id: string;
  title: string;
  slug: string;
  description: string;
  status: 'draft' | 'published';
  updatedAt: string;
  blocks: SiteBlock[];
}

export interface MediaAsset {
  id: string;
  key: string;
  name: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  alt: string;
  uploadedAt: string;
}

export interface KvEntry {
  key: string;
  value: string;
  contentType: string;
  updatedAt: string;
  sizeBytes: number;
}

export interface SiteSnapshot {
  siteName: string;
  domain: string;
  theme: SiteTheme;
  header: HeaderPart;
  footer: FooterPart;
  pages: SitePage[];
}

export interface DeploymentRecord {
  id: string;
  version: number;
  note: string;
  createdAt: string;
  pageCount: number;
  totalBytes: number;
  snapshot: SiteSnapshot;
}

export interface SiteData extends SiteSnapshot {
  media: MediaAsset[];
  deployments: DeploymentRecord[];
  kvCache: KvEntry[];
  activeVersion: number;
  lastSavedAt: string;
}
