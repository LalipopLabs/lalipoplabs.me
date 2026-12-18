# LalipopLabs — Design System ("Cyber-Minimal Obsidian")

> Reference for every visual and motion decision on **lalipoplabs.me**.
> Studio: **LalipopLabs** · Maker alias: **celeste** · Live: `https://lalipoplabs.me`
> Legal: © 2026 LalipopLabs. All rights reserved. No license file. Never use any personal real name — only `LalipopLabs` and `celeste`.

---

## 1. Design Thesis

Surgical restraint on a **100% obsidian canvas**. Confident typography, generous negative space, one faceted crystal icon, one product accent, and motion that is reactive on intent but **still at idle**.

- **Adapted from Flake (flake.co.in):** negative-space pacing, massive tight-tracked 2-line display type with a dimmed second line, pill CTAs, glass product dropdown (product row + dashed "in the works" row), split "What's next" card with dashed/hatched frame and stroke-drawn mark, word-by-word manifesto luminance reveal, sticky-left + numbered rows, monumental edge-to-edge footer wordmark.
- **Explicitly rejected:** dark→light→dark scroll inversion; any light mode or theme toggle; Flake's branding/copy; sterile all-white Apple minimalism; neon purple/pink AI-cyberpunk, glow blobs, particle soup, fake dashboards or fake team stats.

### Cyberpunk / Hologram DNA (engineered, subtle)
1. ≤2% opacity CRT scanline + 64px micro-grid overlay across the obsidian canvas.
2. Geist Mono corner HUD telemetry (`SYS // ONLINE · EST. 2026`, live cursor `X / Y`, live scroll `%`).
3. Mouse-reactive holographic prism light on the 3D lollipop + cursor-tracking hairline spotlights on cards.
4. 0.30–0.35s monospace scramble-decodes on labels/entrances — never on the giant headline.
5. Hologram X-ray dissolve (glass shell → glowing faceted wireframe skeleton + scanline sweep) in Beat 02.

---

## 2. Color Tokens

| Token | Value | Role |
|---|---|---|
| `--color-void` | `#000000` | Primary canvas, nav backing, footer |
| `--color-obsidian-900` | `#07070A` | Elevated cards, inner hatch frames |
| `--color-obsidian-800` | `#111116` | Secondary raised surfaces, pills |
| hairline 1 | `rgba(255,255,255,0.07)` | Section dividers, card edges |
| hairline 2 | `rgba(255,255,255,0.12)` | Hover edges, inner frames |
| hairline 3 | `rgba(255,255,255,0.20)` | Focus/active borders |
| `--color-paper` | `#FFFFFF` | Display type, primary actions |
| `--color-ash` | `#A1A1AA` | Secondary body copy |
| `--color-dim` | `#71717A` | Meta, captions, mono micro-labels |
| `--color-charcoal` | `#26262C` | Manifesto "unlit" word state |
| `--color-ice` | `#82B4FF` | **Product accent — TabCrate only** |
| hologram stops | `#FFFFFF → #DCEBFF → #A9C7EE → #8FA8C7` | Wordmark fill, chrome glints, rim lights |

Rules: neutral obsidian parent so every product owns its accent; `#82B4FF` appears only in TabCrate contexts (badges, live dot, spotlight, lollipop rim while Beat 01+), never as a general brand color.

---

## 3. Typography (all self-hosted woff2, verified via `document.fonts.check`)

| Role | Family | Weights | Notes |
|---|---|---|---|
| Display | **Clash Display** (Fontshare) | 600, 700 | Tight tracking (−0.03em), line-height 0.88–0.92 |
| Body / UI | **Satoshi** (Fontshare) | 400, 500, 700 | 15–19px, line-height 1.55–1.65 |
| Technical | **Geist Mono** (OFL, variable) | 400–500 | 11–12px, uppercase, letter-spacing 0.08em |

- Stacks: `"Clash Display", ui-sans-serif, sans-serif` · `"Satoshi", ui-sans-serif, sans-serif` · `"Geist Mono", ui-monospace, monospace`. **No Inter / Roboto / Arial.**
- Files live in `public/fonts/`; preload Clash Display 700, Satoshi 400, Geist Mono variable.
- Scale: hero H1 `clamp(3.4rem, 11.5vw, 11rem)`; section H2 `clamp(2.2rem, 4.6vw, 4.4rem)`; card title `clamp(2rem, 3.2vw, 3.2rem)`; body 16–18px; mono 11–12px.
- Hero headline: stacked two lines `SUGARCOAT` / `NOTHING.`, second line dimmed chrome; enters once via masked lines, then absolutely still.

---

## 4. Layout, Surface & Texture

- Container max-width **1280px**, gutters 24px (mobile) / 40px (desktop); section rhythm 120–180px; anchor offset 96px.
- Radii: cards `28px`, inner frames `20px`, pills `999px`, nav bar `999px`.
- Floating glass nav: fixed top 16px, `backdrop-filter: blur(12px) saturate(140%)`, `rgba(8,8,11,0.64)`, 1px hairline + subtle top inner highlight.
- Hatch: `repeating-linear-gradient(135deg, rgba(255,255,255,0.035) 0 1px, transparent 1px 10px)`.
- Canvas texture (fixed, pointer-events none): 64px grid at ~2% + 1px/3px scanlines at ≤2.5%.
- Focus rings: 2px `#82B4FF` outline, 2px offset, only `:focus-visible`.

---

## 5. Logo System (derived from `logo-raw.svg`)

Raw source: auto-traced wireframe gem + needle on black with 12 black cutout paths and an embedded C2PA blob. All rebuilt as clean, symmetric geometry on a 1024 grid, axis **x = 512**, recentered with `translate(0 -9.75)` so visual bounds are centered at `(512, 512)` inside `viewBox="0 0 1024 1024"`.

| Asset | Purpose | Spec |
|---|---|---|
| `public/logo.svg` | Primary mark | `#FFFFFF`, transparent, stroke 13–14 round join + filled needle, no rects, ~1 KB |
| `public/logo-wireframe.svg` | DrawSVG schematic | groups `#outer`, `#inner`, `#ribs`, `#stem`; inline copy in `src/assets/logo-wireframe.svg` |
| `public/favicon.svg` | Tier-2 micro favicon | 64 viewBox, obsidian tile `#050507` rx 15 + hairline, bold octagon outline (4.6) + bold needle, **no inner lines**, adaptive edge in light scheme |
| `public/favicon-full.svg` | A/B candidate | 64 viewBox, full detail scaled to fit, boosted strokes, stem intact |

### Canonical geometry (pre-recenter)
- Outer octagon: `T(512,134) UR(642,187) R(686,307) LR(642,427) B(512,490) LL(382,427) L(338,307) UL(382,187)` — stroke 13.
- Inner frame: verticals `x=382`, `x=642` from y 187→427; top chord `y=187`; equator bar `y=299.5` — stroke 14.
- Ribs: kite `T → (382,299.5) → B → (642,299.5)` + spine `T → B` — stroke 14 (spine 15 in primary).
- Stem: filled needle `(501,484) (523,484) (512,916)`.
- Final visual bounds: `x 331.5–692.5`, `y 117.75–906.25` (aspect 2.184:1), equal padding 117.75 top/bottom.

### Usage rules
- Clear space ≥ half the head width; never place inside a square/circle crop that cuts the needle; never recolor the primary mark with the product accent (use `#82B4FF` only for glints/rims); never add glitch offsets, shadows, or gradients to the flat mark.
- Wireframe draw order: `stem → outer → ribs → inner`; stroke `currentColor`, round caps/joins.
- Favicon: self-contained obsidian tile guarantees contrast on both light and dark browser chrome. Gate 1 A/B at 16/32 px decides micro vs full for `<link rel="icon">`.

---

## 6. Motion System

**Core rule:** high reactivity on hover/scroll; **architecturally calm at idle**. No looping glitch, bounce, or infinite shimmer. Animate only composited properties (`transform`, `opacity`, mask/clip, WebGL uniforms/opacity).

| Behavior | Spec |
|---|---|
| Hover / UI micro | 0.18–0.3s, `power2.out`; cards lift ≤2px + spotlight |
| Headline entrance | SplitText line mask, 0.9s `power4.out`, stagger 0.08, once |
| Label scramble | `ScrambleTextPlugin`, 0.32–0.35s, `upperCase`, on enter/hover only |
| Scroll scrubs | `ScrollTrigger` scrub 0.6–1, `anticipatePin: 1`; pinned manifesto `end: "+=170%"` |
| Magnetic CTA | pointer-fine only, ≤8px pull, springs back on leave |
| DrawSVG | What's-next card + rule icons/dividers, scrub on enter |
| Modal / dropdown | 0.2s opacity + 4px translate |
| Page transitions | native CSS `@view-transition { navigation: auto; }`, 0.25s crossfade; disabled under reduced motion |

- **Lenis** smooth wheel on desktop (`lerp 0.1`, synced with `gsap.ticker`), native touch scrolling, destroyed on `pagehide`.
- **Reduced motion:** no Lenis, no lollipop WebGL, no scroll scrubs, no view transitions; everything renders in final state.
- **Mobile (<900px):** single column, simplified HUD (no cursor coords), drawer menu, no magnetic/spotlight.

---

## 7. Component Rules (summary)

- **Nav:** glass bar, brand lockup left; `Projects ▾` glass dropdown (TabCrate live row + What's next dashed row), `About`, `GitHub ↗`. Hover (pointer-fine, 140ms grace), click, Enter/Space/Arrows, Esc, outside-click; mobile drawer with scroll lock.
- **HUD:** top-left `SYS // ONLINE · EST. 2026`; bottom-left `X: 0000 // Y: 0000` (fine pointers only); bottom-right `00% // SCROLL`. Direct `textContent` writes inside one rAF loop.
- **Product card:** obsidian surface, hairline, pointer-tracking `#82B4FF` spotlight ring, left copy + right hand-built micro-UI; badges Edge · Firefox · Open Source · MV3.
- **What's next card:** left text + copy-only `Say hello →` (copies email + toast, no mailto); right dashed hatch frame with inline wireframe DrawSVG + one shimmer pass on enter/hover.
- **Rules:** sticky left title + progress rail + `01 / 04`; right rows with hairline draw, active luminance, custom 1px geometric icons.
- **Footer:** copy-email button + separate `↗` mailto icon; link columns; credit `by celeste · © 2026 LalipopLabs. All rights reserved.`; monumental dual-layer SVG wordmark (1px hollow → iridescent fill on scrub/hover); back-to-top.
- **Buttons/pills:** primary = white pill, black text (hover: ice sheen + magnetic); secondary = transparent hairline pill; badge = Geist Mono 11px uppercase hairline pill.
- **Toast:** bottom-center glass pill, `role="status" aria-live="polite"`, auto-dismiss 2.2s.

---

## 8. 3D Lollipop (Phase 2)

Procedural Three.js jewel: octagonal lathe crystal (8 segments, flat-shaded) + tapered needle, inside `MeshPhysicalMaterial` glass shell (transmission, ior 1.52, thickness, iridescence 1 / ior 1.5, clearcoat) lit by obsidian `<Environment>` Lightformer strips; inner additive wireframe (3D edges + exact 2D logo graph) with scanline shader shell. Scroll-driven via non-React `lollipopState` + GSAP; pointer tilt + calm float. Mounted on `/` only; static `LogoWireframe` fallback for reduced motion / no WebGL.

> ⚠️ **Risk flag:** `transmission: 1` on `<Canvas alpha: true>` may cause dark alpha artifacts during the `glassOpacity` fade or frame drops. Fallback: physical `iridescence + clearcoat + envMap` with `transparent: true`, no transmission pass. Decide at Phase 2 Gate 2.

Full keyframe table and shader notes: see `PLAN.md` §4.

---

## 9. Accessibility & Performance

- Semantic landmarks, one `h1` per page, skip link, visible `:focus-visible`, AA contrast for body copy, keyboard-operable dropdown/drawer, `aria-live` toast, `aria-hidden` on decorative SVG/HUD where appropriate.
- Font preloads for 3 critical files; all other weights loaded via `font-display: swap`.
- WebGL only on `/`, `dpr [1,2]`, no postprocessing, caps delta, pauses when hidden, static fallback.
- SVG assets ~1–3 KB each, zero raster dependencies in the mark system.
- Cloudflare Pages static output; long-cache immutable headers for `/fonts/*` and `/_astro/*`.

---

## 10. Don'ts

- No personal real name anywhere. No MIT/open-source license file; All Rights Reserved only.
- No light theme, no scroll inversion, no purple/pink neon gradients, no generic glow blobs, no stock AI illustrations.
- No invented products, fake metrics, fake client logos, or fake team members.
- No infinite idle animations, no animating layout properties, no `useState` for scroll/pointer.
- No `⌘K` palette in v1 (architecture left open in `app.ts` / `lollipopState`).
