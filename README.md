<div align="center">

<img src="docs/og-cover.jpg" alt="cffse — Cloudflare Full Site Editing visual block studio banner" width="100%" />

# cffse — Cloudflare Full Site Editing

**Visual block-based site authoring, global template parts, and deterministic edge publishing mapped directly to Cloudflare D1, KV, Workers, Pages, R2, and CDN.**

[Live Documentation & Overview](https://puleeno.github.io/cffse/) · [Setup Guide (VN)](SETUP.md) · [Architecture Guide](docs/architecture.html) · [Getting Started](docs/getting-started.html) · [Report Issue](https://github.com/puleeno/cffse/issues)

</div>

---

## Why cffse?

Traditional CMS setups couple database queries, heavy server templates, and media pipelines into a single origin server that scales poorly and drifts out of sync across environments.

**cffse** separates **authoring** from **edge delivery**:

- Edit pages visually with typed JSON blocks (`hero`, `editorial_split`, `feature_grid`, `rich_text`, `image_banner`, `quote`, `cta`, `spacer`).
- Update shared **Header**, **Footer**, and **Theme design tokens** once to recompile every route consistently.
- Publish immutable version snapshots with one-click rollback and deterministic `page:html:<slug>` / `page:json:<slug>` KV cache keys.
- Export clean, standalone semantic HTML5 pages with zero client-side runtime bloat.

---

## Cloudflare Stack Mapping

| Layer | Cloudflare Service | Responsibility in cffse |
| :--- | :--- | :--- |
| **Database** | Cloudflare D1 | Stores site settings, pages, block trees, media index, and deployment snapshots |
| **DB / HTML Cache** | Cloudflare KV | Caches compiled HTML (`page:html:<slug>`) and JSON (`page:json:<slug>`) payloads |
| **Compute** | Cloudflare Worker | Serves API routes, cache purge/rebuild, and edge HTML rendering |
| **Frontend** | Cloudflare Pages | Hosts the visual editing studio and generated static output |
| **Storage** | Cloudflare R2 | Stores uploaded editorial photography and static site assets |
| **CDN** | Cloudflare CDN | Distributes cached documents and media globally |

```text
Authoring Studio (React + Vite)
        │
        ▼
  Cloudflare Worker API (/api/*)
        ├── D1 Database  ──► pages, template parts, media metadata, snapshots
        ├── R2 Storage   ──► uploaded images & static assets
        └── KV Cache     ──► page:html:<slug> & page:json:<slug>
                                    │
                                    ▼
                        Cloudflare Pages & CDN
```

---

## Key Features

- **3-Pane Visual Block Editor (4 Breakpoints)**: Elementor-style `Content` | `Style` | `Advanced` inspector with linked/unlinked **Mobile, Tablet, Desktop, and Ultrawide** controls, plus a built-in **Visual / Markdown / HTML WYSIWYG** editor.
- **Master Slider Studio**: 6 presets (`Hero Showcase`, `Multi Carousel`, `Peek / Center`, `Editorial Split`, `Card Strip`, `Parallax Band`), scroll/mouse parallax, Ken Burns motion, thumbnails, swipe/keyboard nav, and zero-CLS / LCP-priority rendering for **100/100 Core Web Vitals**.
- **Menu Builder (Mega Menu & 3-Level Flyout)**: Build `mega` menus with promo cards, 3-level nested `flyout` submenus, `grid` and rich card `dropdown` menus, and a dedicated CWV-friendly mobile accordion drawer.
- **Frontend-First + PASETO v4.local & bcrypt Auth**: Visitors see the real public frontend with zero editor chrome. Unconfigured instances boot into a full-screen **`/setup`** screen (site info + first admin account). Dedicated **`/login`** route authenticates with **`bcrypt` (cost 12)** and encrypted **`PASETO v4.local`** (`XChaCha20` + `BLAKE2b-256`) `HttpOnly` cookies.
- **R2 Media Library**: Search assets, upload images with automatic dimensions/size extraction, edit alt text, copy R2 object keys, and assign media directly to blocks and sliders.
- **D1, KV & Deploy Snapshots**: Inspect D1 SQL tables (`pages`, `media`, `deployments`), review deterministic KV keys (`page:html:<slug>`, `page:json:<slug>`), publish immutable snapshots with one-click rollback, export standalone HTML, and generate `wrangler.toml`.
- **Built-in SEO & GitHub Pages Docs**: Ready-to-publish marketing & documentation site under `/docs` with OpenGraph/Twitter cards, JSON-LD structured data, `sitemap.xml`, `robots.txt`, and automated GitHub Actions deployment.

---

## Feature Screenshots

### Public Frontend & Mega Navigation

| Public Homepage (`cffse`) | Mega Menu with Promo Card |
| :---: | :---: |
| ![Public homepage hero](docs/screenshots/home-hero.jpg) | ![Mega menu with icons, badges, and promo card](docs/screenshots/mega-menu.jpg) |

| 3-Level Flyout Submenu | Mobile Accordion Drawer (`390px`) |
| :---: | :---: |
| ![Three-level nested flyout submenu](docs/screenshots/flyout-menu.jpg) | <img src="docs/screenshots/mobile-drawer.jpg" alt="Mobile navigation drawer" width="240" /> |

### Master Slider Studio

| Peek / Center Preset | Parallax Banner & Thumbnails |
| :---: | :---: |
| ![Master Slider peek center preset](docs/screenshots/master-slider-peek.jpg) | ![Master Slider parallax banner preset](docs/screenshots/slider-parallax.jpg) |

| Multi-Column Carousel (`/sliders`) | Master Slider Inspector |
| :---: | :---: |
| ![Master Slider multi-column carousel](docs/screenshots/slider-lab-carousel.jpg) | ![Master Slider builder inspector](docs/screenshots/slider-builder.jpg) |

### Visual Editor, Menu Builder, Media, Data & Deploy

| 3-Pane Editor + WYSIWYG Markdown/HTML | Menu Builder Inspector |
| :---: | :---: |
| ![Visual Block Editor with Markdown and HTML editor](docs/screenshots/editor-studio.jpg) | ![Menu Builder inspector](docs/screenshots/menu-builder.jpg) |

| R2 Media Library | D1 & KV Data Inspector |
| :---: | :---: |
| ![R2 Media Library](docs/screenshots/media-library.jpg) | ![D1 tables and KV cache inspector](docs/screenshots/data-inspector.jpg) |

| Deploy & Snapshot Rollback |
| :---: |
| ![Deploy and snapshot rollback panel](docs/screenshots/deploy-panel.jpg) |

### First-Run Setup & PASETO v4 Authentication

| First-Run Setup (`/setup`) | Standalone Sign In (`/login`) |
| :---: | :---: |
| ![First-run setup screen for site info and admin account](docs/screenshots/setup-page.jpg) | ![Standalone login page protected by PASETO v4 and bcrypt](docs/screenshots/login-page.jpg) |

---

## Quick Start

### Requirements

- Node.js 22+
- npm 10+

### Run Locally

```bash
git clone https://github.com/puleeno/cffse.git
cd cffse
npm install
npm run dev
```

Open `http://localhost:3000`.

In local development, `server.ts` provides in-memory Express stubs for D1, KV, and R2 while the browser mirrors state to `localStorage` so edits persist across refreshes without requiring live Cloudflare credentials.

### Production Build

```bash
npm run build
npm run lint
npm start
```

---

## Project Structure

```text
cffse/
├── .github/workflows/pages.yml   # Auto-deploy /docs to GitHub Pages
├── docs/                         # Standalone SEO & marketing GitHub Pages site
│   ├── index.html                # Bilingual (EN/VI) landing page with JSON-LD
│   ├── architecture.html         # Deep-dive Cloudflare stack guide
│   ├── getting-started.html      # Setup, D1 schema & deployment tutorial
│   ├── og-cover.jpg              # Social share preview banner
│   ├── robots.txt                # Search crawler configuration
│   ├── sitemap.xml               # XML sitemap for indexing
│   └── .nojekyll                 # Bypass Jekyll processing
├── public/                       # App-root robots.txt, sitemap.xml & og-cover.jpg
├── server.ts                     # Express backend with D1/KV/R2 in-memory stubs
├── src/
│   ├── components/               # Editor, BlockRenderer, Inspector, Media, Data, Deploy, SEO
│   ├── data/                     # Starter assets and default site seed
│   ├── types/                    # TypeScript models for pages, blocks, media, snapshots
│   └── utils/                    # Deterministic HTML compiler, KV builder, Wrangler generator
├── index.html                    # App HTML entry with SEO, OG, Twitter & JSON-LD metadata
└── .env.example                  # Optional Cloudflare binding environment variables
```

---

## Enable GitHub Pages (Free Hosting & SEO)

This repository includes both a static `/docs` site and a GitHub Actions workflow (`.github/workflows/pages.yml`):

1. Push this repository to GitHub (`main` branch).
2. Open **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions** (or **Deploy from a branch** → `main` / `/docs`).
4. Once deployed, your SEO landing page and documentation will be live at `https://puleeno.github.io/cffse/`.
5. Submit `https://puleeno.github.io/cffse/sitemap.xml` to Google Search Console and Bing Webmaster Tools.

---

## Author & Contributing

Created by **[puleeno](https://github.com/puleeno)**. Issues, feature requests, and pull requests are welcome.

1. Fork the repository
2. Create a branch (`git checkout -b feat/my-block`)
3. Commit your changes and run `npm run lint && npm run build`
4. Open a pull request
