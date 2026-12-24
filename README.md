# LalipopLabs

**lalipoplabs.me** — the studio site for **LalipopLabs**, an independent software studio. Small, fast, local-first tools, built deliberately and shipped without bloat.

Live site: **https://lalipoplabs.me**

## TabCrate

TabCrate is the studio's live product: a local-first tab and session vault for Chromium and Firefox (Manifest V3).

- Website: https://tabcrate.lalipoplabs.me
- GitHub: https://github.com/LalipopLabs/TabCrate
- Changelog: https://tabcrate.lalipoplabs.me/changelog
- Privacy: https://tabcrate.lalipoplabs.me/privacy

## Stack

- **Astro 5** static MPA output (one page per route, no SPA router)
- **Tailwind CSS v4** via `@tailwindcss/vite`
- **React Three Fiber + Three.js** for the homepage-only 3D lollipop (dynamically imported on `/` only; zero WebGL JS on subpages)
- **GSAP + ScrollTrigger + DrawSVG + SplitText** and **Lenis** for homepage motion
- **TypeScript** strict mode
- Self-hosted fonts: Clash Display and Satoshi (Fontshare), Geist Mono (Vercel), all `.woff2`

## Local development

```bash
npm install
npm run dev        # local dev server
npm run verify:svg # verify SVG assets and geometry
npm run check      # Astro type/diagnostics check
npm run build      # static production build to dist/
npm run preview    # preview the production build
```

## Project layout

```text
public/                 Static assets, fonts, favicons, robots.txt, sitemap.xml, og-image.png
scripts/verify-svgs.mjs SVG asset verification
src/assets/             Inline wireframe SVG source
src/components/         Nav, Footer, ProductCard, WhatsNextCard, LogoWireframe, etc.
src/data/site.ts        Site metadata, products, rules, navigation and footer links
src/islands/            Homepage-only R3F lollipop scene
src/layouts/            BaseLayout (meta, OG/Twitter, JSON-LD, global script)
src/lib/                Client boot, nav, Lenis, clipboard, motion, scroll choreography
src/pages/              /, /projects, /projects/tabcrate, /about, /404
src/styles/             Global Tailwind v4 theme and design-system utilities
```

## Routes

| Route | Output | Notes |
|---|---|---|
| `/` | `dist/index.html` | Homepage with 3D lollipop (homepage only) |
| `/projects` | `dist/projects/index.html` | Expanded TabCrate card, specs strip, What's next |
| `/projects/tabcrate` | `dist/projects/tabcrate/index.html` | TabCrate showcase, gallery, highlights, and install links |
| `/about` | `dist/about/index.html` | Studio overview, log, contact copy button |
| `/404` | `dist/404.html` | Not found page (`noindex`) |

## Cloudflare Pages deployment

- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Node version:** `22`
- **Framework preset:** Astro (static)
- `public/_headers` defines immutable caching for `/fonts/*` and `/_astro/*` plus security headers.

## Font credits

- **Clash Display** and **Satoshi** — [Fontshare](https://www.fontshare.com/)
- **Geist Mono** — [Vercel](https://vercel.com/font)

## Copyright

© 2026 LalipopLabs. All rights reserved. No license is granted to copy, modify, or redistribute this site's source or brand assets.
