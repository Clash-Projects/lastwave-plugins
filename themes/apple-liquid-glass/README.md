# Apple Liquid Glass

An iOS 26 / macOS Tahoe **Liquid Glass** theme for LastWave (`apiVersion: 1`).

## Design Highlights
- **Floating controls only:** Player bar, immersive dock, search pill, menus, and side panels float as clear curved glass; artwork, cards, and lists stay opaque beneath.
- **1px Specular Ring:** Gradient border (`135deg`) rendered with `::before` and `mask-composite: exclude`, paired with `inset 0 1px 0 rgba(255,255,255,0.5)` and `0 8px 32px rgba(0,0,0,0.12)`.
- **SVG Lens Refraction:** Injects `#lw-liquid-glass` (`feTurbulence` + `feDisplacementMap`) for Chromium/WebView2 with clean `blur(16px) saturate(1.6) brightness(1.05)` fallback.
- **3 Variants:** `Regular`, `Clear`, and `Light`.
- **Accessibility:** Respects `prefers-reduced-motion`, `prefers-reduced-transparency`, and LastWave's `Performance Mode`.

## Install
Open **Plugins & Themes → Local** in LastWave and select this `apple-liquid-glass` folder.
