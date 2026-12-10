# Audio Brutalism

An industrial neo-brutalist identity for LastWave Desktop: charcoal zinc surfaces, cream
editorial typography, electric orange transport, cobalt secondary marks, acid lime for focus only,
halftone and film-grain textures, and a squared 41-icon line pack.

Three accent variants ship with it: **Pressed** (orange, default), **Cobalt** (blue) and
**Acid** (lime). Pick one in the Store page for the theme.

![Audio Brutalism home: masthead, featured card and shelves over the printed backdrop](previews/home.png)

## Install

1. Open **Settings → Plugins → Install Local Plugin**.
2. Choose the `audio-brutalism` folder.
3. **Install & Activate.** The folder is copied, not linked — reinstall after editing any file.

## What it changes

- Tokens: the full `--lw-*` surface, text, accent, outline, status and shadow set, plus the layout
  tokens `--lw-titlebar-h`, `--lw-dock-h`, `--lw-rail-collapsed/expanded`, `--lw-track-row-h`,
  `--lw-context-panel-w`.
- Surfaces: a layered shell ground (accent ink wedge, cobalt counter-wedge, blueprint columns, dot
  matrix, diagonal hatch over a charcoal ramp), scanned title bar, crosshatched rail with an
  accent-lit top and a solid active block, hero plate with a hard ink split and line-work grain,
  shelves, artwork plates with print-offset hover, track rows, brushed player bar, Now Playing mesh,
  lyrics, mini player, queue/EQ/output panels, popovers, command palette, tooltips, toasts,
  settings, store and stats pages.
- One content-page language: Search (recent searches, mood tiles, result cards), Playlists
  (toolbar, filters, section tabs, covers), Podcasts (covers, section labels, search field) and
  Library (title, tabs, list headers) all share the same display masthead, mono metadata and
  square plated cards as Home and Stats.
- One page frame on every route: the same side gutter, 28px top and 64px bottom, one masthead
  scale and display-face section headings. Home keeps its centred 1240px column; all other pages
  stay full width. The app ships a different wrapper
  per page (32px sides on Playlists, 22px top on Stats, centred children on Home); the theme
  overrides only the padding and width, so tabs, grids and scrolling behave as shipped.
- Player bar as a three-zone control panel: large square artwork with display-face title and mono
  artist on the left, a 52px play block in the active accent colour with prev/next, shuffle and repeat in the centre over
  a thick scrub bar (lime fill, square machined playhead, mono elapsed/duration), and quality,
  volume and utility controls on the right. Charcoal brushed metal, a lime top edge, inner
  hairlines and square glyphs; every control is the app's own native button, only restyled.
- Mini analyser in the player bar: a small square meter plate at the right end of the native dock,
  painted from `LastWave.player.onSpectrum` with an orange baseline, cream caps and a STANDBY stamp.
  The bar reserves the plate's width, controls are not moved or replaced, and the plate hides in
  Performance Mode and under 980px wide. It is hidden when the bar is absent (mini player window).
- Scrollbars on both axes: a 12px dark rail with a hairline inner edge, a square machined slug
  inset from the track, accent on hover and press, a matching corner block, and no arrow buttons.
  The app's own overlay slug is squared and turns accent when its list is hovered, so vertical and
  horizontal scrollers follow the active variant.
- Queue as a printed run-sheet: hazard-stripe cap, 01/02/03 monospaced row numbers, square cover
  plates, mono credits and durations, an accent-edged active row, and grip/remove controls that
  appear on hover (and stay visible on touch). The panel is restyled only — drag, remove,
  add-to-playlist and the app's own list behaviour are untouched.
- Icon pack (`theme.js`): squares off the glyph set. It is additive — no app region is replaced, so
  seeking, volume, window dragging, rail navigation and synced lyrics keep working.

## Deliberate limits

- **CSS-first, no region replacements.** The theme does not call `registerPlayerBar`,
  `registerNowPlayingView`, `registerTitleBar` or `registerSideRail`. Replacing those would cost
  native behaviour (and synced lyrics on Now Playing).
- **No webfonts.** Themes are injected CSS and cannot reliably load font files, so the display face
  uses the heaviest condensed grotesque available on the OS (Archivo Black → Anton → Impact →
  Arial Black), with mono for technical metadata.
- **Textures are CSS-only** (SVG grain data URI, gradient halftones, crosshatch) — no downloaded
  assets. They are flats drawn on non-interactive layers and are removed in Performance Mode and
  under `prefers-reduced-motion`.
- **Album artwork is never recoloured, cropped to a circle or stretched**; only its geometry
  (square corners, hard offset shadow) and hover lift change.
- Some internal class names (`.dock-*`, `.rail*`, `.now-*`, `.lw-*`, `.settings-tile`) are used for
  finish and are **not** part of the documented API. Each use is scoped under a documented `data-lw`
  hook; if the app renames one, the affected detail loses styling but nothing breaks.
- `[data-lw="equalizer-panel"]` and `[data-lw="canvas-panel"]` are used by shipped first-party
  themes but are absent from the plugin guide's hook list — the theme only sets surface, radius and
  border on them, so a missing hook costs nothing.

## Design render

`design-render.png` is a still of this theme's CSS applied to a static mock of the documented
`data-lw` DOM (home, shelves, track rows, player bar), used to art-direct the palette, type scale
and textures. It is **not** a screenshot of LastWave Desktop and is not listed in the manifest's
`previews`, so the Store will not show it.
"# Audio-Brutalism-" 
