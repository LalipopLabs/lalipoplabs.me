- Hero 2-line stack, self-hosted fonts, Gate 1 favicon A/B **confirmed**.
- MPA + native CSS `@view-transition` (no ClientRouter) **confirmed**.
- TabCratePreview uses **"Studio builds"**; `Say hello →` copy-only + toast; footer copy button + separate `↗` mailto **confirmed**.
- Lollipop only on `/`, mount/unmount per page load **confirmed**.
- transmission risk + fallback documented in §4 **confirmed**.

---

## 9. Phase 1 — Build Notes & Gate 1 Outcome

- **Tooling pin:** `@astrojs/check@0.9.10` (exact) + `overrides["@astrojs/language-server"] = "2.16.16"`. The newer `@astrojs/language-server@2.17.4` (pulled by `@astrojs/check@0.9.12`) ships a WASM `@astrojs/astro2tsx@0.1.6` that fails to initialize on Node 26.15 (`convertToTsx is not a function`). Pinning language-server 2.16.16 restores `astro check` → 0 errors / 0 warnings / 0 hints.
- **Wireframe needle alignment:** `#stem` tip centerline is y=911 (10px round cap reaches 916) so `logo-wireframe.svg` ends at the same point as the primary mark's filled needle (recentered bottom y=906.25).
- **Favicon A/B (Gate 1):** `favicon.svg` (micro) remains `<link rel="icon">` — cleanest legibility at 16px @1x; `favicon-full.svg` kept as the alternate for detail-rich contexts (retina tabs, 32px+). Swap is a one-line link change in `BaseLayout.astro`.
- **Gate 1 results (2026-12-17):** `npm run verify:svg` 53/53 · `npm run build` OK (static, 1 page) · `npm run check` 0 errors · `document.fonts`: Clash Display 600/700, Satoshi 400/500/700, Geist Mono 100–900 all loaded · 0 console errors / 0 failed requests · no horizontal overflow at 1440×900 or 390×844.
- **Overlay vs raw:** raw white extents 362×783 (x 331–692, y 127–909); clean rebuild 362×783 (x 331–692, y 117–899 after vertical recentering) — identical width/height, same topology.
