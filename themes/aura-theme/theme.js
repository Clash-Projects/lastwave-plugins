const SKINS = [
  { id: 'nebula', label: 'Nebula' },
  { id: 'popout', label: 'Pop-Out' },
  { id: 'dusk', label: 'Dusk' },
  { id: 'cobalt', label: 'Cobalt' },
  { id: 'prism', label: 'Prism' },
  { id: 'obsidian', label: 'Obsidian' },
];

// Widget-inspired looks for the Mini Player window. Choosing one on the card
// switches the mini window to that look; the choice is remembered.
const LOOKS = [
  { id: 'vinyl', label: 'Vinyl Spinner' },
  { id: 'cassette', label: 'Cassette Deck' },
  { id: 'terminal', label: 'Terminal Log' },
  { id: 'pet', label: 'Wavegotchi' },
  { id: 'deck', label: 'Orbit Deck' },
];

const DEFAULT_STATE = {
  skin: 'nebula',
  visualizerMode: 'bars',
  deckVisible: true,
  focusStage: false,
  deck: {
    x: null,
    y: null,
    width: 392,
    height: 204,
  },
  mini: {
    look: 'vinyl',
    lyrics: false,
  },
};

const clamp = (v, lo, hi, fallback) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;

function sanitizeState(raw) {
  const out = { ...DEFAULT_STATE, deck: { ...DEFAULT_STATE.deck }, mini: { ...DEFAULT_STATE.mini } };
  if (!raw || typeof raw !== 'object') return out;
  if (SKINS.some((k) => k.id === raw.skin)) out.skin = raw.skin;
  if (raw.visualizerMode === 'bars' || raw.visualizerMode === 'radial') out.visualizerMode = raw.visualizerMode;
  if (typeof raw.deckVisible === 'boolean') out.deckVisible = raw.deckVisible;
  if (typeof raw.focusStage === 'boolean') out.focusStage = raw.focusStage;
  const d = raw.deck && typeof raw.deck === 'object' ? raw.deck : {};
  out.deck.width = clamp(d.width, 320, 680, DEFAULT_STATE.deck.width);
  out.deck.height = clamp(d.height, 176, 440, DEFAULT_STATE.deck.height);
  out.deck.x = clamp(d.x, 0, 20000, null);
  out.deck.y = clamp(d.y, 0, 20000, null);
  const m = raw.mini && typeof raw.mini === 'object' ? raw.mini : {};
  if (LOOKS.some((k) => k.id === m.look)) out.mini.look = m.look;
  if (typeof m.lyrics === 'boolean') out.mini.lyrics = m.lyrics;
  return out;
}

const store = LastWave?.storage ? LastWave.storage(pluginId || 'aura-theme') : null;

function readSavedState() {
  try {
    const v2 = store?.get('v2_state');
    if (v2 && typeof v2 === 'object') return v2;
    for (const key of ['aura_theme_state', 'aura_music_state']) {
      const raw = localStorage.getItem(key);
      if (raw) {
        const legacy = JSON.parse(raw);
        if (legacy && typeof legacy === 'object') {
          return {
            skin: legacy.skin || legacy.activeSkin || 'nebula',
            deckVisible: legacy.deckVisible ?? true,
            focusStage: legacy.focusStage ?? false,
            deck: {
              x: legacy.deck?.x ?? legacy.x ?? null,
              y: legacy.deck?.y ?? legacy.y ?? null,
              width: legacy.deck?.width ?? legacy.width ?? 392,
              height: legacy.deck?.height ?? legacy.height ?? 204,
            },
          };
        }
      }
    }
  } catch (_) {}
  return null;
}

const savedState = readSavedState();
const state = sanitizeState(savedState);
// Only fall back to the app's variant when this theme has no skin of its own saved yet;
// the app always reports a variant (its default or the Store chip), so letting it win
// unconditionally would snap the deck back to Nebula on every restart.
const hadSavedSkin = Boolean(savedState) && SKINS.some((s) => s.id === savedState.skin);
const initialStoreVariant = LastWave?.theme?.getVariant?.();
if (!hadSavedSkin && initialStoreVariant && SKINS.some((s) => s.id === initialStoreVariant)) {
  state.skin = initialStoreVariant;
}

const channel =
  typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('aura-theme-v2-sync') : null;

function pushSkinToApp() {
  const applied = LastWave?.theme?.setVariant?.(state.skin);

  if (!applied) document.documentElement.dataset.lwThemeVariant = state.skin;
}

function setSkin(id) {
  if (!SKINS.some((k) => k.id === id)) return;
  const changed = state.skin !== id;
  state.skin = id;
  if (changed) pushSkinToApp();
  applySkinAndLayout(true);
}

function persistState() {
  try {
    store?.set('v2_state', state);
  } catch (_) {}
  try {
    channel?.postMessage({ type: 'AURA_STATE_SYNC', state });
  } catch (_) {}
}

let lastChromaUrl = '';
function updateArtworkChroma(url) {
  if (!url || url === lastChromaUrl) return;
  lastChromaUrl = url;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 16;
      canvas.height = 16;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, 16, 16);
      const { data } = ctx.getImageData(0, 0, 16, 16);

      let r1 = 157, g1 = 107, b1 = 255;
      let r2 = 255, g2 = 107, b2 = 157;
      let bestSat1 = -1;
      let bestSat2 = -1;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const lum = (max + min) / 2;
        if (lum < 36 || lum > 234) continue;
        const sat = max === 0 ? 0 : (max - min) / max;
        if (sat > bestSat1) {
          bestSat2 = bestSat1;
          r2 = r1; g2 = g1; b2 = b1;
          bestSat1 = sat;
          r1 = r; g1 = g; b1 = b;
        } else if (sat > bestSat2 && Math.abs(r - r1) + Math.abs(g - g1) > 65) {
          bestSat2 = sat;
          r2 = r; g2 = g; b2 = b;
        }
      }

      document.documentElement.style.setProperty('--aura-dynamic-primary', `rgb(${r1}, ${g1}, ${b1})`);
      document.documentElement.style.setProperty('--aura-dynamic-secondary', `rgb(${r2}, ${g2}, ${b2})`);
    } catch (_) {}
  };
  img.onerror = () => {
    // Artwork without CORS headers can't be sampled; fall back to the app's art-derived colour.
    const accent = LastWave?.player?.getCurrentTrack?.()?.accentColor;
    if (accent) {
      document.documentElement.style.setProperty('--aura-dynamic-primary', accent);
    }
  };
  img.src = url;
}

function isMiniPlayerActive() {
  if (document.querySelector('[data-lw="mini-player"]')) return true;
  if (!document.querySelector('[data-lw="app-shell"]') && window.innerHeight <= 300 && window.innerWidth <= 540) {
    return true;
  }
  return false;
}

let deckEl = null;
let canvasEl = null;
let ctx = null;

function destroyDeck() {
  if (deckEl) {
    deckEl.remove();
    deckEl = null;
    canvasEl = null;
    ctx = null;
  }
  document.getElementById('aura-orbit-deck')?.remove();
}

function updatePillFade(pills) {
  if (!pills) return;
  const max = pills.scrollWidth - pills.clientWidth;
  pills.classList.toggle('fade-start', pills.scrollLeft > 2);
  pills.classList.toggle('fade-end', max > 2 && pills.scrollLeft < max - 2);
}

function wireDeckInteractions(el) {
  const pills = el.querySelector('#aura-skin-pills');
  pills?.addEventListener(
    'wheel',
    (e) => {

      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        pills.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    },
    { passive: false }
  );
  pills?.addEventListener('scroll', () => updatePillFade(pills), { passive: true });

  el.querySelector('#aura-skin-pills')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.aura-pill-btn');
    if (!btn) return;
    setSkin(btn.dataset.skin);
  });

  el.querySelector('#aura-vis-btn')?.addEventListener('click', () => {
    state.visualizerMode = state.visualizerMode === 'bars' ? 'radial' : 'bars';
    persistState();
  });

  el.querySelector('#aura-focus-btn')?.addEventListener('click', () => {
    state.focusStage = !state.focusStage;
    applySkinAndLayout(true);
  });

  el.querySelector('#aura-hide-btn')?.addEventListener('click', () => {
    state.deckVisible = false;
    applySkinAndLayout(true);
  });

  el.querySelector('#aura-play-btn')?.addEventListener('click', () => {
    LastWave?.player?.togglePlay?.();
    syncTrackUI();
  });

  el.querySelector('#aura-prev-btn')?.addEventListener('click', () => {
    LastWave?.player?.previous?.();
  });

  el.querySelector('#aura-next-btn')?.addEventListener('click', () => {
    LastWave?.player?.next?.();
  });

  el.querySelector('#aura-like-btn')?.addEventListener('click', () => {
    LastWave?.library?.toggleLike?.();
    syncTrackUI();
  });

  el.querySelector('#aura-stage-btn')?.addEventListener('click', () => {
    LastWave?.nav?.navigate?.('/now-playing');
  });

  el.querySelector('#aura-mini-btn')?.addEventListener('click', () => {
    LastWave?.window?.toggleMiniPlayer?.();
  });

  const dragHeader = el.querySelector('#aura-deck-drag');
  let dragging = false;
  let startX = 0, startY = 0, origX = 0, origY = 0;

  dragHeader?.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    const rect = el.getBoundingClientRect();
    origX = rect.left;
    origY = rect.top;
    dragHeader.setPointerCapture(e.pointerId);
  });

  dragHeader?.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const maxX = window.innerWidth - state.deck.width - 12;
    const maxY = window.innerHeight - state.deck.height - 76;
    let nx = Math.min(Math.max(12, origX + (e.clientX - startX)), Math.max(12, maxX));
    let ny = Math.min(Math.max(52, origY + (e.clientY - startY)), Math.max(52, maxY));

    if (Math.abs(nx - 16) < 18) nx = 16;
    if (Math.abs(nx - maxX) < 18) nx = maxX;
    if (Math.abs(ny - 56) < 18) ny = 56;
    if (Math.abs(ny - maxY) < 18) ny = maxY;

    state.deck.x = nx;
    state.deck.y = ny;
    el.style.left = `${nx}px`;
    el.style.top = `${ny}px`;
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    persistState();
  };
  dragHeader?.addEventListener('pointerup', endDrag);
  dragHeader?.addEventListener('pointercancel', endDrag);

  const resizeHandle = el.querySelector('#aura-resize-handle');
  let resizing = false;
  let rStartX = 0, rStartY = 0, origW = 0, origH = 0;

  resizeHandle?.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    resizing = true;
    rStartX = e.clientX;
    rStartY = e.clientY;
    origW = state.deck.width;
    origH = state.deck.height;
    resizeHandle.setPointerCapture(e.pointerId);
  });

  resizeHandle?.addEventListener('pointermove', (e) => {
    if (!resizing) return;
    const nw = Math.min(Math.max(320, origW + (e.clientX - rStartX)), 680);
    const nh = Math.min(Math.max(176, origH + (e.clientY - rStartY)), 440);
    state.deck.width = nw;
    state.deck.height = nh;
    el.style.width = `${nw}px`;
    el.style.height = `${nh}px`;
  });

  const endResize = () => {
    if (!resizing) return;
    resizing = false;
    persistState();
  };
  resizeHandle?.addEventListener('pointerup', endResize);
  resizeHandle?.addEventListener('pointercancel', endResize);
}

function ensureDeck() {
  if (isMiniPlayerActive()) {
    destroyDeck();
    return;
  }
  if (deckEl && document.body.contains(deckEl)) return;

  destroyDeck();
  const el = document.createElement('aside');
  el.id = 'aura-orbit-deck';
  el.className = 'aura-orbit-deck';
  el.setAttribute('aria-label', 'Aura Orbit Deck v2');
  el.innerHTML = `
    <div class="aura-deck-header" id="aura-deck-drag">
      <div class="aura-brand-badge">
        <span class="aura-brand-dot"></span>
        <span>Aura v2</span>
      </div>
      <div class="aura-skin-pills" id="aura-skin-pills">
        ${SKINS.map(
          (s) => `<button type="button" class="aura-pill-btn" data-skin="${s.id}">${s.label}</button>`
        ).join('')}
      </div>
      <div class="aura-header-actions">
        <button type="button" class="aura-icon-btn" id="aura-vis-btn" title="Toggle visualizer (bars / ring)" aria-label="Toggle visualizer style" aria-pressed="false">◈</button>
        <button type="button" class="aura-icon-btn" id="aura-focus-btn" title="Focus stage (Alt+F)" aria-label="Focus stage" aria-pressed="false">◎</button>
        <button type="button" class="aura-icon-btn" id="aura-hide-btn" title="Hide deck (Alt+A)" aria-label="Hide Orbit Deck">✕</button>
      </div>
    </div>

    <div class="aura-deck-body">
      <div class="aura-deck-stage">
        <div class="aura-platter-wrap">
          <div class="aura-orbital-ring"></div>
          <div class="aura-platter">
            <img class="aura-platter-art" id="aura-platter-art" alt="" />
            <div class="aura-platter-spindle"></div>
          </div>
        </div>

        <div class="aura-telemetry-col">
          <div class="aura-meta-row">
            <div class="aura-meta-text">
              <div class="aura-track-title" id="aura-track-title">Aura Soundstage Ready</div>
              <div class="aura-track-artist" id="aura-track-artist">LastWave Desktop</div>
            </div>
            <span class="aura-codec-pill" id="aura-codec-pill" style="display:none;"></span>
          </div>
          <canvas class="aura-eq-canvas" id="aura-eq-canvas"></canvas>
        </div>
      </div>

      <div class="aura-controls-bar">
        <div class="aura-transport-group">
          <button type="button" class="aura-icon-btn" id="aura-prev-btn" title="Previous" aria-label="Previous track">⏮</button>
          <button type="button" class="aura-play-btn" id="aura-play-btn" title="Play / Pause" aria-label="Play">▶</button>
          <button type="button" class="aura-icon-btn" id="aura-next-btn" title="Next" aria-label="Next track">⏭</button>
          <button type="button" class="aura-icon-btn" id="aura-like-btn" title="Like track" aria-label="Like track" aria-pressed="false">♡</button>
        </div>
        <div class="aura-action-group">
          <button type="button" class="aura-chip-btn" id="aura-stage-btn" title="Open Now Playing" aria-label="Open Now Playing">Stage</button>
          <button type="button" class="aura-chip-btn" id="aura-mini-btn" title="Toggle Mini Player" aria-label="Toggle Mini Player">Mini</button>
        </div>
      </div>
    </div>
    <div class="aura-resize-handle" id="aura-resize-handle" title="Drag to resize"></div>
  `;

  document.body.appendChild(el);
  deckEl = el;
  canvasEl = el.querySelector('#aura-eq-canvas');
  ctx = canvasEl?.getContext('2d') || null;
  wireDeckInteractions(el);
}

/* ==========================================================================
   Mini Player widget deck
   --------------------------------------------------------------------------
   When the Mini Player window is open the theme draws its own compact card
   there. The card matches the chosen plugin-widget look (vinyl / cassette /
   terminal / pet) or the Aura Orbit Deck look, and carries a lyrics switch
   that shows or hides the current synced lyric line.
   ========================================================================== */

const reduceMotion =
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const perfMode = () => document.documentElement.dataset.performance === 'true';

let miniEl = null;
let miniRafId = null;
let miniEls = {};
let miniSvgRefs = {};
let miniPetCtx = null;
let miniCleanups = [];
const lastProgress = { positionSec: 0, durationSec: 0 };

// Vinyl animation state
let vSpeed = 0;
// Cassette animation state
let cAngle = 0;
// Pet state
let petSongs = 0;
let petListenedMs = 0;
let petHappiness = 0.35;
let petLastTrackId = null;
let petJumpUntil = 0;
let petNotes = [];
let plainLastIdx = -1;

// Lyrics cache (fetched on demand when the switch is on)
const lyricsCache = { trackId: null, lines: [], synced: false, instrumental: false, error: false };
let lyricsInflight = false;

function tauriInvoke(command, args) {
  try {
    const internals = window.__TAURI_INTERNALS__;
    if (internals && typeof internals.invoke === 'function') {
      return Promise.resolve(internals.invoke(command, args || {}));
    }
  } catch (err) {
    console.warn('[aura] invoke failed:', command, err);
  }
  return Promise.resolve(null);
}

// Native mini-player glyphs live in the (visually hidden) app DOM; a programmatic
// .click() still fires their handlers, so we reuse the app's own minimize/close logic.
function clickNativeGlyph(...labels) {
  const root = document.querySelector('[data-lw="mini-player"]');
  if (!root) return false;
  for (const label of labels) {
    const btn = root.querySelector(`button[aria-label="${label}"]`);
    if (btn) {
      try {
        btn.click();
        return true;
      } catch (_) {}
    }
  }
  return false;
}

function fmtMs(ms) {
  const s = Math.max(0, Math.floor((ms || 0) / 1000));
  return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
}

function safeColor(c) {
  return typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c) ? c : '#9d6bff';
}

function miniSnapshot() {
  const player = LastWave?.player;
  const t = player && player.getCurrentTrack ? player.getCurrentTrack() : null;
  let posSec = player && player.getPosition ? player.getPosition() : 0;
  let durSec = player && player.getDuration ? player.getDuration() : 0;
  if (!posSec) posSec = lastProgress.positionSec || 0;
  if (!durSec) durSec = lastProgress.durationSec || (t ? t.durationSec || 0 : 0);
  return {
    currentTrack: t,
    isPlaying: Boolean(player && player.isPlaying && player.isPlaying()),
    positionMs: Math.round((posSec || 0) * 1000),
    durationMs: Math.round((durSec || 0) * 1000),
  };
}

function clockLabel(snap) {
  if (snap.durationMs > 0) return fmtMs(snap.positionMs) + ' / ' + fmtMs(snap.durationMs);
  return '--:-- / --:--';
}

// Shared parser: normalize a backend lyrics result into lyricsCache.
function applyLyricsResult(trackId, res) {
  if (!res) {
    lyricsCache.trackId = trackId;
    lyricsCache.lines = [];
    lyricsCache.synced = false;
    lyricsCache.instrumental = false;
    lyricsCache.error = true;
    return;
  }
  if (res.isInstrumental) {
    lyricsCache.trackId = trackId;
    lyricsCache.lines = [];
    lyricsCache.synced = false;
    lyricsCache.instrumental = true;
    lyricsCache.error = false;
    return;
  }
  const raw = Array.isArray(res.lines) ? res.lines : [];
  let lines = raw
    .map((l) => {
      const startMs = Math.max(0, Number(l.timeMs) || 0);
      const durMs = Math.max(0, Number(l.durationMs) || 0);
      return { startMs, endMs: startMs + durMs, text: String(l.text || '').trim() };
    })
    .filter((l) => l.text);
  if (lines.length === 0 && res.plainLyrics && String(res.plainLyrics).trim()) {
    lines = String(res.plainLyrics)
      .split(/\r?\n/)
      .map((t) => ({ startMs: 0, endMs: 0, text: t.trim() }))
      .filter((t) => t.text);
  }
  lyricsCache.trackId = trackId;
  lyricsCache.lines = lines;
  lyricsCache.synced = Boolean(res.isSynced && raw.length > 0);
  lyricsCache.instrumental = false;
  lyricsCache.error = lines.length === 0;
}

// Adopt partial/full lyrics pushed by the app itself (lyrics-partial Tauri event).
function listenLyricsPartials() {
  const internals = window.__TAURI_INTERNALS__;
  if (!internals || typeof internals.listen !== 'function') return null;
  let off = null;
  try {
    Promise.resolve(
      internals.listen('lyrics-partial', (ev) => {
        try {
          const payload = ev && ev.payload ? ev.payload : ev;
          const trackId = payload && payload.trackId;
          const res = payload && payload.result;
          if (trackId && res) applyLyricsResult(trackId, res);
        } catch (_) {}
      })
    )
      .then((un) => {
        off = typeof un === 'function' ? un : null;
      })
      .catch(() => {});
  } catch (_) {}
  return () => {
    if (off) {
      try {
        off();
      } catch (_) {}
    }
  };
}

async function ensureLyrics(track) {
  if (!track || lyricsCache.trackId === track.id || lyricsInflight) return;
  lyricsInflight = true;
  try {
    const dur = Math.max(0, Math.round(track.durationSec || 0));
    const res = await tauriInvoke('lyrics_fetch', {
      title: track.title || '',
      artist: track.artist || '',
      album: track.album || '',
      durationSeconds: dur > 0 ? dur : null,
      forceRefresh: false,
      wordByWord: false,
      videoId: track.videoId || null,
      preferredProviderId: 'auto',
      excludeProviderIds: [],
      trackId: track.id,
      requestId: 'aura-mini-' + track.id + '-' + Date.now(),
    });
    applyLyricsResult(track.id, res);
  } catch (err) {
    console.warn('[aura] lyrics_fetch failed for', track?.id, err);
    lyricsCache.trackId = track.id;
    lyricsCache.lines = [];
    lyricsCache.synced = false;
    lyricsCache.instrumental = false;
    lyricsCache.error = true;
  } finally {
    lyricsInflight = false;
  }
}

function syncedLineIndex(lines, positionMs) {
  if (!lines.length || positionMs < lines[0].startMs) return -1;
  let lo = 0;
  let hi = lines.length - 1;
  let out = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].startMs <= positionMs) {
      out = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return out;
}

function nativeLyricsText() {
  const root = document.querySelector('[data-lw="mini-player-lyrics"]');
  const span = root?.querySelector('span');
  const txt = span?.textContent?.trim() || '';
  return txt && txt !== '♪︎' ? txt : '';
}

function renderMiniLyrics(snap) {
  const textEl = miniEls.lyricsText;
  if (!textEl) return;
  if (!state.mini.lyrics) {
    textEl.textContent = '';
    return;
  }
  if (!snap.currentTrack) {
    textEl.textContent = '♪︎';
    return;
  }
  if (lyricsCache.trackId !== snap.currentTrack.id) {
    ensureLyrics(snap.currentTrack);
    textEl.textContent = nativeLyricsText() || 'Loading lyrics…';
    return;
  }
  if (lyricsCache.instrumental) {
    textEl.textContent = '♪︎ instrumental';
    return;
  }
  const lines = lyricsCache.lines;
  if (!lines.length) {
    textEl.textContent = nativeLyricsText() || (lyricsCache.error ? 'No lyrics found' : '♪︎');
    return;
  }
  let idx = -1;
  if (lyricsCache.synced) {
    idx = syncedLineIndex(lines, snap.positionMs);
  } else if (snap.isPlaying) {
    idx = Math.floor(snap.positionMs / 5000) % lines.length;
    plainLastIdx = idx;
  } else {
    idx = plainLastIdx;
  }
  textEl.textContent = idx >= 0 ? lines[idx].text : nativeLyricsText() || '♪︎';
}

const PET_SPRITES = {
  idle: [
    '....####....',
    '..########..',
    '.##########.',
    '.##o####o##.',
    '.##########.',
    '.####mm####.',
    '..########..',
    '...##..##...',
    '...##..##...',
    '..###..###..',
  ],
  danceA: [
    '....####....',
    '..########..',
    '#.########.#',
    '##o######o##',
    '.##########.',
    '.###mmmm###.',
    '..########..',
    '..##....##..',
    '.##......##.',
    '###......###',
  ],
  danceB: [
    '....####....',
    '..########..',
    '.##########.',
    '.##o####o##.',
    '############',
    '#.###mm###.#',
    '..########..',
    '....####....',
    '...##..##...',
    '...##..##...',
  ],
  sleep: [
    '............',
    '............',
    '....####....',
    '..########..',
    '.##-####-##.',
    '.##########.',
    '.####mm####.',
    '.##########.',
    '..########..',
    '.##########.',
  ],
};
const PET_COLORS = { bg: '#9bbc0f', light: '#8bac0f', mid: '#306230', dark: '#0f380f' };

function petDrawSprite(ctx, name, ox, oy) {
  const rows = PET_SPRITES[name];
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const ch = rows[y][x];
      if (ch === '.') continue;
      ctx.fillStyle = ch === '#' ? PET_COLORS.mid : PET_COLORS.dark;
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

function renderPetFrame(now, dt, snap) {
  if (!miniPetCtx) return;
  const ctx = miniPetCtx;
  const t = snap.currentTrack;
  const playing = snap.isPlaying;
  if (playing) {
    petListenedMs += dt * 1000;
    petHappiness = Math.min(1, petHappiness + dt * 0.004);
  } else {
    petHappiness = Math.max(0.1, petHappiness - dt * 0.0015);
  }

  ctx.fillStyle = PET_COLORS.bg;
  ctx.fillRect(0, 0, 48, 32);
  ctx.fillStyle = PET_COLORS.light;
  ctx.fillRect(0, 28, 48, 4);
  const jumping = now < petJumpUntil;
  const beat = Math.floor(now / 260) % 2;
  const bob = jumping ? -Math.round(Math.sin(((petJumpUntil - now) / 900) * Math.PI) * 6) : 0;
  if (jumping) {
    petDrawSprite(ctx, 'danceA', 18, 18 + bob);
  } else if (playing && !reduceMotion) {
    petDrawSprite(ctx, beat ? 'danceA' : 'danceB', 18 + (beat ? -1 : 1), 18 - beat);
    if (Math.random() < dt * 2.2) petNotes.push({ x: 8 + Math.random() * 30, y: 24, life: 1 });
  } else if (t) {
    petDrawSprite(ctx, 'sleep', 18, 18);
  } else {
    petDrawSprite(ctx, 'idle', 18, 18);
  }
  ctx.fillStyle = PET_COLORS.dark;
  for (let i = petNotes.length - 1; i >= 0; i--) {
    const n = petNotes[i];
    n.y -= dt * 9;
    n.life -= dt * 0.6;
    if (n.life <= 0 || n.y < 1) petNotes.splice(i, 1);
    else {
      const nx = Math.round(n.x);
      const ny = Math.round(n.y);
      ctx.fillRect(nx + 2, ny, 1, 4);
      ctx.fillRect(nx + 3, ny, 2, 1);
      ctx.fillRect(nx, ny + 3, 2, 2);
    }
  }

  if (miniEls.petMood) {
    miniEls.petMood.textContent = !t
      ? 'waiting for music...'
      : now < petJumpUntil
        ? 'new song!! ' + t.title
        : playing
          ? 'vibing to ' + (t.artist || '')
          : 'napping... press play';
  }
  if (miniEls.petHearts) {
    const full = Math.round(petHappiness * 5);
    miniEls.petHearts.textContent =
      'LOVE ' + new Array(full + 1).join('■') + new Array(5 - full + 1).join('□');
  }
  if (miniEls.petStats) {
    miniEls.petStats.textContent =
      petSongs + (petSongs === 1 ? ' song' : ' songs') + ' · ' + Math.floor(petListenedMs / 60000) + ' min';
  }
}

function cassetteSpec(t) {
  if (!t) return '';
  const parts = [String(t.codec || 'AUDIO').toUpperCase()];
  if (t.bitDepth > 0) parts.push(t.bitDepth + 'bit');
  if (t.sampleRateHz > 0) parts.push((t.sampleRateHz / 1000).toFixed(t.sampleRateHz % 1000 ? 1 : 0) + 'kHz');
  return parts.join('/');
}

function asciiBar(p, width) {
  const n = Math.round(Math.max(0, Math.min(1, p)) * width);
  return '[' + new Array(n + 1).join('#') + new Array(width - n + 1).join('.') + ']';
}

function buildCassetteSvg(root) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 98 62');
  svg.setAttribute('class', 'aum-cc-svg');
  svg.setAttribute('aria-hidden', 'true');
  const mk = (tag, attrs) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    svg.appendChild(n);
    return n;
  };
  mk('rect', { x: 1, y: 1, width: 96, height: 60, rx: 5, fill: '#2a2a33', stroke: '#45454f', 'stroke-width': 1.5 });
  const sticker = mk('rect', { x: 7, y: 6, width: 84, height: 30, rx: 3, fill: '#e94f37' });
  mk('rect', { x: 7, y: 15, width: 84, height: 3, fill: 'rgba(0,0,0,.18)' });
  mk('rect', { x: 22, y: 21, width: 54, height: 12, rx: 6, fill: '#15151b' });
  const packL = mk('circle', { cx: 34, cy: 27, r: 8, fill: '#3b2a1e' });
  const packR = mk('circle', { cx: 64, cy: 27, r: 4, fill: '#3b2a1e' });
  const reel = (cx) => {
    const g = mk('g', {});
    const c1 = document.createElementNS(NS, 'circle');
    c1.setAttribute('cx', cx); c1.setAttribute('cy', 27); c1.setAttribute('r', 4.2); c1.setAttribute('fill', '#ece8dd');
    g.appendChild(c1);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const r = document.createElementNS(NS, 'rect');
      r.setAttribute('x', cx - 0.6); r.setAttribute('y', 27 - 3.6);
      r.setAttribute('width', 1.2); r.setAttribute('height', 2.4);
      r.setAttribute('fill', '#2a2a33');
      r.setAttribute('transform', `rotate(${(a * 180) / Math.PI} ${cx} 27)`);
      g.appendChild(r);
    }
    const c2 = document.createElementNS(NS, 'circle');
    c2.setAttribute('cx', cx); c2.setAttribute('cy', 27); c2.setAttribute('r', 1.2); c2.setAttribute('fill', '#2a2a33');
    g.appendChild(c2);
    return g;
  };
  const reelL = reel(34);
  const reelR = reel(64);
  mk('path', { d: 'M18 61 L24 47 H74 L80 61 Z', fill: '#202028', stroke: '#45454f', 'stroke-width': 1 });
  [30, 42, 56, 68].forEach((x) => {
    const dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('cx', x); dot.setAttribute('cy', 54); dot.setAttribute('r', 1.6); dot.setAttribute('fill', '#0c0c10');
    svg.appendChild(dot);
  });
  const led = mk('circle', { cx: 90, cy: 52, r: 2.2, fill: '#3a3a40' });
  root.appendChild(svg);
  return { svg, sticker, packL, packR, reelL, reelR, led };
}

function updateMiniDynamic() {
  if (!miniEl) return;
  let snap;
  try {
    snap = miniSnapshot();
  } catch (_) {
    return;
  }
  const t = snap.currentTrack;
  miniEl.classList.toggle('is-playing', snap.isPlaying);

  if (miniEls.progressFill) {
    const p = snap.durationMs > 0 ? Math.min(1, snap.positionMs / snap.durationMs) : 0;
    miniEls.progressFill.style.width = (p * 100).toFixed(2) + '%';
  }
  if (miniEls.playBtn) {
    miniEls.playBtn.textContent = snap.isPlaying ? '❚❚' : '▶';
    miniEls.playBtn.setAttribute('aria-label', snap.isPlaying ? 'Pause' : 'Play');
  }
  if (miniEls.likeBtn && t) {
    const liked = Boolean(LastWave?.library?.isLiked?.(t.id));
    miniEls.likeBtn.textContent = liked ? '♥' : '♡';
    miniEls.likeBtn.classList.toggle('active', liked);
    miniEls.likeBtn.setAttribute('aria-pressed', String(liked));
  }

  const clock = clockLabel(snap);
  if (miniEls.vsTime) miniEls.vsTime.textContent = clock;
  if (miniEls.ccTime) miniEls.ccTime.textContent = (snap.isPlaying ? 'PLAY  ' : 'PAUSE ') + clock;
  if (miniEls.tlProgress) {
    const p = snap.durationMs > 0 ? snap.positionMs / snap.durationMs : 0;
    miniEls.tlProgress.textContent =
      (snap.isPlaying ? 'PLAY ' : 'HOLD ') +
      asciiBar(p, 12) +
      ' ' +
      (snap.durationMs > 0 ? fmtMs(snap.positionMs) + '/' + fmtMs(snap.durationMs) : '--:--/--:--');
  }
  if (miniEls.vsArm) {
    const p = snap.durationMs > 0 ? snap.positionMs / snap.durationMs : 0;
    miniEls.vsArm.style.transform = `rotate(${(t ? 18 + 20 * p : 0).toFixed(2)}deg)`;
  }
  renderMiniLyrics(snap);
}

function miniFrame(now) {
  miniRafId = requestAnimationFrame(miniFrame);
  if (!miniEl) return;
  try {
    const last = miniFrame.last || 0;
    const dt = Math.min(0.25, (now - last) / 1000 || 0);
    miniFrame.last = now;
    const snap = miniSnapshot();
    updateMiniDynamic();

    if (state.mini.look === 'vinyl') {
      const target = snap.isPlaying && !reduceMotion && !perfMode() ? 200 : 0;
      vSpeed += (target - vSpeed) * Math.min(1, dt * (target ? 2.5 : 1.2));
      if (miniEls.vsRpm) miniEls.vsRpm.textContent = (vSpeed / 6).toFixed(1) + ' RPM';
    } else if (state.mini.look === 'cassette') {
      if (snap.isPlaying && !reduceMotion && !perfMode()) {
        cAngle = (cAngle + dt * 220) % 360;
        if (miniSvgRefs.reelL) miniSvgRefs.reelL.setAttribute('transform', `rotate(${cAngle.toFixed(1)} 34 27)`);
        if (miniSvgRefs.reelR) miniSvgRefs.reelR.setAttribute('transform', `rotate(${cAngle.toFixed(1)} 64 27)`);
      }
      const p = snap.durationMs > 0 ? Math.min(1, snap.positionMs / snap.durationMs) : 0;
      if (miniSvgRefs.packL) miniSvgRefs.packL.setAttribute('r', (4.5 + 7 * (1 - p)).toFixed(2));
      if (miniSvgRefs.packR) miniSvgRefs.packR.setAttribute('r', (4.5 + 7 * p).toFixed(2));
      if (miniSvgRefs.led) miniSvgRefs.led.setAttribute('fill', snap.isPlaying ? '#ff3b3b' : '#3a3a40');
    } else if (state.mini.look === 'pet') {
      renderPetFrame(now, dt, snap);
    } else if (state.mini.look === 'deck') {
      drawMiniEqCanvas();
    }
  } catch (_) {}
}

function drawMiniEqCanvas() {
  const c = miniEls.eqCanvas;
  if (!c) return;
  const c2d = c.getContext('2d');
  if (!c2d) return;
  const dpr = window.devicePixelRatio || 1;
  const rect = c.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  const w = Math.floor(rect.width * dpr);
  const h = Math.floor(rect.height * dpr);
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  c2d.save();
  c2d.scale(dpr, dpr);
  c2d.clearRect(0, 0, rect.width, rect.height);
  const cs = getComputedStyle(document.documentElement);
  const primary = cs.getPropertyValue('--aura-primary').trim() || '#9d6bff';
  const secondary = cs.getPropertyValue('--aura-secondary').trim() || '#ff6b9d';
  const grad = c2d.createLinearGradient(0, rect.height, rect.width, 0);
  grad.addColorStop(0, primary);
  grad.addColorStop(1, secondary);
  c2d.fillStyle = grad;
  const bars = 20;
  const padX = 6;
  const padY = 4;
  const usableW = rect.width - padX * 2;
  const usableH = rect.height - padY * 2;
  const gap = 2;
  const barW = Math.max(2, (usableW - gap * (bars - 1)) / bars);
  for (let i = 0; i < bars; i++) {
    const level = levels[i] || 0.05;
    const barH = Math.max(2, level * usableH);
    const x = padX + i * (barW + gap);
    const y = rect.height - padY - barH;
    c2d.beginPath();
    if (c2d.roundRect) c2d.roundRect(x, y, barW, barH, 2);
    else c2d.rect(x, y, barW, barH);
    c2d.fill();
  }
  c2d.restore();
}

function syncMiniTrackUI() {
  if (!miniEl) return;
  const t = LastWave?.player?.getCurrentTrack?.() || null;
  if (t?.artworkUrl) updateArtworkChroma(t.artworkUrl);
  else if (t?.accentColor) document.documentElement.style.setProperty('--aura-dynamic-primary', t.accentColor);

  const title = t ? t.title : 'Nothing playing';
  const artist = t ? t.artist + (t.album ? ' · ' + t.album : '') : 'Pick a track to begin';
  (miniEls.titles || []).forEach((el) => { if (el) el.textContent = title; });
  (miniEls.artists || []).forEach((el) => { if (el) el.textContent = artist; });

  if (miniSvgRefs.sticker && t) miniSvgRefs.sticker.setAttribute('fill', safeColor(t.accentColor));
  if (miniEls.vsLabel && t?.artworkUrl) {
    miniEls.vsLabel.style.backgroundImage = `url("${t.artworkUrl}")`;
  }
  if (miniEls.platterArt) {
    if (t?.artworkUrl && miniEls.platterArt.src !== t.artworkUrl) miniEls.platterArt.src = t.artworkUrl;
    else if (!t?.artworkUrl) miniEls.platterArt.removeAttribute('src');
  }
  if (miniEls.codecPill) {
    const label = t?.codec ? String(t.codec).toUpperCase() : '';
    if (label && (t.bitDepth >= 24 || (t.sampleRateHz || 0) > 48000)) {
      miniEls.codecPill.textContent = label + ' HI-RES';
      miniEls.codecPill.style.display = 'inline-block';
    } else if (label) {
      miniEls.codecPill.textContent = label;
      miniEls.codecPill.style.display = 'inline-block';
    } else {
      miniEls.codecPill.style.display = 'none';
    }
  }
  // Terminal lines
  if (miniEls.tlCmd) miniEls.tlCmd.textContent = t ? '$ lastwave now-playing --verbose' : '$ lastwave status';
  if (miniEls.tlTitle) miniEls.tlTitle.textContent = t ? '> ' + t.title : '> idle. queue something to begin';
  if (miniEls.tlMeta) {
    miniEls.tlMeta.textContent = t
      ? '> ' + t.artist + (t.album ? ' // ' + t.album : '') + '  [' + cassetteSpec(t) + ']'
      : '> waiting for playback';
  }
  // Pet track counting
  const id = t ? t.id : null;
  if (id && id !== petLastTrackId) {
    petSongs += 1;
    petJumpUntil = performance.now() + 900;
    petHappiness = Math.min(1, petHappiness + 0.06);
  }
  petLastTrackId = id;
  // Lyrics cache: invalidate on track change; ensure fetch when switch on
  if (lyricsCache.trackId !== id) {
    lyricsCache.trackId = null;
    lyricsCache.lines = [];
    lyricsCache.error = false;
    lyricsCache.instrumental = false;
    if (state.mini.lyrics && t) ensureLyrics(t);
  }
}

function applyLook() {
  if (!miniEl) return;
  miniEl.dataset.look = state.mini.look;
  (miniEls.lookBtns || []).forEach((btn) => {
    const active = btn.dataset.look === state.mini.look;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function applyLyricsSwitch() {
  if (!miniEl) return;
  miniEl.classList.toggle('lyrics-on', state.mini.lyrics);
  if (miniEls.lyricsSwitch) {
    miniEls.lyricsSwitch.setAttribute('aria-checked', String(state.mini.lyrics));
  }
  if (state.mini.lyrics) {
    const t = LastWave?.player?.getCurrentTrack?.();
    if (t) ensureLyrics(t);
  }
  updateMiniDynamic();
}

function ensureMiniDeck() {
  if (miniEl && document.body.contains(miniEl)) return;
  destroyMiniDeck();

  const el = document.createElement('aside');
  el.id = 'aura-mini-deck';
  el.className = 'aura-mini-deck';
  el.setAttribute('aria-label', 'Aura Mini Player');
  el.dataset.look = state.mini.look;
  el.innerHTML = `
    <div class="aum-top" data-tauri-drag-region>
      <div class="aum-look-switch" role="group" aria-label="Widget look">
        ${LOOKS.map(
          (l) =>
            `<button type="button" class="aum-look-btn" data-look="${l.id}" title="${l.label}" aria-pressed="false">${
              l.id === 'vinyl' ? '◉' : l.id === 'cassette' ? '▣' : l.id === 'terminal' ? '>_' : l.id === 'pet' ? '♥' : '◍'
            }</button>`
        ).join('')}
      </div>
      <div class="aum-top-right">
        <button type="button" class="aum-switch" id="aum-lyrics-switch" role="switch" aria-checked="false" title="Toggle lyrics line">
          <span class="aum-switch-track"><span class="aum-switch-knob"></span></span>
          <span class="aum-switch-label">Lyrics</span>
        </button>
        <button type="button" class="aum-glyph" id="aum-min-btn" title="Minimize" aria-label="Minimize">−</button>
        <button type="button" class="aum-glyph" id="aum-max-btn" title="Expand to window" aria-label="Expand to window">⤢</button>
        <button type="button" class="aum-glyph danger" id="aum-close-btn" title="Close mini player" aria-label="Close">✕</button>
      </div>
    </div>

    <div class="aum-body">
      <div class="aum-stage" data-stage="vinyl">
        <div class="aum-vs-deck">
          <div class="aum-vs-disc"><div class="aum-vs-label"></div><div class="aum-vs-hole"></div></div>
          <div class="aum-vs-arm"></div>
        </div>
        <div class="aum-vs-meta">
          <div class="aum-title aum-vs-title"></div>
          <div class="aum-artist aum-vs-artist"></div>
          <div class="aum-row">
            <span class="aum-rpm"></span>
            <div class="aum-bar"><div class="aum-fill"></div></div>
            <span class="aum-time"></span>
          </div>
        </div>
      </div>

      <div class="aum-stage" data-stage="cassette">
        <div class="aum-cc-art" id="aum-cc-art"></div>
        <div class="aum-cc-meta">
          <div class="aum-title aum-cc-label"></div>
          <div class="aum-artist aum-cc-sub"></div>
          <div class="aum-cc-time"></div>
        </div>
      </div>

      <div class="aum-stage" data-stage="terminal">
        <div class="aum-tl-line aum-tl-dim" data-i="0"></div>
        <div class="aum-tl-line" data-i="1"></div>
        <div class="aum-tl-line" data-i="2"></div>
        <div class="aum-tl-line" data-i="3"></div>
      </div>

      <div class="aum-stage" data-stage="pet">
        <canvas class="aum-wg-canvas" id="aum-wg-canvas" width="48" height="32"></canvas>
        <div class="aum-wg-meta">
          <div class="aum-wg-name">WAVEGOTCHI</div>
          <div class="aum-wg-mood"></div>
          <div class="aum-wg-hearts"></div>
          <div class="aum-wg-stats"></div>
        </div>
      </div>

      <div class="aum-stage" data-stage="deck">
        <div class="aum-platter-wrap">
          <div class="aum-orbital-ring"></div>
          <div class="aum-platter"><img class="aum-platter-art" id="aum-platter-art" alt="" /><div class="aum-platter-spindle"></div></div>
        </div>
        <div class="aum-telemetry-col">
          <div class="aum-meta-row">
            <div class="aum-meta-text">
              <div class="aum-track-title" id="aum-deck-title"></div>
              <div class="aum-track-artist" id="aum-deck-artist"></div>
            </div>
            <span class="aum-codec-pill" id="aum-codec-pill" style="display:none;"></span>
          </div>
          <canvas class="aum-eq-canvas" id="aum-eq-canvas"></canvas>
        </div>
      </div>
    </div>

    <div class="aum-lyrics" id="aum-lyrics">
      <span class="aum-lyrics-icon">♪</span>
      <span class="aum-lyrics-text"></span>
    </div>

    <div class="aum-transport">
      <button type="button" class="aum-icon-btn" id="aum-prev" title="Previous" aria-label="Previous">⏮</button>
      <button type="button" class="aum-play-btn" id="aum-play" title="Play / Pause" aria-label="Play">▶</button>
      <button type="button" class="aum-icon-btn" id="aum-next" title="Next" aria-label="Next">⏭</button>
      <button type="button" class="aum-icon-btn" id="aum-like" title="Like track" aria-label="Like" aria-pressed="false">♡</button>
      <div class="aum-progress" id="aum-progress"><div class="aum-progress-fill"></div></div>
    </div>
  `;

  document.body.appendChild(el);
  miniEl = el;
  document.body.classList.add('aura-mini-custom');

  miniEls = {
    lookBtns: Array.from(el.querySelectorAll('.aum-look-btn')),
    lyricsSwitch: el.querySelector('#aum-lyrics-switch'),
    titles: Array.from(el.querySelectorAll('.aum-title, #aum-deck-title')),
    artists: Array.from(el.querySelectorAll('.aum-artist, #aum-deck-artist')),
    vsDisc: el.querySelector('.aum-vs-disc'),
    vsLabel: el.querySelector('.aum-vs-label'),
    vsArm: el.querySelector('.aum-vs-arm'),
    vsRpm: el.querySelector('.aum-rpm'),
    vsTime: el.querySelector('.aum-time'),
    ccTime: el.querySelector('.aum-cc-time'),
    tlCmd: el.querySelector('.aum-tl-line[data-i="0"]'),
    tlTitle: el.querySelector('.aum-tl-line[data-i="1"]'),
    tlMeta: el.querySelector('.aum-tl-line[data-i="2"]'),
    tlProgress: el.querySelector('.aum-tl-line[data-i="3"]'),
    petMood: el.querySelector('.aum-wg-mood'),
    petHearts: el.querySelector('.aum-wg-hearts'),
    petStats: el.querySelector('.aum-wg-stats'),
    platterArt: el.querySelector('#aum-platter-art'),
    codecPill: el.querySelector('#aum-codec-pill'),
    eqCanvas: el.querySelector('#aum-eq-canvas'),
    progressFill: el.querySelector('.aum-progress-fill'),
    playBtn: el.querySelector('#aum-play'),
    likeBtn: el.querySelector('#aum-like'),
    lyricsText: el.querySelector('.aum-lyrics-text'),
  };

  const petCanvas = el.querySelector('#aum-wg-canvas');
  miniPetCtx = petCanvas ? petCanvas.getContext('2d') : null;

  const ccArt = el.querySelector('#aum-cc-art');
  if (ccArt) miniSvgRefs = buildCassetteSvg(ccArt);

  try {
    // Look switcher
    miniEls.lookBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.mini.look = btn.dataset.look;
        applyLook();
        persistState();
      });
    });

    // Lyrics switch
    miniEls.lyricsSwitch?.addEventListener('click', () => {
      state.mini.lyrics = !state.mini.lyrics;
      applyLyricsSwitch();
      persistState();
    });

    // Transport
    el.querySelector('#aum-prev')?.addEventListener('click', () => LastWave?.player?.previous?.());
    miniEls.playBtn?.addEventListener('click', () => {
      LastWave?.player?.togglePlay?.();
      updateMiniDynamic();
      setTimeout(updateMiniDynamic, 120);
    });
    el.querySelector('#aum-next')?.addEventListener('click', () => LastWave?.player?.next?.());
    miniEls.likeBtn?.addEventListener('click', () => {
      LastWave?.library?.toggleLike?.();
      syncMiniTrackUI();
      updateMiniDynamic();
    });

    // Window actions — reuse the app's native glyph handlers first, then Tauri core fallback.
    el.querySelector('#aum-max-btn')?.addEventListener('click', () => LastWave?.window?.toggleMiniPlayer?.());
    el.querySelector('#aum-min-btn')?.addEventListener('click', async () => {
      if (clickNativeGlyph('Minimize')) return;
      await tauriInvoke('plugin:window:minimize', { label: 'main' });
    });
    el.querySelector('#aum-close-btn')?.addEventListener('click', async () => {
      if (clickNativeGlyph('Close mini player', 'Close')) return;
      const danger = document.querySelector('[data-lw="mini-player"] button.mini-glyph.danger');
      if (danger) { try { danger.click(); return; } catch (_) {} }
      await tauriInvoke('plugin:window:close', { label: 'main' });
      LastWave?.window?.toggleMiniPlayer?.();
    });

    // Click-to-seek on the progress strip
    const progress = el.querySelector('#aum-progress');
    progress?.addEventListener('click', (e) => {
      const rect = progress.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      const t = LastWave?.player?.getCurrentTrack?.();
      const dur = LastWave?.player?.getDuration?.() || t?.durationSec || 0;
      if (dur > 0) LastWave?.player?.seek?.(ratio * dur);
    });

    // Event-driven updates so times, play state and lyrics stay live even between frames.
    miniCleanups = [];
    const partialCleanup = listenLyricsPartials();
    if (partialCleanup) miniCleanups.push(partialCleanup);
    if (LastWave?.events?.on) {
      miniCleanups.push(
        LastWave.events.on('progress', (p) => {
          if (p && typeof p === 'object') {
            lastProgress.positionSec = Number(p.positionSec) || 0;
            lastProgress.durationSec = Number(p.durationSec) || 0;
          }
          updateMiniDynamic();
        })
      );
      miniCleanups.push(LastWave.events.on('playState', () => updateMiniDynamic()));
      miniCleanups.push(LastWave.events.on('trackChange', () => syncMiniTrackUI()));
    }
  } catch (err) {
    console.warn('[aura] mini deck wiring failed:', err);
  }

  applyLook();
  applyLyricsSwitch();
  syncMiniTrackUI();
  updateMiniDynamic();
  if (miniRafId === null) miniRafId = requestAnimationFrame(miniFrame);
}

function destroyMiniDeck() {
  if (miniRafId !== null) {
    cancelAnimationFrame(miniRafId);
    miniRafId = null;
  }
  for (const fn of miniCleanups) {
    try {
      fn();
    } catch (_) {}
  }
  miniCleanups = [];
  document.getElementById('aura-mini-deck')?.remove();
  miniEl = null;
  miniEls = {};
  miniSvgRefs = {};
  miniPetCtx = null;
  document.body.classList.remove('aura-mini-custom');
  miniFrame.last = 0;
}

function applySkinAndLayout(shouldPersist = true) {
  const miniActive = isMiniPlayerActive();
  document.documentElement.setAttribute('data-aura-skin', state.skin);
  document.body.classList.toggle('aura-in-mini-player', miniActive);
  document.body.classList.toggle('aura-focus-stage', !miniActive && Boolean(state.focusStage));

  if (miniActive) {
    destroyDeck();
    ensureMiniDeck();
    document.body.classList.remove('aura-compact-docked');
    if (shouldPersist) persistState();
    return;
  }

  destroyMiniDeck();
  ensureDeck();

  const compact = window.innerWidth < 620 || window.innerHeight < 460;
  document.body.classList.toggle('aura-compact-docked', compact);

  if (deckEl) {
    deckEl.classList.toggle('is-hidden', !state.deckVisible);

    const defaultX = Math.max(16, window.innerWidth - state.deck.width - 24);
    const defaultY = Math.max(56, window.innerHeight - state.deck.height - 88);
    const x = Math.min(
      Math.max(12, state.deck.x ?? defaultX),
      Math.max(12, window.innerWidth - state.deck.width - 12)
    );
    const y = Math.min(
      Math.max(52, state.deck.y ?? defaultY),
      Math.max(52, window.innerHeight - state.deck.height - 76)
    );

    deckEl.style.left = `${x}px`;
    deckEl.style.top = `${y}px`;
    deckEl.style.width = `${state.deck.width}px`;
    deckEl.style.height = `${state.deck.height}px`;

    deckEl.querySelectorAll('.aura-pill-btn').forEach((btn) => {
      const on = btn.dataset.skin === state.skin;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    const pills = deckEl.querySelector('#aura-skin-pills');
    const activePill = pills?.querySelector('.aura-pill-btn.active');
    if (pills && activePill) {
      const target = activePill.offsetLeft - (pills.clientWidth - activePill.offsetWidth) / 2;
      pills.scrollLeft = Math.max(0, target);
      updatePillFade(pills);
    }
    const focusBtn = deckEl.querySelector('#aura-focus-btn');
    focusBtn?.classList.toggle('active', Boolean(state.focusStage));
    focusBtn?.setAttribute('aria-pressed', String(Boolean(state.focusStage)));
    const visBtn = deckEl.querySelector('#aura-vis-btn');
    visBtn?.setAttribute('aria-pressed', String(state.visualizerMode === 'radial'));
  }

  if (shouldPersist) persistState();
}

function syncTrackUI() {
  const track = LastWave?.player?.getCurrentTrack?.() || null;
  const playing = Boolean(LastWave?.player?.isPlaying?.());

  if (track?.artworkUrl) {
    updateArtworkChroma(track.artworkUrl);
  } else if (track?.accentColor) {
    document.documentElement.style.setProperty('--aura-dynamic-primary', track.accentColor);
  }

  if (isMiniPlayerActive()) {
    syncMiniTrackUI();
    return;
  }
  if (!deckEl) return;

  const titleEl = deckEl.querySelector('#aura-track-title');
  const artistEl = deckEl.querySelector('#aura-track-artist');
  const artEl = deckEl.querySelector('#aura-platter-art');
  const playBtn = deckEl.querySelector('#aura-play-btn');
  const likeBtn = deckEl.querySelector('#aura-like-btn');
  const codecPill = deckEl.querySelector('#aura-codec-pill');

  if (titleEl) titleEl.textContent = track?.title || 'Aura Soundstage Ready';
  if (artistEl) artistEl.textContent = track?.artist || 'LastWave Desktop';
  if (artEl) {
    if (track?.artworkUrl && artEl.src !== track.artworkUrl) {
      artEl.src = track.artworkUrl;
    } else if (!track?.artworkUrl && artEl.src) {
      artEl.removeAttribute('src');
    }
  }
  if (playBtn) {
    playBtn.textContent = playing ? '❚❚' : '▶';
    playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  }
  deckEl.classList.toggle('is-playing', playing);

  if (likeBtn) {
    const liked = track?.id ? Boolean(LastWave?.library?.isLiked?.(track.id)) : false;
    likeBtn.textContent = liked ? '♥' : '♡';
    likeBtn.classList.toggle('active', liked);
    likeBtn.setAttribute('aria-pressed', String(liked));
  }

  if (codecPill) {
    const label = track?.codec ? track.codec.toUpperCase() : '';
    if (label) {
      codecPill.textContent =
        Number(track?.bitDepth) >= 24 || (track?.sampleRateHz || 0) > 48000 ? `${label} HI-RES` : label;
      codecPill.style.display = 'inline-block';
    } else {
      codecPill.style.display = 'none';
    }
  }
}

const BAR_COUNT = 28;
const levels = new Float32Array(BAR_COUNT);
let liveBins = null;
let liveRms = 0;
let idlePhase = 0;
let lastBass = '';
let rafId = null;

const unsubSpectrum = LastWave?.player?.onSpectrum
  ? LastWave.player.onSpectrum((frame) => {
      liveBins = frame?.bins || null;
      liveRms = typeof frame?.rms === 'number' ? frame.rms : 0;
    })
  : null;

function renderVisualizerFrame() {
  // Performance Mode: the app stops spectrum frames here too, so keep everything at rest
  // instead of animating an idle wave and repainting glows.
  const perfModeActive = document.documentElement.dataset.performance === 'true';
  const playing = !perfModeActive && Boolean(LastWave?.player?.isPlaying?.());
  let bassEnergy = 0;

  if (playing && liveBins && liveBins.length > 0) {
    const binCount = liveBins.length;
    for (let i = 0; i < BAR_COUNT; i++) {
      // Average each bar's slice of ALL the bins (48, log-spaced) instead of reading only
      // the first bars, so the top of the spectrum is represented too.
      const start = Math.floor((i * binCount) / BAR_COUNT);
      const end = Math.max(start + 1, Math.floor(((i + 1) * binCount) / BAR_COUNT));
      let sum = 0;
      for (let j = start; j < end; j++) sum += liveBins[Math.min(binCount - 1, j)] || 0;
      const val = Math.max(0.05, Math.min(1, sum / (end - start)));
      levels[i] = levels[i] * 0.45 + val * 0.55;
      if (i < 5) bassEnergy += levels[i];
    }
    bassEnergy = Math.max(bassEnergy / 5, Math.min(1, liveRms * 2.2));
  } else if (playing) {
    idlePhase += 0.085;
    for (let i = 0; i < BAR_COUNT; i++) {
      const wave =
        0.40 +
        0.34 * Math.sin(idlePhase + i * 0.42) +
        0.22 * Math.cos(idlePhase * 1.65 - i * 0.28);
      levels[i] = Math.max(0.08, Math.min(1, wave));
      if (i < 5) bassEnergy += levels[i];
    }
    bassEnergy /= 5;
  } else {
    for (let i = 0; i < BAR_COUNT; i++) {
      levels[i] = levels[i] * 0.82 + 0.05 * 0.18;
    }
  }

  const bass = bassEnergy.toFixed(2);
  if (bass !== lastBass) {
    lastBass = bass;
    document.documentElement.style.setProperty('--aura-bass-level', bass);
  }

  if (canvasEl && ctx && state.deckVisible && !isMiniPlayerActive() && !perfModeActive) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvasEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const w = Math.floor(rect.width * dpr);
      const h = Math.floor(rect.height * dpr);
      if (canvasEl.width !== w || canvasEl.height !== h) {
        canvasEl.width = w;
        canvasEl.height = h;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, rect.width, rect.height);

      const cs = getComputedStyle(document.documentElement);
      const primary = cs.getPropertyValue('--aura-primary').trim() || '#9d6bff';
      const secondary = cs.getPropertyValue('--aura-secondary').trim() || '#ff6b9d';

      const grad = ctx.createLinearGradient(0, rect.height, rect.width, 0);
      grad.addColorStop(0, primary);
      grad.addColorStop(1, secondary);
      ctx.fillStyle = grad;
      ctx.strokeStyle = grad;

      if (state.visualizerMode === 'radial') {
        const cx = rect.width / 2;
        const cy = rect.height / 2;
        const baseR = Math.max(7, Math.min(cx, cy) * 0.42);
        const maxSpike = Math.max(6, Math.min(cx, cy) * 0.48);
        ctx.lineWidth = 2.1;
        ctx.lineCap = 'round';
        for (let i = 0; i < BAR_COUNT; i++) {
          const angle = (i / BAR_COUNT) * Math.PI * 2 - Math.PI / 2;
          const r2 = baseR + levels[i] * maxSpike;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(angle) * baseR, cy + Math.sin(angle) * baseR);
          ctx.lineTo(cx + Math.cos(angle) * r2, cy + Math.sin(angle) * r2);
          ctx.stroke();
        }
      } else {
        const padX = 8;
        const padY = 5;
        const usableW = rect.width - padX * 2;
        const usableH = rect.height - padY * 2;
        const gap = 3;
        const barW = Math.max(2, (usableW - gap * (BAR_COUNT - 1)) / BAR_COUNT);
        for (let i = 0; i < BAR_COUNT; i++) {
          const barH = Math.max(3, levels[i] * usableH);
          const x = padX + i * (barW + gap);
          const y = rect.height - padY - barH;
          ctx.beginPath();
          if (ctx.roundRect) {
            ctx.roundRect(x, y, barW, barH, 3);
          } else {
            ctx.rect(x, y, barW, barH);
          }
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }

  rafId = requestAnimationFrame(renderVisualizerFrame);
}

// Show the restored skin straight away: without setVariant in the API, the app's variant
// attribute still says the old/default skin until we push our persisted choice onto <html>.
pushSkinToApp();
applySkinAndLayout(false);
syncTrackUI();
rafId = requestAnimationFrame(renderVisualizerFrame);

const cleanups = [];

let disposed = false;
let shellCheckQueued = false;
const shellObserver = new MutationObserver(() => {

  if (shellCheckQueued) return;
  shellCheckQueued = true;
  requestAnimationFrame(() => {
    shellCheckQueued = false;
    if (disposed) return;
    const miniNow = isMiniPlayerActive();
    const wasMini = document.body.classList.contains('aura-in-mini-player');
    if (miniNow !== wasMini) {
      applySkinAndLayout(false);
      if (!miniNow) syncTrackUI();
    }
  });
});
shellObserver.observe(document.body, { childList: true, subtree: true });
cleanups.push(() => shellObserver.disconnect());

if (LastWave?.ui?.registerPlayerBarControl) {
  cleanups.push(
    LastWave.ui.registerPlayerBarControl(
      {
        id: 'aura-orbit-toggle',
        label: 'Toggle Aura Orbit Deck (Alt+A)',
        icon: 'sparkles',
        onClick: () => {
          state.deckVisible = !state.deckVisible;
          applySkinAndLayout(true);
        },
      },
      pluginId || 'aura-theme'
    )
  );
}

if (LastWave?.events?.on) {
  cleanups.push(LastWave.events.on('trackChange', syncTrackUI));
  cleanups.push(LastWave.events.on('playState', syncTrackUI));
  cleanups.push(LastWave.events.on('queueUpdate', syncTrackUI));
}

if (LastWave?.theme?.onVariantChange) {
  cleanups.push(
    LastWave.theme.onVariantChange((variant) => {
      if (variant && SKINS.some((s) => s.id === variant) && state.skin !== variant) {
        state.skin = variant;
        applySkinAndLayout(true);
      }
    })
  );
}

const isTypingTarget = (t) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

const onKeyDown = (e) => {
  if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat || isTypingTarget(e.target)) return;

  const key = { KeyA: 'a', KeyS: 's', KeyF: 'f' }[e.code];
  if (!key) return;
  if (key === 'a') {
    e.preventDefault();
    state.deckVisible = !state.deckVisible;
    applySkinAndLayout(true);
  } else if (key === 's') {
    e.preventDefault();
    const idx = SKINS.findIndex((s) => s.id === state.skin);
    setSkin(SKINS[(idx + 1) % SKINS.length].id);
  } else if (key === 'f') {
    e.preventDefault();
    state.focusStage = !state.focusStage;
    applySkinAndLayout(true);
  }
};
window.addEventListener('keydown', onKeyDown);
cleanups.push(() => window.removeEventListener('keydown', onKeyDown));

const onResize = () => applySkinAndLayout(false);
window.addEventListener('resize', onResize);
cleanups.push(() => window.removeEventListener('resize', onResize));

if (channel) {
  const onChannelMsg = (ev) => {
    if (ev.data?.type === 'AURA_STATE_SYNC' && ev.data.state) {
      const next = sanitizeState(ev.data.state);
      const skinChanged = next.skin !== state.skin;
      Object.assign(state, next);
      if (skinChanged) pushSkinToApp();
      applySkinAndLayout(false);
    }
  };
  channel.addEventListener('message', onChannelMsg);
  cleanups.push(() => {
    channel.removeEventListener('message', onChannelMsg);
    channel.close();
  });
}

return () => {
  disposed = true;
  if (rafId !== null) cancelAnimationFrame(rafId);
  if (miniRafId !== null) cancelAnimationFrame(miniRafId);
  if (typeof unsubSpectrum === 'function') unsubSpectrum();
  for (const fn of cleanups) {
    try {
      fn();
    } catch (_) {}
  }
  destroyDeck();
  destroyMiniDeck();
  const rootStyle = document.documentElement.style;
  for (const prop of ['--aura-bass-level', '--aura-dynamic-primary', '--aura-dynamic-secondary']) {
    rootStyle.removeProperty(prop);
  }
  document.documentElement.removeAttribute('data-aura-skin');
  document.body.classList.remove('aura-in-mini-player', 'aura-focus-stage', 'aura-compact-docked', 'aura-mini-custom');
};
