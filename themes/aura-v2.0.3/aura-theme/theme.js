const SKINS = [
  { id: 'nebula', label: 'Nebula' },
  { id: 'popout', label: 'Pop-Out' },
  { id: 'dusk', label: 'Dusk' },
  { id: 'cobalt', label: 'Cobalt' },
  { id: 'prism', label: 'Prism' },
  { id: 'obsidian', label: 'Obsidian' },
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
};

const clamp = (v, lo, hi, fallback) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;

function sanitizeState(raw) {
  const out = { ...DEFAULT_STATE, deck: { ...DEFAULT_STATE.deck } };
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

function applySkinAndLayout(shouldPersist = true) {
  const miniActive = isMiniPlayerActive();
  document.documentElement.setAttribute('data-aura-skin', state.skin);
  document.body.classList.toggle('aura-in-mini-player', miniActive);
  document.body.classList.toggle('aura-focus-stage', !miniActive && Boolean(state.focusStage));

  if (miniActive) {
    destroyDeck();
    document.body.classList.remove('aura-compact-docked');
    if (shouldPersist) persistState();
    return;
  }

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

  if (!deckEl || isMiniPlayerActive()) return;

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
  const perfMode = document.documentElement.dataset.performance === 'true';
  const playing = !perfMode && Boolean(LastWave?.player?.isPlaying?.());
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

  if (canvasEl && ctx && state.deckVisible && !isMiniPlayerActive() && !perfMode) {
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
  if (typeof unsubSpectrum === 'function') unsubSpectrum();
  for (const fn of cleanups) {
    try {
      fn();
    } catch (_) {}
  }
  destroyDeck();
  const rootStyle = document.documentElement.style;
  for (const prop of ['--aura-bass-level', '--aura-dynamic-primary', '--aura-dynamic-secondary']) {
    rootStyle.removeProperty(prop);
  }
  document.documentElement.removeAttribute('data-aura-skin');
  document.body.classList.remove('aura-in-mini-player', 'aura-focus-stage', 'aura-compact-docked');
};
