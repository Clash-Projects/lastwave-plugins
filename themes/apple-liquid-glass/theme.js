// Apple Liquid Glass v1.2.0 — Floating Aura, Reactive Caustics & Adaptive Track Color
const AURA_ID = 'lw-glass-aura-bg';
const rootEl = document.documentElement;

let auraEl = document.getElementById(AURA_ID);
if (!auraEl) {
  auraEl = document.createElement('div');
  auraEl.id = AURA_ID;
  auraEl.setAttribute('aria-hidden', 'true');
  document.body.prepend(auraEl);
}

const TARGET_SELECTOR =
  '[data-lw="player-bar"], [data-lw="title-bar"] [role="search"] > form, [data-lw="sidebar-item"], [data-lw="queue-panel"], [data-lw="equalizer-panel"], [data-lw="context-menu"], [data-lw="command-palette"], .lw-flyout-surface';

const onPointerMove = (e) => {
  if (rootEl.dataset.performance === 'true') return;
  const w = window.innerWidth || 1280;
  const h = window.innerHeight || 800;
  const nx = e.clientX / w;
  const ny = e.clientY / h;
  const angle = (112 + nx * 50 + (ny - 0.5) * 16).toFixed(1) + 'deg';
  rootEl.style.setProperty('--lg-light-angle', angle);

  const glass = e.target && e.target.closest ? e.target.closest(TARGET_SELECTOR) : null;
  if (glass) {
    const rect = glass.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      rootEl.style.setProperty('--lg-mx', (((e.clientX - rect.left) / rect.width) * 100).toFixed(1) + '%');
      rootEl.style.setProperty('--lg-my', (((e.clientY - rect.top) / rect.height) * 100).toFixed(1) + '%');
    }
  }
};
document.addEventListener('pointermove', onPointerMove, { passive: true });

const syncTrackGlow = (track) => {
  const accent = track && track.accentColor ? track.accentColor : '';
  if (/^#[0-9a-fA-F]{6}$/.test(accent)) {
    rootEl.style.setProperty('--lg-track-glow', accent);
  } else {
    rootEl.style.removeProperty('--lg-track-glow');
  }
};

let offTrack = null;
try {
  if (LastWave && LastWave.player) {
    syncTrackGlow(LastWave.player.getCurrentTrack && LastWave.player.getCurrentTrack());
    if (LastWave.player.on) {
      offTrack = LastWave.player.on('trackChange', syncTrackGlow);
    }
  }
} catch {
  // Ignore if host runtime lacks player events
}

return () => {
  document.removeEventListener('pointermove', onPointerMove);
  if (typeof offTrack === 'function') offTrack();
  const aura = document.getElementById(AURA_ID);
  if (aura) aura.remove();
  rootEl.style.removeProperty('--lg-light-angle');
  rootEl.style.removeProperty('--lg-mx');
  rootEl.style.removeProperty('--lg-my');
  rootEl.style.removeProperty('--lg-track-glow');
};
