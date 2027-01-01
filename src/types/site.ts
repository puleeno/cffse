export type ViewMode = 'editor' | 'media' | 'data' | 'deploy' | 'seo';
export type ViewportSize = 'desktop' | 'tablet' | 'mobile';
export type BlockPadding = 'none' | 'sm' | 'md' | 'lg';
export type BlockBackground = 'white' | 'subtle' | 'dark';
export type BlockAlign = 'left' | 'center';

export type BlockType =
  | 'hero'
  | 'editorial_split'
  | 'feature_grid'
  | 'rich_text'
  | 'image_banner'
  | 'quote'
  | 'cta'
  | 'spacer';

export interface SiteTheme {
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  mutedColor: string;
  headingFont: 'Plus Jakarta Sans' | 'Public Sans' | 'IBM Plex Mono';
  bodyFont: 'Public Sans' | 'Plus Jakarta Sans';
  borderRadius: 'none' | 'sm' | 'md' | 'lg';
  containerWidth: 'narrow' | 'standard' | 'wide';
}

export interface NavItem {
  id: string;
  label: string;
  slug: string;
}

export interface HeaderPart {
  siteTitle: string;
  navItems: NavItem[];
  ctaLabel: string;
  ctaSlug: string;
  sticky: boolean;
}

export interface FooterPart {
  brandNote: string;
  links: NavItem[];
  copyright: string;
}

export interface BlockStyles {
  paddingY: BlockPadding;
  background: BlockBackground;
  align: BlockAlign;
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
  imagePosition: 'left' | 'right';
}

export interface FeatureGridProps {
  heading: string;
  subtitle: string;
  columns: 2 | 3;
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
  aspect: 'wide' | 'classic';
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
  height: number;
}

export type BlockPropsMap = {
  hero: HeroProps;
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
