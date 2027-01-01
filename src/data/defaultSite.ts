import { STARTER_ASSETS } from './assets';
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
          kicker: 'Full site editing on Cloudflare',
          heading: 'Design pages once and publish straight to the edge',
          body: 'Compose layouts with reusable blocks, store structured content in D1, cache compiled HTML in KV, and manage media in R2.',
          primaryLabel: 'Explore architecture',
          primaryHref: '/architecture',
          secondaryLabel: 'Get in touch',
          secondaryHref: '/contact',
          imageUrl: STARTER_ASSETS.heroEdgeStudio,
          imageAlt: 'Minimalist concrete and glass coastal pavilion in morning light',
        },
        styles: { paddingY: 'lg', background: 'white', align: 'left' },
      };
    case 'editorial_split':
      return {
        id,
        type: 'editorial_split',
        props: {
          heading: 'Modular template parts shared across every page',
          body: 'Header navigation, footer links, and typography tokens stay synchronized site-wide. Update a single token and recompile every route in one publish pass.',
          linkLabel: 'See how caching works',
          linkHref: '/architecture',
          imageUrl: STARTER_ASSETS.cardModularBlocks,
          imageAlt: 'Ceramic, travertine, and aluminum geometric blocks on plaster',
          imagePosition: 'right',
        },
        styles: { paddingY: 'md', background: 'subtle', align: 'left' },
      };
    case 'feature_grid':
      return {
        id,
        type: 'feature_grid',
        props: {
          heading: 'Edge-native building blocks',
          subtitle: 'Each layer of the publishing stack maps cleanly to a single Cloudflare service.',
          columns: 3,
          items: [
            { id: nextId('feat'), title: 'D1 Database', description: 'Structured SQL tables for pages, template parts, media indexes, and version snapshots.' },
            { id: nextId('feat'), title: 'KV Cache', description: 'Pre-rendered HTML and serialized JSON payloads cached under deterministic route keys.' },
            { id: nextId('feat'), title: 'R2 Storage', description: 'Zero-egress object storage for editorial photography and uploaded site assets.' },
          ],
        },
        styles: { paddingY: 'md', background: 'white', align: 'left' },
      };
    case 'rich_text':
      return {
        id,
        type: 'rich_text',
        props: {
          heading: 'Writing for fast edge delivery',
          body: 'Pages compiled inside the editor emit clean semantic HTML with inline layout tokens rather than heavy runtime bundles.\n\nWhen a change is published, a new version snapshot is recorded and the KV cache entries are regenerated so visitors receive consistent markup immediately.',
        },
        styles: { paddingY: 'md', background: 'white', align: 'left' },
      };
    case 'image_banner':
      return {
        id,
        type: 'image_banner',
        props: {
          imageUrl: STARTER_ASSETS.cardWorkspaceDesk,
          imageAlt: 'Minimalist workspace desk with laptop and grid notebook',
          caption: 'Assets uploaded in the Media view can be assigned directly to any image block.',
          aspect: 'wide',
        },
        styles: { paddingY: 'sm', background: 'subtle', align: 'left' },
      };
    case 'quote':
      return {
        id,
        type: 'quote',
        props: {
          text: 'Keeping the authoring surface decoupled from the edge runtime makes publishing predictable and easy to inspect.',
          attribution: 'Minh Nguyen',
          role: 'Editorial Engineer',
        },
        styles: { paddingY: 'lg', background: 'subtle', align: 'center' },
      };
    case 'cta':
      return {
        id,
        type: 'cta',
        props: {
          heading: 'Ready to ship this layout?',
          body: 'Publish a snapshot to regenerate HTML across every page, inspect KV keys, or export standalone files for Cloudflare Pages.',
          buttonLabel: 'Open documentation',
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

  const snapshot: SiteSnapshot = {
    siteName: 'cffse',
    domain: 'site.example.workers.dev',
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
      navItems: [
        { id: 'nav-home', label: 'Home', slug: '/' },
        { id: 'nav-arch', label: 'Architecture', slug: '/architecture' },
        { id: 'nav-contact', label: 'Contact', slug: '/contact' },
      ],
      ctaLabel: 'Get started',
      ctaSlug: '/contact',
    },
    footer: {
      brandNote: 'Full site editing built around D1, KV, Workers, Pages, R2, and CDN.',
      links: [
        { id: 'foot-home', label: 'Home', slug: '/' },
        { id: 'foot-arch', label: 'Architecture', slug: '/architecture' },
        { id: 'foot-contact', label: 'Contact', slug: '/contact' },
      ],
      copyright: '© 2026 cffse',
    },
    pages: [
      {
        id: 'page-home',
        title: 'Home',
        slug: '/',
        description: 'Visual full site editing powered by Cloudflare D1, KV, R2, Workers, and Pages.',
        status: 'published',
        updatedAt: now,
        blocks: [
          {
            id: 'blk-home-hero',
            type: 'hero',
            props: {
              kicker: 'Cloudflare full site editing',
              heading: 'Compose entire sites with blocks and publish to the edge',
              body: 'A focused visual editor for authoring pages, global header and footer parts, design tokens, and static HTML snapshots backed by D1, KV, and R2.',
              primaryLabel: 'Explore architecture',
              primaryHref: '/architecture',
              secondaryLabel: 'Contact',
              secondaryHref: '/contact',
              imageUrl: STARTER_ASSETS.heroEdgeStudio,
              imageAlt: 'Minimalist concrete and glass coastal pavilion in morning light',
            },
            styles: { paddingY: 'lg', background: 'white', align: 'left' },
          },
          {
            id: 'blk-home-features',
            type: 'feature_grid',
            props: {
              heading: 'Six services, one publishing loop',
              subtitle: 'Every piece of content maps directly to its corresponding Cloudflare primitive.',
              columns: 3,
              items: [
                { id: 'f-d1', title: 'Cloudflare D1', description: 'Stores site settings, pages, block trees, media metadata, and deployment snapshots.' },
                { id: 'f-kv', title: 'Cloudflare KV', description: 'Caches compiled page HTML and JSON payloads keyed by slug for fast edge reads.' },
                { id: 'f-r2', title: 'Cloudflare R2', description: 'Holds uploaded photography, thumbnails, and exported media bundles.' },
                { id: 'f-worker', title: 'Cloudflare Worker', description: 'Serves dynamic editor APIs, cache invalidation, and snapshot compilation.' },
                { id: 'f-pages', title: 'Cloudflare Pages', description: 'Delivers the front-end authoring studio and generated static routes.' },
                { id: 'f-cdn', title: 'Cloudflare CDN', description: 'Distributes cached documents and media globally with clean purge controls.' },
              ],
            },
            styles: { paddingY: 'md', background: 'subtle', align: 'left' },
          },
          {
            id: 'blk-home-split',
            type: 'editorial_split',
            props: {
              heading: 'Global template parts and design tokens',
              body: 'Edit your header links, footer copy, accent color, font pairings, and corner radius once. Changes reflect immediately across every page in the canvas and compile cleanly on publish.',
              linkLabel: 'Review technical stack',
              linkHref: '/architecture',
              imageUrl: STARTER_ASSETS.cardModularBlocks,
              imageAlt: 'Ceramic, travertine, and aluminum geometric blocks on plaster',
              imagePosition: 'right',
            },
            styles: { paddingY: 'md', background: 'white', align: 'left' },
          },
          {
            id: 'blk-home-cta',
            type: 'cta',
            props: {
              heading: 'Inspect the compiled output',
              body: 'Switch to the Data or Deploy views to inspect real D1 records, KV cache keys, Wrangler bindings, and standalone HTML downloads.',
              buttonLabel: 'Open Architecture',
              buttonHref: '/architecture',
            },
            styles: { paddingY: 'lg', background: 'dark', align: 'center' },
          },
        ],
      },
      {
        id: 'page-arch',
        title: 'Architecture',
        slug: '/architecture',
        description: 'How D1, KV, Workers, Pages, R2, and CDN fit together in cffse.',
        status: 'published',
        updatedAt: now,
        blocks: [
          {
            id: 'blk-arch-text',
            type: 'rich_text',
            props: {
              heading: 'How the publishing stack works',
              body: 'Authoring happens in the visual editor, where every page is represented as an ordered list of typed JSON blocks stored alongside global header, footer, and theme records in D1.\n\nPublishing compiles each page into standalone semantic HTML and writes both the rendered document and raw JSON payload into KV. From there, Workers serve cached routes through the CDN while R2 stores uploaded media assets.',
            },
            styles: { paddingY: 'lg', background: 'white', align: 'left' },
          },
          {
            id: 'blk-arch-banner',
            type: 'image_banner',
            props: {
              imageUrl: STARTER_ASSETS.cardWorkspaceDesk,
              imageAlt: 'Minimalist workspace desk with laptop and grid notebook',
              caption: 'Minimal authoring workspace paired with deterministic HTML compilation.',
              aspect: 'wide',
            },
            styles: { paddingY: 'sm', background: 'subtle', align: 'left' },
          },
          {
            id: 'blk-arch-grid',
            type: 'feature_grid',
            props: {
              heading: 'Snapshot & rollback flow',
              subtitle: 'Every publish creates an immutable record you can inspect or restore.',
              columns: 2,
              items: [
                { id: 'f-snap', title: 'Immutable snapshots', description: 'Each deployment freezes theme tokens, template parts, and every page block tree.' },
                { id: 'f-purge', title: 'Deterministic KV keys', description: 'Cache entries follow page:html:<slug> and page:json:<slug> for targeted invalidation.' },
              ],
            },
            styles: { paddingY: 'md', background: 'white', align: 'left' },
          },
        ],
      },
      {
        id: 'page-contact',
        title: 'Contact',
        slug: '/contact',
        description: 'Reach out about site templates, editing workflows, or edge hosting.',
        status: 'draft',
        updatedAt: now,
        blocks: [
          {
            id: 'blk-contact-text',
            type: 'rich_text',
            props: {
              heading: 'Start a conversation',
              body: 'This sample page starts as a draft so you can experiment with editing, previewing, and publishing changes into KV cache.\n\nUse the inspector panel on the right to modify spacing, backgrounds, or add new blocks from the sidebar.',
            },
            styles: { paddingY: 'lg', background: 'white', align: 'left' },
          },
          {
            id: 'blk-contact-quote',
            type: 'quote',
            props: {
              text: 'Simple structured blocks remain readable in SQL and fast to render at every edge location.',
              attribution: 'cffse starter',
              role: 'Template documentation',
            },
            styles: { paddingY: 'md', background: 'subtle', align: 'center' },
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
        key: 'assets/hero-edge-studio.jpg',
        name: 'hero-edge-studio.jpg',
        url: STARTER_ASSETS.heroEdgeStudio,
        mimeType: 'image/jpeg',
        sizeBytes: 184320,
        width: 1600,
        height: 900,
        alt: 'Minimalist concrete and glass coastal pavilion in morning light',
        uploadedAt: now,
      },
      {
        id: 'media-2',
        key: 'assets/card-modular-blocks.jpg',
        name: 'card-modular-blocks.jpg',
        url: STARTER_ASSETS.cardModularBlocks,
        mimeType: 'image/jpeg',
        sizeBytes: 129400,
        width: 1200,
        height: 900,
        alt: 'Ceramic, travertine, and aluminum geometric blocks on plaster',
        uploadedAt: now,
      },
      {
        id: 'media-3',
        key: 'assets/card-workspace-desk.jpg',
        name: 'card-workspace-desk.jpg',
        url: STARTER_ASSETS.cardWorkspaceDesk,
        mimeType: 'image/jpeg',
        sizeBytes: 146810,
        width: 1200,
        height: 900,
        alt: 'Minimalist workspace desk with laptop and grid notebook',
        uploadedAt: now,
      },
    ],
    deployments: [
      {
        id: 'dep-v1',
        version: 1,
        note: 'Initial starter site snapshot',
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
