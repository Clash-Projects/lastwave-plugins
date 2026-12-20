/* Dusk — LastWave 3.0 theme script (apiVersion: 1)
 * Runs as a function body with `LastWave` and `pluginId` in scope; no import/export.
 * Mounts the live Dusk/artwork backdrop, enables horizontal wheel scrolling on the
 * floating top nav pill, and marks Home hero & shelf cards for frosted glass styling. */

const SHELL_SEL = '[data-lw="app-shell"]';
const STAGE_SEL = '[data-lw="main-stage"]';
const HOME_SEL = '[data-lw="home-page"]';
const SIDEBAR_SEL = '[data-lw="sidebar"]';
const BG_ID = 'dk-shell-bg';
const FONT_LINK_ID = 'dk-fonts';
const FONT_CSS_URL =
  'https://fonts.googleapis.com/css2?family=Great+Vibes&family=Wix+Madefor+Display:wght@400;500;600&family=Wix+Madefor+Text:wght@400;500;600&display=swap';

const cleanups = [];
let disposed = false;
let currentUrl = '';
let mountObserver = null;
let homeObserver = null;
let homeScanRaf = 0;
let observedStage = null;
let wheelSidebar = null;
let wheelHandler = null;
let fontLink = null;
let bgRoot = null;
let artImg = null;

function ensureFonts() {
  if (disposed || !document.head || fontLink?.isConnected) return;
  document.getElementById(FONT_LINK_ID)?.remove();
  const link = document.createElement('link');
  link.id = FONT_LINK_ID;
  link.rel = 'stylesheet';
  link.href = FONT_CSS_URL;
  document.head.append(link);
  fontLink = link;
}

function createBackdrop() {
  const wrap = document.createElement('div');
  wrap.id = BG_ID;
  wrap.setAttribute('aria-hidden', 'true');

  const wall = document.createElement('div');
  wall.className = 'dk-bg-wallpaper';

  const img = document.createElement('img');
  img.className = 'dk-bg-art';
  img.alt = '';
  img.decoding = 'async';

  const scrim = document.createElement('div');
  scrim.className = 'dk-bg-scrim';

  img.addEventListener('load', () => {
    if (!disposed && img.naturalWidth > 0 && currentUrl) {
      wrap.dataset.hasArt = 'true';
    }
  });

  img.addEventListener('error', () => {
    if (!disposed) {
      delete wrap.dataset.hasArt;
    }
  });

  wrap.append(wall, img, scrim);
  return { wrap, img };
}

function applyTrack(track) {
  const url = typeof track?.artworkUrl === 'string' ? track.artworkUrl.trim() : '';
  if (!bgRoot || !artImg) {
    currentUrl = url;
    return;
  }

  if (!url) {
    currentUrl = '';
    delete bgRoot.dataset.hasArt;
    artImg.removeAttribute('src');
    return;
  }

  if (url === currentUrl) return;
  currentUrl = url;
  delete bgRoot.dataset.hasArt;
  artImg.src = url;
  if (artImg.complete && artImg.naturalWidth > 0) {
    bgRoot.dataset.hasArt = 'true';
  }
}

function getScrollableNav(sidebar) {
  const candidates = [
    sidebar.querySelector('.rail-scroll'),
    sidebar.querySelector('.rail-nav'),
    sidebar,
  ];
  return candidates.find((el) => el && el.scrollWidth > el.clientWidth + 1) || null;
}

function detachNavWheel() {
  if (wheelSidebar && wheelHandler) {
    wheelSidebar.removeEventListener('wheel', wheelHandler);
  }
  wheelSidebar = null;
  wheelHandler = null;
}

function ensureNavWheel() {
  if (disposed) return;
  const sidebar = document.querySelector(SIDEBAR_SEL);
  if (!sidebar) return;
  if (wheelSidebar === sidebar && wheelSidebar.isConnected) return;

  detachNavWheel();
  wheelSidebar = sidebar;
  wheelHandler = (e) => {
    const scroller = getScrollableNav(sidebar);
    if (!scroller || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    scroller.scrollLeft += e.deltaY;
    e.preventDefault();
  };
  sidebar.addEventListener('wheel', wheelHandler, { passive: false });
}

function unwrapSingleDivHost(home) {
  let host = home;
  while (
    host.children.length === 1 &&
    host.firstElementChild?.tagName === 'DIV' &&
    !host.firstElementChild.dataset.lw
  ) {
    host = host.firstElementChild;
  }
  return host;
}

/* Home: only the "For you" spotlight is a glass hero card. Every other
   section is an open shelf on the backdrop, tagged with a kind so Recaps,
   videos, quick picks and artist shelves can each get their own shape. */
const HERO_BACKDROP_CLS = 'dk-hero-backdrop';
const SHELF_AVATAR_CLS = 'dk-shelf-avatar';
const QUICK_SHELF_RE = /^(listen together|from your library|forgotten favou?rites|listen again|quick picks|jump back in|recently played)/i;

function isHeroSection(child) {
  if (child.matches('[data-lw="hero-header"]')) return true;
  return Boolean(child.querySelector('[aria-labelledby="spotlight-title"], .hero-actions, .hero-art, [data-lw="hero-header"]'));
}

function setData(el, key, value) {
  if (value == null) {
    if (key in el.dataset) delete el.dataset[key];
  } else if (el.dataset[key] !== value) {
    el.dataset[key] = value;
  }
}

function shelfKind(child, title) {
  if (/recap/i.test(title)) return 'recaps';
  if (QUICK_SHELF_RE.test(title)) return 'quick';
  const subtitles = [...child.querySelectorAll('.shelf-track > button > div:last-child')]
    .slice(0, 8)
    .map((el) => el.textContent.trim());
  if (/video/i.test(title) || /communit/i.test(title) || subtitles.filter((t) => /\bviews\b/i.test(t)).length >= 2) {
    return 'videos';
  }
  // An artist's own shelf: most cards credit the shelf's title.
  const name = title.toLowerCase();
  if (name.length >= 3 && subtitles.length >= 3 &&
      subtitles.filter((t) => t.toLowerCase().includes(name)).length >= Math.ceil(subtitles.length / 2)) {
    return 'artist';
  }
  return 'default';
}

function syncHeroBackdrop(hero) {
  const art = hero.querySelector('[data-lw="artwork"] img');
  let layer = hero.querySelector(`:scope > .${HERO_BACKDROP_CLS}`);
  if (!art?.src) {
    layer?.remove();
    return;
  }
  if (!layer) {
    layer = dkEl('div', { cls: HERO_BACKDROP_CLS, attrs: { 'aria-hidden': 'true' } }, [
      dkEl('img', { attrs: { alt: '', decoding: 'async' } }),
    ]);
    hero.prepend(layer);
  }
  const img = layer.firstElementChild;
  if (img.getAttribute('src') !== art.src) img.setAttribute('src', art.src);
}

function syncShelfAvatar(child, kind) {
  const titleHost = child.querySelector('h2')?.parentElement;
  let avatar = titleHost?.querySelector(`:scope > .${SHELF_AVATAR_CLS}`) || null;
  const src = kind === 'artist' ? child.querySelector('.shelf-track [data-lw="artwork"] img')?.src : '';
  if (!src || !titleHost) {
    avatar?.remove();
    return;
  }
  if (!avatar) {
    avatar = dkEl('span', { cls: SHELF_AVATAR_CLS, attrs: { 'aria-hidden': 'true' } }, [
      dkEl('img', { attrs: { alt: '', decoding: 'async' } }),
    ]);
    titleHost.prepend(avatar);
  }
  const img = avatar.firstElementChild;
  if (img.getAttribute('src') !== src) img.setAttribute('src', src);
}

function applyHomeCardAttrs(child) {
  if (isHeroSection(child)) {
    setData(child, 'dkHomeCard', 'true');
    setData(child, 'dkHomeHero', 'true');
    setData(child, 'dkHomeShelf', null);
    setData(child, 'dkShelfKind', null);
    syncHeroBackdrop(child);
    return;
  }
  const title = (child.querySelector('h2')?.textContent || '').trim();
  const kind = shelfKind(child, title);
  setData(child, 'dkHomeCard', null);
  setData(child, 'dkHomeHero', null);
  setData(child, 'dkHomeShelf', 'true');
  setData(child, 'dkShelfKind', kind);
  syncShelfAvatar(child, kind);
}

function tagHomeCards() {
  if (disposed) return;
  const home = document.querySelector(HOME_SEL);
  if (!home) return;

  const host = unwrapSingleDivHost(home);
  for (const child of host.children) {
    if (child.tagName === 'HEADER') continue;
    if (child.classList.contains(HERO_BACKDROP_CLS)) continue;
    if (!child.querySelector('[data-lw="artwork"], h2, h3, button, img')) continue;
    applyHomeCardAttrs(child);
  }
}

function ensureHomeObserver() {
  if (disposed) return;
  const stage = document.querySelector(STAGE_SEL);
  if (!stage || typeof MutationObserver !== 'function') return;
  if (homeObserver && observedStage === stage && observedStage.isConnected) return;

  homeObserver?.disconnect();
  observedStage = stage;
  // Coalesce bursts of mutations (route changes, list renders, live text in
  // Now Playing) into one pass per frame instead of re-scanning on each one.
  homeObserver = new MutationObserver(() => {
    if (homeScanRaf) return;
    homeScanRaf = requestAnimationFrame(() => {
      homeScanRaf = 0;
      if (disposed) return;
      ensureNavWheel();
      tagHomeCards();
    });
  });
  homeObserver.observe(stage, { childList: true, subtree: true });
}

function mountBackdrop() {
  if (disposed) return true;
  ensureFonts();
  if (bgRoot?.isConnected) {
    ensureNavWheel();
    tagHomeCards();
    ensureHomeObserver();
    return true;
  }

  const shell = document.querySelector(SHELL_SEL);
  if (!shell) return false;
  bgRoot = null;
  artImg = null;

  document.getElementById(BG_ID)?.remove();

  const { wrap, img } = createBackdrop();
  shell.prepend(wrap);
  bgRoot = wrap;
  artImg = img;

  const track = typeof LastWave?.player?.getCurrentTrack === 'function'
    ? LastWave.player.getCurrentTrack()
    : null;
  applyTrack(track);
  ensureNavWheel();
  tagHomeCards();
  ensureHomeObserver();
  return true;
}

if (!mountBackdrop() && typeof MutationObserver === 'function' && document.body) {
  mountObserver = new MutationObserver(() => {
    if (mountBackdrop() && mountObserver) {
      mountObserver.disconnect();
      mountObserver = null;
    }
  });
  mountObserver.observe(document.body, { childList: true, subtree: true });
}

if (typeof LastWave?.events?.on === 'function') {
  cleanups.push(
    LastWave.events.on('trackChange', (track) => {
      if (disposed) return;
      mountBackdrop();
      const next = track || (typeof LastWave?.player?.getCurrentTrack === 'function'
        ? LastWave.player.getCurrentTrack()
        : null);
      applyTrack(next);
    })
  );
}

const store = typeof LastWave?.storage === 'function' ? LastWave.storage(pluginId) : null;

/* ==========================================================================
   Now Playing View (Frosted Smoked-Glass Stage + Lyrics + Queue + Spectrum)
   ========================================================================== */

const SPINNER_HTML = '<span class="dk-np-spinner" role="status" aria-label="Loading"></span>';

const NP_ICONS = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.3s-7.4-4.5-7.4-9.6A4.3 4.3 0 0 1 12 7.5a4.3 4.3 0 0 1 7.4 3.2c0 5.1-7.4 9.6-7.4 9.6Z"/></svg>',
  heartFill: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 20.3s-7.4-4.5-7.4-9.6A4.3 4.3 0 0 1 12 7.5a4.3 4.3 0 0 1 7.4 3.2c0 5.1-7.4 9.6-7.4 9.6Z"/></svg>',
  shuffle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16.5 4.5H20V8"/><path d="M4 19.5 19.8 4.8"/><path d="M16.5 19.5H20V16"/><path d="M4 4.5l5.4 5.3M14.5 14.8l5.3 4.7"/></svg>',
  prev: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.5 5a1 1 0 0 1 1 1v4.7l9.5-5.6a1.1 1.1 0 0 1 1.65.95v11.9a1.1 1.1 0 0 1-1.65.95L7.5 13.3V18a1 1 0 1 1-2 0V6a1 1 0 0 1 1-1Z"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.5 5.2c0-.9 1-1.45 1.78-.98l10.6 6.8a1.15 1.15 0 0 1 0 1.96l-10.6 6.8c-.78.5-1.78-.07-1.78-.98V5.2Z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="4.8" width="4" height="14.4" rx="1.4"/><rect x="13.5" y="4.8" width="4" height="14.4" rx="1.4"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 5a1 1 0 0 1 1 1v12a1 1 0 1 1-2 0v-4.7l-9.5 5.6a1.1 1.1 0 0 1-1.65-.95V6.05A1.1 1.1 0 0 1 7 5.1l9.5 5.6V6a1 1 0 0 1 1-1Z"/></svg>',
  repeat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 7.5h10A3.5 3.5 0 0 1 20 11v1.8"/><path d="M9.2 4.8 6.5 7.5l2.7 2.7"/><path d="M17.5 16.5h-10A3.5 3.5 0 0 1 4 13v-1.8"/><path d="m14.8 13.8 2.7 2.7-2.7 2.7"/></svg>',
  repeatOne: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 7.5h10A3.5 3.5 0 0 1 20 11v1.8"/><path d="M9.2 4.8 6.5 7.5l2.7 2.7"/><path d="M17.5 16.5h-10A3.5 3.5 0 0 1 4 13v-1.8"/><path d="m14.8 13.8 2.7 2.7-2.7 2.7"/><path d="M11.3 10.2 12.6 9.3v5.4" stroke-width="1.6"/></svg>',
  eq: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M6 5v14M12 5v14M18 5v14"/><circle cx="6" cy="9.5" r="1.8" fill="currentColor" stroke="none"/><circle cx="12" cy="14.8" r="1.8" fill="currentColor" stroke="none"/><circle cx="18" cy="8.2" r="1.8" fill="currentColor" stroke="none"/></svg>',
  mini: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><rect x="11.8" y="11.8" width="6.7" height="5" rx="1.2" fill="currentColor" stroke="none"/></svg>',
  lyrics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 6.5h10M4.5 11.5h7M4.5 16.5h5.5"/><path d="M17.5 15.2V6.8l3-1v2.6l-3 1"/><circle cx="15.8" cy="15.8" r="2" fill="currentColor" stroke="none"/></svg>',
  queue: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h11M4 12h11M4 17h7"/><path d="M18 12v6.5m0 0 2.5-2.5M18 18.5 15.5 16"/></svg>',
  disc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.5"/></svg>',
  expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4.5H4.5V9M15 4.5h4.5V9M19.5 15v4.5H15M9 19.5H4.5V15"/></svg>',
  exitFs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 9H9V4.5M19.5 9H15V4.5M15 19.5V15h4.5M4.5 15H9v4.5"/></svg>',
  canvas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="M10.2 9.4v5.2l4.4-2.6-4.4-2.6Z" fill="currentColor" stroke="none"/></svg>',
  duskStage: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.4"/><path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M12 3.5v2.3M12 18.2v2.3M3.5 12h2.3M18.2 12h2.3M6 6l1.7 1.7M16.3 16.3 18 18M18 6l-1.7 1.7M7.7 16.3 6 18"/></svg>',
};

// Per-frame writers: touching the DOM only when a value really changes keeps
// style recalc, accessibility-tree updates and MutationObservers quiet.
function setTextIfChanged(node, text) {
  if (node.textContent !== text) node.textContent = text;
}

function setAttrIfChanged(node, name, value) {
  if (node.getAttribute(name) !== value) node.setAttribute(name, value);
}

function applyElAttrs(node, attrs) {
  if (!attrs) return;
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) node.setAttribute(k, String(v));
  }
}

function dkEl(tag, opts, children) {
  const node = document.createElement(tag);
  if (opts?.cls) node.className = opts.cls;
  if (opts?.text !== undefined) node.textContent = opts.text;
  if (opts?.html !== undefined) node.innerHTML = opts.html;
  applyElAttrs(node, opts?.attrs);
  if (Array.isArray(children)) {
    for (const c of children) {
      if (c) node.append(c);
    }
  }
  return node;
}

// WAI-ARIA tabs: arrow keys / Home / End move between tabs and activate them,
// and only the selected tab sits in the Tab order.
function bindTablistKeys(tabs, activate) {
  tabs.forEach((tab, i) => {
    tab.addEventListener('keydown', (e) => {
      let next = -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      if (next < 0) return;
      e.preventDefault();
      activate(tabs[next]);
      tabs[next].focus();
    });
  });
}

function syncTabStops(tabs) {
  for (const tab of tabs) {
    tab.tabIndex = tab.getAttribute('aria-selected') === 'true' ? 0 : -1;
  }
}

let dkMountSeq = 0;

function fmtSec(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

function safeHexColor(c) {
  return typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c.trim()) ? c.trim() : '';
}

function formatAudioSpec(track) {
  if (!track) return '';
  const parts = [];
  if (track.codec) parts.push(String(track.codec).toUpperCase());
  if (track.bitDepth && track.sampleRateHz) {
    const khz = Number((track.sampleRateHz / 1000).toFixed(1));
    parts.push(`${track.bitDepth}-bit / ${khz} kHz`);
  } else if (track.sampleRateHz) {
    parts.push(`${Number((track.sampleRateHz / 1000).toFixed(1))} kHz`);
  }
  return parts.join(' · ');
}

function findLyricIndex(lines, posMs) {
  if (!lines.length || posMs < lines[0].startMs) return -1;
  let lo = 0;
  let hi = lines.length - 1;
  let match = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].startMs <= posMs) {
      match = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return match;
}

// Plain lyrics scraped from the web can carry HTML entities (&#x27;).
// A textarea decodes them as text only; nothing in it is ever run.
function decodeLyricText(text) {
  if (!/&(#x?[0-9a-f]+|[a-z]+);/i.test(text)) return text;
  const ta = document.createElement('textarea');
  ta.innerHTML = text;
  return ta.value;
}

// Page furniture that web lyric scrapes leave on the first line,
// e.g. "4 ContributorsTranslationsRomanization".
const LYRIC_JUNK_RE = /^\d+\s*Contributors?/i;

function parseLyricsPayload(trackId, res) {
  if (!res) {
    return { trackId, status: 'empty', synced: false, lines: [] };
  }
  if (res.isInstrumental) {
    return { trackId, status: 'instrumental', synced: false, lines: [] };
  }
  const raw = Array.isArray(res.lines) ? res.lines : [];
  let lines = raw
    .map((l) => ({
      startMs: Math.max(0, Number(l.timeMs) || 0),
      text: decodeLyricText(String(l.text || '').trim()),
    }))
    .filter((l) => l.text && !LYRIC_JUNK_RE.test(l.text));

  const synced = Boolean(res.isSynced && lines.length > 0);
  if (!lines.length && res.plainLyrics && String(res.plainLyrics).trim()) {
    lines = String(res.plainLyrics)
      .split(/\r?\n/)
      .map((line) => ({ startMs: 0, text: decodeLyricText(line.trim()) }))
      .filter((l) => l.text && !LYRIC_JUNK_RE.test(l.text));
  }
  return {
    trackId,
    status: lines.length ? 'ready' : 'empty',
    synced,
    lines,
  };
}

function invokeTauriLyrics(track, forceRefresh) {
  const internals = window.__TAURI_INTERNALS__;
  if (!internals || typeof internals.invoke !== 'function' || !track) {
    return Promise.resolve(null);
  }
  const dur = Math.max(0, Math.round(track.durationSec || 0));
  return Promise.resolve(
    internals.invoke('lyrics_fetch', {
      title: track.title || '',
      artist: track.artist || '',
      album: track.album || '',
      durationSeconds: dur > 0 ? dur : null,
      forceRefresh: Boolean(forceRefresh),
      // Without word timing the app falls back to plain web lyrics; with it,
      // it returns the same synced lyrics its own view shows. Only line
      // times are used here.
      wordByWord: true,
      videoId: track.videoId || null,
      preferredProviderId: 'auto',
      excludeProviderIds: [],
      trackId: track.id,
      requestId: `dusk-np-${track.id}-${Date.now()}`,
    })
  ).catch(() => null);
}

function sampleBandTarget(playing, bins, idx, count, floorVal) {
  if (!playing || !bins?.length) return floorVal;
  const s = Math.floor((idx * bins.length) / count);
  const e = Math.max(s + 1, Math.floor(((idx + 1) * bins.length) / count));
  let sum = 0;
  for (let j = s; j < e; j++) sum += bins[j] || 0;
  return Math.max(floorVal, Math.min(1, sum / (e - s)));
}

function syncCanvasResolution(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}

function createSeekSlider(clsPrefix) {
  const fill = dkEl('div', { cls: `${clsPrefix}-fill` });
  const thumb = dkEl('div', { cls: `${clsPrefix}-thumb` });
  const tip = dkEl('div', { cls: `${clsPrefix}-tip`, text: '0:00' });
  const track = dkEl('div', { cls: `${clsPrefix}-track` }, [fill, thumb]);
  const slider = dkEl(
    'div',
    {
      cls: clsPrefix,
      attrs: {
        role: 'slider',
        tabindex: '0',
        'aria-label': 'Seek track position',
        'aria-valuemin': '0',
        'aria-valuemax': '0',
        'aria-valuenow': '0',
      },
    },
    [track, tip]
  );
  return { slider, fill, thumb, tip };
}

function attachSeekBehavior(ui, getDuration, hasTrack, onDragState) {
  const { slider, tip } = ui;
  let dragging = false;
  let ratio = 0;

  const ratioFromX = (x) => {
    const rect = slider.getBoundingClientRect();
    return rect.width ? Math.max(0, Math.min(1, (x - rect.left) / rect.width)) : 0;
  };

  const updateTip = (r) => {
    tip.textContent = fmtSec(r * getDuration());
    tip.style.left = `${(r * 100).toFixed(2)}%`;
  };

  slider.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !hasTrack()) return;
    dragging = true;
    ratio = ratioFromX(e.clientX);
    slider.dataset.dragging = 'true';
    slider.setPointerCapture?.(e.pointerId);
    updateTip(ratio);
    onDragState(true, ratio);
  });

  slider.addEventListener('pointermove', (e) => {
    const r = ratioFromX(e.clientX);
    updateTip(r);
    if (dragging) {
      ratio = r;
      onDragState(true, ratio);
    }
  });

  const finishDrag = (e, commit) => {
    if (!dragging) return;
    dragging = false;
    delete slider.dataset.dragging;
    onDragState(false, ratio);
    if (commit) {
      const dur = getDuration();
      if (dur > 0) LastWave?.player?.seek?.(ratio * dur);
    }
    if (e && slider.hasPointerCapture?.(e.pointerId)) {
      slider.releasePointerCapture(e.pointerId);
    }
  };
  slider.addEventListener('pointerup', (e) => finishDrag(e, true));
  slider.addEventListener('pointercancel', (e) => finishDrag(e, false));

  slider.addEventListener('keydown', (e) => {
    const dur = getDuration();
    if (!dur) return;
    const cur = Number(LastWave?.player?.getPosition?.()) || 0;
    const step = e.shiftKey ? 15 : 5;
    const deltas = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step };
    if (e.key in deltas) {
      e.preventDefault();
      LastWave?.player?.seek?.(Math.max(0, Math.min(dur, cur + deltas[e.key])));
    } else if (e.key === 'Home') {
      e.preventDefault();
      LastWave?.player?.seek?.(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      LastWave?.player?.seek?.(dur);
    }
  });
}

function updateCoverNodes(imgEl, fallbackEl, artUrl) {
  const art = typeof artUrl === 'string' ? artUrl.trim() : '';
  if (!art) {
    imgEl.hidden = true;
    imgEl.removeAttribute('src');
    fallbackEl.hidden = false;
    return;
  }
  if (imgEl.getAttribute('src') === art) return;
  imgEl.hidden = true;
  fallbackEl.hidden = false;
  imgEl.src = art;
  if (imgEl.complete && imgEl.naturalWidth > 0) {
    imgEl.hidden = false;
    fallbackEl.hidden = true;
  }
}

function bindImageFallback(imgEl, fallbackEl, isAlive) {
  imgEl.addEventListener('load', () => {
    if (isAlive() && imgEl.naturalWidth > 0) {
      imgEl.hidden = false;
      fallbackEl.hidden = true;
    }
  });
  imgEl.addEventListener('error', () => {
    if (isAlive()) {
      imgEl.hidden = true;
      fallbackEl.hidden = false;
    }
  });
}

function isNativeImmersiveShell() {
  if (document.fullscreenElement) return true;
  const shell = document.querySelector(SHELL_SEL);
  if (!shell) return false;
  return !shell.querySelector(SIDEBAR_SEL) || Boolean(shell.querySelector('[data-lw="immersive-player-dock"]'));
}

function createFullscreenStage(handlers) {
  const orbA = dkEl('div', { cls: 'dk-fs-orb dk-fs-orb-a' });
  const orbB = dkEl('div', { cls: 'dk-fs-orb dk-fs-orb-b' });
  const orbC = dkEl('div', { cls: 'dk-fs-orb dk-fs-orb-c' });
  const aurora = dkEl('div', { cls: 'dk-fs-aurora', attrs: { 'aria-hidden': 'true' } }, [
    orbA,
    orbB,
    orbC,
    dkEl('div', { cls: 'dk-fs-vignette' }),
  ]);

  const liveBars = dkEl('span', { cls: 'dk-fs-live-bars', attrs: { 'aria-hidden': 'true' } }, [
    dkEl('i'),
    dkEl('i'),
    dkEl('i'),
  ]);
  const specPill = dkEl('span', { cls: 'dk-fs-spec', attrs: { hidden: '' } });

  const viewTabs = [
    { id: 'lyrics', label: 'Stage', icon: NP_ICONS.lyrics },
    { id: 'visual', label: 'Visual', icon: NP_ICONS.spark },
    { id: 'queue', label: 'Up next', icon: NP_ICONS.queue },
  ].map((item) => {
    const btn = dkEl('button', {
      cls: 'dk-fs-mode-btn',
      html: `${item.icon}<span>${item.label}</span>`,
      attrs: { type: 'button', role: 'tab', 'aria-selected': 'false', 'data-mode': item.id },
    });
    btn.addEventListener('click', () => handlers.onViewChange(item.id));
    return btn;
  });

  const likeBtn = dkEl('button', {
    cls: 'dk-np-icon-btn dk-np-like',
    html: NP_ICONS.heart,
    attrs: { type: 'button', 'aria-label': 'Like track', 'aria-pressed': 'false', title: 'Like track' },
  });
  likeBtn.addEventListener('click', handlers.onLike);

  const exitBtn = dkEl('button', {
    cls: 'dk-fs-exit-btn',
    html: `${NP_ICONS.exitFs}<span>Exit</span>`,
    attrs: { type: 'button', 'aria-label': 'Exit fullscreen stage', title: 'Exit fullscreen (Esc)' },
  });
  exitBtn.addEventListener('click', handlers.onExit);

  const topbar = dkEl('header', { cls: 'dk-fs-topbar' }, [
    dkEl('div', { cls: 'dk-fs-top-left' }, [liveBars, specPill]),
    dkEl('div', { cls: 'dk-fs-modes', attrs: { role: 'tablist', 'aria-label': 'Fullscreen layout' } }, viewTabs),
    dkEl('div', { cls: 'dk-fs-top-right' }, [likeBtn, exitBtn]),
  ]);

  const radialCanvas = dkEl('canvas', { cls: 'dk-fs-radial', attrs: { 'aria-hidden': 'true' } });
  const vinylDisc = dkEl('div', { cls: 'dk-fs-disc', attrs: { 'aria-hidden': 'true' } }, [
    dkEl('div', { cls: 'dk-fs-disc-label' }),
  ]);
  const coverImg = dkEl('img', { cls: 'dk-fs-cover-img', attrs: { alt: '', decoding: 'async', hidden: '' } });
  const coverFallback = dkEl('div', { cls: 'dk-np-cover-fallback', html: NP_ICONS.disc });
  const coverBox = dkEl('div', { cls: 'dk-fs-cover' }, [coverFallback, coverImg]);
  const discStage = dkEl('div', { cls: 'dk-fs-visual-stage' }, [radialCanvas, vinylDisc, coverBox]);

  const titleEl = dkEl('h2', { cls: 'dk-fs-title' });
  const subEl = dkEl('p', { cls: 'dk-fs-sub' });
  const captionEl = dkEl('p', { cls: 'dk-fs-caption', attrs: { hidden: '' } });
  const heroCol = dkEl('div', { cls: 'dk-fs-hero' }, [
    discStage,
    dkEl('div', { cls: 'dk-fs-meta' }, [titleEl, subEl, captionEl]),
  ]);

  const resyncBtn = dkEl('button', {
    cls: 'dk-np-resync dk-fs-resync',
    text: 'Resume sync',
    attrs: { type: 'button', hidden: '' },
  });
  resyncBtn.addEventListener('click', handlers.onResync);

  const lyricsScroll = dkEl('div', { cls: 'dk-fs-lyrics-scroll' });
  const queueScroll = dkEl('div', { cls: 'dk-fs-queue-scroll', attrs: { hidden: '' } });
  const rightCol = dkEl('div', { cls: 'dk-fs-right' }, [resyncBtn, lyricsScroll, queueScroll]);

  const mainStage = dkEl('div', { cls: 'dk-fs-main' }, [heroCol, rightCol]);

  // Floating smoked-glass bottom transport capsule
  const seek = createSeekSlider('dk-fs-seek');
  const timeNow = dkEl('span', { cls: 'dk-np-time', text: '0:00' });
  const timeEnd = dkEl('span', { cls: 'dk-np-time', text: '0:00' });

  const shuffleBtn = dkEl('button', {
    cls: 'dk-np-icon-btn',
    html: NP_ICONS.shuffle,
    attrs: { type: 'button', 'aria-label': 'Toggle shuffle', 'aria-pressed': 'false', title: 'Shuffle' },
  });
  shuffleBtn.addEventListener('click', handlers.onShuffle);

  const prevBtn = dkEl('button', {
    cls: 'dk-np-icon-btn',
    html: NP_ICONS.prev,
    attrs: { type: 'button', 'aria-label': 'Previous track', title: 'Previous' },
  });
  prevBtn.addEventListener('click', handlers.onPrev);

  const playBtn = dkEl('button', {
    cls: 'dk-np-play-btn dk-fs-play',
    html: NP_ICONS.play,
    attrs: { type: 'button', 'aria-label': 'Play', title: 'Play / Pause' },
  });
  playBtn.addEventListener('click', handlers.onPlay);

  const nextBtn = dkEl('button', {
    cls: 'dk-np-icon-btn',
    html: NP_ICONS.next,
    attrs: { type: 'button', 'aria-label': 'Next track', title: 'Next' },
  });
  nextBtn.addEventListener('click', handlers.onNext);

  const repeatBtn = dkEl('button', {
    cls: 'dk-np-icon-btn',
    html: NP_ICONS.repeat,
    attrs: { type: 'button', 'aria-label': 'Repeat: off', 'aria-pressed': 'false', title: 'Repeat' },
  });
  repeatBtn.addEventListener('click', handlers.onRepeat);

  const eqBtn = dkEl('button', {
    cls: 'dk-np-icon-btn',
    html: NP_ICONS.eq,
    attrs: { type: 'button', 'aria-label': 'Equalizer', title: 'Equalizer' },
  });
  eqBtn.addEventListener('click', handlers.onEq);

  const miniBtn = dkEl('button', {
    cls: 'dk-np-icon-btn',
    html: NP_ICONS.mini,
    attrs: { type: 'button', 'aria-label': 'Mini player', title: 'Mini player' },
  });
  miniBtn.addEventListener('click', handlers.onMini);

  const dock = dkEl('footer', { cls: 'dk-fs-dock' }, [
    seek.slider,
    dkEl('div', { cls: 'dk-fs-dock-row' }, [
      dkEl('div', { cls: 'dk-fs-dock-times' }, [timeNow, dkEl('span', { text: '/' }), timeEnd]),
      dkEl('div', { cls: 'dk-fs-dock-controls' }, [shuffleBtn, prevBtn, playBtn, nextBtn, repeatBtn]),
      dkEl('div', { cls: 'dk-fs-dock-extra' }, [eqBtn, miniBtn]),
    ]),
  ]);

  const root = dkEl(
    'section',
    {
      cls: 'dk-fs',
      attrs: {
        'aria-label': 'Fullscreen now playing',
        'data-view': 'lyrics',
        'data-playing': 'false',
        'data-idle': 'false',
      },
    },
    [aurora, topbar, mainStage, dock]
  );

  return {
    root,
    aurora,
    specPill,
    viewTabs,
    likeBtn,
    exitBtn,
    radialCanvas,
    coverImg,
    coverFallback,
    coverBox,
    titleEl,
    subEl,
    captionEl,
    resyncBtn,
    lyricsScroll,
    queueScroll,
    seek,
    timeNow,
    timeEnd,
    shuffleBtn,
    playBtn,
    repeatBtn,
  };
}

// stageOnly: render just the fullscreen stage (opened from LastWave's own
// Now Playing); closing it calls onClose instead of returning to a Dusk screen.
function mountNowPlayingView(container, opts = {}) {
  const stageOnly = Boolean(opts.stageOnly);
  const viewCleanups = [];
  let viewDisposed = false;
  let rafId = 0;

  let activeTab = store?.get('npTab', 'lyrics') === 'queue' ? 'queue' : 'lyrics';
  let fsView = store?.get('fsView', 'lyrics');
  if (fsView !== 'visual' && fsView !== 'queue') fsView = 'lyrics';
  let fsUserOpen = stageOnly;
  let currentTrack = null;
  let lastTrackKey = '';
  let lastQueueSig = '';

  // Lyrics state
  let lyricState = { trackId: null, status: 'idle', synced: false, lines: [] };
  let activeLyricIdx = -1;
  let lyricButtons = [];
  let fsLyricButtons = [];
  let manualScroll = false;
  let lastAutoScrollAt = 0;

  // Seekbar state
  let draggingSeek = false;
  let dragRatio = 0;

  // Spectrum + energy state
  const SPEC_BARS = 32;
  const RADIAL_BARS = 64;
  const specLevels = new Float32Array(SPEC_BARS);
  const radialLevels = new Float32Array(RADIAL_BARS);
  let liveBins = null;
  let liveRms = 0;
  // Some playback paths (Hi-Res FLAC, for one) send the loudness but fill
  // every band with the same number, or send nothing at all. Then the
  // visualisers draw a generated motion, scaled by the real loudness when
  // there is one, instead of a flat circle.
  let lastBinsAt = 0;
  let lastRmsAt = 0;
  let rmsFollow = 0;
  const SYNTH_BANDS = 48;
  const synthBins = new Array(SYNTH_BANDS).fill(0);
  // The last real spectrum, so a dropout keeps the song's shape.
  let lastGoodBins = null;
  const fresh = (at) => performance.now() - at < 600;
  function activeBins(playing) {
    if (!playing) return null;
    if (fresh(lastBinsAt)) return liveBins;
    const t = performance.now() / 1000;
    const hasRms = fresh(lastRmsAt);
    rmsFollow += ((hasRms ? liveRms : 0) - rmsFollow) * 0.25;
    // Live data reaches about 0.4-0.9, so the stand-in moves in that range
    // too; otherwise a dropout reads as the ring failing.
    const gain = hasRms ? 0.7 + Math.min(1, rmsFollow * 6) * 0.45 : 1;
    for (let i = 0; i < SYNTH_BANDS; i++) {
      const tilt = 1.12 - (i / SYNTH_BANDS) * 0.5;
      const shape = lastGoodBins
        ? 0.25 + 0.75 * (lastGoodBins[Math.floor((i * lastGoodBins.length) / SYNTH_BANDS)] || 0)
        : 0.62 * tilt;
      const wave = 0.72
        + 0.18 * Math.sin(t * 1.7 + i * 0.42)
        + 0.12 * Math.sin(t * 3.1 - i * 0.9)
        + 0.08 * Math.sin(t * 5.3 + i * 1.7);
      synthBins[i] = Math.max(0, Math.min(1, shape * wave * gain));
    }
    return synthBins;
  }
  function activeRms(playing) {
    if (!playing) return 0;
    if (fresh(lastRmsAt)) return liveRms;
    return 0.16 + 0.05 * Math.sin(performance.now() / 700);
  }
  let smoothEnergy = 0;
  let lastEnergyStr = '';
  let lastDrawMode = '';
  let likeCheckFrames = 0;
  let idleTimer = 0;

  const isReducedMotion = () =>
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isPerfMode = () => document.documentElement.dataset.performance === 'true';

  const uid = `dk-np-${++dkMountSeq}`;

  /* ---- Build Standard DOM ---- */
  const rootEl = dkEl('div', {
    cls: 'dk-np',
    attrs: { 'data-empty': 'true', 'data-fullscreen': 'false', 'data-fs-overlay': 'false' },
  });
  if (stageOnly) rootEl.dataset.stageOnly = 'true';

  // Empty state
  const emptyCard = dkEl('div', { cls: 'dk-np-empty' }, [
    dkEl('div', { cls: 'dk-np-empty-icon', html: NP_ICONS.disc }),
    dkEl('h1', { cls: 'dk-np-empty-title', text: 'Nothing playing' }),
    dkEl('p', {
      cls: 'dk-np-empty-sub',
      text: 'Choose a track from your library or home shelves to bring the stage to life.',
    }),
    (() => {
      const btn = dkEl('button', {
        cls: 'dk-np-cta',
        text: 'Browse library',
        attrs: { type: 'button' },
      });
      btn.addEventListener('click', () => LastWave?.nav?.navigate?.('/library'));
      return btn;
    })(),
  ]);

  // Left stage
  const backBtn = dkEl('button', {
    cls: 'dk-np-chip-btn',
    html: `${NP_ICONS.back}<span>Back</span>`,
    attrs: { type: 'button', 'aria-label': 'Go back' },
  });
  backBtn.addEventListener('click', () => LastWave?.nav?.back?.());

  const specBadge = dkEl('span', { cls: 'dk-np-spec', attrs: { hidden: '' } });

  const eqBtn = dkEl('button', {
    cls: 'dk-np-icon-btn',
    html: NP_ICONS.eq,
    attrs: { type: 'button', 'aria-label': 'Equalizer', title: 'Equalizer' },
  });
  eqBtn.addEventListener('click', () => LastWave?.window?.toggleRightPanel?.('eq'));

  const miniBtn = dkEl('button', {
    cls: 'dk-np-icon-btn',
    html: NP_ICONS.mini,
    attrs: { type: 'button', 'aria-label': 'Mini player', title: 'Mini player' },
  });
  miniBtn.addEventListener('click', () => LastWave?.window?.toggleMiniPlayer?.());

  const fsOpenBtn = dkEl('button', {
    cls: 'dk-np-icon-btn',
    html: NP_ICONS.expand,
    attrs: { type: 'button', 'aria-label': 'Enter fullscreen stage', title: 'Fullscreen stage' },
  });

  const topBar = dkEl('div', { cls: 'dk-np-top' }, [
    backBtn,
    dkEl('div', { cls: 'dk-np-top-right' }, [specBadge, eqBtn, miniBtn, fsOpenBtn]),
  ]);

  const coverImg = dkEl('img', {
    cls: 'dk-np-cover-img',
    attrs: { alt: '', decoding: 'async', hidden: '' },
  });
  const coverFallback = dkEl('div', { cls: 'dk-np-cover-fallback', html: NP_ICONS.disc });
  const coverFrame = dkEl('div', { cls: 'dk-np-cover' }, [coverFallback, coverImg]);
  const coverGlow = dkEl('div', { cls: 'dk-np-cover-glow', attrs: { 'aria-hidden': 'true' } });
  const coverStage = dkEl('div', { cls: 'dk-np-cover-wrap' }, [coverGlow, coverFrame]);

  bindImageFallback(coverImg, coverFallback, () => !viewDisposed);

  const spectrumCanvas = dkEl('canvas', {
    cls: 'dk-np-spectrum',
    attrs: { 'aria-hidden': 'true' },
  });

  const titleEl = dkEl('h1', { cls: 'dk-np-title' });
  const artistEl = dkEl('p', { cls: 'dk-np-artist' });
  const albumEl = dkEl('p', { cls: 'dk-np-album' });

  const likeBtn = dkEl('button', {
    cls: 'dk-np-icon-btn dk-np-like',
    html: NP_ICONS.heart,
    attrs: { type: 'button', 'aria-label': 'Like track', 'aria-pressed': 'false', title: 'Like track' },
  });
  likeBtn.addEventListener('click', () => {
    const t = LastWave?.player?.getCurrentTrack?.();
    if (!t) return;
    LastWave?.library?.toggleLike?.(t);
    syncLikeState(t);
    setTimeout(() => {
      if (!viewDisposed) syncLikeState(LastWave?.player?.getCurrentTrack?.());
    }, 80);
  });

  const metaRow = dkEl('div', { cls: 'dk-np-meta-row' }, [
    dkEl('div', { cls: 'dk-np-meta-text' }, [titleEl, artistEl, albumEl]),
    likeBtn,
  ]);

  // Seekbar
  const stdSeek = createSeekSlider('dk-np-seek');
  const seekSlider = stdSeek.slider;
  const seekFill = stdSeek.fill;
  const seekThumb = stdSeek.thumb;
  const timeElapsed = dkEl('span', { cls: 'dk-np-time', text: '0:00' });
  const timeTotal = dkEl('span', { cls: 'dk-np-time', text: '0:00' });
  const progressBlock = dkEl('div', { cls: 'dk-np-progress' }, [
    seekSlider,
    dkEl('div', { cls: 'dk-np-times' }, [timeElapsed, timeTotal]),
  ]);

  // Transport controls
  const shuffleBtn = dkEl('button', {
    cls: 'dk-np-icon-btn',
    html: NP_ICONS.shuffle,
    attrs: { type: 'button', 'aria-label': 'Toggle shuffle', 'aria-pressed': 'false', title: 'Shuffle' },
  });
  shuffleBtn.addEventListener('click', () => {
    LastWave?.player?.toggleShuffle?.();
    syncControlsState();
  });

  const prevBtn = dkEl('button', {
    cls: 'dk-np-icon-btn',
    html: NP_ICONS.prev,
    attrs: { type: 'button', 'aria-label': 'Previous track', title: 'Previous' },
  });
  prevBtn.addEventListener('click', () => LastWave?.player?.previous?.());

  const playBtn = dkEl('button', {
    cls: 'dk-np-play-btn',
    html: NP_ICONS.play,
    attrs: { type: 'button', 'aria-label': 'Play', title: 'Play / Pause' },
  });
  playBtn.addEventListener('click', () => {
    LastWave?.player?.togglePlay?.();
    syncControlsState();
  });

  const nextBtn = dkEl('button', {
    cls: 'dk-np-icon-btn',
    html: NP_ICONS.next,
    attrs: { type: 'button', 'aria-label': 'Next track', title: 'Next' },
  });
  nextBtn.addEventListener('click', () => LastWave?.player?.next?.());

  const repeatBtn = dkEl('button', {
    cls: 'dk-np-icon-btn',
    html: NP_ICONS.repeat,
    attrs: { type: 'button', 'aria-label': 'Repeat: off', 'aria-pressed': 'false', title: 'Repeat' },
  });
  repeatBtn.addEventListener('click', () => {
    LastWave?.player?.cycleRepeat?.();
    syncControlsState();
  });

  const transportRow = dkEl('div', { cls: 'dk-np-transport' }, [
    shuffleBtn,
    prevBtn,
    playBtn,
    nextBtn,
    repeatBtn,
  ]);

  // Up Next apricot banner
  const nextLabel = dkEl('span', { cls: 'dk-np-next-text' });
  const nextBanner = dkEl(
    'button',
    {
      cls: 'dk-np-next',
      attrs: { type: 'button', hidden: '', title: 'Play next track' },
    },
    [dkEl('strong', { text: 'Up next' }), nextLabel]
  );
  nextBanner.addEventListener('click', () => {
    const queue = LastWave?.player?.getQueue?.() || [];
    const cur = LastWave?.player?.getCurrentTrack?.();
    const idx = cur ? queue.findIndex((q) => q.id === cur.id) : -1;
    if (idx >= 0 && idx + 1 < queue.length) {
      LastWave?.player?.playAt?.(idx + 1);
    } else {
      setTab('queue');
    }
  });

  const leftStage = dkEl('section', { cls: 'dk-np-left', attrs: { 'aria-label': 'Track controls' } }, [
    topBar,
    coverStage,
    spectrumCanvas,
    metaRow,
    progressBlock,
    transportRow,
    nextBanner,
  ]);

  // Right smoked-glass panel (Lyrics + Up Next)
  const lyricsTabBtn = dkEl('button', {
    cls: 'dk-np-tab',
    html: `${NP_ICONS.lyrics}<span>Lyrics</span>`,
    attrs: { type: 'button', role: 'tab', 'aria-selected': 'true', id: `${uid}-tab-lyrics`, 'aria-controls': `${uid}-panel-lyrics` },
  });
  const queueCountEl = dkEl('span', { cls: 'dk-np-tab-count', text: '0' });
  const queueTabBtn = dkEl('button', {
    cls: 'dk-np-tab',
    html: `${NP_ICONS.queue}<span>Up next</span>`,
    attrs: { type: 'button', role: 'tab', 'aria-selected': 'false', id: `${uid}-tab-queue`, 'aria-controls': `${uid}-panel-queue` },
  }, [queueCountEl]);

  const panelStatusPill = dkEl('span', { cls: 'dk-np-status-pill' });
  const resyncBtn = dkEl('button', {
    cls: 'dk-np-resync',
    text: 'Resume sync',
    attrs: { type: 'button', hidden: '' },
  });
  resyncBtn.addEventListener('click', () => {
    manualScroll = false;
    resyncBtn.hidden = true;
    scrollToActiveLyric(true);
  });

  const panelHead = dkEl('div', { cls: 'dk-np-panel-head' }, [
    dkEl('div', { cls: 'dk-np-tabs', attrs: { role: 'tablist', 'aria-label': 'Lyrics and queue' } }, [lyricsTabBtn, queueTabBtn]),
    dkEl('div', { cls: 'dk-np-panel-meta' }, [resyncBtn, panelStatusPill]),
  ]);

  const lyricsScroll = dkEl('div', {
    cls: 'dk-np-lyrics-scroll',
    attrs: { role: 'tabpanel', id: `${uid}-panel-lyrics`, 'aria-labelledby': `${uid}-tab-lyrics`, tabindex: '0' },
  });
  const queueScroll = dkEl('div', {
    cls: 'dk-np-queue-scroll',
    attrs: { role: 'tabpanel', id: `${uid}-panel-queue`, 'aria-labelledby': `${uid}-tab-queue`, tabindex: '0', hidden: '' },
  });

  const rightPanel = dkEl('section', { cls: 'dk-np-panel', attrs: { 'aria-label': 'Lyrics and queue' } }, [
    panelHead,
    dkEl('div', { cls: 'dk-np-panel-body' }, [lyricsScroll, queueScroll]),
  ]);

  const stageGrid = dkEl('div', { cls: 'dk-np-stage' }, [leftStage, rightPanel]);

  const fs = createFullscreenStage({
    onViewChange: (mode) => setFsView(mode),
    onLike: () => likeBtn.click(),
    onExit: () => {
      if (fsUserOpen) {
        closeUserFullscreen();
      } else if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      } else {
        LastWave?.nav?.back?.();
      }
    },
    onResync: () => {
      manualScroll = false;
      resyncBtn.hidden = true;
      fs.resyncBtn.hidden = true;
      scrollToActiveLyric(true);
    },
    onShuffle: () => shuffleBtn.click(),
    onPrev: () => prevBtn.click(),
    onPlay: () => playBtn.click(),
    onNext: () => nextBtn.click(),
    onRepeat: () => repeatBtn.click(),
    onEq: () => eqBtn.click(),
    onMini: () => miniBtn.click(),
  });
  bindImageFallback(fs.coverImg, fs.coverFallback, () => !viewDisposed);

  rootEl.append(emptyCard, stageGrid, fs.root);
  container.replaceChildren(rootEl);

  /* ---- Fullscreen Helpers ---- */
  function wakeFullscreenIdle() {
    clearTimeout(idleTimer);
    fs.root.dataset.idle = 'false';
    if (rootEl.dataset.fullscreen !== 'true' || !LastWave?.player?.isPlaying?.() || isPerfMode() || isReducedMotion()) {
      return;
    }
    idleTimer = setTimeout(() => {
      if (!viewDisposed && rootEl.dataset.fullscreen === 'true' && LastWave?.player?.isPlaying?.()) {
        fs.root.dataset.idle = 'true';
      }
    }, 4000);
  }

  function setFsView(mode) {
    fsView = mode === 'visual' || mode === 'queue' ? mode : 'lyrics';
    store?.set?.('fsView', fsView);
    fs.root.dataset.view = fsView;
    for (const tab of fs.viewTabs) {
      tab.setAttribute('aria-selected', String(tab.dataset.mode === fsView));
    }
    syncTabStops(fs.viewTabs);
    fs.lyricsScroll.hidden = fsView !== 'lyrics';
    fs.queueScroll.hidden = fsView !== 'queue';
    fs.captionEl.hidden = fsView !== 'visual' || !fs.captionEl.textContent;
    if (fsView === 'lyrics' && !manualScroll) {
      requestAnimationFrame(() => scrollToActiveLyric(false));
    }
  }

  // Start the stage below the title bar only when one is on screen; in the
  // app's fullscreen there is none, and a fixed offset left a strip of the
  // page showing above the stage.
  function syncStageTop() {
    const bar = document.querySelector('[data-lw="title-bar"]');
    const top = bar ? Math.max(0, Math.round(bar.getBoundingClientRect().bottom)) : 0;
    fs.root.style.setProperty('--dk-fs-top', `${top}px`);
  }

  function syncFullscreenMode() {
    syncStageTop();
    const nativeImmersive = isNativeImmersiveShell();
    const active = Boolean(currentTrack && (fsUserOpen || nativeImmersive));
    rootEl.dataset.fullscreen = String(active);
    rootEl.dataset.fsOverlay = String(Boolean(currentTrack && fsUserOpen));
    rootEl.dataset.fsNativeDock = String(
      Boolean(!fsUserOpen && document.querySelector('[data-lw="immersive-player-dock"]'))
    );
    if (active) {
      syncCanvasResolution(fs.radialCanvas);
      wakeFullscreenIdle();
      if (fsView === 'lyrics' && !manualScroll) {
        requestAnimationFrame(() => scrollToActiveLyric(false));
      }
    } else {
      clearTimeout(idleTimer);
      fs.root.dataset.idle = 'false';
    }
  }

  bindTablistKeys(fs.viewTabs, (tab) => setFsView(tab.dataset.mode));

  // Opening the stage moves focus into it; closing returns focus to the opener,
  // so keyboard users are never left on a control hidden behind the overlay.
  fsOpenBtn.addEventListener('click', () => {
    fsUserOpen = !fsUserOpen;
    syncFullscreenMode();
    if (fsUserOpen && rootEl.dataset.fsOverlay === 'true') {
      requestAnimationFrame(() => {
        if (!viewDisposed && fsUserOpen) fs.exitBtn.focus({ preventScroll: true });
      });
    }
  });

  const closeUserFullscreen = () => {
    if (stageOnly) {
      opts.onClose?.();
      return;
    }
    fsUserOpen = false;
    syncFullscreenMode();
    if (fsOpenBtn.isConnected) fsOpenBtn.focus({ preventScroll: true });
  };

  for (const evName of ['pointermove', 'pointerdown', 'keydown']) {
    fs.root.addEventListener(evName, wakeFullscreenIdle, { passive: true });
  }
  viewCleanups.push(() => clearTimeout(idleTimer));

  // Capture phase, and stop it there: Esc closes the stage only, without the
  // app also leaving Now Playing.
  const onFsKey = (e) => {
    if (e.key === 'Escape' && fsUserOpen) {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeUserFullscreen();
    }
  };
  window.addEventListener('keydown', onFsKey, true);
  viewCleanups.push(() => window.removeEventListener('keydown', onFsKey, true));

  const onStageResize = () => {
    if (!viewDisposed && rootEl.dataset.fsOverlay === 'true') syncStageTop();
  };
  window.addEventListener('resize', onStageResize, { passive: true });
  viewCleanups.push(() => window.removeEventListener('resize', onStageResize));

  const onDocFsChange = () => {
    if (!viewDisposed) syncFullscreenMode();
  };
  document.addEventListener('fullscreenchange', onDocFsChange);
  viewCleanups.push(() => document.removeEventListener('fullscreenchange', onDocFsChange));

  const appShell = document.querySelector(SHELL_SEL);
  if (appShell && typeof MutationObserver === 'function') {
    const shellFsObserver = new MutationObserver(() => {
      if (!viewDisposed) syncFullscreenMode();
    });
    shellFsObserver.observe(appShell, { childList: true });
    viewCleanups.push(() => shellFsObserver.disconnect());
  }

  /* ---- Helpers ---- */
  function setTab(tab) {
    activeTab = tab === 'queue' ? 'queue' : 'lyrics';
    store?.set?.('npTab', activeTab);
    const isLyrics = activeTab === 'lyrics';
    lyricsTabBtn.setAttribute('aria-selected', String(isLyrics));
    queueTabBtn.setAttribute('aria-selected', String(!isLyrics));
    lyricsScroll.hidden = !isLyrics;
    queueScroll.hidden = isLyrics;
    syncTabStops([lyricsTabBtn, queueTabBtn]);
    updatePanelStatus();
    if (isLyrics && !manualScroll) {
      requestAnimationFrame(() => scrollToActiveLyric(false));
    }
  }

  lyricsTabBtn.addEventListener('click', () => setTab('lyrics'));
  queueTabBtn.addEventListener('click', () => setTab('queue'));
  bindTablistKeys([lyricsTabBtn, queueTabBtn], (tab) => setTab(tab === queueTabBtn ? 'queue' : 'lyrics'));

  function updatePanelStatus() {
    if (activeTab === 'queue') {
      resyncBtn.hidden = true;
      const q = LastWave?.player?.getQueue?.() || [];
      panelStatusPill.textContent = `${q.length} ${q.length === 1 ? 'track' : 'tracks'}`;
      return;
    }
    resyncBtn.hidden = !(manualScroll && lyricState.synced && lyricState.lines.length > 0);
    if (lyricState.status === 'loading') panelStatusPill.textContent = 'Searching…';
    else if (lyricState.status === 'instrumental') panelStatusPill.textContent = 'Instrumental';
    else if (lyricState.status === 'ready') panelStatusPill.textContent = lyricState.synced ? 'Synced' : 'Plain';
    else panelStatusPill.textContent = 'No lyrics';
  }

  function scrollToActiveLyric(forceSmooth) {
    if (activeLyricIdx < 0) return;
    const isFs = rootEl.dataset.fullscreen === 'true';
    const targetList = isFs ? fsLyricButtons : lyricButtons;
    const inLyricsView = isFs ? fsView === 'lyrics' : activeTab === 'lyrics';
    if (!inLyricsView) return;
    const btn = targetList[activeLyricIdx];
    if (!btn) return;
    lastAutoScrollAt = performance.now();
    animateLyricScroll(isFs ? fs.lyricsScroll : lyricsScroll, btn,
      forceSmooth && !isReducedMotion() && !isPerfMode());
  }

  // Our own eased scroll: the browser's smooth scrollIntoView has a fixed
  // pace and restarts with a jolt when a new line arrives mid-glide. This one
  // glides from wherever it is to the new target.
  let lyricScrollRaf = 0;
  function stopLyricScroll() {
    cancelAnimationFrame(lyricScrollRaf);
    lyricScrollRaf = 0;
  }
  function animateLyricScroll(scroller, btn, smooth) {
    stopLyricScroll();
    const sRect = scroller.getBoundingClientRect();
    const bRect = btn.getBoundingClientRect();
    const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    const target = Math.max(0, Math.min(max,
      scroller.scrollTop + (bRect.top - sRect.top) - (sRect.height - bRect.height) / 2));
    const from = scroller.scrollTop;
    const dist = target - from;
    if (!smooth || Math.abs(dist) < 1) {
      scroller.scrollTop = target;
      return;
    }
    const dur = Math.min(900, 480 + Math.abs(dist) * 0.5);
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - (1 - t) ** 4;
      scroller.scrollTop = from + dist * eased;
      lyricScrollRaf = t < 1 && !viewDisposed ? requestAnimationFrame(step) : 0;
    };
    lyricScrollRaf = requestAnimationFrame(step);
  }
  viewCleanups.push(stopLyricScroll);

  const markManualScroll = () => {
    stopLyricScroll();
    if (lyricState.synced && lyricState.lines.length > 0) {
      manualScroll = true;
      resyncBtn.hidden = false;
      fs.resyncBtn.hidden = false;
    }
  };
  // Only real user input counts as manual scrolling. A plain 'scroll' listener
  // also fired during long smooth auto-scrolls and showed "Resume sync" wrongly.
  const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
  for (const scroller of [lyricsScroll, fs.lyricsScroll]) {
    scroller.addEventListener('wheel', markManualScroll, { passive: true });
    scroller.addEventListener('touchstart', markManualScroll, { passive: true });
    scroller.addEventListener('pointerdown', (e) => {
      // A press on the scrollbar itself, not on a lyric line.
      if (e.target === scroller) markManualScroll();
    }, { passive: true });
    scroller.addEventListener('keydown', (e) => {
      if (e.target === scroller && SCROLL_KEYS.has(e.key)) markManualScroll();
    });
  }

  function makeLyricList(targetButtons, extraCls) {
    const list = dkEl('div', {
      cls: `dk-np-lyrics-list ${extraCls || ''}`.trim(),
      attrs: { 'data-synced': String(lyricState.synced) },
    });
    for (const line of lyricState.lines) {
      if (lyricState.synced) {
        const btn = dkEl('button', {
          cls: extraCls ? 'dk-fs-lyric' : 'dk-np-lyric',
          text: line.text,
          attrs: {
            type: 'button',
            'data-active': 'false',
            'data-past': 'false',
            'data-near': 'false',
            title: `Jump to ${fmtSec(line.startMs / 1000)}`,
          },
        });
        btn.addEventListener('click', () => {
          manualScroll = false;
          resyncBtn.hidden = true;
          fs.resyncBtn.hidden = true;
          LastWave?.player?.seek?.(line.startMs / 1000);
        });
        targetButtons.push(btn);
        list.append(btn);
      } else {
        list.append(
          dkEl('p', {
            cls: extraCls ? 'dk-fs-lyric dk-fs-lyric-plain' : 'dk-np-lyric dk-np-lyric-plain',
            text: line.text,
          })
        );
      }
    }
    return list;
  }

  function renderPaneState(iconHtml, msg, retryBtn) {
    return dkEl('div', { cls: 'dk-np-pane-state' }, [
      dkEl('div', { cls: 'dk-np-pane-icon', html: iconHtml }),
      dkEl('p', { text: msg }),
      retryBtn,
    ]);
  }

  function renderLyricsBody() {
    lyricButtons = [];
    fsLyricButtons = [];
    activeLyricIdx = -1;
    lyricsScroll.replaceChildren();
    fs.lyricsScroll.replaceChildren();
    fs.captionEl.textContent = '';
    fs.captionEl.hidden = true;
    updatePanelStatus();

    if (lyricState.status === 'loading') {
      lyricsScroll.append(renderPaneState(SPINNER_HTML, 'Finding synced lyrics…'));
      fs.lyricsScroll.append(renderPaneState(SPINNER_HTML, 'Finding synced lyrics…'));
      return;
    }

    if (lyricState.status === 'instrumental') {
      lyricsScroll.append(renderPaneState(NP_ICONS.disc, 'Instrumental track'));
      fs.lyricsScroll.append(renderPaneState(NP_ICONS.disc, 'Instrumental track'));
      return;
    }

    if (lyricState.status !== 'ready' || !lyricState.lines.length) {
      const makeRetry = () => {
        const b = dkEl('button', { cls: 'dk-np-chip-btn', text: 'Retry', attrs: { type: 'button' } });
        b.addEventListener('click', () => {
          if (currentTrack) loadLyricsForTrack(currentTrack, true);
        });
        return b;
      };
      lyricsScroll.append(renderPaneState(NP_ICONS.lyrics, 'No lyrics available for this track.', makeRetry()));
      fs.lyricsScroll.append(renderPaneState(NP_ICONS.lyrics, 'No lyrics available for this track.', makeRetry()));
      return;
    }

    lyricsScroll.append(makeLyricList(lyricButtons, ''));
    fs.lyricsScroll.append(makeLyricList(fsLyricButtons, 'dk-fs-lyrics-list'));
    syncActiveLyric(LastWave?.player?.getPosition?.() || 0, true);
  }

  function applyLyricRowStates(buttons, idx, posMs) {
    for (let i = 0; i < buttons.length; i++) {
      const btn = buttons[i];
      const active = i === idx;
      btn.dataset.active = String(active);
      btn.dataset.past = String(idx >= 0 && i < idx);
      btn.dataset.near = String(idx >= 0 && Math.abs(i - idx) === 1);
    }
  }

  function syncActiveLyric(posSec, immediateScroll) {
    if (!lyricState.synced || !lyricButtons.length) return;
    const posMs = posSec * 1000;
    const nextIdx = findLyricIndex(lyricState.lines, posMs);

    if (nextIdx === activeLyricIdx) return;
    activeLyricIdx = nextIdx;
    applyLyricRowStates(lyricButtons, activeLyricIdx, posMs);
    applyLyricRowStates(fsLyricButtons, activeLyricIdx, posMs);

    const caption = activeLyricIdx >= 0 ? lyricState.lines[activeLyricIdx]?.text || '' : '';
    fs.captionEl.textContent = caption;
    fs.captionEl.hidden = fsView !== 'visual' || !caption;

    if (!manualScroll && activeLyricIdx >= 0) {
      scrollToActiveLyric(!immediateScroll);
    }
  }

  function loadLyricsForTrack(track, force) {
    if (!track) return;
    if (!force && lyricState.trackId === track.id && lyricState.status !== 'idle') return;
    const targetId = track.id;
    manualScroll = false;
    lyricState = { trackId: targetId, status: 'loading', synced: false, lines: [] };
    renderLyricsBody();

    invokeTauriLyrics(track, force)
      .then((res) => {
        if (viewDisposed || !currentTrack || currentTrack.id !== targetId) return;
        lyricState = parseLyricsPayload(targetId, res);
        renderLyricsBody();
      })
      .catch(() => {});
  }

  function buildQueueListNode(queue, activeId) {
    const list = dkEl('div', { cls: 'dk-np-queue-list' });
    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      const isCur = activeId && item.id === activeId;
      const thumb = item.artworkUrl
        ? dkEl('img', { cls: 'dk-np-q-art', attrs: { src: item.artworkUrl, alt: '', loading: 'lazy' } })
        : dkEl('div', { cls: 'dk-np-q-art dk-np-q-art-empty', html: NP_ICONS.disc });
      const row = dkEl(
        'button',
        {
          cls: 'dk-np-q-row',
          attrs: { type: 'button', 'data-active': String(Boolean(isCur)) },
        },
        [
          dkEl('span', { cls: 'dk-np-q-idx', text: String(i + 1) }),
          thumb,
          dkEl('span', { cls: 'dk-np-q-meta' }, [
            dkEl('span', { cls: 'dk-np-q-title', text: item.title || 'Untitled' }),
            dkEl('span', { cls: 'dk-np-q-artist', text: item.artist || 'Unknown artist' }),
          ]),
          dkEl('span', { cls: 'dk-np-q-dur', text: item.durationSec ? fmtSec(item.durationSec) : '--:--' }),
        ]
      );
      row.addEventListener('click', () => LastWave?.player?.playAt?.(i));
      list.append(row);
    }
    return list;
  }

  function renderQueue() {
    const queue = LastWave?.player?.getQueue?.() || [];
    queueCountEl.textContent = String(queue.length);
    const activeId = currentTrack?.id || null;
    const sig = `${activeId || ''}|${queue.map((q) => q.id).join(',')}`;
    if (sig === lastQueueSig) return;
    lastQueueSig = sig;

    const activeIdx = activeId ? queue.findIndex((q) => q.id === activeId) : -1;
    if (activeIdx >= 0 && activeIdx + 1 < queue.length) {
      const nxt = queue[activeIdx + 1];
      nextLabel.textContent = `${nxt.title || 'Untitled'} — ${nxt.artist || 'Unknown artist'}`;
      nextBanner.hidden = false;
    } else {
      nextBanner.hidden = true;
    }

    queueScroll.replaceChildren();
    fs.queueScroll.replaceChildren();
    if (!queue.length) {
      queueScroll.append(renderPaneState(NP_ICONS.queue, 'Your queue is empty.'));
      fs.queueScroll.append(renderPaneState(NP_ICONS.queue, 'Your queue is empty.'));
      if (activeTab === 'queue') updatePanelStatus();
      return;
    }

    queueScroll.append(buildQueueListNode(queue, activeId));
    fs.queueScroll.append(buildQueueListNode(queue, activeId));
    if (activeTab === 'queue') updatePanelStatus();
  }

  function syncLikeState(track) {
    const liked = Boolean(track && LastWave?.library?.isLiked?.(track.id));
    for (const btn of [likeBtn, fs.likeBtn]) {
      btn.setAttribute('aria-pressed', String(liked));
      btn.setAttribute('aria-label', liked ? 'Remove from liked' : 'Like track');
      btn.innerHTML = liked ? NP_ICONS.heartFill : NP_ICONS.heart;
    }
  }

  function syncControlsState() {
    const playing = Boolean(LastWave?.player?.isPlaying?.());
    const shuffle = Boolean(LastWave?.player?.getShuffle?.());
    const repeat = LastWave?.player?.getRepeat?.() || 'off';

    fs.root.dataset.playing = String(playing);
    rootEl.dataset.playing = String(playing);
    for (const btn of [playBtn, fs.playBtn]) {
      btn.innerHTML = playing ? NP_ICONS.pause : NP_ICONS.play;
      btn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
      btn.dataset.playing = String(playing);
    }
    for (const btn of [shuffleBtn, fs.shuffleBtn]) {
      btn.setAttribute('aria-pressed', String(shuffle));
    }
    for (const btn of [repeatBtn, fs.repeatBtn]) {
      btn.innerHTML = repeat === 'one' ? NP_ICONS.repeatOne : NP_ICONS.repeat;
      btn.setAttribute('aria-pressed', String(repeat !== 'off'));
      btn.setAttribute('aria-label', `Repeat: ${repeat}`);
      btn.dataset.repeat = repeat;
    }
    wakeFullscreenIdle();
  }

  function applyTrackMetadata(track) {
    const artistText =
      Array.isArray(track.artists) && track.artists.length
        ? track.artists.join(', ')
        : track.artist || 'Unknown artist';
    const albumText = track.album && track.album !== track.title ? track.album : '';
    const spec = formatAudioSpec(track);
    const glow = safeHexColor(track.accentColor);

    titleEl.textContent = track.title || 'Untitled';
    artistEl.textContent = artistText;
    albumEl.textContent = albumText;
    albumEl.hidden = !albumText;
    specBadge.textContent = spec;
    specBadge.hidden = !spec;

    fs.titleEl.textContent = track.title || 'Untitled';
    fs.subEl.textContent = albumText ? `${artistText} · ${albumText}` : artistText;
    fs.specPill.textContent = spec;
    fs.specPill.hidden = !spec;

    if (glow) rootEl.style.setProperty('--dk-np-glow', glow);
    else rootEl.style.removeProperty('--dk-np-glow');

    updateCoverNodes(coverImg, coverFallback, track.artworkUrl);
    updateCoverNodes(fs.coverImg, fs.coverFallback, track.artworkUrl);
    fs.coverBox.dataset.swap = 'true';
    setTimeout(() => {
      if (!viewDisposed) delete fs.coverBox.dataset.swap;
    }, 360);
  }

  function syncTrack(track) {
    currentTrack = track || null;
    rootEl.dataset.empty = String(!currentTrack);

    if (!currentTrack) {
      lastTrackKey = '';
      if (stageOnly) {
        // Nothing to show: close once mounting has finished.
        setTimeout(() => {
          if (!viewDisposed) opts.onClose?.();
        }, 0);
        return;
      }
      fsUserOpen = false;
      syncFullscreenMode();
      renderQueue();
      return;
    }

    const key = `${currentTrack.id}|${currentTrack.artworkUrl || ''}|${currentTrack.title || ''}`;
    if (key !== lastTrackKey) {
      lastTrackKey = key;
      applyTrackMetadata(currentTrack);
      loadLyricsForTrack(currentTrack, false);
    }

    syncLikeState(currentTrack);
    syncControlsState();
    syncFullscreenMode();
    renderQueue();
  }

  /* ---- Seekbar Interactions ---- */
  function getEffectiveDuration() {
    const d = Number(LastWave?.player?.getDuration?.()) || 0;
    return d > 0 ? d : Number(currentTrack?.durationSec) || 0;
  }

  const onSeekDrag = (active, ratio) => {
    draggingSeek = active;
    dragRatio = ratio;
  };
  attachSeekBehavior(stdSeek, getEffectiveDuration, () => Boolean(currentTrack), onSeekDrag);
  attachSeekBehavior(fs.seek, getEffectiveDuration, () => Boolean(currentTrack), onSeekDrag);

  /* ---- Live Spectrum & Frame Loop ---- */
  const ctx = spectrumCanvas.getContext('2d');
  const fsCtx = fs.radialCanvas.getContext('2d');
  const resizeAllCanvases = () => {
    syncCanvasResolution(spectrumCanvas);
    syncCanvasResolution(fs.radialCanvas);
    lastDrawMode = '';
  };
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(resizeAllCanvases);
    ro.observe(spectrumCanvas);
    ro.observe(fs.radialCanvas);
    viewCleanups.push(() => ro.disconnect());
  }
  resizeAllCanvases();

  if (typeof LastWave?.player?.onSpectrum === 'function') {
    viewCleanups.push(
      LastWave.player.onSpectrum((frame) => {
        liveBins = frame && Array.isArray(frame.bins) ? frame.bins : null;
        liveRms = Number(frame?.rms) || 0;
        const now = performance.now();
        if (liveRms > 0.002) lastRmsAt = now;
        if (liveBins?.length) {
          let lo = 1;
          let hi = 0;
          for (const v of liveBins) {
            if (v < lo) lo = v;
            if (v > hi) hi = v;
          }
          if (hi > 0.02 && hi - lo > 0.02) {
            lastBinsAt = now;
            lastGoodBins = liveBins.slice();
          }
        }
      })
    );
  }

  function drawSpectrumBar(targetCtx, x, y, w, h) {
    if (targetCtx.roundRect) {
      targetCtx.beginPath();
      targetCtx.roundRect(x, y, w, h, w * 0.5);
      targetCtx.fill();
    } else {
      targetCtx.fillRect(x, y, w, h);
    }
  }

  function drawSpectrum(playing) {
    if (!ctx || !spectrumCanvas.width || !spectrumCanvas.height) return;
    const w = spectrumCanvas.width;
    const h = spectrumCanvas.height;
    ctx.clearRect(0, 0, w, h);
    if (isPerfMode() || isReducedMotion()) {
      specLevels.fill(0.06);
      return;
    }

    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, specColors.a);
    grad.addColorStop(1, specColors.b);
    ctx.fillStyle = grad;

    const gap = Math.max(2, w * 0.009);
    const barW = Math.max(2, (w - gap * (SPEC_BARS - 1)) / SPEC_BARS);

    const bins = activeBins(playing);
    for (let i = 0; i < SPEC_BARS; i++) {
      const target = sampleBandTarget(playing, bins, i, SPEC_BARS, 0.06);
      specLevels[i] += (target - specLevels[i]) * (target > specLevels[i] ? 0.48 : 0.14);
      const bh = Math.max(2, specLevels[i] * h);
      ctx.globalAlpha = playing ? 0.35 + specLevels[i] * 0.65 : 0.22;
      drawSpectrumBar(ctx, i * (barW + gap), (h - bh) * 0.5, barW, bh);
    }
    ctx.globalAlpha = 1;
  }

  function drawRadialSpectrum(playing) {
    if (!fsCtx || !fs.radialCanvas.width || !fs.radialCanvas.height) return;
    const w = fs.radialCanvas.width;
    const h = fs.radialCanvas.height;
    fsCtx.clearRect(0, 0, w, h);
    if (isPerfMode() || isReducedMotion()) {
      radialLevels.fill(0.05);
      return;
    }

    const cx = w / 2;
    const cy = h / 2;
    const baseR = Math.min(cx, cy) * 0.62;
    const maxSpike = Math.min(cx, cy) * 0.32;
    const grad = fsCtx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, specColors.a);
    grad.addColorStop(1, specColors.b);

    fsCtx.strokeStyle = grad;
    fsCtx.lineCap = 'round';
    fsCtx.lineWidth = Math.max(2, w * 0.0045);

    const bins = activeBins(playing);
    for (let i = 0; i < RADIAL_BARS; i++) {
      const target = sampleBandTarget(playing, bins, i, RADIAL_BARS, 0.05);
      radialLevels[i] += (target - radialLevels[i]) * (target > radialLevels[i] ? 0.45 : 0.12);
      const ang = (i / RADIAL_BARS) * Math.PI * 2 - Math.PI / 2;
      const r2 = baseR + radialLevels[i] * maxSpike;
      fsCtx.globalAlpha = playing ? 0.25 + radialLevels[i] * 0.72 : 0.15;
      fsCtx.beginPath();
      fsCtx.moveTo(cx + Math.cos(ang) * baseR, cy + Math.sin(ang) * baseR);
      fsCtx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
      fsCtx.stroke();
    }
    fsCtx.globalAlpha = 1;
  }

  function applySliderValues(ui, pos, dur, pct) {
    if (ui.fill.style.width !== pct) {
      ui.fill.style.width = pct;
      ui.thumb.style.left = pct;
    }
    // Screen readers only need whole seconds; writing ARIA every frame floods the a11y tree.
    setAttrIfChanged(ui.slider, 'aria-valuemax', String(Math.round(dur)));
    setAttrIfChanged(ui.slider, 'aria-valuenow', String(Math.round(pos)));
    setAttrIfChanged(ui.slider, 'aria-valuetext', `${fmtSec(pos)} of ${fmtSec(dur)}`);
  }

  // Spectrum colours follow the variant; read them once, not on every frame.
  let specColors = { a: '#a0b0f4', b: '#f4ba87' };
  const refreshSpecColors = () => {
    const cs = getComputedStyle(document.documentElement);
    specColors = {
      a: cs.getPropertyValue('--lw-accent').trim() || '#a0b0f4',
      b: cs.getPropertyValue('--dk-sig2').trim() || '#f4ba87',
    };
  };
  refreshSpecColors();
  if (typeof LastWave?.theme?.onVariantChange === 'function') {
    const offVariant = LastWave.theme.onVariantChange(() => {
      // Let the new variant's tokens apply before sampling them.
      requestAnimationFrame(() => {
        if (viewDisposed) return;
        refreshSpecColors();
        lastDrawMode = '';
      });
    });
    if (typeof offVariant === 'function') viewCleanups.push(offVariant);
  }

  // Bars ease back to their floor after pausing; once there, stop repainting.
  const levelsSettled = (levels, floorVal) => {
    for (let i = 0; i < levels.length; i++) {
      if (Math.abs(levels[i] - floorVal) > 0.004) return false;
    }
    return true;
  };

  // The player reports its position in coarse steps, so a bar drawn straight
  // from it stutters. Run our own clock between reports and ease it toward
  // the reported time; jump only on a real seek or a stall.
  let clockPos = 0;
  let clockAt = 0;
  let clockPlaying = false;
  function smoothPosition(reported, playing) {
    const now = performance.now();
    if (!playing || !clockPlaying || !clockAt) {
      clockPos = reported;
    } else {
      const predicted = clockPos + (now - clockAt) / 1000;
      const drift = reported - predicted;
      clockPos = Math.abs(drift) > 0.6 ? reported : predicted + drift * 0.04;
    }
    clockAt = now;
    clockPlaying = playing;
    return Math.max(0, clockPos);
  }

  function tick() {
    if (viewDisposed) return;
    if (currentTrack) {
      const dur = getEffectiveDuration();
      const playing = Boolean(LastWave?.player?.isPlaying?.());
      const reported = Math.max(0, Number(LastWave?.player?.getPosition?.()) || 0);
      const smooth = smoothPosition(reported, playing);
      const pos = draggingSeek
        ? dragRatio * dur
        : (dur > 0 ? Math.min(dur, smooth) : smooth);
      const ratio = dur > 0 ? Math.max(0, Math.min(1, pos / dur)) : 0;
      const pct = `${(ratio * 100).toFixed(3)}%`;
      const isFs = rootEl.dataset.fullscreen === 'true';

      applySliderValues(stdSeek, pos, dur, pct);
      applySliderValues(fs.seek, pos, dur, pct);
      const posText = fmtSec(pos);
      const durText = dur > 0 ? fmtSec(dur) : '--:--';
      setTextIfChanged(timeElapsed, posText);
      setTextIfChanged(timeTotal, durText);
      setTextIfChanged(fs.timeNow, posText);
      setTextIfChanged(fs.timeEnd, durText);

      if (!draggingSeek) syncActiveLyric(pos, false);

      // Likes can change from the dock or a context menu, and there is no event
      // for it, so re-check about once a second.
      if (++likeCheckFrames >= 60) {
        likeCheckFrames = 0;
        const liked = Boolean(LastWave?.library?.isLiked?.(currentTrack.id));
        if (String(liked) !== likeBtn.getAttribute('aria-pressed')) syncLikeState(currentTrack);
      }

      // Energy drives the fullscreen aurora and the living cover's glow. Write it
      // only to the visible stage, quantised, so nothing restyles every frame.
      const calm = isPerfMode() || isReducedMotion();
      const targetEnergy = playing && !calm ? Math.min(1, activeRms(playing) * 1.9) : 0;
      smoothEnergy += (targetEnergy - smoothEnergy) * 0.14;
      const energyStr = (Math.round(smoothEnergy * 50) / 50).toFixed(2);
      const energyKey = `${isFs ? 'fs' : 'np'}:${energyStr}`;
      if (energyKey !== lastEnergyStr) {
        lastEnergyStr = energyKey;
        if (isFs) {
          fs.aurora.style.setProperty('--dk-fs-energy', energyStr);
          fs.coverBox.style.setProperty('--dk-fs-energy', energyStr);
        } else {
          coverStage.style.setProperty('--dk-energy', energyStr);
        }
      }

      // Performance Mode and Reduce Motion draw one static frame, not 60 a second.
      const staticDraw = isPerfMode() || isReducedMotion();
      const mode = `${isFs ? 'radial' : 'bars'}${staticDraw ? '-static' : ''}`;
      const settled = mode === lastDrawMode && (staticDraw || (!playing && (isFs
        ? levelsSettled(radialLevels, 0.05)
        : levelsSettled(specLevels, 0.06))));
      if (!settled) {
        lastDrawMode = mode;
        if (isFs) drawRadialSpectrum(playing);
        else drawSpectrum(playing);
      }
    }
    rafId = requestAnimationFrame(tick);
  }
  rafId = requestAnimationFrame(tick);
  viewCleanups.push(() => cancelAnimationFrame(rafId));

  /* ---- Event Subscriptions ---- */
  if (typeof LastWave?.events?.on === 'function') {
    viewCleanups.push(
      LastWave.events.on('trackChange', (t) => {
        lastGoodBins = null;
        if (!viewDisposed) syncTrack(t || LastWave?.player?.getCurrentTrack?.());
      }),
      LastWave.events.on('playState', () => {
        if (!viewDisposed) syncControlsState();
      }),
      LastWave.events.on('queueUpdate', () => {
        if (!viewDisposed) renderQueue();
      })
    );
  }

  const internals = window.__TAURI_INTERNALS__;
  if (internals && typeof internals.listen === 'function') {
    let offPartial = null;
    try {
      Promise.resolve(
        internals.listen('lyrics-partial', (ev) => {
          const payload = ev?.payload ?? ev;
          if (!viewDisposed && payload?.trackId && payload?.result && currentTrack?.id === payload.trackId) {
            lyricState = parseLyricsPayload(payload.trackId, payload.result);
            renderLyricsBody();
          }
        })
      ).then((un) => {
        if (viewDisposed) {
          if (typeof un === 'function') un();
          return;
        }
        offPartial = typeof un === 'function' ? un : null;
      }).catch(() => {});
    } catch (_) {}
    viewCleanups.push(() => {
      if (offPartial) {
        try { offPartial(); } catch (_) {}
      }
    });
  }

  setTab(activeTab);
  setFsView(fsView);
  syncTrack(LastWave?.player?.getCurrentTrack?.() || null);
  if (stageOnly) {
    requestAnimationFrame(() => {
      if (!viewDisposed) fs.exitBtn.focus({ preventScroll: true });
    });
  }

  return () => {
    viewDisposed = true;
    for (const off of viewCleanups) {
      try { off(); } catch (_) {}
    }
    rootEl.remove();
  };
}

/* Now Playing: LastWave's own view (Spotify Canvas, motion art, music video)
   is the only Now Playing screen; Dusk styles it and adds one button that
   opens Dusk's fullscreen stage (big cover, synced lyrics, visualiser). */
const STAGE_BTN_CLS = 'dk-np-return';
const STAGE_HOST_CLS = 'dk-stage-host';
let appNpObserver = null;
let appNpRaf = 0;
let stageHost = null;
let offStage = null;
let stageBtnRo = null;

function closeDuskStage() {
  if (!stageHost) return;
  const off = offStage;
  offStage = null;
  try { off?.(); } catch (_) { /* already gone */ }
  stageHost.remove();
  stageHost = null;
  document.querySelector(`.${STAGE_BTN_CLS}`)?.focus?.({ preventScroll: true });
}

function openDuskStage() {
  if (disposed || stageHost || !LastWave?.player?.getCurrentTrack?.()) return;
  const shell = document.querySelector(SHELL_SEL) || document.body;
  stageHost = dkEl('div', { cls: STAGE_HOST_CLS });
  shell.append(stageHost);
  offStage = mountNowPlayingView(stageHost, { stageOnly: true, onClose: closeDuskStage });
}

// The title bar's Back (and the mouse Back button, Alt+Left) closes the stage
// first, the way Esc does, rather than leaving the page under it.
function isBackGesture(e) {
  if (e.type === 'mouseup') return e.button === 3;
  if (e.type === 'keydown') return e.altKey && e.key === 'ArrowLeft';
  const btn = e.target?.closest?.('[data-lw="title-bar"] button');
  const label = btn ? `${btn.getAttribute('aria-label') || ''} ${btn.getAttribute('title') || ''}` : '';
  return /\bback\b/i.test(label);
}

function onStageBack(e) {
  if (!stageHost || !isBackGesture(e)) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  closeDuskStage();
}

for (const type of ['click', 'mouseup', 'keydown']) {
  window.addEventListener(type, onStageBack, true);
  cleanups.push(() => window.removeEventListener(type, onStageBack, true));
}

// The app swaps its Now Playing controls when the mode or fullscreen
// changes, so every lookup and measurement here reads the current elements;
// nothing is kept from an earlier layout.
function currentNpControls() {
  const np = document.querySelector('[data-lw="now-playing"]');
  // Fullscreen has three control groups: Back at top left, the top-right
  // buttons, and the dock. Take the top-right one: the group whose right
  // edge reaches furthest (by class first, when it isn't laid out yet).
  const groups = [...(np?.querySelectorAll('.lw-player-controls:not(.immersive-dock)') || [])];
  let controls = groups.find((g) => g.classList.contains('right-[20px]')
    || [...g.classList].some((c) => c.startsWith('right-'))) || null;
  if (!controls) {
    let best = -Infinity;
    for (const g of groups) {
      const r = g.getBoundingClientRect().right;
      if (r > best) {
        best = r;
        controls = g;
      }
    }
  }
  return { np, controls, host: controls?.parentElement || null };
}

function alignStageButton() {
  const { controls } = currentNpControls();
  const btn = controls?.parentElement?.querySelector(`:scope > .${STAGE_BTN_CLS}`);
  if (!btn?.isConnected) return;
  const base = btn.offsetParent;
  // The controls row can be wider than its buttons, and in some layouts
  // (fullscreen minimal) it spans the width with Back on the far left, so
  // take only the run of buttons at the right end: walk leftward until a
  // wide gap breaks it.
  const rects = [...controls.querySelectorAll('button')]
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.width)
    .sort((a, b) => b.right - a.right);
  let c = rects[0] || null;
  for (const r of rects.slice(1)) {
    if (c.left - r.right > 24) break;
    c = r;
  }
  if (!base || !c) return;
  const b = base.getBoundingClientRect();
  const top = `${Math.round(c.top - b.top + (c.height - btn.offsetHeight) / 2)}px`;
  const right = `${Math.round(b.right - c.left + 8)}px`;
  if (btn.style.top !== top) btn.style.top = top;
  if (btn.style.right !== right) btn.style.right = right;
}

let stageAlignRaf = 0;
let stageAlignTimers = [];
function queueStageAlign() {
  if (!stageAlignRaf) {
    stageAlignRaf = requestAnimationFrame(() => {
      stageAlignRaf = 0;
      alignStageButton();
    });
  }
}
// Layout changes often animate; measure again once they've settled.
function queueStageAlignSettled() {
  queueStageAlign();
  for (const t of stageAlignTimers) clearTimeout(t);
  stageAlignTimers = [160, 420, 800].map((ms) => setTimeout(queueStageAlign, ms));
}

let observedControls = null;
// Other changes might still move the controls (a mode switch can restyle
// them in place), so check those too, but at most four times a second.
let stageThrottleAt = 0;
let stageThrottleTimer = 0;
function queueStageAlignThrottled() {
  if (stageThrottleTimer) return;
  const wait = Math.max(0, 250 - (performance.now() - stageThrottleAt));
  stageThrottleTimer = setTimeout(() => {
    stageThrottleTimer = 0;
    stageThrottleAt = performance.now();
    queueStageAlign();
  }, wait);
}
// Only a landscape video (a music video) fills the window; a portrait Spotify
// Canvas or motion-art loop stays in the cover. The CSS keys off this flag.
function markWideVideo() {
  const np = document.querySelector('[data-lw="now-playing"]');
  if (!np) return;
  const v = np.querySelector('video');
  // A video still loading has no size yet: keep the last answer, or a layout
  // switch (which rebuilds the video) would drop the video layout mid-load.
  if (v && !v.videoWidth) return;
  const wide = !!v && v.videoWidth > v.videoHeight;
  if ((np.dataset.dkVideo === 'wide') !== wide) {
    if (wide) np.dataset.dkVideo = 'wide';
    else delete np.dataset.dkVideo;
  }
}
// Size is known only once metadata loads; media events don't bubble, so capture.
document.addEventListener('loadedmetadata', markWideVideo, true);
document.addEventListener('emptied', markWideVideo, true);
cleanups.push(() => {
  document.removeEventListener('loadedmetadata', markWideVideo, true);
  document.removeEventListener('emptied', markWideVideo, true);
  for (const el of document.querySelectorAll('[data-dk-video]')) delete el.dataset.dkVideo;
});

// Picking a Now Playing layout makes the app throw its <video> away and load a
// new one, black for ~0.7s. Hold the last frame on a canvas over that gap and
// fade it out as the new video starts.
const GHOST_CLS = 'dk-video-ghost';
let ghostWatch = null;
function dropVideoGhost(ghost, fade) {
  if (ghostWatch) document.removeEventListener('canplay', ghostWatch, true);
  ghostWatch = null;
  if (!fade) return ghost.remove();
  ghost.style.opacity = '0';
  setTimeout(() => ghost.remove(), 420);
}
function holdVideoFrame() {
  const np = document.querySelector('[data-lw="now-playing"]');
  const v = np?.querySelector('video');
  if (!v || v.readyState < 2 || np.dataset.dkVideo !== 'wide') return;
  for (const old of document.querySelectorAll(`.${GHOST_CLS}`)) old.remove();
  const ghost = dkEl('canvas', { cls: GHOST_CLS, attrs: { 'aria-hidden': 'true' } });
  ghost.width = v.videoWidth;
  ghost.height = v.videoHeight;
  try {
    ghost.getContext('2d').drawImage(v, 0, 0);
  } catch (_) {
    return;
  }
  np.append(ghost);
  const giveUp = setTimeout(() => dropVideoGhost(ghost, true), 3000);
  ghostWatch = (e) => {
    const nv = e.target;
    if (nv === v || !nv.closest?.('[data-lw="now-playing"]')) return;
    document.removeEventListener('canplay', ghostWatch, true);
    ghostWatch = null;
    // The app fades the new video in; fade the frame only once it's fully
    // shown underneath, so the two never dip to black together.
    const waitShown = () => {
      if (!ghost.isConnected) return;
      if (nv.isConnected && Number(getComputedStyle(nv).opacity) < 0.99) {
        requestAnimationFrame(waitShown);
        return;
      }
      clearTimeout(giveUp);
      dropVideoGhost(ghost, true);
    };
    waitShown();
  };
  document.addEventListener('canplay', ghostWatch, true);
  // Clicking the layout already chosen rebuilds nothing: don't freeze the video.
  setTimeout(() => {
    if (v.isConnected && ghost.isConnected) {
      clearTimeout(giveUp);
      dropVideoGhost(ghost, false);
    }
  }, 250);
}
const onLayoutPick = (e) => {
  const btn = e.target.closest?.('[data-lw="now-playing"] button');
  if (!btn || !/^(Full Bleed|Minimal|Old)$/.test(btn.textContent.trim())) return;
  holdVideoFrame();
  // The app keeps the options menu open after a pick, and never hides its
  // controls (or, through them, Dusk's nav and dock) while it is open.
  setTimeout(() => {
    document.querySelector('[data-lw="now-playing"] .np-more-btn[aria-expanded="true"]')?.click();
  }, 300);
};
document.addEventListener('click', onLayoutPick, true);
cleanups.push(() => {
  document.removeEventListener('click', onLayoutPick, true);
  if (ghostWatch) document.removeEventListener('canplay', ghostWatch, true);
  for (const el of document.querySelectorAll(`.${GHOST_CLS}`)) el.remove();
});

function placeStageButton() {
  appNpRaf = 0;
  markWideVideo();
  // Leaving Now Playing any other way also closes the stage.
  if (stageHost && !document.querySelector('[data-lw="now-playing"]')) closeDuskStage();
  // Sit beside the app's top-right controls, not inside them: the app turns
  // that group's hit-testing off while the pointer is idle.
  const { controls, host } = currentNpControls();
  if (!host) {
    observedControls = null;
    return;
  }
  // This runs after any change in the app (lyrics alone change it every
  // frame), so measure only when the button or its controls actually moved.
  let changed = false;
  let btn = host.querySelector(`:scope > .${STAGE_BTN_CLS}`);
  if (!btn) {
    changed = true;
    btn = dkEl('button', {
      cls: `dk-np-icon-btn ${STAGE_BTN_CLS}`,
      html: NP_ICONS.duskStage,
      attrs: { type: 'button', 'aria-label': 'Open Dusk fullscreen stage', title: 'Dusk fullscreen stage' },
    });
    btn.addEventListener('click', openDuskStage);
  }
  if (btn.previousElementSibling !== controls) {
    controls.after(btn);
    changed = true;
  }
  if (observedControls !== controls) {
    changed = true;
    observedControls = controls;
    stageBtnRo?.disconnect();
    if (typeof ResizeObserver === 'function') {
      stageBtnRo = new ResizeObserver(queueStageAlign);
      stageBtnRo.observe(controls);
      stageBtnRo.observe(host);
    }
  }
  if (changed) queueStageAlignSettled();
  else queueStageAlignThrottled();
}

// The controls wake on pointer movement, so re-measure then too: the button
// is right by the time it can be reached.
// At most about 8 times a second, with a final pass once the pointer rests.
let stagePointerTimer = 0;
const onStagePointer = () => {
  if (stagePointerTimer || !observedControls?.isConnected) return;
  stagePointerTimer = setTimeout(() => {
    stagePointerTimer = 0;
    queueStageAlign();
  }, 120);
};
// Only transitions that can move the controls: on them or a container of
// them, not the lyric and hover animations elsewhere on the page.
const onStageTransition = (e) => {
  const target = e.target;
  if (observedControls?.isConnected && target instanceof Element && target.contains(observedControls)) {
    queueStageAlignSettled();
  }
};
const onStageLayout = () => {
  if (observedControls?.isConnected) queueStageAlignSettled();
};
document.addEventListener('pointermove', onStagePointer, { passive: true });
document.addEventListener('transitionend', onStageTransition, true);
document.addEventListener('fullscreenchange', onStageLayout);
window.addEventListener('resize', onStageLayout);
cleanups.push(() => {
  document.removeEventListener('pointermove', onStagePointer);
  document.removeEventListener('transitionend', onStageTransition, true);
  clearTimeout(stagePointerTimer);
  clearTimeout(stageThrottleTimer);
  document.removeEventListener('fullscreenchange', onStageLayout);
  window.removeEventListener('resize', onStageLayout);
  cancelAnimationFrame(stageAlignRaf);
  for (const t of stageAlignTimers) clearTimeout(t);
});

if (typeof MutationObserver === 'function') {
  appNpObserver = new MutationObserver(() => {
    if (!appNpRaf) appNpRaf = requestAnimationFrame(placeStageButton);
  });
  appNpObserver.observe(document.querySelector(SHELL_SEL) || document.body, { childList: true, subtree: true });
}
placeStageButton();

if (typeof LastWave?.ui?.registerTrackMenuItem === 'function') {
  cleanups.push(
    LastWave.ui.registerTrackMenuItem(
      { id: 'dusk-stage', label: 'Dusk: open fullscreen stage', onClick: openDuskStage },
      pluginId
    )
  );
}

cleanups.push(() => {
  closeDuskStage();
  appNpObserver?.disconnect();
  appNpObserver = null;
  stageBtnRo?.disconnect();
  stageBtnRo = null;
  cancelAnimationFrame(appNpRaf);
  for (const el of document.querySelectorAll(`.${STAGE_BTN_CLS}`)) el.remove();
});

return () => {
  disposed = true;
  currentUrl = '';

  mountObserver?.disconnect();
  homeObserver?.disconnect();
  cancelAnimationFrame(homeScanRaf);
  homeScanRaf = 0;
  detachNavWheel();
  mountObserver = null;
  homeObserver = null;
  observedStage = null;

  for (const off of cleanups) {
    try {
      if (typeof off === 'function') off();
    } catch (_) {
      /* App may already have torn down listener during plugin reload. */
    }
  }

  for (const el of document.querySelectorAll(`.${HERO_BACKDROP_CLS}, .${SHELF_AVATAR_CLS}`)) el.remove();
  for (const el of document.querySelectorAll('[data-dk-home-card], [data-dk-home-hero], [data-dk-home-shelf]')) {
    delete el.dataset.dkHomeCard;
    delete el.dataset.dkHomeHero;
    delete el.dataset.dkHomeShelf;
    delete el.dataset.dkShelfKind;
  }

  fontLink?.remove();
  document.getElementById(FONT_LINK_ID)?.remove();
  fontLink = null;

  bgRoot?.remove();
  document.getElementById(BG_ID)?.remove();

  bgRoot = null;
  artImg = null;
};
