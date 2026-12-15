# Making plugins for LastWave

This is the guide I wish existed when the first themes for LastWave were written. It covers all four kinds of plugin, how they actually run inside the app, what you can and can't do with each, and how to get yours into the Store. Everything here was checked against the app's source (LastWave 3.0, plugin `apiVersion` 1). Where the app behaves in a surprising way, I've said so.

If you only read one section, read [Testing on your own machine](#testing-on-your-own-machine). Being able to reload your plugin in a few seconds makes everything else easy.

---

## Contents

1. [The four kinds of plugin](#the-four-kinds-of-plugin)
2. [Folder layout and manifest.json](#folder-layout-and-manifestjson)
3. [Testing on your own machine](#testing-on-your-own-machine)
4. [Palettes](#palettes)
5. [Snippets](#snippets)
6. [Themes](#themes)
7. [Theme scripts and the LastWave API](#theme-scripts-and-the-lastwave-api)
8. [Visualisers](#visualisers)
9. [Widgets](#widgets)
10. [Publishing to the Store](#publishing-to-the-store)
11. [Reference: tokens, hooks, icons](#reference-tokens-hooks-icons)
12. [Troubleshooting](#troubleshooting)

---

## The four kinds of plugin

| Kind | File | What it is | How many can be on at once |
| --- | --- | --- | --- |
| **Palette** | `colors.json` | A set of colours. No layout changes. | One |
| **Snippet** | `snippet.css` | A small CSS tweak aimed at one part of the app. | As many as you like |
| **Theme** | `theme.css` (+ optional `theme.js`) | A full restyle, and with a script, whole new pieces of UI. | One |
| **Widget** | `widget.js` | A small floating card that shows what's playing. | As many as you like |

A rough way to choose:

- You want different colours and nothing else → **palette**.
- You want to change one thing (the lyrics, the stats page, the seek bar, the artwork corners) and keep working with whatever theme someone already uses → **snippet**.
- You want the app to feel like a different app, or you want custom pages, a custom player bar or a visualiser → **theme**.
- You want a little always-on-top card with now-playing info, safely boxed off from the rest of the app → **widget**.

Keymaps (custom keyboard shortcuts) are not a plugin type and aren't planned.

---

## Folder layout and manifest.json

Every plugin is a folder with a `manifest.json` and an entry file:

```
my-plugin/
├── manifest.json
├── theme.css          ← or colors.json / snippet.css / widget.js
├── theme.js           ← optional, themes only (see below)
├── README.md          ← optional, shown on the plugin's Store page
└── previews/
    └── 1.png          ← screenshots for the Store (recommended)
```

A complete manifest:

```json
{
  "id": "midnight-diner",
  "name": "Midnight Diner",
  "type": "theme",
  "version": "1.0.0",
  "apiVersion": 1,
  "minAppVersion": "3.0.0",
  "author": { "name": "Your Name", "github": "your-github-handle" },
  "description": "Warm neon-diner colours with a chrome player bar.",
  "tags": ["dark", "retro", "neon"],
  "previews": ["previews/1.png", "previews/2.png"],
  "swatch": ["#120d10", "#24181d", "#ff5d8f"],
  "updatedAt": "2026-12-02",
  "entry": "theme.css",
  "script": "theme.js"
}
```

What each field does:

| Field | Required | Notes |
| --- | --- | --- |
| `id` | yes | Lowercase kebab-case (`a-z`, `0-9`, `-`). Must be unique in the Store and must never change once published, because installs, saved settings and updates are all keyed on it. |
| `name` | yes | What people see. |
| `type` | yes | `palette`, `snippet`, `theme` or `widget`. |
| `version` | yes | Semver like `1.2.0`. The Store offers an update whenever this differs from what's installed, so bump it every time you publish a change. |
| `apiVersion` | yes | Must be `1`. Anything else is refused and the plugin is switched off. |
| `minAppVersion` | no | The oldest LastWave your plugin works with, like `3.0.0`. Older versions of the app refuse to install it and switch it off if it's already installed, with a message asking the user to update. Set it whenever you use something that only newer versions have. |
| `author` | yes | `{ "name", "github" }`. |
| `description` | yes | One or two sentences for the Store card. Say what it looks like, not how great it is. |
| `tags` | no | Lowercase words used for Store filtering. |
| `previews` | recommended | Up to 10 image paths, relative to the folder. 16:10 looks best (1280×800 is a good size). Without any, the Store card shows your `swatch` colours instead, but a real screenshot sells a plugin far better. |
| `swatch` | no | `[background, surface, accent]` colours shown on the Store card. |
| `updatedAt` | no | `YYYY-MM-DD`. |
| `entry` | yes | The main file: `colors.json`, `snippet.css`, `theme.css` or `widget.js`. |
| `script` | no | A JavaScript file that runs inside the app. Meant for themes. See [Theme scripts](#theme-scripts-and-the-lastwave-api). |
| `variants` | no | Themes only. Lets one theme ship several colour schemes. See [Variants](#variants). |

---

## Testing on your own machine

You don't need to publish anything to try a plugin.

1. Open **Settings → Plugins** and choose **Install Local Plugin**.
2. Pick your plugin **folder** (the one with `manifest.json` in it). The app reads the manifest, the entry file and the script.
3. Click **Install & Activate**.

To see a change, install it again. It replaces the old copy because the `id` is the same. Edit, reinstall, look, repeat.

A few things that save time:

- **You can install a single file too.** A `.css` file becomes a theme, a `.json` file a palette and a `.js` file a widget, each with a made-up `local-…` id. Handy for a quick experiment, but use a folder with a manifest for anything you plan to share.
- **The devtools work.** In a development build of LastWave you can right-click → Inspect, which is by far the easiest way to find the element you want to style. Your CSS lives in `<style>` tags in `<head>` with ids `lw-active-palette`, `lw-active-theme` and `lw-active-snippets`.
- **If you break the app**, start LastWave with `--safe-mode`. Every plugin stays off until you turn safe mode off again. There's also a "disable all plugins" switch in Settings → Plugins.
- **Script errors don't take the app down.** If `theme.js` throws while starting, LastWave drops everything it registered, keeps your CSS, and shows a toast with a "Reload interface" button. Music keeps playing either way, because playback runs outside the interface.

---

## Palettes

A palette is a list of colour tokens. The app has a fixed set of CSS variables (all starting `--lw-`) and a palette just gives them new values.

`colors.json`:

```json
{
  "--lw-bg": "#0f1115",
  "--lw-bg-deep": "#0a0b0e",
  "--lw-surface": "#171a20",
  "--lw-surface-raised": "#1f232b",
  "--lw-surface-overlay": "#262b34",
  "--lw-text-primary": "#eef1f5",
  "--lw-text-secondary": "#a7b0bd",
  "--lw-text-tertiary": "#76808e",
  "--lw-accent": "#5ec8ff",
  "--lw-on-accent": "#04131c",
  "--lw-accent-subtle": "rgba(94, 200, 255, 0.14)",
  "--lw-outline": "rgba(255, 255, 255, 0.12)",
  "--lw-outline-soft": "rgba(255, 255, 255, 0.06)",
  "--lw-divider": "rgba(255, 255, 255, 0.07)"
}
```

Rules the app applies when it loads this:

- Only keys that look like `--lw-something` are used. Anything else is ignored.
- Values can't contain `;`, `{`, `}`, `<` or `>`. That keeps a palette from sneaking in real CSS. If you need more than colours, you want a theme.
- If you set `--lw-surface-raised` it also fills in `--lw-bg-elevated`, and `--lw-bg` fills in `--lw-bg-base`, so older themes that use the old names still match.
- The Store card's swatch is built automatically from `--lw-bg`, `--lw-surface-raised` and `--lw-accent` if you don't give one.

You can also write a palette as plain CSS declarations (`--lw-accent: #5ec8ff;` one per line) instead of JSON. Either works. JSON is easier to keep valid.

Some honest advice on colours:

- **Check `--lw-on-accent` against `--lw-accent`.** It's the text on accent-coloured buttons. Pale accents need dark text.
- **Keep the three text colours clearly apart.** Primary for titles, secondary for artists, tertiary for timestamps. If they're too close, the app looks flat.
- **Leave the translucent tokens alone at first** (`--lw-panel-translucent`, `--lw-dock-translucent`, `--lw-rail-translucent`). They're tuned for the blur effects and are easy to get wrong.
- **An active palette forces the dark base.** The app switches its light/dark mode to dark and greys out its own colour settings, so design for that.

The full token list is in the [reference](#css-tokens).

---

## Snippets

A snippet is plain CSS aimed at one part of the app. Several can be on at once, and they work on top of any theme, so a good snippet is small and focused.

The trick is the **`data-lw` hooks**. These are stable attribute names placed on the important parts of the interface, so your CSS doesn't break every time the app's internal class names change. Always target hooks, not class names.

A first snippet that gives all artwork softer corners and a gentle shadow:

```css
[data-lw="artwork"] {
  border-radius: 14px !important;
  box-shadow: 0 10px 24px -12px rgba(0, 0, 0, 0.6);
}
```

One that makes the line being sung in lyrics glow in your accent colour:

```css
[data-lw="lyrics-line"][data-active="true"] {
  text-shadow: 0 0 18px color-mix(in srgb, var(--lw-accent) 55%, transparent);
}
```

One that only applies in light mode:

```css
:root[data-theme="light"] [data-lw="track-row"]:hover {
  background: rgba(0, 0, 0, 0.04);
}
```

Things worth knowing:

- **You'll often need `!important`.** Much of the app is styled with utility classes and inline styles, which beat normal selectors. Use `!important` on the properties you're overriding, not everywhere.
- **Use the tokens, not fixed colours.** Write `var(--lw-accent)` instead of `#5ec8ff` and your snippet automatically matches whatever palette or theme the user has.
- **Respect the user's settings.** The app puts attributes on `<html>` that you can test for:
  - `data-theme="dark" | "light" | "amoled" | …` — the colour mode
  - `data-glass="true"` — the glass (frosted) look is on
  - `data-performance="true"` — Performance Mode is on. Turn off blur, big shadows and animation here
  - `data-plugin-theme="true"` — a plugin theme is active
  - `data-lw-theme-variant="…"` — the active theme's variant (see [Variants](#variants))
- **For motion, use the media query**, not an attribute:

  ```css
  @media (prefers-reduced-motion: reduce) {
    [data-lw="stats-page"] * { animation: none !important; transition: none !important; }
  }
  ```

  (Some older snippets test `:root[data-reduced-motion]`. The app never sets that attribute, so those rules never run.)
- **The Statistics page has its own set of hooks**: cards, tiles, rank rows, chart bars, the listening calendar and the personality cards. See the [hook list](#dom-hooks). Hyperstats in this repo is a full worked example.
- **LastWave warns about clashes.** If two active snippets (or a snippet and a theme) set the same token or target the same hook, Settings → Plugins shows the conflict and lets the user pick. Keeping your snippet narrow avoids most of this.

---

## Themes

A theme is the big one. `theme.css` can restyle anything a snippet can, and usually starts by setting the tokens on `:root`, like a palette does, before going on to layout:

```css
:root {
  --lw-bg: #120d10;
  --lw-surface: #1d1418;
  --lw-surface-raised: #26191f;
  --lw-accent: #ff5d8f;
  --lw-on-accent: #1a0710;
  --lw-font-family: "Inter", system-ui, sans-serif;
  --lw-dock-h: 76px;
}

[data-lw="player-bar"] {
  background: linear-gradient(180deg, #2a1d23, #160f12) !important;
  border-top: 1px solid rgba(255, 255, 255, 0.08) !important;
}

[data-lw="sidebar-item"][data-active="true"] {
  color: var(--lw-accent) !important;
}
```

What changes when a theme is active:

- **Only one theme runs at a time.** Turning one on turns the previous one off.
- **The app goes to its dark base** and disables its own glass and blur effects, so your theme has a predictable canvas. Plan your colours for a dark start even if your theme is light. You set every surface yourself anyway.
- **Layout tokens are yours to change.** `--lw-dock-h` (player bar height), `--lw-titlebar-h`, `--lw-rail-collapsed`, `--lw-rail-expanded`, `--lw-track-row-h`, `--lw-track-art`. The app reads these, so changing them really resizes things rather than just painting over them.

### Variants

One theme can ship several colour schemes. Users pick one from chips on the theme's Store page, and you only maintain one plugin. Declare them in the manifest:

```json
"variants": [
  { "id": "rose",  "name": "Rose",  "swatch": ["#120d10", "#24181d", "#ff5d8f"] },
  { "id": "mint",  "name": "Mint",  "swatch": ["#0c1412", "#16231f", "#4dffc3"] },
  { "id": "amber", "name": "Amber", "swatch": ["#140f08", "#231a0e", "#ffb547"] }
]
```

The chosen variant appears on `<html>` as `data-lw-theme-variant`, so plain CSS can follow it:

```css
:root                                  { --lw-accent: #ff5d8f; }
:root[data-lw-theme-variant="mint"]    { --lw-accent: #4dffc3; }
:root[data-lw-theme-variant="amber"]   { --lw-accent: #ffb547; }
```

If nobody has picked one yet, the first variant in the list is used. A theme script can also read it with `LastWave.theme.getVariant()` and react to changes with `LastWave.theme.onVariantChange(fn)`.

---

## Theme scripts and the LastWave API

A theme (or, technically, any plugin with a `script` in its manifest) can include JavaScript. This is how you add pages, replace the player bar, build a visualiser and so on.

### How your script runs

This is the part most people get wrong, including older versions of the docs here, so it's worth being precise.

Your file is **not** loaded as a module. The app takes its text and runs it as the body of a function, like this:

```js
new Function('LastWave', 'pluginId', yourScriptText)(window.LastWave, '<your id>')
```

That means:

- **Don't use `export` or `import`.** They're a syntax error in a function body and your script will fail to start. (If you've seen `export function activate(api, pluginId)` in older docs, that never worked.)
- **`LastWave` and `pluginId` are already in scope.** No setup needed.
- **`return` a cleanup function** at the end. The app calls it when your theme is switched off, updated or uninstalled. Undo everything you did there: unregister slots, stop timers and animation frames, remove elements you added.
- **Your code runs once each time the theme starts.** There's no separate `activate` step.

A minimal script that does everything properly:

```js
// theme.js
const offs = [];

offs.push(
  LastWave.ui.registerSidebarItem(
    { id: 'diner-nav', label: 'The Diner', route: '/app/diner', icon: 'sparkles' },
    pluginId
  )
);

offs.push(
  LastWave.ui.registerCustomApp(
    {
      id: 'diner-page',
      route: '/app/diner',
      title: 'The Diner',
      mount(container) {
        container.innerHTML = '<h1 style="padding:32px">Welcome to the diner</h1>';
        return () => { container.innerHTML = ''; };
      },
    },
    pluginId
  )
);

return () => offs.forEach((off) => off());
```

Notice that every `register…` call gets `pluginId` as its second argument. That's how the app knows which slots to clear if your script fails or the theme is switched off. Always pass it.

### What you can control

All of this hangs off `LastWave` (also available as `window.LastWave`):

**`LastWave.player`**

| Call | What it does |
| --- | --- |
| `play()`, `pause()`, `togglePlay()` | Playback. `play()` starts the queue if nothing is loaded. |
| `next()`, `previous()`, `playAt(index)` | Move around the queue. |
| `seek(seconds)` | Jump to a position. |
| `setVolume(0..1)`, `getVolume()`, `toggleMute()`, `isMuted()` | Volume. |
| `toggleShuffle()`, `getShuffle()` | Shuffle. |
| `cycleRepeat()`, `getRepeat()` | Repeat: `'off'`, `'all'` or `'one'`. |
| `getCurrentTrack()` | The playing track (see below) or `null`. |
| `isPlaying()`, `isBuffering()` | State. |
| `getPosition()`, `getDuration()` | In seconds. |
| `getQueue()` | A copy of the queue as an array of tracks. |
| `onSpectrum(fn)` | Live audio data for visualisers. See [Visualisers](#visualisers). |

A track looks like this (the fields you'll actually use):

```js
{
  id, videoId, title, artist, artists /* array */, album,
  artworkUrl, durationSec, codec, bitDepth, sampleRateHz, accentColor
}
```

**`LastWave.library`**: `isLiked(trackId)`, `toggleLike(track?)` (defaults to the current track).

**`LastWave.nav`**: `navigate(path)`, `back()`, `getPath()`. Useful paths: `/home`, `/search`, `/library`, `/now-playing`, `/stats`, `/settings`, and your own `/app/...` routes.

**`LastWave.window`**: `toggleRail()`, `toggleMiniPlayer()`, `toggleRightPanel('queue' | 'eq' | 'output')`, `getRightPanel()`, `isMiniPlayer()`, `getMiniPlayerStyle()`, `isMiniPlayerThemed()`. Passing `'lyrics'` opens Now Playing instead.

**Styling the mini player.** Users choose in Settings → Appearance → Mini player whether the active theme may restyle the mini player (off by default). When it's off, the app switches your `theme.css` off while the mini player is showing and draws its own mini player above anything your script added. When it's on, everything applies:

- CSS: target `[data-lw="mini-player"]`, and a single layout with `[data-lw="mini-player"][data-mini-style="ambient"]` (`classic`, `compact`, `card`, `ambient`, `lyrics`). `:root[data-lw-mini-themed="true"]` is set whenever theming is allowed.
- Script: check `LastWave.window.isMiniPlayer()` and `LastWave.window.isMiniPlayerThemed()` before drawing your own mini player UI, and don't draw it when theming isn't allowed, since the user won't see it.
- Keep it readable at the mini window's size (it can be under 100 px tall): don't shrink fonts, hit targets or padding below the app's own.

**`LastWave.storage(pluginId)`** gives you a small key-value store that survives restarts:

```js
const store = LastWave.storage(pluginId);
const bars = store.get('bars', 32);   // second argument is the default
store.set('bars', 48);                // any JSON-friendly value
store.remove('bars');
```

It's namespaced to your plugin, so you can't clash with anyone else. Keep it small; it lives in the browser's local storage.

**`LastWave.ui.showToast(title, subtitle?, severity?)`**: a notification. `severity` is `'info'`, `'success'`, `'warning'` or `'error'`.

**`LastWave.theme`**: `getVariant()`, `onVariantChange(fn)`. See [Variants](#variants).

**`LastWave.version`**: the API version string.

### Events

```js
const off = LastWave.events.on('trackChange', (track) => { /* … */ });
```

| Event | Payload | When it fires |
| --- | --- | --- |
| `trackChange` | the new track | whenever the playing song changes, including when one ends and the next starts |
| `playState` | `{ isPlaying }` | play/pause from anywhere: the app, media keys, the Windows media flyout |
| `progress` | `{ positionSec, durationSec }` | several times a second while playing, and on every seek |
| `queueUpdate` | the queue (array of tracks) | whenever the queue changes |

Each `on` returns a function that removes the listener. Call it in your cleanup.

For drawing something that moves smoothly, like a progress bar, a clock or a visualiser, it's still better to read `getPosition()` inside your own `requestAnimationFrame` loop. `progress` arrives a few times a second, which is plenty for text but looks steppy for animation:

```js
let raf = 0;
const tick = () => {
  renderProgress(LastWave.player.getPosition(), LastWave.player.getDuration());
  raf = requestAnimationFrame(tick);
};
raf = requestAnimationFrame(tick);
// in your cleanup: cancelAnimationFrame(raf);
```

(In LastWave versions before 3.0 these events only fired for actions taken inside the app, so a song ending on its own sent nothing. If you support older versions, poll `getCurrentTrack()` as a fallback.)

### Adding to the interface

Every one of these returns a function that removes what you added. Collect them and call them all in your cleanup.

**A sidebar item** (shows in the left rail, opens a route):

```js
LastWave.ui.registerSidebarItem({ id: 'my-nav', label: 'My Page', route: '/app/my-page', icon: 'sparkles' }, pluginId);
```

**A whole page** at a route of your choosing. The route is matched exactly, so `/app/my-page` and `/app/my-page/` are different. Stick to `/app/<something>` so you don't collide with the app's own pages:

```js
LastWave.ui.registerCustomApp({
  id: 'my-page',
  route: '/app/my-page',
  title: 'My Page',
  mount(container) {
    // build your page inside `container`; it's already sized to the main area
    return () => { /* tear down */ };
  },
}, pluginId);
```

**A button in the player bar:**

```js
LastWave.ui.registerPlayerBarControl({
  id: 'sleep-15',
  label: 'Sleep in 15 min',
  icon: 'moon',
  onClick: () => { /* … */ },
}, pluginId);
```

**An item in the right-click menu of every track:**

```js
LastWave.ui.registerTrackMenuItem({
  id: 'copy-title',
  label: 'Copy “Artist – Title”',
  onClick: (track) => navigator.clipboard.writeText(`${track.artist} – ${track.title}`),
}, pluginId);
```

**Replacing a whole region** of the app with your own UI:

```js
LastWave.ui.registerPlayerBar({ id: 'my-bar', mount(container) { /* … */ } }, pluginId);
LastWave.ui.registerNowPlayingView({ id: 'my-np', mount(container) { /* … */ } }, pluginId);
LastWave.ui.registerTitleBar({ id: 'my-title', mount(container) { /* … */ } }, pluginId);
LastWave.ui.registerSideRail({ id: 'my-rail', mount(container) { /* … */ } }, pluginId);
```

Think hard before replacing these. When you take over a region, you take over everything it did: seeking, volume, window dragging in the title bar, navigation in the rail, **and synced lyrics on Now Playing**. A replaced Now Playing view loses the app's karaoke lyrics entirely. Retro Winamp 98 deliberately restyles Now Playing with CSS instead of replacing it for exactly that reason. Restyling with CSS is almost always the better choice; replace only when your design really can't be done that way.

If you do replace the title bar, give your bar an element with the attribute `data-tauri-drag-region` so the window can still be dragged.

**An icon pack** that swaps the app's icons for your own:

```js
LastWave.ui.registerIconPack({
  play:  '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
}, pluginId);
```

Use `viewBox="0 0 24 24"` and `currentColor` so your icons size and colour like the originals. You only need to supply the icons you want to change. The full list of names is in the [reference](#icon-names).

### Writing UI inside `mount`

`mount(container)` gives you a plain element. Build inside it however you like: `innerHTML`, `document.createElement`, or a tiny framework you bundle into your script. Some advice from experience:

- **Scope your CSS.** Put a class on your root element and prefix your selectors with it, or put styles in your `theme.css`. Styles you inject from the script should be removed in your cleanup.
- **Use the tokens** (`var(--lw-accent)`, `var(--lw-text-primary)`…) so your page matches the user's colours and variants.
- **Escape anything that comes from a track** before putting it into `innerHTML`. Song titles can contain `<` and `&`. Using `textContent` is easiest.
- **Clean up every timer, listener and animation frame.** A theme that's switched off but keeps running a `requestAnimationFrame` loop drains laptops.

---

## Visualisers

Theme scripts can read the live audio. `onSpectrum` calls your function with a fresh frame about 30 times a second while music plays:

```js
const off = LastWave.player.onSpectrum((frame) => {
  frame.bins; // 48 numbers, each 0..1
  frame.rms;  // overall loudness, 0..1
});
// later: off();
```

What's in a frame:

- **`bins`**: 48 frequency bands spread **logarithmically from 20 Hz to 20 kHz**, so they match how we hear: band 0 is deep sub-bass and band 47 is the very top. Each value is already converted to a 0–1 scale from decibels and already smoothed (quick to rise, slower to fall), so you can draw them directly and it won't flicker.
- **`rms`**: the overall level of that moment of audio, 0 to 1. Good for "pulse with the beat" effects. It's raw, not smoothed, so ease it yourself if you want it gentle.

A rough guide to which bands are which:

| Bands | Roughly | Feels like |
| --- | --- | --- |
| 0–8 | 20–80 Hz | kick drum, sub-bass |
| 9–16 | 80–250 Hz | bass guitar, body of the kick |
| 17–28 | 250 Hz–2 kHz | vocals, guitars, most of the music |
| 29–38 | 2–7 kHz | presence, snare crack, consonants |
| 39–47 | 7–20 kHz | cymbals, air, sparkle |

When frames stop arriving: nothing is playing, **Performance Mode** is on, or the window is minimised or hidden. That's deliberate. Draw your "idle" state when frames stop, and don't assume they'll keep coming.

Only theme scripts get the spectrum. **Widgets can't** (they're sandboxed; see below).

### A complete bar visualiser

This draws classic bars with falling peak caps on its own page, handles high-DPI screens properly, and cleans up after itself.

```js
// theme.js
const offs = [];

offs.push(LastWave.ui.registerSidebarItem(
  { id: 'vis-nav', label: 'Visualiser', route: '/app/visualiser', icon: 'visualizer' }, pluginId));

offs.push(LastWave.ui.registerCustomApp({
  id: 'vis-page',
  route: '/app/visualiser',
  title: 'Visualiser',
  mount(container) {
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'display:block;width:100%;height:100%';
    container.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    // Keep the canvas sharp at any Windows scaling (125%, 150%…).
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const peaks = new Array(48).fill(0);
    let bins = new Array(48).fill(0);
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--lw-accent').trim() || '#5ec8ff';

    const stopSpectrum = LastWave.player.onSpectrum((frame) => { bins = frame.bins; });

    let raf = 0;
    const draw = () => {
      const { width: w, height: h } = canvas;
      ctx.clearRect(0, 0, w, h);
      const gap = w * 0.004;
      const barW = (w - gap * 47) / 48;
      for (let i = 0; i < 48; i++) {
        const v = bins[i] ?? 0;
        peaks[i] = Math.max(v, peaks[i] - 0.008);   // peaks fall slowly
        const x = i * (barW + gap);
        const barH = v * h * 0.9;
        ctx.fillStyle = accent;
        ctx.fillRect(x, h - barH, barW, barH);
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(x, h - peaks[i] * h * 0.9 - 3, barW, 3);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      stopSpectrum();
      ro.disconnect();
      canvas.remove();
    };
  },
}, pluginId));

return () => offs.forEach((off) => off());
```

### Ideas that work well

- **Mirror the bars** around the middle for a symmetric look: draw each bar up from the centre line and down by the same amount.
- **Radial**: lay the 48 bands around a circle (`angle = i / 48 * Math.PI * 2`) and draw lines outwards from a ring. Put the album art in the middle with `LastWave.player.getCurrentTrack().artworkUrl`.
- **Fewer, chunkier bars**: average neighbouring bands (8 groups of 6) for a calmer retro look.
- **A beat pulse**: ease the RMS (`level += (frame.rms - level) * 0.2`) and use it to scale the album art or brighten a glow.
- **Drive CSS from audio.** Set a variable on the root and let your `theme.css` do the rest:

  ```js
  const stop = LastWave.player.onSpectrum((f) => {
    const bass = (f.bins[2] + f.bins[4] + f.bins[6]) / 3;
    document.documentElement.style.setProperty('--my-bass', bass.toFixed(3));
  });
  // in theme.css:
  // [data-lw="artwork"] { transform: scale(calc(1 + var(--my-bass, 0) * 0.04)); }
  ```

  Remove the variable in your cleanup (`document.documentElement.style.removeProperty('--my-bass')`).
- **An oscilloscope or VU meter** can be faked convincingly from the bins and RMS. Retro Winamp 98 has spectrum, scope and VU modes with peaks, falloff and an FPS cap. Read its `theme.js` for a production-quality example.

### Keep it light

A visualiser runs constantly, so:

- Draw on a `<canvas>`, not with dozens of DOM elements.
- Only do work inside `requestAnimationFrame`, and stop it in your cleanup.
- Check `document.documentElement.dataset.performance === 'true'` and draw something static (or nothing) when Performance Mode is on.
- Offer a frame-rate cap (30 fps looks almost the same as 60 and halves the cost) and save the choice with `LastWave.storage`.

---

## Widgets

A widget is a small card that floats above the app. Users can drag it anywhere, and double-clicking its grip resets its position. It's the safest kind of plugin because it runs completely sealed off:

- It lives in an `<iframe sandbox="allow-scripts">`. It **cannot** touch the app's page, its storage or its settings, cannot call any app functions, and cannot control playback.
- It only **receives** what's playing. Think of it as a display, not a remote control.
- The card is **280 px wide** and the area you draw in is **74 px tall**, with a small grip bar above it that the app draws. Design for that size.

Your `widget.js` runs in a fresh blank page. Draw into `#lw-widget-root` and read from `window.LastWave`:

| Property / call | Value |
| --- | --- |
| `LastWave.currentTrack` | `{ id, title, artist, album, artworkUrl, accentColor, codec, bitDepth, sampleRateHz, durationSec }` or `null` |
| `LastWave.isPlaying` | `true` / `false` |
| `LastWave.positionMs`, `LastWave.durationMs` | milliseconds |
| `LastWave.on('trackChange', fn)` | called when the song changes |
| `LastWave.on('progress', fn)` | called on every update, several times a second |
| `LastWave.off(event, fn)` | stop listening (or call the function `on` returned) |

Both events pass the same state object, so you can read everything from the argument.

A complete now-playing ticker with a progress line:

```js
// widget.js
const root = document.getElementById('lw-widget-root');
root.innerHTML = `
  <style>
    .w { display:flex; gap:10px; align-items:center; height:74px; padding:0 12px;
         font:600 13px system-ui, sans-serif; color:#f2f2f2; box-sizing:border-box; }
    .art { width:50px; height:50px; border-radius:8px; object-fit:cover; background:#222; flex:none; }
    .txt { min-width:0; flex:1; }
    .t, .a { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .a { font-weight:500; opacity:.65; font-size:12px; margin-top:2px; }
    .bar { height:3px; border-radius:3px; background:rgba(255,255,255,.12); margin-top:7px; overflow:hidden; }
    .fill { height:100%; width:0; background:var(--accent, #5ec8ff); transition:width .25s linear; }
  </style>
  <div class="w">
    <img class="art" alt="">
    <div class="txt"><div class="t"></div><div class="a"></div><div class="bar"><div class="fill"></div></div></div>
  </div>`;

const $ = (s) => root.querySelector(s);

LastWave.on('trackChange', (s) => {
  const t = s.currentTrack;
  $('.t').textContent = t ? t.title : 'Nothing playing';
  $('.a').textContent = t ? t.artist : '';
  $('.art').src = t?.artworkUrl || '';
  root.style.setProperty('--accent', t?.accentColor || '#5ec8ff');
});

LastWave.on('progress', (s) => {
  const pct = s.durationMs > 0 ? (s.positionMs / s.durationMs) * 100 : 0;
  $('.fill').style.width = pct + '%';
});
```

Things that trip people up:

- **The app's styles and tokens don't reach inside the widget.** `var(--lw-accent)` is undefined in there. Bring your own styles, and use `currentTrack.accentColor` (a colour picked from the album art) if you want to match the music.
- **The background is transparent** and sits on the card's surface, so light text is the safe default.
- **Use `textContent`** for titles and artists, never `innerHTML`.
- **There's no saved storage and no network access worth relying on.** A sandboxed page has no origin, so most websites will refuse its requests. Keep widgets self-contained.
- **No spectrum.** If you want an audio-reactive card, make it part of a theme instead.

---

## Publishing to the Store

There are two ways into the Store, and they behave a little differently.

### Official plugins (in this repository)

Put your folder under `palettes/`, `snippets/`, `themes/` or `widgets/` and add an entry to `registry.json`:

```json
{
  "id": "midnight-diner",
  "name": "Midnight Diner",
  "type": "theme",
  "version": "1.0.0",
  "apiVersion": 1,
  "minAppVersion": "3.0.0",
  "author": { "name": "Your Name", "github": "your-github-handle" },
  "description": "Warm neon-diner colours with a chrome player bar.",
  "tags": ["dark", "retro", "neon"],
  "previews": ["previews/1.png"],
  "swatch": ["#120d10", "#24181d", "#ff5d8f"],
  "updatedAt": "2026-12-02",
  "featured": false,
  "staffPick": false,
  "stars": 0,
  "source": "official",
  "path": "themes/midnight-diner",
  "entry": "theme.css"
}
```

The app downloads official plugins straight from the `main` branch, so a merge is a release.

### Community plugins (your own repository)

Keep the plugin in your own public repo and add a registry entry that points at **one exact commit**:

```json
{
  "id": "midnight-diner",
  "name": "Midnight Diner",
  "type": "theme",
  "source": "external",
  "version": "1.0.0",
  "apiVersion": 1,
  "author": { "name": "Your Name", "github": "your-github-handle" },
  "description": "Warm neon-diner colours with a chrome player bar.",
  "tags": ["dark", "retro"],
  "previews": ["previews/1.png"],
  "updatedAt": "2026-12-02",
  "repo": "your-github-handle/lastwave-midnight-diner",
  "commit": "0123456789abcdef0123456789abcdef01234567",
  "subpath": ""
}
```

- `commit` must be the full 40-character SHA, never a branch name. That's on purpose: users get exactly the code that was reviewed, and you can't change it underneath them.
- `subpath` is the folder inside your repo if the plugin isn't at the root (leave it empty if it is).
- To release an update, push your changes, then open a PR here that bumps `version`, `updatedAt` and `commit`.

### What the automatic check looks at

Every pull request (and every push to `main`) runs `.github/workflows/validate-pr.yml` over the **whole** registry, not just your entry. It fails if any entry:

- has an id that isn't lowercase kebab-case, or reuses someone else's id
- has a `type` or `source` it doesn't recognise, or an `apiVersion` other than 1
- is missing `author.name` / `author.github`, a `description`, a `tags` array or a valid `updatedAt` date
- has more than ten previews, or (for official plugins) points at preview files that don't exist
- (official) has no folder, no manifest, or a manifest whose `id`, `type`, `apiVersion` or `entry` doesn't match the registry
- (external) has a malformed commit SHA, or the `manifest.json` at that commit can't be fetched or doesn't match

Because it checks everything, one bad entry makes every run fail until it's fixed.

### Before you open the PR

- [ ] `version` bumped (the Store only offers updates when it changes)
- [ ] `updatedAt` set to today
- [ ] a preview or two, 16:10, showing the plugin in real use (or at least a `swatch`)
- [ ] the manifest's `id`, `type`, `entry` and `apiVersion` match the registry entry
- [ ] tested with a local install, including switching it off again (does your cleanup really remove everything?)
- [ ] looked at it in light mode and with Performance Mode on, if it's a snippet
- [ ] no `export`/`import` in scripts
- [ ] for scripts: every `register…` call passes `pluginId`, and the script returns a cleanup

One more thing about updates: GitHub caches raw files for a few minutes. Right after a merge, someone who updates immediately can get a mix of old and new files. The app asks for files with the new version number attached to get around this, which is one more reason to always bump `version`.

---

## Reference: tokens, hooks, icons

### CSS tokens

Surfaces: `--lw-bg`, `--lw-bg-deep`, `--lw-bg-base`, `--lw-surface`, `--lw-surface-raised`, `--lw-bg-elevated`, `--lw-surface-overlay`, `--lw-panel-translucent`, `--lw-dock-translucent`, `--lw-rail-translucent`

Lines: `--lw-outline`, `--lw-outline-soft`, `--lw-divider`

Text and accent: `--lw-text-primary`, `--lw-text-secondary`, `--lw-text-tertiary`, `--lw-accent`, `--lw-on-accent`, `--lw-accent-subtle`, `--lw-accent-ink`, `--lw-focus-ring`

Type and scale: `--lw-font-family`, `--lw-font-display`, `--lw-ui-scale`

Layout: `--lw-rail-collapsed`, `--lw-rail-expanded`, `--lw-titlebar-h`, `--lw-dock-h`, `--lw-track-row-h`, `--lw-track-art`, `--lw-context-panel-w`

States: `--lw-wash-hover`, `--lw-wash-pressed`, `--lw-success`, `--lw-warn`, `--lw-danger`

Shadows: `--lw-shadow-lift`, `--lw-shadow-artwork`, `--lw-shadow-panel`, `--lw-shadow-flyout`, `--lw-shadow-modal`, `--lw-shadow-transport`

When you use a token that might not exist in older versions of the app, give it a fallback: `var(--lw-surface-raised, var(--lw-bg-elevated, #1e1e1e))`.

### DOM hooks

Shell: `app-shell`, `title-bar`, `title-search`, `sidebar`, `sidebar-item` (`data-active`), `main-stage`, `custom-app-view`, `context-menu`, `command-palette`, `infobar-host`

Content: `home-page`, `hero-header`, `shelf`, `track-table`, `track-row` (`data-active`), `track-album`, `artwork`, `artist-popular-tracks`, `settings-page`

Player: `player-bar`, `player-controls`, `player-seekbar`, `immersive-player-dock`, `mini-player`, `mini-player-lyrics`, `queue-panel`

Now Playing: `now-playing`, `ambient-stage`, `glass-stage`, `lyrics-view`, `lyrics-line` (`data-active`)

Statistics: `stats-page`, `stats-card` (`data-card`), `stats-tile` (`data-tile`), `stats-tile-value`, `stats-rank` (`data-rank`, `data-kind`), `stats-rank-bar`, `stats-bar` (`.empty`, `.today`, `.selected`), `stats-heat-cell`, `stats-cal-cell` (`data-level` 0–4), `stats-persona` (`data-persona`, `data-lead`), `stats-persona-meter`, `stats-genre` (`data-rank`, `data-genre`, `data-other` on the Other bucket), `stats-genre-bar` (`.other`), `stats-genre-hero`

Store: `plugin-store-header`, `plugin-store-card`, `plugin-detail-view`

Widgets mount inside `[data-lw-slot="widgets"]`.

All of these are written as `[data-lw="name"]` in CSS.

### Icon names

`activity` `addToQueue` `album` `alert` `arrowLeft` `arrowRight` `artist` `blocked` `bookmark` `brush` `bug` `check` `checkList` `chevronDown` `chevronLeft` `chevronRight` `chevronUp` `chromeMaximize` `chromeMinimize` `chromeRestore` `clear` `clock` `close` `cloud` `command` `compass` `contact` `copy` `down` `download` `drive` `edit` `eq` `error` `exitFullscreen` `expand` `external` `folder` `folderOpen` `fontSize` `gauge` `genres` `globe` `gripper` `gripperBar` `headphones` `heart` `history` `home` `info` `jam` `layers` `library` `link` `list` `localeLanguage` `lock` `lyrics` `maximize` `miniContract` `miniPlayer` `minimize` `mixes` `moon` `more` `music` `next` `palette` `panelLeft` `pause` `photo` `pin` `pinned` `play` `playlists` `plugin` `plus` `podcast` `prev` `queue` `radio` `readingMode` `refresh` `remove` `repeat` `repeatOne` `reset` `search` `settings` `share` `shuffle` `sort` `sortDown` `sortUp` `sparkles` `speaker` `star` `stats` `store` `streamPath` `sun` `sync` `terminal` `trash` `unlock` `unpin` `upload` `video` `visualizer` `volume` `volumeHigh` `volumeLow` `volumeMute` `wand`

These names work both in `registerIconPack` and as the `icon` of sidebar items and player bar buttons.

---

## Troubleshooting

**My theme script does nothing and I get a "script failed" toast.**
Almost always an `export` or `import` statement, or an error thrown on the first run. Remove `export`/`import`, then check the devtools console for the actual message.

**My CSS has no effect.**
Check that you're targeting a `data-lw` hook (not a class name that changed), add `!important` to the property, and make sure the plugin is actually switched on. Palettes and themes are one-at-a-time, so turning yours on may have turned another off, or the other way round.

**It worked, then stopped after I switched themes.**
Your cleanup isn't undoing everything, or your script assumed it would only ever start once. Switch your theme off and on a few times while testing.

**My progress bar or now-playing text gets stuck when a song ends by itself.**
You're on a LastWave older than 3.0, where events only fired for actions taken in the app. Set `minAppVersion` to `3.0.0`, or poll `getCurrentTrack()` / `getPosition()`. See [Events](#events).

**Users on an older LastWave say my plugin won't install.**
That's `minAppVersion` doing its job: their app is older than the version you asked for. They need to update LastWave.

**My visualiser stops.**
Nothing is playing, Performance Mode is on, or the window is hidden. That's expected. Draw an idle state.

**My widget can't see `--lw-accent` / can't control playback / can't save settings.**
Widgets are sandboxed on purpose. Use `currentTrack.accentColor`, or build a theme instead.

**The Store keeps offering an update I already installed.**
The manifest you published has a different `version` than the registry entry, or GitHub served a cached copy right after you pushed. Make sure both say the same version, and give it a few minutes.

**The registry check fails on a plugin that isn't mine.**
The check runs over the whole registry, so one broken entry blocks everyone. The error message names the plugin; fix that entry (or tell a maintainer) and re-run.
