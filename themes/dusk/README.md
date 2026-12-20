# Dusk

Calm twilight slate and smoked glass theme for **LastWave 3.0** (`apiVersion: 1`), with four colour variants, a responsive floating player dock, and a fullscreen music-video stage with synced lyrics.

![Dusk home: script greeting, the artwork-lit "For you" card and open shelves over the live backdrop](previews/home.png)

| Now Playing | Fullscreen stage |
| --- | --- |
| ![Now Playing: LastWave's own view with the music video and synced lyrics, in Dusk's colours](previews/now-playing.png) | ![Fullscreen stage: turning cover with a visualiser ring, synced lyrics and a glass transport dock](previews/stage.png) |

| Library | Search |
| --- | --- |
| ![Library: the redesigned track table with numbers, covers, albums, likes and durations in aligned columns](previews/library.png) | ![Search: title, pill search field and result cards on one centred column](previews/search.png) |

| Video lyrics · Now Playing | Video lyrics · Fullscreen |
| --- | --- |
| ![Now Playing video with transparent synced lyrics and the Red Streak player dock](previews/now-playing-video-lyrics.png) | ![Fullscreen video behind synced lyrics, with the floating dock and progress bar visible](previews/now-playing-video-lyrics-fullscreen.png) |

## Visual Language

- **Live Dusk & Now Playing Backdrop**: Renders a misty apricot-to-slate Dusk horizon wallpaper behind the shell and smoothly cross-fades to the current track's blurred thumbnail beneath all frosted glass containers.
- **Open Home**: the "For you" card leads, lit from behind by its own blurred artwork, with the cover filling its square, an accent chip, a two-line title and "More for you" in an inset panel; and shelves sit straight on the backdrop without boxes, separated by fading hairlines. Shelves take their own shapes: Recaps as gradient tiles, videos at 16:9, quick picks as a grid of compact tiles, and artist shelves with the artist's avatar.
- **Split Floating Top Nav & Player Dock**: Top navigation split into two smoked-glass floating capsules (primary browse on the left, utilities on the right, `18px` radius, lit top edge) paired with the floating bottom player dock.
- **Slate & Horizon Atmosphere**: Deep twilight slate (`#0e1017`) with an understated apricot-to-periwinkle horizon wash across the top stage and Now Playing.
- **Smoked Glass with a Lit Top Edge**: `18px` outer and `10px` inner radii with a subtle `1px` top highlight (`inset 0 1px 0`) and soft deep-slate elevation — never glass stacked inside glass.
- **Sunset Accents**: an apricot dot beside the greeting and a single apricot → plum → periwinkle horizon line along the top of the "For you" card echo the Dusk wallpaper without adding weight.
- **Clean track tables**: Library and playlist tables get roomy rows, a quiet sentence-case header, right-aligned durations, rounded hover rows and an accent bar on the playing track, and the list runs behind the player dock.
- **One Now Playing, plus a stage**: Now Playing is LastWave's own screen, so Spotify Canvas, motion art and music videos play there, in Dusk's colours. Video fills the stage behind transparent, readable lyrics. A Dusk button beside its top-right controls opens the fullscreen stage: a big turning cover, synced lyrics whose active line grows while earlier ones fade, a visualiser and Up next.
- **Dock-aware lyrics**: Lyrics on video stay clear of the player dock, follow it as it appears or auto-hides, and keep their position on fullscreen layouts. Full Bleed and Minimal show a music video with one synced line at a time; Old centres the full lyrics over a dimmed video. When the mouse rests, the nav and dock fade away (windowed too) until it moves again.
- **Variant-aware animated seekbar**: A muted grey track fills with a contrasting, theme-specific gradient up to the thumb, with layered animated wave accents. Slate, Sage and Bone Well use their own colour families; Red Streak keeps its distinctive warm-gold gradient.
- **Player dock details**: Format-quality labels have room to remain legible, and the active like control uses the theme accent for its foreground without changing its background.
- **Two Quiet Signals**: Periwinkle (`#a0b0f4`) marks active playback, focus, and primary pills; warm apricot (`#f4ba87`) marks queued next-up notes, #1 rankings, and highlighted activity.
- **Calm Grotesk Type**: Medium-weight (`500`) display headings, sentence-case section labels without tracked capitals, and `tabular-nums` across track rows, clocks, and statistics.

## Accessibility & Performance

- **Contrast checked in every variant**: body, secondary, and tertiary ink, accent pills, and signal colours all clear WCAG AA (4.5:1) on their surfaces.
- **Follows system settings**: *Increase contrast* firms up strokes and inks, *Reduce transparency* swaps smoked glass for solid slate, Windows High Contrast (`forced-colors`) uses the system palette, and *Reduce motion* and LastWave's Performance Mode turn off animation, blur, and the live spectrum.
- **Keyboard friendly stage**: arrow keys move between the stage's Stage / Visual / Up next tabs, and the seek bar responds to arrows, Shift+arrows, Home, and End. Opening the stage moves focus into it, and Esc closes it and returns focus to the Dusk button.
- **Light on the CPU**: the stage's frame loop writes to the page only when a value changes, and the spectrum stops repainting once it settles after you pause.

## Variants

- **Dusk (Slate)** *(default)* — Twilight slate canvas, smoked glass, periwinkle and apricot signals.
- **Sage (Ridge)** — Twilight slate canvas with calm misty sage (`#97ccae`) and apricot signals.
- **Bone Well (Light)** — Warm archival bone wells (`#f3efea` / `#e9e4dd`), crisp white cards (`#fffdfb`), deep periwinkle (`#3e4999`), and warm amber (`#9d521a`).
- **Red Streak** — Twilight slate with deep-red controls, brighter red text and focus accents, and a warm-gold animated seekbar gradient.

## Authors

- [Arshpreet Singh](https://github.com/arshsaini04)
- [Roshan Kumar](https://github.com/roshank944)

## Install Locally

1. Open **Settings → Plugins → Install Local Plugin** in LastWave.
2. Select the `themes/dusk` folder (containing `manifest.json`).
3. Click **Install & Activate**.
