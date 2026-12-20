return (function () {
  'use strict';

  var root = document.documentElement;
  var storage = LastWave.storage(pluginId);

  var unsubs = [];
  var observers = [];
  var cleanups = [];
  var rafIds = [];
  var intervals = [];

  var isDisposed = false;
  var currentTrack = null;
  var queueCache = [];
  var lastArtworkUrl = '';
  var lastTimeUpdate = 0;

  var spectrumState = {
    bins: new Float32Array(48),
    smoothBins: new Float32Array(48),
    bass: 0,
    mid: 0,
    high: 0,
    rms: 0,
    lastFrameAt: 0
  };

  // Smooth RGB triplet state for background and card gradients
  var artColors = {
    cur1: [255, 46, 126],
    cur2: [255, 23, 68],
    cur3: [255, 23, 68],
    tgt1: [255, 46, 126],
    tgt2: [255, 23, 68],
    tgt3: [255, 23, 68],
    palette: [
      [255, 107, 157],
      [255, 46, 126],
      [255, 23, 68],
      [225, 29, 72]
    ],
    lerpRaf: 0
  };

  // Persistent user prefs inside Bubblegum 360
  var prefs = {
    atmoEnabled: storage.get('atmoEnabled', true) !== false,
    tiltEnabled: storage.get('tiltEnabled', true) !== false,
    visMode: storage.get('visMode', 'corona'), // 'corona' | 'bubbles' | 'wave'
    remainingTime: storage.get('remainingTime', false) === true,
    cardMode: (function () {
      var m = storage.get('cardMode', 'reactive');
      return m === 'spin' || m === 'vinyl' ? m : 'reactive';
    })(), // 'reactive' | 'spin' | 'vinyl' (reactive card is default)
    spinSpeed: (function () {
      var s = Number(storage.get('spinSpeed', 1));
      return s === 0.5 || s === 1 || s === 2 ? s : 1;
    })(),
    spinPaused: storage.get('spinPaused', false) === true,
    vinylSpeed: (function () {
      var s = Number(storage.get('vinylSpeed', 1));
      return s === 0.5 || s === 1 || s === 2 ? s : 1;
    })(),
    vinylPaused: storage.get('vinylPaused', false) === true
  };

  // Cached motion preference: avoids matchMedia + attribute reads on every frame.
  var reducedMotionCache = false;
  var reducedMq = null;
  function refreshReducedMotion() {
    if (root.getAttribute('data-performance') === 'true') {
      reducedMotionCache = true;
      return;
    }
    try {
      reducedMotionCache = !!(reducedMq && reducedMq.matches);
    } catch (_) {
      reducedMotionCache = false;
    }
  }
  try {
    reducedMq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    if (reducedMq) {
      if (reducedMq.addEventListener) reducedMq.addEventListener('change', refreshReducedMotion);
      else if (reducedMq.addListener) reducedMq.addListener(refreshReducedMotion);
    }
  } catch (_) {}
  refreshReducedMotion();
  cleanups.push(function () {
    try {
      if (reducedMq) {
        if (reducedMq.removeEventListener) reducedMq.removeEventListener('change', refreshReducedMotion);
        else if (reducedMq.removeListener) reducedMq.removeListener(refreshReducedMotion);
      }
    } catch (_) {}
  });
  var perfObs = new MutationObserver(refreshReducedMotion);
  perfObs.observe(root, { attributes: true, attributeFilter: ['data-performance'] });
  observers.push(perfObs);

  function getReducedMotion() {
    return reducedMotionCache;
  }

  // Cached variant name (updated by the root attribute observer).
  var currentVariant = root.getAttribute('data-lw-theme-variant') || 'cherry-pop';

  // Cached player state: animation loops read this instead of calling the
  // LastWave bridge on every frame. Events and the 250 ms tick keep it fresh.
  var playerCache = {
    playing: false,
    pos: 0,
    dur: 0,
    posAt: 0
  };
  function syncPlayerCache(pos, dur) {
    if (pos != null) playerCache.pos = Number(pos) || 0;
    if (dur != null) playerCache.dur = Number(dur) || 0;
    playerCache.posAt = performance.now();
  }
  function syncPlayingCache() {
    try { playerCache.playing = !!LastWave.player.isPlaying(); } catch (_) {}
  }
  function getCachedPlaying() {
    return playerCache.playing;
  }
  function getCachedPosition() {
    var p = playerCache.pos;
    if (playerCache.playing) p += (performance.now() - playerCache.posAt) / 1000;
    if (playerCache.dur > 0) p = clamp(p, 0, playerCache.dur);
    return p;
  }

  function formatTime(sec) {
    var s = Math.max(0, Math.floor(Number(sec) || 0));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function svgEl(tag, attrs, children) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i++) {
        el.setAttribute(keys[i], String(attrs[keys[i]]));
      }
    }
    if (children) {
      for (var j = 0; j < children.length; j++) {
        el.appendChild(children[j]);
      }
    }
    return el;
  }

  function iconSvg(paths, viewBox) {
    var vb = viewBox || '0 0 24 24';
    return '<svg viewBox="' + vb + '" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + paths + '</svg>';
  }

  function setHtmlIcon(el, paths, fillMode) {
    if (!el) return;
    if (fillMode) {
      el.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">' + paths + '</svg>';
    } else {
      el.innerHTML = iconSvg(paths);
    }
  }

  var ICONS = {
    play: '<path d="M8 5.2v13.6c0 .9 1 1.4 1.8.9l10.2-6.8c.7-.4.7-1.4 0-1.8L9.8 4.3c-.8-.5-1.8 0-1.8.9z"/>',
    pause: '<rect x="6.5" y="4.5" width="4" height="15" rx="2"/><rect x="13.5" y="4.5" width="4" height="15" rx="2"/>',
    prev: '<path d="M6 5v14"/><path d="M18.5 5.6v12.8c0 .8-.9 1.3-1.6.8l-8.4-6.4a1 1 0 0 1 0-1.6l8.4-6.4c.7-.5 1.6 0 1.6.8z"/>',
    next: '<path d="M18 5v14"/><path d="M5.5 5.6v12.8c0 .8.9 1.3 1.6.8l8.4-6.4a1 1 0 0 0 0-1.6L7.1 4.8c-.7-.5-1.6 0-1.6.8z"/>',
    shuffle: '<path d="M16 4h4v4"/><path d="M4 18L19.5 4.5"/><path d="M16 20h4v-4"/><path d="M4 6l5 4.5"/><path d="M14.5 15.5L19.5 19.5"/>',
    repeat: '<path d="M17 3l3 3-3 3"/><path d="M4 11V9a3 3 0 0 1 3-3h13"/><path d="M7 21l-3-3 3-3"/><path d="M20 13v2a3 3 0 0 1-3 3H4"/>',
    heart: '<path d="M12 20.4s-7.5-4.7-9.2-9C1.5 8 3.8 4.8 7.3 4.8c2 0 3.7 1.1 4.7 2.7 1-1.6 2.7-2.7 4.7-2.7 3.5 0 5.8 3.2 4.5 6.6-1.7 4.3-9.2 9-9.2 9z"/>',
    vol: '<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/>',
    mute: '<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M22 9l-6 6"/><path d="M16 9l6 6"/>',
    flip: '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>',
    orbit: '<circle cx="12" cy="12" r="4.5"/><ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(-26 12 12)"/>',
    studio: '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>',
    library: '<rect x="3.5" y="4" width="4" height="16" rx="1.6"/><rect x="9.5" y="4" width="4" height="16" rx="1.6"/><path d="M16.5 5l3.3 14.6-3.1.7L13.4 5.7z"/>',
    stats: '<path d="M4 20h16"/><path d="M7 20v-6M12 20V8M17 20v-9"/>',
    music: '<path d="M9.5 17.2V6.1l9-1.8v10.6"/><circle cx="6.8" cy="17.6" r="2.7" fill="currentColor" stroke="none"/><circle cx="15.8" cy="15.5" r="2.7" fill="currentColor" stroke="none"/>',
    queue: '<path d="M4 6.5h11M4 12h9M4 17.5h6"/><path d="M16.5 10.2v7.4"/><circle cx="14.9" cy="17.9" r="1.8" fill="currentColor" stroke="none"/>',
    eq: '<path d="M6 5v14M12 5v14M18 5v14"/><circle cx="6" cy="9.5" r="2" fill="currentColor" stroke="none"/><circle cx="12" cy="15" r="2" fill="currentColor" stroke="none"/><circle cx="18" cy="8" r="2" fill="currentColor" stroke="none"/>',
    output: '<rect x="5" y="3" width="14" height="18" rx="2.6"/><circle cx="12" cy="14" r="3"/><circle cx="12" cy="7.4" r="1" fill="currentColor" stroke="none"/>',
    miniPlayer: '<rect x="3.5" y="5" width="17" height="14" rx="2.6"/><rect x="12" y="12" width="6.5" height="5" rx="1.4" fill="currentColor" stroke="none"/>'
  };

  // =========================================================================
  // 1. REGISTER SCULPTED ICON PACK
  // =========================================================================
  try {
    LastWave.ui.registerIconPack({
      home: iconSvg('<path d="M3.5 11.2L12 4l8.5 7.2v7.3a2 2 0 0 1-2 2h-4v-5.5a2.5 2.5 0 0 0-5 0V20.5h-4a2 2 0 0 1-2-2v-7.3z"/>'),
      search: iconSvg('<circle cx="10.8" cy="10.8" r="6.8"/><path d="M20.5 20.5l-4.6-4.6"/>'),
      library: iconSvg('<rect x="3.5" y="4" width="4.2" height="16" rx="2"/><rect x="9.9" y="4" width="4.2" height="16" rx="2"/><path d="M16.5 5l4 14.5-3.4.9L13.1 5.9z"/>'),
      playlists: iconSvg('<path d="M4 6.5h11M4 11h8M4 15.5h6"/><path d="M18 8.5v8.2"/><circle cx="16.4" cy="18.1" r="1.9" fill="currentColor" stroke="none"/><path d="M18 8.4l3-1v2.4l-3 1"/>'),
      album: iconSvg('<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="2.6"/>'),
      artist: iconSvg('<circle cx="12" cy="8.2" r="3.7"/><path d="M4.8 20.2c.6-3.6 3.5-5.7 7.2-5.7s6.6 2.1 7.2 5.7"/>'),
      radio: iconSvg('<circle cx="12" cy="12" r="2.3" fill="currentColor" stroke="none"/><path d="M8.3 8.3a5.2 5.2 0 0 0 0 7.4M15.7 15.7a5.2 5.2 0 0 0 0-7.4"/><path d="M5.5 5.5a9.2 9.2 0 0 0 0 13M18.5 18.5a9.2 9.2 0 0 0 0-13"/>'),
      store: iconSvg('<path d="M5.4 8h13.2l-1 11.2H6.4Z"/><path d="M9 8V6.6a3 3 0 0 1 6 0V8"/>'),
      jam: iconSvg('<circle cx="9" cy="8.6" r="2.9"/><path d="M3.8 19.2c.5-2.9 2.7-4.6 5.2-4.6s4.7 1.7 5.2 4.6"/><path d="M15.6 6.4a2.6 2.6 0 0 1 0 5"/><path d="M16.6 14.9c2 .4 3.4 1.9 3.8 4.3"/>'),
      podcast: iconSvg('<rect x="9.2" y="3.6" width="5.6" height="9.6" rx="2.8"/><path d="M6.4 11.2a5.6 5.6 0 0 0 11.2 0"/><path d="M12 16.8v3.6M9.4 20.4h5.2"/>'),
      headphones: iconSvg('<path d="M4.6 15.6v-3a7.4 7.4 0 0 1 14.8 0v3"/><rect x="3.3" y="14.2" width="3.4" height="5.6" rx="1.6"/><rect x="17.3" y="14.2" width="3.4" height="5.6" rx="1.6"/>'),
      queue: iconSvg('<path d="M4 6.5h12"/><path d="M4 12h10"/><path d="M4 17.5h8"/><circle cx="18" cy="16.5" r="2.6"/>'),
      stats: iconSvg('<circle cx="12" cy="12" r="8.5"/><path d="M12 12L17.5 8.5"/><circle cx="12" cy="12" r="1.5"/>'),
      settings: iconSvg('<circle cx="12" cy="12" r="3.2"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/>'),
      lyrics: iconSvg('<rect x="4.5" y="5.5" width="15" height="13" rx="3"/><path d="M8 9.5h8M8 13h5.5"/><circle cx="16.2" cy="15.1" r="1.6" fill="currentColor" stroke="none"/>'),
      eq: iconSvg('<path d="M6 5v14M12 5v14M18 5v14"/><circle cx="6" cy="9.5" r="2" fill="currentColor" stroke="none"/><circle cx="12" cy="15" r="2" fill="currentColor" stroke="none"/><circle cx="18" cy="8" r="2" fill="currentColor" stroke="none"/>'),
      heart: iconSvg(ICONS.heart),
      play: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">' + ICONS.play + '</svg>',
      pause: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">' + ICONS.pause + '</svg>',
      next: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">' + ICONS.next + '</svg>',
      prev: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">' + ICONS.prev + '</svg>',
      shuffle: iconSvg(ICONS.shuffle),
      repeat: iconSvg(ICONS.repeat),
      repeatOne: iconSvg(ICONS.repeat + '<circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/>'),
      volume: iconSvg(ICONS.vol),
      volumeHigh: iconSvg(ICONS.vol),
      volumeLow: iconSvg('<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 9.5a3.5 3.5 0 0 1 0 5"/>'),
      volumeMute: iconSvg(ICONS.mute),
      plus: iconSvg('<path d="M12 5v14M5 12h14"/>'),
      more: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><circle cx="6" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="18" cy="12" r="1.9"/></svg>',
      expand: iconSvg('<path d="M9 4.5H4.5V9M15 4.5h4.5V9M19.5 15v4.5H15M9 19.5H4.5V15"/>'),
      miniPlayer: iconSvg('<rect x="3.5" y="5" width="17" height="14" rx="2.6"/><rect x="12" y="12" width="6.5" height="5" rx="1.4" fill="currentColor" stroke="none"/>'),
      panelLeft: iconSvg('<rect x="3.5" y="4.5" width="17" height="15" rx="2.8"/><path d="M9.5 4.5v15"/>'),
      chevronLeft: iconSvg('<path d="M14.5 5.5 8 12l6.5 6.5"/>'),
      chevronRight: iconSvg('<path d="M9.5 5.5 16 12l-6.5 6.5"/>'),
      chevronDown: iconSvg('<path d="M5.5 9.5 12 16l6.5-6.5"/>'),
      close: iconSvg('<path d="m6 6 12 12M18 6 6 18"/>'),
      check: iconSvg('<path d="m5 12.5 4.6 4.5L19 6.5"/>'),
      clock: iconSvg('<circle cx="12" cy="12" r="8.3"/><path d="M12 7.4V12l3.2 2"/>'),
      download: iconSvg('<path d="M12 4v10.5m0 0 4-4m-4 4-4-4"/><path d="M5 18.5h14"/>'),
      folder: iconSvg('<path d="M3.8 7.4A1.6 1.6 0 0 1 5.4 5.8h4l2 2.2h7.2a1.6 1.6 0 0 1 1.6 1.6v8.6a1.6 1.6 0 0 1-1.6 1.6H5.4a1.6 1.6 0 0 1-1.6-1.6Z"/>'),
      globe: iconSvg('<circle cx="12" cy="12" r="8.3"/><path d="M3.8 12h16.4M12 3.7c2.3 2.2 3.5 5.1 3.5 8.3S14.3 18.1 12 20.3C9.7 18.1 8.5 15.2 8.5 12S9.7 5.9 12 3.7Z"/>'),
      sparkles: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="m12 3 1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8L5.5 9.5l4.8-1.7Z"/></svg>',
      music: iconSvg('<path d="M9.5 17.2V6.1l9-1.8v10.6"/><circle cx="6.8" cy="17.6" r="2.7" fill="currentColor" stroke="none"/><circle cx="15.8" cy="15.5" r="2.7" fill="currentColor" stroke="none"/>'),
      addToQueue: iconSvg('<path d="M4 6.5h10M4 11h10M4 15.5h6"/><path d="M17.5 12v6M14.5 15h6"/>'),
      list: iconSvg('<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="5" cy="17.5" r="1.2" fill="currentColor" stroke="none"/>'),
      star: iconSvg('<path d="m12 4.3 2.3 4.9 5.2.7-3.8 3.7.95 5.3L12 16.4l-4.65 2.5.95-5.3-3.8-3.7 5.2-.7Z"/>'),
      trash: iconSvg('<path d="M5 7h14M9.5 7V4.8h5V7M7 7l.8 12.1h8.4L17 7M10.3 10.4v5.4M13.7 10.4v5.4"/>'),
      streamPath: iconSvg('<path d="M4 6.5h9a3 3 0 0 1 3 3v8"/><path d="m13 15 3 3 3-3"/><circle cx="4" cy="6.5" r="1.5" fill="currentColor" stroke="none"/>'),
      bubble360: iconSvg(ICONS.orbit)
    }, pluginId);
  } catch (_) {}

  // =========================================================================
  // 2. SMOOTH DYNAMIC ARTWORK COLOR EXTRACTOR & LERP
  // =========================================================================
  function parseHexRgb(hex) {
    if (!hex || typeof hex !== 'string') return null;
    var h = hex.replace('#', '').trim();
    if (h.length === 3) {
      h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    }
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16)
    ];
  }

  function rgbDist(a, b) {
    var dr = a[0] - b[0];
    var dg = a[1] - b[1];
    var db = a[2] - b[2];
    return Math.sqrt(dr * dr + dg * dg + db * db);
  }

  function mixRgb(a, b, k) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * k),
      Math.round(a[1] + (b[1] - a[1]) * k),
      Math.round(a[2] + (b[2] - a[2]) * k)
    ];
  }

  function rgbToHsl(rgb) {
    var r = rgb[0] / 255, g = rgb[1] / 255, b = rgb[2] / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    var h = 0, s = 0, l = (mx + mn) / 2;
    if (mx !== mn) {
      var d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (mx === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }

  function hslToRgb(hsl) {
    var h = hsl[0], s = hsl[1], l = hsl[2];
    function hue2rgb(p, q, t) {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    }
    var r, g, b;
    if (s === 0) {
      r = g = b = l;
    } else {
      var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      var p = 2 * l - q;
      r = hue2rgb(p, q, h + 1 / 3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1 / 3);
    }
    return [
      Math.round(clamp(r * 255, 0, 255)),
      Math.round(clamp(g * 255, 0, 255)),
      Math.round(clamp(b * 255, 0, 255))
    ];
  }

  // Push a song colour to a clear, saturated tone so it reads on the backdrop.
  // Saturation and lightness are HSL fractions from 0 to 1.
  function punchColor(rgb, satMin, lightMin, lightMax) {
    var hsl = rgbToHsl(rgb);
    hsl[1] = clamp(Math.max(hsl[1], satMin) * 1.12, 0, 0.94);
    hsl[2] = clamp(hsl[2], lightMin, lightMax);
    return hslToRgb(hsl);
  }

  function variantFallbackColors() {
    var v = root.getAttribute('data-lw-theme-variant') || 'cherry-pop';
    if (v === 'sugar-blush') {
      return {
        c1: [255, 107, 157],
        c2: [225, 29, 72],
        pal: [[255, 133, 179], [255, 46, 126], [225, 29, 72], [255, 224, 236]]
      };
    }
    if (v === 'midnight-fizz') {
      return {
        c1: [255, 23, 68],
        c2: [185, 7, 52],
        pal: [[255, 23, 68], [255, 61, 135], [185, 7, 52], [42, 10, 26]]
      };
    }
    if (v === 'lavender-haze') {
      return {
        c1: [168, 85, 247],
        c2: [109, 40, 217],
        pal: [[199, 155, 255], [168, 85, 247], [124, 58, 237], [46, 29, 74]]
      };
    }
    if (v === 'blue-raspberry') {
      return {
        c1: [56, 189, 248],
        c2: [2, 132, 199],
        pal: [[125, 211, 252], [56, 189, 248], [14, 165, 233], [20, 42, 78]]
      };
    }
    if (v === 'mint-fizz') {
      return {
        c1: [52, 211, 153],
        c2: [5, 150, 105],
        pal: [[110, 231, 183], [52, 211, 153], [16, 185, 129], [18, 58, 45]]
      };
    }
    return {
      c1: [255, 46, 126],
      c2: [255, 23, 68],
      pal: [[255, 107, 157], [255, 46, 126], [255, 23, 68], [225, 29, 72]]
    };
  }

  function applyArtCssVars() {
    var c1 = artColors.cur1;
    var c2 = artColors.cur2;
    var c3 = artColors.cur3;
    root.style.setProperty('--bg360-art1', Math.round(c1[0]) + ', ' + Math.round(c1[1]) + ', ' + Math.round(c1[2]));
    root.style.setProperty('--bg360-art2', Math.round(c2[0]) + ', ' + Math.round(c2[1]) + ', ' + Math.round(c2[2]));
    root.style.setProperty('--bg360-art3', Math.round(c3[0]) + ', ' + Math.round(c3[1]) + ', ' + Math.round(c3[2]));
  }

  function startColorTransition(c1, c2, palette) {
    artColors.tgt1 = [c1[0], c1[1], c1[2]];
    artColors.tgt2 = [c2[0], c2[1], c2[2]];
    var c3 = (palette && palette[2]) ? palette[2] : c2;
    artColors.tgt3 = [c3[0], c3[1], c3[2]];
    if (palette && palette.length) {
      artColors.palette = palette;
      paletteListeners.forEach(function (fn) {
        try { fn(palette); } catch (_) {}
      });
    }
    if (artColors.lerpRaf) cancelAnimationFrame(artColors.lerpRaf);
    var start1 = artColors.cur1.slice();
    var start2 = artColors.cur2.slice();
    var start3 = artColors.cur3.slice();
    var t0 = performance.now();
    var dur = getReducedMotion() ? 0 : 720;

    function tick(now) {
      if (isDisposed) return;
      var t = dur === 0 ? 1 : clamp((now - t0) / dur, 0, 1);
      // Cubic ease-out
      var ease = 1 - Math.pow(1 - t, 3);
      for (var i = 0; i < 3; i++) {
        artColors.cur1[i] = start1[i] + (artColors.tgt1[i] - start1[i]) * ease;
        artColors.cur2[i] = start2[i] + (artColors.tgt2[i] - start2[i]) * ease;
        artColors.cur3[i] = start3[i] + (artColors.tgt3[i] - start3[i]) * ease;
      }
      applyArtCssVars();
      if (t < 1) {
        artColors.lerpRaf = requestAnimationFrame(tick);
      } else {
        artColors.lerpRaf = 0;
      }
    }
    artColors.lerpRaf = requestAnimationFrame(tick);
  }

  var paletteListeners = [];
  function onPaletteUpdate(fn) {
    paletteListeners.push(fn);
    return function () {
      var idx = paletteListeners.indexOf(fn);
      if (idx >= 0) paletteListeners.splice(idx, 1);
    };
  }

  function sampleTrackArtwork(track) {
    var fb = variantFallbackColors();
    if (!track) {
      startColorTransition(fb.c1, fb.c2, fb.pal);
      return;
    }

    var accentRaw = parseHexRgb(track.accentColor);
    var accentRgb = accentRaw ? mixRgb(punchColor(accentRaw, 0.60, 0.42, 0.56), fb.c1, 0.15) : null;
    var url = track.artworkUrl || '';
    if (!url || typeof document === 'undefined') {
      if (accentRgb) {
        startColorTransition(accentRgb, fb.c2, [accentRgb, fb.c1, fb.c2, fb.pal[3]]);
      } else {
        startColorTransition(fb.c1, fb.c2, fb.pal);
      }
      return;
    }

    var img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = function () {
      if (isDisposed) return;
      try {
        var c = document.createElement('canvas');
        c.width = 48;
        c.height = 48;
        var ctx = c.getContext('2d');
        if (!ctx) throw new Error('no 2d');
        ctx.drawImage(img, 0, 0, 48, 48);
        var data = ctx.getImageData(0, 0, 48, 48).data;
        var candidates = [];

        for (var i = 0; i < data.length; i += 4) {
          var r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
          if (a < 180) continue;
          var mx = Math.max(r, g, b);
          var mn = Math.min(r, g, b);
          var luma = 0.299 * r + 0.587 * g + 0.114 * b;
          var sat = mx > 0 ? (mx - mn) / mx : 0;
          // Skip white, grey and black pixels so covers with white edges do not
          // wash the song colours out.
          if (luma < 24 || luma > 225 || sat < 0.16) continue;
          // Boost warm pink/red/coral tones mildly so bubblegum identity stays cohesive
          var warmth = (r > b && r > g * 0.9) ? 1.12 : 1.0;
          var score = (sat * 1.9 + 0.20) * warmth * (1 - Math.abs(luma - 135) / 190);
          candidates.push({ rgb: [r, g, b], score: score, sat: sat });
        }

        if (!candidates.length) {
          if (accentRgb) {
            startColorTransition(accentRgb, fb.c2, [accentRgb, fb.c1, fb.c2, fb.pal[3]]);
          } else {
            startColorTransition(fb.c1, fb.c2, fb.pal);
          }
          return;
        }

        candidates.sort(function (x, y) { return y.score - x.score; });
        var picked = [candidates[0].rgb];
        for (var j = 1; j < candidates.length && picked.length < 4; j++) {
          var cand = candidates[j].rgb;
          var distinct = true;
          for (var k = 0; k < picked.length; k++) {
            if (rgbDist(cand, picked[k]) < 52) {
              distinct = false;
              break;
            }
          }
          if (distinct) picked.push(cand);
        }

        // Make the song colours stronger, then pull each one a little toward
        // the variant's own pink and cherry so the bubblegum scheme stays.
        var identity = [fb.c1, fb.c2, fb.c1];
        for (var pi = 0; pi < picked.length && pi < 3; pi++) {
          var punched = punchColor(picked[pi], 0.62, 0.40, 0.56);
          picked[pi] = mixRgb(punched, identity[pi], 0.15);
        }
        var c1 = picked[0];
        var c2 = picked[1] || accentRgb || fb.c2;
        while (picked.length < 4) {
          picked.push(fb.pal[picked.length]);
        }
        startColorTransition(c1, c2, picked);
      } catch (_) {
        if (accentRgb) {
          startColorTransition(accentRgb, fb.c2, [accentRgb, fb.c1, fb.c2, fb.pal[3]]);
        } else {
          startColorTransition(fb.c1, fb.c2, fb.pal);
        }
      }
    };
    img.onerror = function () {
      if (isDisposed) return;
      if (accentRgb) {
        startColorTransition(accentRgb, fb.c2, [accentRgb, fb.c1, fb.c2, fb.pal[3]]);
      } else {
        startColorTransition(fb.c1, fb.c2, fb.pal);
      }
    };
    img.src = url;
  }

  applyArtCssVars();

  // =========================================================================
  // 3. BEAT-REACTIVE SPECTRUM BUS + FLOATING GLOSSY BUBBLE ATMOSPHERE CANVAS
  // =========================================================================
  var spectrumListeners = [];
  function onSpectrumUpdate(fn) {
    spectrumListeners.push(fn);
    return function () {
      var idx = spectrumListeners.indexOf(fn);
      if (idx >= 0) spectrumListeners.splice(idx, 1);
    };
  }

  var lastCssSpecPush = 0;
  var lastSpecVars = { bass: -1, mid: -1, high: -1, rms: -1 };
  function pushSpectrumVars(now) {
    if (now - lastCssSpecPush < 33) return;
    lastCssSpecPush = now;
    var b = spectrumState.bass, m = spectrumState.mid, h = spectrumState.high, r = spectrumState.rms;
    if (Math.abs(b - lastSpecVars.bass) > 0.004) {
      lastSpecVars.bass = b;
      root.style.setProperty('--bg360-bass', b.toFixed(3));
    }
    if (Math.abs(m - lastSpecVars.mid) > 0.004) {
      lastSpecVars.mid = m;
      root.style.setProperty('--bg360-mid', m.toFixed(3));
    }
    if (Math.abs(h - lastSpecVars.high) > 0.004) {
      lastSpecVars.high = h;
      root.style.setProperty('--bg360-high', h.toFixed(3));
    }
    if (Math.abs(r - lastSpecVars.rms) > 0.004) {
      lastSpecVars.rms = r;
      root.style.setProperty('--bg360-rms', r.toFixed(3));
    }
  }

  var specUnsub = LastWave.player.onSpectrum(function (frame) {
    if (isDisposed || !frame) return;
    var bins = frame.bins || [];
    var bassSum = 0, midSum = 0, highSum = 0;
    for (var i = 0; i < 48; i++) {
      var raw = clamp(Number(bins[i] || 0), 0, 1);
      spectrumState.bins[i] = raw;
      spectrumState.smoothBins[i] = spectrumState.smoothBins[i] * 0.56 + raw * 0.44;
      if (i < 8) bassSum += raw;
      else if (i < 26) midSum += raw;
      else highSum += raw;
    }
    spectrumState.bass = spectrumState.bass * 0.45 + (bassSum / 8) * 0.55;
    spectrumState.mid = spectrumState.mid * 0.5 + (midSum / 18) * 0.5;
    spectrumState.high = spectrumState.high * 0.5 + (highSum / 22) * 0.5;
    spectrumState.rms = spectrumState.rms * 0.45 + clamp(Number(frame.rms || 0), 0, 1) * 0.55;
    spectrumState.lastFrameAt = performance.now();

    pushSpectrumVars(spectrumState.lastFrameAt);
    for (var k = 0; k < spectrumListeners.length; k++) {
      try { spectrumListeners[k](spectrumState); } catch (_) {}
    }
  });
  unsubs.push(specUnsub);

  // Full-Window Dynamic Bubblegum & Liquid Wave Canvas
  var atmoCanvas = document.createElement('canvas');
  atmoCanvas.className = 'bg360-atmo-canvas';
  atmoCanvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(atmoCanvas);
  cleanups.push(function () {
    if (atmoCanvas.parentNode) atmoCanvas.parentNode.removeChild(atmoCanvas);
  });

  var bubbles = [];
  var fizzParticles = [];
  function initAtmosphereEntities(w, h) {
    bubbles = [];
    fizzParticles = [];
    var count = 13;
    for (var i = 0; i < count; i++) {
      var r = 24 + (i % 5) * 18 + Math.random() * 24;
      bubbles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: r,
        vx: (Math.random() - 0.5) * 0.28,
        vy: -0.18 - Math.random() * 0.28,
        phase: Math.random() * Math.PI * 2,
        tintIdx: i % 3
      });
    }
    for (var j = 0; j < 28; j++) {
      fizzParticles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.5 + Math.random() * 2.8,
        vy: -0.45 - Math.random() * 0.7,
        vx: (Math.random() - 0.5) * 0.35,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  var atmoRaf = 0;
  var atmoCtx = atmoCanvas.getContext('2d');
  var atmoLastResize = { w: 0, h: 0, dpr: 0 };
  var winW = window.innerWidth || 1280;
  var winH = window.innerHeight || 720;
  var winDpr = Math.min(window.devicePixelRatio || 1, 1.25);
  function onAtmoWindowChange() {
    winW = window.innerWidth || 1280;
    winH = window.innerHeight || 720;
    winDpr = Math.min(window.devicePixelRatio || 1, 1.25);
  }
  window.addEventListener('resize', onAtmoWindowChange);
  cleanups.push(function () { window.removeEventListener('resize', onAtmoWindowChange); });

  function syncAtmoSize() {
    var dpr = winDpr;
    var w = winW;
    var h = winH;
    if (atmoLastResize.w !== w || atmoLastResize.h !== h || atmoLastResize.dpr !== dpr) {
      atmoLastResize.w = w;
      atmoLastResize.h = h;
      atmoLastResize.dpr = dpr;
      atmoCanvas.width = Math.floor(w * dpr);
      atmoCanvas.height = Math.floor(h * dpr);
      if (atmoCtx) atmoCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!bubbles.length) initAtmosphereEntities(w, h);
    }
    return { w: w, h: h };
  }

  function renderAtmosphere(now) {
    if (isDisposed) return;
    atmoRaf = requestAnimationFrame(renderAtmosphere);

    var reduced = getReducedMotion() || !prefs.atmoEnabled;
    if (reduced || !atmoCtx) {
      if (atmoCtx && atmoCanvas.width) {
        atmoCtx.clearRect(0, 0, atmoLastResize.w || window.innerWidth, atmoLastResize.h || window.innerHeight);
      }
      return;
    }

    // Gentle decay when paused/silent so visuals breathe down smoothly
    if (now - spectrumState.lastFrameAt > 180) {
      spectrumState.bass *= 0.92;
      spectrumState.mid *= 0.92;
      spectrumState.high *= 0.92;
      spectrumState.rms *= 0.92;
      for (var b = 0; b < 48; b++) {
        spectrumState.smoothBins[b] *= 0.9;
      }
      pushSpectrumVars(now);
    }

    var dim = syncAtmoSize();
    var w = dim.w, h = dim.h;
    var ctx = atmoCtx;
    ctx.clearRect(0, 0, w, h);

    var isLight = currentVariant === 'sugar-blush';
    var bass = spectrumState.bass;
    var mid = spectrumState.mid;
    var high = spectrumState.high;
    var c1 = artColors.cur1;
    var c2 = artColors.cur2;
    var c1Str = Math.round(c1[0]) + ',' + Math.round(c1[1]) + ',' + Math.round(c1[2]);
    var c2Str = Math.round(c2[0]) + ',' + Math.round(c2[1]) + ',' + Math.round(c2[2]);
    var t = now * 0.001;

    // 1. Harmonic Liquid Ribbon Sweep across lower canvas
    ctx.save();
    ctx.beginPath();
    var baseY = h * (0.76 - bass * 0.04);
    ctx.moveTo(0, h);
    for (var x = 0; x <= w; x += 28) {
      var u = x / w;
      var binIdx = Math.min(47, Math.floor(u * 48));
      var binVal = spectrumState.smoothBins[binIdx] || 0;
      var waveY = baseY + Math.sin(u * 5.5 + t * 1.1) * (14 + bass * 28) - binVal * 46;
      ctx.lineTo(x, waveY);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    var ribGrad = ctx.createLinearGradient(0, baseY - 60, w, h);
    ribGrad.addColorStop(0, 'rgba(' + c1Str + ',' + (isLight ? 0.10 : 0.14) + ')');
    ribGrad.addColorStop(0.5, 'rgba(255,46,126,' + (isLight ? 0.12 : 0.16) + ')');
    ribGrad.addColorStop(1, 'rgba(' + c2Str + ',' + (isLight ? 0.08 : 0.12) + ')');
    ctx.fillStyle = ribGrad;
    ctx.fill();
    ctx.restore();

    // 2. Floating Glossy Bubblegum Spheres (Bass = size + slow drift)
    var speedBoost = 1 + bass * 1.85;
    var rimStroke = isLight ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.28)';
    ctx.lineCap = 'round';
    for (var i = 0; i < bubbles.length; i++) {
      var bub = bubbles[i];
      bub.x += (bub.vx + Math.sin(t * 0.7 + bub.phase) * 0.22) * speedBoost;
      bub.y += bub.vy * speedBoost;

      if (bub.y < -bub.r * 2) {
        bub.y = h + bub.r * 1.4;
        bub.x = Math.random() * w;
      }
      if (bub.x < -bub.r * 2) bub.x = w + bub.r;
      if (bub.x > w + bub.r * 2) bub.x = -bub.r;

      var rad = bub.r * (1 + bass * 0.28 + Math.sin(t * 1.4 + bub.phase) * 0.04);
      var tint = bub.tintIdx === 0 ? c1Str : (bub.tintIdx === 1 ? '255,107,157' : c2Str);
      var g = ctx.createRadialGradient(
        bub.x - rad * 0.34, bub.y - rad * 0.34, rad * 0.08,
        bub.x, bub.y, rad
      );
      g.addColorStop(0, isLight ? 'rgba(255,255,255,0.68)' : 'rgba(255,255,255,0.28)');
      g.addColorStop(0.45, 'rgba(' + tint + ',' + ((isLight ? 0.16 : 0.18) + mid * 0.1) + ')');
      g.addColorStop(0.86, 'rgba(' + tint + ',' + (isLight ? 0.22 : 0.28) + ')');
      g.addColorStop(1, 'rgba(' + tint + ',0)');

      ctx.beginPath();
      ctx.arc(bub.x, bub.y, rad, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();

      // Glossy rim specular crescent
      ctx.beginPath();
      ctx.arc(bub.x, bub.y, rad * 0.84, -Math.PI * 0.82, -Math.PI * 0.22);
      ctx.strokeStyle = rimStroke;
      ctx.lineWidth = Math.max(1.2, rad * 0.055);
      ctx.stroke();
    }

    // 3. Fizz Shimmer Micro-Droplets (Highs = quick sparkle drift)
    // One batched path and one fill per frame instead of 28 separate fills.
    var highBoost = 1 + high * 2.8;
    ctx.beginPath();
    for (var j = 0; j < fizzParticles.length; j++) {
      var fp = fizzParticles[j];
      fp.y += fp.vy * highBoost;
      fp.x += fp.vx + Math.sin(t * 3 + fp.phase) * (0.2 + high * 0.9);
      if (fp.y < -12) {
        fp.y = h + 12;
        fp.x = Math.random() * w;
      }
      var sparkle = 0.82 + 0.18 * Math.sin(t * 4 + fp.phase);
      var fr = fp.r * (1 + high * 0.65) * sparkle;
      ctx.moveTo(fp.x + fr, fp.y);
      ctx.arc(fp.x, fp.y, fr, 0, Math.PI * 2);
    }
    var fizzAlpha = clamp(0.18 + high * 0.55, 0.06, 0.85);
    ctx.globalAlpha = isLight ? fizzAlpha * 0.45 : fizzAlpha;
    ctx.fillStyle = isLight ? 'rgb(225,29,72)' : 'rgb(255,220,235)';
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  atmoRaf = requestAnimationFrame(renderAtmosphere);
  rafIds.push(atmoRaf);

  // =========================================================================
  // 4. INTERACTIVE 360° SONG CARD COMPONENT FACTORY
  // =========================================================================
  function create360SongCard(options) {
    var opts = options || {};
    var perspective = document.createElement('div');
    perspective.className = 'bg360-card-perspective';

    var card3d = document.createElement('div');
    card3d.className = 'bg360-card-3d';
    perspective.appendChild(card3d);

    // --- FRONT FACE ---
    var front = document.createElement('div');
    front.className = 'bg360-face bg360-face-front';
    card3d.appendChild(front);

    // Left: 360° Orbital Artwork + Radial Spectrum Corona + Scrubber Ring
    var orbit = document.createElement('div');
    orbit.className = 'bg360-orbit';
    front.appendChild(orbit);

    var orbitGlow = document.createElement('div');
    orbitGlow.className = 'bg360-orbit-glow';
    orbit.appendChild(orbitGlow);

    var coronaCanvas = document.createElement('canvas');
    coronaCanvas.className = 'bg360-corona-canvas';
    coronaCanvas.width = 568;
    coronaCanvas.height = 568;
    orbit.appendChild(coronaCanvas);

    var ringR = 112;
    var ringCirc = 2 * Math.PI * ringR;
    var gradId = 'bg360Grad_' + Math.random().toString(36).slice(2, 7);
    var beadId = 'bg360Bead_' + Math.random().toString(36).slice(2, 7);
    var beadHotId = 'bg360BeadHot_' + Math.random().toString(36).slice(2, 7);
    // Clean engraved dial ticks replace the old rotated degree labels.
    var tickNodes = [];
    for (var ti = 0; ti < 48; ti++) {
      var ta = (ti / 48) * Math.PI * 2 - Math.PI / 2;
      var major = ti % 12 === 0;
      var half = ti % 6 === 0 && !major;
      var inR = ringR - (major ? 20 : (half ? 15 : 11));
      var outR = ringR - 7;
      tickNodes.push(svgEl('line', {
        class: 'bg360-orbit-tick' + (major ? ' bg360-orbit-tick--major' : (half ? ' bg360-orbit-tick--half' : '')),
        x1: (128 + Math.cos(ta) * inR).toFixed(2),
        y1: (128 + Math.sin(ta) * inR).toFixed(2),
        x2: (128 + Math.cos(ta) * outR).toFixed(2),
        y2: (128 + Math.sin(ta) * outR).toFixed(2)
      }));
    }
    var orbitSvg = svgEl('svg', { class: 'bg360-orbit-ring', viewBox: '0 0 256 256' }, [
      svgEl('defs', {}, [
        svgEl('linearGradient', { id: gradId, x1: '0%', y1: '0%', x2: '100%', y2: '100%' }, [
          svgEl('stop', { offset: '0%', 'stop-color': '#ff85b3' }),
          svgEl('stop', { offset: '55%', 'stop-color': '#ff2e7e' }),
          svgEl('stop', { offset: '100%', 'stop-color': '#ff1744' })
        ]),
        svgEl('radialGradient', { id: beadId, cx: '34%', cy: '28%', r: '78%' }, [
          svgEl('stop', { offset: '0%', 'stop-color': '#ffffff' }),
          svgEl('stop', { offset: '24%', 'stop-color': 'var(--bg360-blush)' }),
          svgEl('stop', { offset: '58%', 'stop-color': 'var(--bg360-pink)' }),
          svgEl('stop', { offset: '86%', 'stop-color': 'var(--bg360-cherry)' }),
          svgEl('stop', { offset: '100%', 'stop-color': 'var(--bg360-raspberry)' })
        ]),
        svgEl('radialGradient', { id: beadHotId, cx: '34%', cy: '28%', r: '78%' }, [
          svgEl('stop', { offset: '0%', 'stop-color': '#ffffff' }),
          svgEl('stop', { offset: '26%', 'stop-color': 'var(--bg360-blush)' }),
          svgEl('stop', { offset: '60%', 'stop-color': 'var(--bg360-hot)' }),
          svgEl('stop', { offset: '88%', 'stop-color': 'var(--bg360-cherry)' }),
          svgEl('stop', { offset: '100%', 'stop-color': '#7c0624' })
        ])
      ]),
      svgEl('circle', { class: 'bg360-orbit-track', cx: '128', cy: '128', r: String(ringR), transform: 'rotate(-90 128 128)' }),
      svgEl('circle', {
        class: 'bg360-orbit-fill',
        cx: '128',
        cy: '128',
        r: String(ringR),
        transform: 'rotate(-90 128 128)',
        'stroke-dasharray': ringCirc.toFixed(2),
        'stroke-dashoffset': ringCirc.toFixed(2)
      }),
      svgEl('circle', { class: 'bg360-orbit-knob', cx: '128', cy: String(128 - ringR), r: '6' })
    ].concat(tickNodes));
    var orbitFill = orbitSvg.querySelector('.bg360-orbit-fill');
    var orbitKnob = orbitSvg.querySelector('.bg360-orbit-knob');
    orbitFill.style.stroke = 'url(#' + gradId + ')';
    var orbitQueue = svgEl('g', { class: 'bg360-orbit-queue' });
    orbitSvg.appendChild(orbitQueue);
    orbit.appendChild(orbitSvg);

    var artJewel = document.createElement('div');
    artJewel.className = 'bg360-art-jewel';
    artJewel.title = 'Open Now Playing';
    var artImg = document.createElement('img');
    artImg.alt = 'Track Artwork';
    var artSheen = document.createElement('div');
    artSheen.className = 'bg360-art-sheen';
    artJewel.appendChild(artImg);
    artJewel.appendChild(artSheen);
    artJewel.addEventListener('click', function () {
      LastWave.nav.navigate('/now-playing');
    });
    orbit.appendChild(artJewel);

    var angleTag = document.createElement('div');
    angleTag.className = 'bg360-angle-tag';
    angleTag.textContent = '000° · 360';
    orbit.appendChild(angleTag);

    // 360° Orbital Azimuth Scrubbing
    var scrubbingOrbit = false;
    function scrubOrbitFromEvent(e) {
      var rect = orbitSvg.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      var dx = e.clientX - cx;
      var dy = e.clientY - cy;
      // Top (-90deg) = 0 rad clockwise to 2*PI
      var angle = Math.atan2(dy, dx) + Math.PI / 2;
      if (angle < 0) angle += Math.PI * 2;
      var ratio = clamp(angle / (Math.PI * 2), 0, 1);
      var dur = Number(LastWave.player.getDuration() || (currentTrack && currentTrack.durationSec) || 0);
      if (dur > 0) {
        LastWave.player.seek(ratio * dur);
      }
      var deg = Math.round(ratio * 360);
      angleTag.textContent = String(deg).padStart(3, '0') + '° · 360';
    }

    orbitSvg.addEventListener('pointerdown', function (e) {
      scrubbingOrbit = true;
      try { orbitSvg.setPointerCapture(e.pointerId); } catch (_) {}
      scrubOrbitFromEvent(e);
    });
    orbitSvg.addEventListener('pointermove', function (e) {
      if (scrubbingOrbit) scrubOrbitFromEvent(e);
    });
    orbitSvg.addEventListener('pointerup', function (e) {
      scrubbingOrbit = false;
      try { orbitSvg.releasePointerCapture(e.pointerId); } catch (_) {}
    });

    // Right: Typography + Gloss Controls
    var info = document.createElement('div');
    info.className = 'bg360-info';
    front.appendChild(info);

    var metaRow = document.createElement('div');
    metaRow.className = 'bg360-meta-row';
    var stateChip = document.createElement('span');
    stateChip.className = 'bg360-chip bg360-chip--hot';
    stateChip.textContent = '360° LIVE';
    var codecChip = document.createElement('span');
    codecChip.className = 'bg360-chip';
    codecChip.textContent = 'BUBBLEGUM AUDIO';
    var bpmChip = document.createElement('span');
    bpmChip.className = 'bg360-chip';
    bpmChip.textContent = 'BASS 0%';
    metaRow.appendChild(stateChip);
    metaRow.appendChild(codecChip);
    metaRow.appendChild(bpmChip);
    info.appendChild(metaRow);

    var songTitle = document.createElement('h2');
    songTitle.className = 'bg360-song-title';
    songTitle.textContent = 'Ready for 360° Playback';
    info.appendChild(songTitle);

    var songSub = document.createElement('div');
    songSub.className = 'bg360-song-sub';
    songSub.textContent = 'Select any track from your ribbons below';
    info.appendChild(songSub);

    var controlsRow = document.createElement('div');
    controlsRow.className = 'bg360-controls-row';
    info.appendChild(controlsRow);

    var prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'bg360-gloss-btn';
    prevBtn.setAttribute('aria-label', 'Previous Track');
    setHtmlIcon(prevBtn, ICONS.prev, true);
    prevBtn.addEventListener('click', function () { LastWave.player.previous(); });

    var orbPlay = document.createElement('button');
    orbPlay.type = 'button';
    orbPlay.className = 'bg360-orb-play';
    orbPlay.setAttribute('aria-label', 'Play or Pause');
    setHtmlIcon(orbPlay, ICONS.play, true);
    orbPlay.addEventListener('click', function () { LastWave.player.togglePlay(); });

    var nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'bg360-gloss-btn';
    nextBtn.setAttribute('aria-label', 'Next Track');
    setHtmlIcon(nextBtn, ICONS.next, true);
    nextBtn.addEventListener('click', function () { LastWave.player.next(); });

    var likeBtn = document.createElement('button');
    likeBtn.type = 'button';
    likeBtn.className = 'bg360-gloss-btn';
    likeBtn.setAttribute('aria-label', 'Like Track');
    likeBtn.innerHTML = iconSvg(ICONS.heart);
    likeBtn.addEventListener('click', function () {
      if (currentTrack) {
        LastWave.library.toggleLike(currentTrack);
        syncCardControls();
      }
    });

    var flipBtn = document.createElement('button');
    flipBtn.type = 'button';
    flipBtn.className = 'bg360-gloss-btn bg360-flip-btn';
    flipBtn.setAttribute('aria-label', 'Flip song card to the back');
    flipBtn.title = '360° Flip';
    flipBtn.innerHTML = iconSvg(ICONS.flip);

    var timeLine = document.createElement('span');
    timeLine.className = 'bg360-time-line';
    timeLine.textContent = '0:00 / 0:00';

    controlsRow.appendChild(prevBtn);
    controlsRow.appendChild(orbPlay);
    controlsRow.appendChild(nextBtn);
    controlsRow.appendChild(likeBtn);
    controlsRow.appendChild(flipBtn);
    controlsRow.appendChild(timeLine);

    // --- BACK FACE (180° Telemetry + Extracted Palette + Clickable Queue) ---
    var back = document.createElement('div');
    back.className = 'bg360-face bg360-face-back';
    card3d.appendChild(back);

    var backColLeft = document.createElement('div');
    backColLeft.className = 'bg360-back-col';
    back.appendChild(backColLeft);

    var backHeadL = document.createElement('div');
    backHeadL.className = 'bg360-back-head';
    var backTitleL = document.createElement('span');
    backTitleL.className = 'bg360-kicker';
    backTitleL.textContent = 'SONIC TELEMETRY · 48 BANDS';
    var flipBackBtn = document.createElement('button');
    flipBackBtn.type = 'button';
    flipBackBtn.className = 'bg360-gloss-btn bg360-flip-btn';
    flipBackBtn.style.height = '32px';
    flipBackBtn.setAttribute('aria-label', 'Flip song card back to the front');
    flipBackBtn.title = 'Show front of song card';
    flipBackBtn.innerHTML = iconSvg(ICONS.flip);
    backHeadL.appendChild(backTitleL);
    backHeadL.appendChild(flipBackBtn);
    backColLeft.appendChild(backHeadL);

    var specBox = document.createElement('div');
    specBox.className = 'bg360-spec-box';
    var backCanvas = document.createElement('canvas');
    backCanvas.className = 'bg360-back-canvas';
    backCanvas.width = 480;
    backCanvas.height = 140;
    var paletteStrip = document.createElement('div');
    paletteStrip.className = 'bg360-palette-strip';
    specBox.appendChild(backCanvas);
    specBox.appendChild(paletteStrip);
    backColLeft.appendChild(specBox);

    var backColRight = document.createElement('div');
    backColRight.className = 'bg360-back-col';
    back.appendChild(backColRight);

    var backHeadR = document.createElement('div');
    backHeadR.className = 'bg360-back-head';
    var backTitleR = document.createElement('span');
    backTitleR.className = 'bg360-kicker';
    backTitleR.textContent = 'UP-NEXT ORBIT';
    var studioJump = document.createElement('button');
    studioJump.type = 'button';
    studioJump.className = 'bg360-pill';
    studioJump.textContent = 'OPEN 360° STUDIO';
    studioJump.addEventListener('click', function () {
      LastWave.nav.navigate('/app/bubblegum-360');
    });
    backHeadR.appendChild(backTitleR);
    if (!opts.hideStudioJump) backHeadR.appendChild(studioJump);
    backColRight.appendChild(backHeadR);

    var orbitPanel = document.createElement('div');
    orbitPanel.className = 'bg360-orbit-panel';
    var nowKicker = document.createElement('span');
    nowKicker.className = 'bg360-kicker';
    nowKicker.textContent = 'NOW PLAYING';
    var nowTitleEl = document.createElement('div');
    nowTitleEl.className = 'bg360-orbit-now-title';
    nowTitleEl.textContent = 'Nothing playing';
    var nowArtistEl = document.createElement('div');
    nowArtistEl.className = 'bg360-orbit-artist';
    nowArtistEl.textContent = 'Play a song to start the queue';
    var nextKicker = document.createElement('span');
    nextKicker.className = 'bg360-kicker bg360-orbit-next-kicker';
    nextKicker.textContent = 'UP NEXT';
    var nextTitleEl = document.createElement('div');
    nextTitleEl.className = 'bg360-orbit-next-title';
    nextTitleEl.textContent = 'End of queue';
    var nextArtistEl = document.createElement('div');
    nextArtistEl.className = 'bg360-orbit-artist';
    nextArtistEl.textContent = '';
    var orbitHint = document.createElement('div');
    orbitHint.className = 'bg360-orbit-hint';
    orbitHint.textContent = 'Dots around the ring mark the next songs. Click one to jump.';
    orbitPanel.appendChild(nowKicker);
    orbitPanel.appendChild(nowTitleEl);
    orbitPanel.appendChild(nowArtistEl);
    orbitPanel.appendChild(nextKicker);
    orbitPanel.appendChild(nextTitleEl);
    orbitPanel.appendChild(nextArtistEl);
    orbitPanel.appendChild(orbitHint);
    backColRight.appendChild(orbitPanel);

    var isFlipped = false;
    function toggleFlip() {
      isFlipped = !isFlipped;
      card3d.classList.toggle('is-flipped', isFlipped);
      if (isFlipped) renderOrbitQueue();
    }
    flipBtn.addEventListener('click', toggleFlip);
    flipBackBtn.addEventListener('click', toggleFlip);

    // 3D Pointer Tilt + Gloss Highlight Coordinates
    perspective.addEventListener('pointermove', function (e) {
      if (!prefs.tiltEnabled || getReducedMotion()) return;
      var rect = perspective.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var nx = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      var ny = clamp((e.clientY - rect.top) / rect.height, 0, 1);
      var ry = (nx - 0.5) * 10;
      var rx = (0.5 - ny) * 7;
      card3d.classList.add('is-tilting');
      card3d.style.setProperty('--bg360-ry', ry.toFixed(2) + 'deg');
      card3d.style.setProperty('--bg360-rx', rx.toFixed(2) + 'deg');
      card3d.style.setProperty('--bg360-mx', Math.round(nx * 100) + '%');
      card3d.style.setProperty('--bg360-my', Math.round(ny * 100) + '%');
    });
    perspective.addEventListener('pointerleave', function () {
      card3d.classList.remove('is-tilting');
      card3d.style.setProperty('--bg360-ry', '0deg');
      card3d.style.setProperty('--bg360-rx', '0deg');
      card3d.style.setProperty('--bg360-mx', '50%');
      card3d.style.setProperty('--bg360-my', '30%');
    });

    function renderPaletteDots(pal) {
      paletteStrip.innerHTML = '';
      var lbl = document.createElement('span');
      lbl.className = 'bg360-chip';
      lbl.textContent = 'SONG PALETTE';
      paletteStrip.appendChild(lbl);
      var list = pal || artColors.palette;
      for (var i = 0; i < list.length; i++) {
        var dot = document.createElement('span');
        dot.className = 'bg360-swatch-dot';
        dot.style.backgroundColor = 'rgb(' + Math.round(list[i][0]) + ',' + Math.round(list[i][1]) + ',' + Math.round(list[i][2]) + ')';
        dot.title = 'RGB(' + Math.round(list[i][0]) + ', ' + Math.round(list[i][1]) + ', ' + Math.round(list[i][2]) + ')';
        paletteStrip.appendChild(dot);
      }
    }

    var cardTimers = [];
    var cardTurnTimer = 0;
    var cardSweepToken = 0;
    var cardLastKey = '__none__';
    var lastOrbitCurId = '';
    var lastOrbitCurIdx = -1;
    var ORBIT_SLOTS = 8;
    var ORBIT_R = 119;

    function renderOrbitQueue() {
      var live = null;
      try { live = LastWave.player.getQueue(); } catch (_) {}
      var q = live && live.length ? live : (queueCache || []);
      if (q.length) queueCache = q;
      var curId = currentTrack && (currentTrack.id || currentTrack.videoId);
      var curIdx = -1;
      if (curId) {
        for (var ci = 0; ci < q.length; ci++) {
          var qi = q[ci];
          if (qi && (qi.id === curId || qi.videoId === curId)) { curIdx = ci; break; }
        }
      }
      var start = curIdx >= 0 ? curIdx : 0;
      var nextItem = (curIdx >= 0 && curIdx + 1 < q.length) ? q[curIdx + 1] : null;

      nowTitleEl.textContent = currentTrack ? (currentTrack.title || 'Untitled Track') : 'Nothing playing';
      nowArtistEl.textContent = currentTrack
        ? ([currentTrack.artist, currentTrack.album].filter(Boolean).join(' · ') || 'LastWave Stream')
        : 'Play a song to start the queue';
      nextTitleEl.textContent = nextItem ? (nextItem.title || 'Untitled') : 'End of queue';
      nextArtistEl.textContent = nextItem ? (nextItem.artist || '') : '';

      orbitQueue.innerHTML = '';
      if (!q.length) {
        lastOrbitCurId = '';
        lastOrbitCurIdx = -1;
        return;
      }
      var count = Math.min(q.length - start, ORBIT_SLOTS);
      for (var i = 0; i < count; i++) {
        (function (slot, idx, item) {
          if (!item) return;
          var a = (slot / ORBIT_SLOTS) * Math.PI * 2 - Math.PI / 2;
          var cx = 128 + Math.cos(a) * ORBIT_R;
          var cy = 128 + Math.sin(a) * ORBIT_R;
          var isCur = slot === 0;
          var beadR = isCur ? 8 : 5.6;
          var stemX = 128 + Math.cos(a) * (ORBIT_R - beadR * 0.4);
          var stemY = 128 + Math.sin(a) * (ORBIT_R - beadR * 0.4);
          var dot = svgEl('g', {
            class: 'bg360-orbit-marker' + (isCur ? ' is-cur' : ''),
            tabindex: '0',
            role: 'button',
            'aria-label': 'Play ' + (item.title || 'Untitled') + (item.artist ? ' by ' + item.artist : '')
          }, [
            svgEl('title', {}, [document.createTextNode((item.title || 'Untitled') + (item.artist ? ' — ' + item.artist : ''))]),
            svgEl('line', {
              class: 'bg360-orbit-spoke',
              x1: '128',
              y1: '128',
              x2: stemX.toFixed(2),
              y2: stemY.toFixed(2)
            }),
            svgEl('circle', {
              class: 'bg360-orbit-hit',
              cx: cx.toFixed(2),
              cy: cy.toFixed(2),
              r: String(beadR + 7)
            }),
            svgEl('circle', {
              class: 'bg360-orbit-bead',
              cx: cx.toFixed(2),
              cy: cy.toFixed(2),
              r: String(beadR),
              fill: 'url(#' + (isCur ? beadHotId : beadId) + ')'
            }),
            svgEl('circle', {
              class: 'bg360-orbit-bead-rim',
              cx: cx.toFixed(2),
              cy: cy.toFixed(2),
              r: String(beadR),
              fill: 'none',
              stroke: 'rgba(255,255,255,0.62)',
              'stroke-width': isCur ? '1.4' : '1'
            }),
            svgEl('ellipse', {
              class: 'bg360-orbit-shine',
              cx: (cx - beadR * 0.32).toFixed(2),
              cy: (cy - beadR * 0.38).toFixed(2),
              rx: (beadR * 0.34).toFixed(2),
              ry: (beadR * 0.22).toFixed(2),
              fill: '#ffffff',
              opacity: '0.9'
            })
          ]);
          var jump = function () { LastWave.player.playAt(idx); };
          dot.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
          dot.addEventListener('click', function (e) {
            e.stopPropagation();
            jump();
          });
          dot.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
              e.preventDefault();
              e.stopPropagation();
              jump();
            }
          });
          orbitQueue.appendChild(dot);
        })(i, start + i, q[start + i]);
      }

      // One turn of the ring when the song changes, so the next marker comes to the front.
      // Next song: turn anticlockwise. Previous song: turn clockwise.
      if (curId && lastOrbitCurId && curId !== lastOrbitCurId && curIdx >= 0 && !getReducedMotion()) {
        var goBack = lastOrbitCurIdx >= 0 && curIdx < lastOrbitCurIdx;
        orbitQueue.classList.remove('is-turning', 'is-turning-back');
        void orbitQueue.getBoundingClientRect();
        orbitQueue.classList.toggle('is-turning-back', goBack);
        orbitQueue.classList.add('is-turning');
        if (cardTurnTimer) clearTimeout(cardTurnTimer);
        cardTurnTimer = setTimeout(function () {
          orbitQueue.classList.remove('is-turning', 'is-turning-back');
        }, 760);
      }
      lastOrbitCurId = curId || '';
      lastOrbitCurIdx = curIdx;
    }

    function syncCardControls() {
      var playing = !!LastWave.player.isPlaying();
      setHtmlIcon(orbPlay, playing ? ICONS.pause : ICONS.play, true);
      stateChip.textContent = playing ? '360° PLAYING' : '360° STANDBY';

      var liked = currentTrack ? !!LastWave.library.isLiked(currentTrack.id || currentTrack.videoId) : false;
      likeBtn.classList.toggle('is-active', liked);
      likeBtn.innerHTML = (liked
        ? '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor">' + ICONS.heart + '</svg>'
        : iconSvg(ICONS.heart));
    }

    function runArtworkSweep() {
      var token = ++cardSweepToken;
      function start() {
        if (token !== cardSweepToken || isDisposed) return;
        artJewel.classList.remove('is-sweeping');
        void artJewel.offsetWidth;
        artJewel.classList.add('is-sweeping');
        cardTimers.push(setTimeout(function () {
          artJewel.classList.remove('is-sweeping');
        }, 760));
      }
      if (artImg.complete && artImg.naturalWidth) start();
      else artImg.addEventListener('load', start, { once: true });
    }

    function syncCardTrack(track) {
      var key = track ? (track.id || track.videoId || '') + '|' + (track.artworkUrl || '') : '';
      var changed = key !== cardLastKey;
      var hadTrack = cardLastKey !== '__none__' && cardLastKey !== '';
      cardLastKey = key;
      if (!track) {
        songTitle.textContent = 'Ready for 360° Playback';
        songSub.textContent = 'Pick any mix below or drop straight into Studio';
        codecChip.textContent = 'BUBBLEGUM OS';
        artImg.removeAttribute('src');
        artJewel.classList.remove('is-sweeping');
        syncCardControls();
        renderOrbitQueue();
        return;
      }
      songTitle.textContent = track.title || 'Untitled Track';
      songSub.textContent = [track.artist, track.album].filter(Boolean).join(' · ') || 'LastWave Stream';
      var specs = [];
      if (track.codec) specs.push(String(track.codec).toUpperCase());
      if (track.sampleRateHz) specs.push(Math.round(track.sampleRateHz / 1000) + 'kHz');
      codecChip.textContent = specs.length ? specs.join(' · ') : 'HI-FI STREAM';
      if (track.artworkUrl) {
        if (artImg.getAttribute('src') !== track.artworkUrl) artImg.src = track.artworkUrl;
        if (changed && hadTrack && !getReducedMotion()) runArtworkSweep();
      } else {
        artImg.removeAttribute('src');
      }
      syncCardControls();
      renderOrbitQueue();
    }

    function syncCardProgress(pos, dur) {
      var d = Number(dur || (currentTrack && currentTrack.durationSec) || 0);
      var p = clamp(Number(pos || 0), 0, d || 999999);
      var ratio = d > 0 ? clamp(p / d, 0, 1) : 0;
      orbitFill.style.strokeDashoffset = (ringCirc * (1 - ratio)).toFixed(2);
      var radAngle = ratio * Math.PI * 2 - Math.PI / 2;
      orbitKnob.setAttribute('cx', (128 + Math.cos(radAngle) * ringR).toFixed(2));
      orbitKnob.setAttribute('cy', (128 + Math.sin(radAngle) * ringR).toFixed(2));
      if (!scrubbingOrbit) {
        angleTag.textContent = String(Math.round(ratio * 360)).padStart(3, '0') + '° · 360';
      }
      timeLine.textContent = formatTime(p) + ' / ' + formatTime(d);
    }

    // Draw Corona + Back Canvas at animation cadence while attached to DOM
    var coronaCtx = coronaCanvas.getContext('2d');
    var backCtx = backCanvas.getContext('2d');
    var localRaf = 0;
    var lastBassPct = -1;

    function drawCardVisuals(now) {
      if (isDisposed) return;
      localRaf = requestAnimationFrame(drawCardVisuals);
      if (!perspective.isConnected) return;

      var bassPct = Math.round(spectrumState.bass * 100);
      if (bassPct !== lastBassPct) {
        lastBassPct = bassPct;
        bpmChip.textContent = 'BASS ' + bassPct + '%';
      }

      // Radial 48-Band Corona on Front Face
      if (coronaCtx) {
        var cw = coronaCanvas.width;
        var ch = coronaCanvas.height;
        coronaCtx.clearRect(0, 0, cw, ch);
        var cx = cw / 2, cy = ch / 2;
        var innerR = 204;
        var t = now * 0.002;
        var bins = spectrumState.smoothBins;
        var playing = getCachedPlaying();

        for (var i = 0; i < 48; i++) {
          var a = (i / 48) * Math.PI * 2 - Math.PI / 2;
          var val = bins[i] || 0;
          if (!playing && !getReducedMotion()) {
            val = Math.max(val, 0.08 + 0.05 * Math.sin(t + i * 0.35));
          }
          var len = 10 + val * 58;
          var x1 = cx + Math.cos(a) * innerR;
          var y1 = cy + Math.sin(a) * innerR;
          var x2 = cx + Math.cos(a) * (innerR + len);
          var y2 = cy + Math.sin(a) * (innerR + len);

          coronaCtx.beginPath();
          coronaCtx.moveTo(x1, y1);
          coronaCtx.lineTo(x2, y2);
          coronaCtx.lineCap = 'round';
          coronaCtx.lineWidth = 4.5 + val * 3;
          coronaCtx.strokeStyle = i % 3 === 0
            ? 'rgba(' + Math.round(artColors.cur1[0]) + ',' + Math.round(artColors.cur1[1]) + ',' + Math.round(artColors.cur1[2]) + ',' + (0.48 + val * 0.5) + ')'
            : 'rgba(255,46,126,' + (0.42 + val * 0.55) + ')';
          coronaCtx.stroke();
        }
      }

      // Back Face Dual Telemetry Bars (only draw when flipped to save GPU!)
      if (isFlipped && backCtx) {
        var bw = backCanvas.width, bh = backCanvas.height;
        backCtx.clearRect(0, 0, bw, bh);
        var slotW = bw / 48;
        for (var k = 0; k < 48; k++) {
          var amp = Math.max(0.06, spectrumState.smoothBins[k] || 0);
          var barH = amp * (bh - 22);
          var bx = k * slotW + 2;
          var by = bh - barH - 6;
          var grad = backCtx.createLinearGradient(0, by, 0, bh - 6);
          grad.addColorStop(0, '#ff85b3');
          grad.addColorStop(0.55, '#ff2e7e');
          grad.addColorStop(1, '#ff1744');
          backCtx.fillStyle = grad;
          backCtx.beginPath();
          if (backCtx.roundRect) {
            backCtx.roundRect(bx, by, Math.max(3, slotW - 3), barH, 4);
          } else {
            backCtx.rect(bx, by, Math.max(3, slotW - 3), barH);
          }
          backCtx.fill();
        }
      }
    }
    localRaf = requestAnimationFrame(drawCardVisuals);
    rafIds.push(localRaf);

    var unsubPal = onPaletteUpdate(renderPaletteDots);
    unsubs.push(unsubPal);
    renderPaletteDots(artColors.palette);

    return {
      el: perspective,
      syncTrack: syncCardTrack,
      syncControls: syncCardControls,
      syncProgress: syncCardProgress,
      syncQueue: renderOrbitQueue,
      destroy: function () {
        cancelAnimationFrame(localRaf);
        for (var ti = 0; ti < cardTimers.length; ti++) clearTimeout(cardTimers[ti]);
        cardTimers = [];
        if (cardTurnTimer) clearTimeout(cardTurnTimer);
      }
    };
  }

  // =========================================================================
  // 4b. OPTIONAL 360° ROTATING ALBUM CARD MODE (TRUE CSS 3D OBJECT)
  // =========================================================================
  function createSpinCard() {
    var wrap = document.createElement('div');
    wrap.className = 'bg360-spin-stage';
    wrap.setAttribute('data-bg360-ui', 'spin-card');

    var scene = document.createElement('div');
    scene.className = 'bg360-spin-scene';
    scene.tabIndex = 0;
    scene.setAttribute('role', 'group');
    scene.setAttribute('aria-label', '360 degree rotating album card. Drag it or use the left and right arrow keys to turn it.');
    wrap.appendChild(scene);

    var glow = document.createElement('div');
    glow.className = 'bg360-spin-glow';
    scene.appendChild(glow);

    var shadow = document.createElement('div');
    shadow.className = 'bg360-spin-shadow';
    scene.appendChild(shadow);

    // --- SIDE WINGS: 3D cards for the previous and next song ---
    var WING_WORDS = { prev: 'PREV', next: 'NEXT' };
    function makeWing(side) {
      var wing = document.createElement('div');
      wing.className = 'bg360-spin-wing bg360-spin-wing-' + side;
      wing.setAttribute('data-bg360-ui', 'spin-wing-' + side);
      wing.setAttribute('role', 'button');
      wing.tabIndex = 0;
      var fallback = document.createElement('div');
      fallback.className = 'bg360-spin-wing-fallback';
      wing.appendChild(fallback);
      var wImg = document.createElement('img');
      wImg.className = 'bg360-spin-wing-art';
      wImg.alt = '';
      wImg.draggable = false;
      wing.appendChild(wImg);
      var wSheen = document.createElement('div');
      wSheen.className = 'bg360-spin-wing-sheen';
      wing.appendChild(wSheen);
      var wRim = document.createElement('div');
      wRim.className = 'bg360-spin-wing-rim';
      wing.appendChild(wRim);
      var wCap = document.createElement('div');
      wCap.className = 'bg360-spin-wing-cap';
      var wKick = document.createElement('span');
      wKick.className = 'bg360-spin-wing-kicker';
      wKick.textContent = WING_WORDS[side];
      var wLabel = document.createElement('span');
      wLabel.className = 'bg360-spin-wing-title';
      wCap.appendChild(wKick);
      wCap.appendChild(wLabel);
      wing.appendChild(wCap);
      var go = function () {
        if (wing.classList.contains('is-empty')) return;
        if (side === 'prev') LastWave.player.previous();
        else LastWave.player.next();
      };
      wing.addEventListener('click', go);
      wing.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          e.stopPropagation();
          go();
        }
      });
      return { el: wing, img: wImg, label: wLabel, key: '__init__' };
    }
    var prevWing = makeWing('prev');
    scene.appendChild(prevWing.el);
    var nextWing = makeWing('next');
    scene.appendChild(nextWing.el);

    var object = document.createElement('div');
    object.className = 'bg360-spin-object';
    scene.appendChild(object);

    // Solid thickness: stacked rounded slabs between the two faces.
    var HALF_T = 9; // px; total thickness is 18px (see .bg360-spin-object --spin-thick)
    var SLABS = 7;
    for (var s = 1; s < SLABS; s++) {
      var slab = document.createElement('div');
      slab.className = 'bg360-spin-slab';
      var z = -HALF_T + (2 * HALF_T * s) / SLABS;
      slab.style.transform = 'translateZ(' + z.toFixed(2) + 'px)';
      object.appendChild(slab);
    }

    // --- FRONT FACE: artwork-led ---
    var front = document.createElement('div');
    front.className = 'bg360-spin-face bg360-spin-front';
    object.appendChild(front);

    var frontFallback = document.createElement('div');
    frontFallback.className = 'bg360-spin-art-fallback';
    front.appendChild(frontFallback);

    var artImg = document.createElement('img');
    artImg.className = 'bg360-spin-art';
    artImg.alt = 'Album artwork';
    artImg.draggable = false;
    front.appendChild(artImg);

    var frontSheen = document.createElement('div');
    frontSheen.className = 'bg360-spin-sheen';
    front.appendChild(frontSheen);

    var frontRim = document.createElement('div');
    frontRim.className = 'bg360-spin-rim';
    front.appendChild(frontRim);

    var frontTag = document.createElement('span');
    frontTag.className = 'bg360-spin-tag';
    frontTag.textContent = 'BUBBLEGUM 360';
    front.appendChild(frontTag);

    front.addEventListener('dblclick', function () {
      LastWave.player.togglePlay();
    });
    front.title = 'Double-click to play or pause';

    // --- BACK FACE: designed reverse side ---
    var back = document.createElement('div');
    back.className = 'bg360-spin-face bg360-spin-back';
    object.appendChild(back);

    var backGrooves = document.createElement('div');
    backGrooves.className = 'bg360-spin-grooves';
    back.appendChild(backGrooves);

    var backDisc = document.createElement('div');
    backDisc.className = 'bg360-spin-back-disc';
    back.appendChild(backDisc);

    var backInner = document.createElement('div');
    backInner.className = 'bg360-spin-back-inner';
    back.appendChild(backInner);

    var backKicker = document.createElement('div');
    backKicker.className = 'bg360-spin-back-kicker';
    backKicker.textContent = 'SIDE B · 360°';
    backInner.appendChild(backKicker);

    var backTitle = document.createElement('div');
    backTitle.className = 'bg360-spin-back-title';
    backTitle.textContent = 'Ready to Spin';
    backInner.appendChild(backTitle);

    var backArtist = document.createElement('div');
    backArtist.className = 'bg360-spin-back-artist';
    backArtist.textContent = 'Pick a track from your library';
    backInner.appendChild(backArtist);

    var backChips = document.createElement('div');
    backChips.className = 'bg360-spin-back-chips';
    var chipCodec = document.createElement('span');
    chipCodec.className = 'bg360-chip';
    chipCodec.textContent = 'LASTWAVE';
    var chipTime = document.createElement('span');
    chipTime.className = 'bg360-chip';
    chipTime.textContent = '0:00';
    backChips.appendChild(chipCodec);
    backChips.appendChild(chipTime);
    backInner.appendChild(backChips);

    var backDots = document.createElement('div');
    backDots.className = 'bg360-spin-back-dots';
    backInner.appendChild(backDots);

    var backFoot = document.createElement('div');
    backFoot.className = 'bg360-spin-back-foot';
    backFoot.textContent = 'LASTWAVE · ROTATING ALBUM CARD';
    backInner.appendChild(backFoot);

    var backSheen = document.createElement('div');
    backSheen.className = 'bg360-spin-sheen';
    back.appendChild(backSheen);

    // --- CONTROLS ---
    var controls = document.createElement('div');
    controls.className = 'bg360-spin-controls';
    wrap.appendChild(controls);

    var pauseBtn = document.createElement('button');
    pauseBtn.type = 'button';
    pauseBtn.className = 'bg360-gloss-btn bg360-spin-pause';
    pauseBtn.textContent = 'Pause Spin';
    pauseBtn.setAttribute('aria-pressed', 'false');
    controls.appendChild(pauseBtn);

    var speedGroup = document.createElement('div');
    speedGroup.className = 'bg360-spin-speed';
    speedGroup.setAttribute('role', 'group');
    speedGroup.setAttribute('aria-label', 'Rotation speed');
    var speedBtns = {};
    [0.5, 1, 2].forEach(function (sp) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'bg360-gloss-btn bg360-spin-speed-btn';
      b.textContent = sp + '×';
      b.setAttribute('aria-pressed', prefs.spinSpeed === sp ? 'true' : 'false');
      b.addEventListener('click', function () {
        prefs.spinSpeed = sp;
        storage.set('spinSpeed', sp);
        syncSpinControls();
      });
      speedBtns[sp] = b;
      speedGroup.appendChild(b);
    });
    controls.appendChild(speedGroup);

    var angleLabel = document.createElement('span');
    angleLabel.className = 'bg360-spin-hint';
    angleLabel.textContent = 'Drag to turn · 000°';
    controls.appendChild(angleLabel);

    // --- ROTATION STATE ---
    var angle = 0;
    var boost = 0;
    var dragging = false;
    var dragX = 0;
    var lastFrame = 0;
    var lastTrackKey = '__none__';
    var timers = [];
    var spinRaf = 0;
    var destroyed = false;
    // Cursor reaction (smoothed in the spin loop; transform/opacity only)
    var tiltCur = 0;
    var tiltTgt = 0;
    var glareXCur = 0;
    var glareYCur = 0;
    var glareXTgt = 0;
    var glareYTgt = 0;
    var hoverCur = 0;
    var hoverTgt = 0;

    function clearTimers() {
      for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
      timers = [];
    }

    function runSpinSweep() {
      front.classList.remove('is-sweeping');
      void front.offsetWidth;
      front.classList.add('is-sweeping');
      timers.push(setTimeout(function () {
        if (!destroyed && !isDisposed) front.classList.remove('is-sweeping');
      }, 760));
    }

    function syncSpinControls() {
      var reduced = getReducedMotion();
      var off = prefs.spinPaused || reduced;
      pauseBtn.textContent = prefs.spinPaused ? 'Resume Spin' : (reduced ? 'Spin Paused' : 'Pause Spin');
      pauseBtn.setAttribute('aria-pressed', prefs.spinPaused ? 'true' : 'false');
      pauseBtn.classList.toggle('is-active', !off);
      pauseBtn.title = reduced ? 'Auto spin is off because reduced motion or performance mode is on. Drag still works.' : '';
      Object.keys(speedBtns).forEach(function (k) {
        var on = Number(k) === prefs.spinSpeed;
        speedBtns[k].classList.toggle('is-active', on);
        speedBtns[k].setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }

    pauseBtn.addEventListener('click', function () {
      prefs.spinPaused = !prefs.spinPaused;
      storage.set('spinPaused', prefs.spinPaused);
      syncSpinControls();
    });

    function resetCursorTilt() {
      tiltTgt = 0;
      glareXTgt = 0;
      glareYTgt = 0;
      hoverTgt = 0;
    }
    var rectCache = null;
    var rectCacheAt = 0;
    function getSceneRect() {
      var now = performance.now();
      if (!rectCache || now - rectCacheAt > 250) {
        rectCache = scene.getBoundingClientRect();
        rectCacheAt = now;
      }
      return rectCache;
    }
    function trackCursor(e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (!prefs.tiltEnabled || getReducedMotion()) {
        resetCursorTilt();
        return;
      }
      var rect = getSceneRect();
      if (!rect.width || !rect.height) return;
      var nx = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      var ny = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      tiltTgt = ny * 6;
      glareXTgt = nx;
      glareYTgt = ny;
      hoverTgt = 1;
    }
    function pointerDown(e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true;
      dragX = e.clientX;
      scene.classList.add('is-dragging');
      trackCursor(e);
      try { scene.setPointerCapture(e.pointerId); } catch (_) {}
    }
    function pointerMove(e) {
      trackCursor(e);
      if (!dragging) return;
      var dx = e.clientX - dragX;
      dragX = e.clientX;
      angle += dx * 0.55;
    }
    function pointerUp(e) {
      if (!dragging) return;
      dragging = false;
      scene.classList.remove('is-dragging');
      try { scene.releasePointerCapture(e.pointerId); } catch (_) {}
    }
    scene.addEventListener('pointerdown', pointerDown);
    scene.addEventListener('pointermove', pointerMove);
    scene.addEventListener('pointerup', pointerUp);
    scene.addEventListener('pointercancel', pointerUp);
    scene.addEventListener('pointerleave', function () {
      if (!dragging) resetCursorTilt();
    });
    scene.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') {
        angle -= 15;
        e.preventDefault();
      } else if (e.key === 'ArrowRight') {
        angle += 15;
        e.preventDefault();
      } else if (e.key === ' ' || e.key === 'Enter') {
        LastWave.player.togglePlay();
        e.preventDefault();
      }
    });

    // Last values written to CSS: skip unchanged writes so idle frames cost nothing.
    var spinPrev = { angle: null, tilt: null, shadow: null, sheen: null, face: null, gx: null, gy: null, hover: null };
    var lastLabelAt = 0;
    var lastLabelDeg = -1;
    function spinFrame(now) {
      if (destroyed || isDisposed) return;
      spinRaf = requestAnimationFrame(spinFrame);
      if (!wrap.isConnected || wrap.style.display === 'none') {
        lastFrame = now;
        return;
      }
      var dt = lastFrame ? Math.min(0.2, (now - lastFrame) / 1000) : 0;
      lastFrame = now;
      var reduced = getReducedMotion();
      var autoSpeed = prefs.spinSpeed * 48; // 1x = 48 deg/s (7.5 s per full turn)

      if (!dragging && !prefs.spinPaused && !reduced) {
        angle += autoSpeed * dt;
      }
      if (boost > 0) {
        if (!reduced) angle += boost * dt;
        boost = Math.max(0, boost - 360 * dt);
      }

      // Smooth cursor follow. Exponential ease works the same at any frame rate.
      if (!prefs.tiltEnabled || reduced) resetCursorTilt();
      var follow = dt > 0 ? 1 - Math.exp(-dt * 14) : 0;
      tiltCur += (tiltTgt - tiltCur) * follow;
      glareXCur += (glareXTgt - glareXCur) * follow;
      glareYCur += (glareYTgt - glareYCur) * follow;
      hoverCur += (hoverTgt - hoverCur) * follow;
      if (tiltTgt === 0 && Math.abs(tiltCur) < 0.01) tiltCur = 0;
      if (glareXTgt === 0 && Math.abs(glareXCur) < 0.001) glareXCur = 0;
      if (glareYTgt === 0 && Math.abs(glareYCur) < 0.001) glareYCur = 0;
      if (hoverTgt === 0 && hoverCur < 0.002) hoverCur = 0;

      var rad = angle * Math.PI / 180;
      var c = Math.cos(rad);
      if (spinPrev.angle == null || Math.abs(angle - spinPrev.angle) > 0.005) {
        spinPrev.angle = angle;
        object.style.setProperty('--spin-angle', angle.toFixed(2) + 'deg');
      }
      if (spinPrev.tilt == null || Math.abs(tiltCur - spinPrev.tilt) > 0.02) {
        spinPrev.tilt = tiltCur;
        object.style.setProperty('--spin-tilt', tiltCur.toFixed(2) + 'deg');
      }
      var shadowV = 0.62 + 0.38 * Math.abs(c);
      if (spinPrev.shadow == null || Math.abs(shadowV - spinPrev.shadow) > 0.002) {
        spinPrev.shadow = shadowV;
        wrap.style.setProperty('--spin-shadow', shadowV.toFixed(3));
      }
      var sheenV = clamp(50 + Math.sin(rad) * 42 + glareXCur * 18 * hoverCur, 8, 92);
      if (spinPrev.sheen == null || Math.abs(sheenV - spinPrev.sheen) > 0.1) {
        spinPrev.sheen = sheenV;
        wrap.style.setProperty('--spin-sheen', sheenV.toFixed(1) + '%');
      }
      var faceV = Math.abs(c);
      if (spinPrev.face == null || Math.abs(faceV - spinPrev.face) > 0.002) {
        spinPrev.face = faceV;
        wrap.style.setProperty('--spin-face', faceV.toFixed(3));
      }
      var gxV = glareXCur * 14 * hoverCur;
      if (spinPrev.gx == null || Math.abs(gxV - spinPrev.gx) > 0.02) {
        spinPrev.gx = gxV;
        wrap.style.setProperty('--spin-glow-x', gxV.toFixed(2) + 'px');
      }
      var gyV = glareYCur * 10 * hoverCur;
      if (spinPrev.gy == null || Math.abs(gyV - spinPrev.gy) > 0.02) {
        spinPrev.gy = gyV;
        wrap.style.setProperty('--spin-glow-y', gyV.toFixed(2) + 'px');
      }
      if (spinPrev.hover == null || Math.abs(hoverCur - spinPrev.hover) > 0.002) {
        spinPrev.hover = hoverCur;
        wrap.style.setProperty('--spin-hover', hoverCur.toFixed(3));
      }

      var deg = Math.round(((angle % 360) + 360) % 360);
      if (deg === 360) deg = 0;
      // Label text changes at most every 80 ms to avoid layout work on every frame.
      if (deg !== lastLabelDeg && now - lastLabelAt > 80) {
        lastLabelDeg = deg;
        lastLabelAt = now;
        angleLabel.textContent = 'Drag to turn · ' + String(deg).padStart(3, '0') + '°';
      }
    }
    spinRaf = requestAnimationFrame(spinFrame);
    rafIds.push(spinRaf);

    function renderBackDots() {
      backDots.innerHTML = '';
      var pal = artColors.palette || [];
      for (var i = 0; i < Math.min(pal.length, 4); i++) {
        var dot = document.createElement('span');
        dot.className = 'bg360-swatch-dot';
        dot.style.backgroundColor = 'rgb(' + Math.round(pal[i][0]) + ',' + Math.round(pal[i][1]) + ',' + Math.round(pal[i][2]) + ')';
        backDots.appendChild(dot);
      }
    }
    var unsubSpinPal = onPaletteUpdate(renderBackDots);
    unsubs.push(unsubSpinPal);
    renderBackDots();

    function updateWing(wing, track, side, animate) {
      var key = track ? (track.id || track.videoId || '') + '|' + (track.artworkUrl || '') : '';
      if (key === wing.key) return;
      var hadWing = wing.key !== '__init__' && wing.key !== '';
      wing.key = key;
      var el = wing.el;
      el.classList.remove('is-entering');
      if (!track) {
        el.classList.add('is-empty');
        el.setAttribute('aria-label', side === 'prev' ? 'No previous song' : 'No next song');
        el.title = '';
        wing.img.removeAttribute('src');
        wing.label.textContent = '';
        return;
      }
      el.classList.remove('is-empty');
      var tName = track.title || 'Untitled Track';
      el.setAttribute('aria-label', (side === 'prev' ? 'Play previous song: ' : 'Play next song: ') + tName + (track.artist ? ' by ' + track.artist : ''));
      el.title = side === 'prev' ? 'Play previous song' : 'Play next song';
      wing.label.textContent = tName;
      if (track.artworkUrl) {
        if (wing.img.getAttribute('src') !== track.artworkUrl) wing.img.src = track.artworkUrl;
        el.classList.remove('is-noart');
      } else {
        wing.img.removeAttribute('src');
        el.classList.add('is-noart');
      }
      if (animate && !getReducedMotion() && wrap.style.display !== 'none') {
        // Restart the slide-in so the new side card moves in smoothly.
        void el.offsetWidth;
        el.classList.add('is-entering');
        timers.push(setTimeout(function () {
          if (!destroyed && !isDisposed) el.classList.remove('is-entering');
        }, 840));
      }
    }

    function syncSpinWings(animate) {
      var t = currentTrack;
      var prevItem = null;
      var nextItem = null;
      if (t) {
        var lq = null;
        try { lq = LastWave.player.getQueue(); } catch (_) {}
        if (!lq || !lq.length) lq = queueCache || [];
        var tid = t.id || t.videoId;
        var qi = -1;
        if (tid && lq) {
          for (var qk = 0; qk < lq.length; qk++) {
            var cand = lq[qk];
            if (cand && (cand.id === tid || cand.videoId === tid)) { qi = qk; break; }
          }
        }
        if (qi >= 0) {
          if (qi > 0) prevItem = lq[qi - 1];
          if (qi + 1 < lq.length) nextItem = lq[qi + 1];
        }
      }
      updateWing(prevWing, prevItem, 'prev', !!animate);
      updateWing(nextWing, nextItem, 'next', !!animate);
    }

    function syncSpinTrack(track) {
      var key = track ? (track.id || track.videoId || '') + '|' + (track.artworkUrl || '') : '';
      var changed = key !== lastTrackKey;
      var hadTrack = lastTrackKey !== '__none__' && lastTrackKey !== '';
      lastTrackKey = key;

      if (!track) {
        artImg.style.opacity = '0';
        artImg.removeAttribute('src');
        front.classList.add('is-empty');
        backTitle.textContent = 'Ready to Spin';
        backArtist.textContent = 'Pick a track from your library';
        chipCodec.textContent = 'LASTWAVE';
        chipTime.textContent = '0:00';
        syncSpinWings(false);
        return;
      }

      chipCodec.textContent = track.codec ? String(track.codec).toUpperCase() : 'HI-FI';
      chipTime.textContent = track.durationSec ? formatTime(track.durationSec) : '0:00';
      backTitle.textContent = track.title || 'Untitled Track';
      backArtist.textContent = [track.artist, track.album].filter(Boolean).join(' · ') || 'LastWave Stream';

      if (changed) {
        if (track.artworkUrl) {
          if (getReducedMotion() || !hadTrack) {
            artImg.src = track.artworkUrl;
            artImg.style.opacity = '1';
          } else {
            artImg.style.opacity = '0';
            timers.push(setTimeout(function () {
              if (destroyed || isDisposed) return;
              artImg.src = track.artworkUrl;
              artImg.style.opacity = '1';
              runSpinSweep();
            }, 140));
          }
          front.classList.remove('is-empty');
        } else {
          artImg.removeAttribute('src');
          artImg.style.opacity = '0';
          front.classList.add('is-empty');
        }
        // A tasteful spin flourish when the song changes while visible.
        if (hadTrack && !getReducedMotion() && wrap.style.display !== 'none') {
          boost = 320;
          scene.classList.remove('is-changing');
          // Restart the face-swap animation.
          void scene.offsetWidth;
          scene.classList.add('is-changing');
          timers.push(setTimeout(function () {
            if (!destroyed && !isDisposed) scene.classList.remove('is-changing');
          }, 720));
        }
      }
      syncSpinWings(changed && hadTrack);
    }

    return {
      el: wrap,
      syncTrack: syncSpinTrack,
      syncControls: syncSpinControls,
      syncQueue: function (animate) { syncSpinWings(!!animate); },
      destroy: function () {
        destroyed = true;
        cancelAnimationFrame(spinRaf);
        clearTimers();
      }
    };
  }

  // =========================================================================
  // 4b. ROTATING VINYL CARD (third card mode)
  // =========================================================================
  function createVinylCard() {
    var wrap = document.createElement('div');
    wrap.className = 'bg360-vinyl-stage';
    wrap.setAttribute('data-bg360-ui', 'vinyl-card');

    // --- RECORD PLAYER DECK ROW: previous record, main deck, next record ---
    var deckRow = document.createElement('div');
    deckRow.className = 'bg360-vinyl-deck-row';
    wrap.appendChild(deckRow);

    var deck = document.createElement('div');
    deck.className = 'bg360-vinyl-deck';
    deck.tabIndex = 0;
    deck.setAttribute('role', 'group');
    deck.setAttribute('aria-label', 'Rotating vinyl record. Drag to spin, double-click to play or pause.');
    deckRow.appendChild(deck);

    var glow = document.createElement('div');
    glow.className = 'bg360-vinyl-glow';
    deck.appendChild(glow);

    var platter = document.createElement('div');
    platter.className = 'bg360-vinyl-platter';
    deck.appendChild(platter);

    var disc = document.createElement('div');
    disc.className = 'bg360-vinyl-disc';
    platter.appendChild(disc);

    var grooves = document.createElement('div');
    grooves.className = 'bg360-vinyl-grooves';
    disc.appendChild(grooves);

    var scuff = document.createElement('div');
    scuff.className = 'bg360-vinyl-scuff';
    disc.appendChild(scuff);

    var label = document.createElement('div');
    label.className = 'bg360-vinyl-label';
    disc.appendChild(label);

    var labelFallback = document.createElement('div');
    labelFallback.className = 'bg360-vinyl-label-fallback';
    label.appendChild(labelFallback);

    var labelImg = document.createElement('img');
    labelImg.className = 'bg360-vinyl-label-art';
    labelImg.alt = 'Album artwork on record label';
    labelImg.draggable = false;
    label.appendChild(labelImg);

    var labelRing = document.createElement('div');
    labelRing.className = 'bg360-vinyl-label-ring';
    label.appendChild(labelRing);

    var labelText = document.createElement('div');
    labelText.className = 'bg360-vinyl-label-text';
    labelText.textContent = 'BUBBLEGUM 360';
    label.appendChild(labelText);

    var spindle = document.createElement('div');
    spindle.className = 'bg360-vinyl-spindle';
    disc.appendChild(spindle);

    var sheen = document.createElement('div');
    sheen.className = 'bg360-vinyl-sheen';
    platter.appendChild(sheen);

    var glint = document.createElement('div');
    glint.className = 'bg360-vinyl-glint';
    platter.appendChild(glint);

    var rim = document.createElement('div');
    rim.className = 'bg360-vinyl-rim';
    platter.appendChild(rim);

    var tonearm = svgEl('svg', { class: 'bg360-vinyl-tonearm', viewBox: '0 0 200 200', 'aria-hidden': 'true' }, [
      svgEl('circle', { class: 'bg360-vinyl-arm-shadow', cx: '170', cy: '30', r: '17' }),
      svgEl('circle', { class: 'bg360-vinyl-arm-base', cx: '170', cy: '30', r: '13' }),
      svgEl('path', { class: 'bg360-vinyl-arm-weight', d: 'M170 30 L188 12' }),
      svgEl('path', { class: 'bg360-vinyl-arm-rod', d: 'M170 30 L156 120' }),
      svgEl('path', { class: 'bg360-vinyl-arm-rod-hi', d: 'M170 30 L156 120' }),
      svgEl('rect', { class: 'bg360-vinyl-arm-head', x: '147', y: '114', width: '18', height: '11', rx: '4', transform: 'rotate(-70 156 120)' }),
      svgEl('path', { class: 'bg360-vinyl-arm-needle', d: 'M154 128 L152 135' }),
      svgEl('circle', { class: 'bg360-vinyl-arm-cap', cx: '170', cy: '30', r: '5' })
    ]);
    deck.appendChild(tonearm);

    // --- SIDE WINGS: 3D cards for the previous and next song ---
    var VWING_WORDS = { prev: 'PREV', next: 'NEXT' };
    function makeVinylWing(side) {
      var wing = document.createElement('div');
      wing.className = 'bg360-vinyl-wing bg360-vinyl-wing-' + side;
      wing.setAttribute('data-bg360-ui', 'vinyl-wing-' + side);
      wing.setAttribute('role', 'button');
      wing.tabIndex = 0;
      var disc = document.createElement('div');
      disc.className = 'bg360-vinyl-wing-disc';
      wing.appendChild(disc);
      var wLabel = document.createElement('div');
      wLabel.className = 'bg360-vinyl-wing-label';
      disc.appendChild(wLabel);
      var wArtFallback = document.createElement('div');
      wArtFallback.className = 'bg360-vinyl-wing-art-fallback';
      wLabel.appendChild(wArtFallback);
      var wImg = document.createElement('img');
      wImg.className = 'bg360-vinyl-wing-art';
      wImg.alt = '';
      wImg.draggable = false;
      wLabel.appendChild(wImg);
      var wSpindle = document.createElement('div');
      wSpindle.className = 'bg360-vinyl-wing-spindle';
      disc.appendChild(wSpindle);
      var wSheen = document.createElement('div');
      wSheen.className = 'bg360-vinyl-wing-sheen';
      disc.appendChild(wSheen);
      var wCap = document.createElement('div');
      wCap.className = 'bg360-vinyl-wing-cap';
      var wKick = document.createElement('span');
      wKick.className = 'bg360-vinyl-wing-kicker';
      wKick.textContent = VWING_WORDS[side];
      var wLabel = document.createElement('span');
      wLabel.className = 'bg360-vinyl-wing-title';
      wCap.appendChild(wKick);
      wCap.appendChild(wLabel);
      wing.appendChild(wCap);
      var go = function () {
        if (wing.classList.contains('is-empty')) return;
        if (side === 'prev') LastWave.player.previous();
        else LastWave.player.next();
      };
      wing.addEventListener('click', function (e) {
        e.stopPropagation();
        go();
      });
      wing.addEventListener('dblclick', function (e) { e.stopPropagation(); });
      wing.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      wing.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          e.stopPropagation();
          go();
        }
      });
      return { el: wing, img: wImg, label: wLabel, key: '__init__' };
    }
    var vPrevWing = makeVinylWing('prev');
    deckRow.insertBefore(vPrevWing.el, deck);
    var vNextWing = makeVinylWing('next');
    deckRow.appendChild(vNextWing.el);

    // --- INFO + CONTROLS ---
    var info = document.createElement('div');
    info.className = 'bg360-vinyl-info';
    wrap.appendChild(info);

    var kicker = document.createElement('div');
    kicker.className = 'bg360-vinyl-kicker';
    var liveDot = document.createElement('span');
    liveDot.className = 'bg360-live-dot';
    kicker.appendChild(liveDot);
    kicker.appendChild(document.createTextNode('SIDE A · ROTATING VINYL'));
    info.appendChild(kicker);

    var titleEl = document.createElement('div');
    titleEl.className = 'bg360-vinyl-title';
    titleEl.textContent = 'Ready to Spin';
    info.appendChild(titleEl);

    var artistEl = document.createElement('div');
    artistEl.className = 'bg360-vinyl-artist';
    artistEl.textContent = 'Pick a track from your library';
    info.appendChild(artistEl);

    var chips = document.createElement('div');
    chips.className = 'bg360-vinyl-chips';
    var chipCodec = document.createElement('span');
    chipCodec.className = 'bg360-chip';
    chipCodec.textContent = 'LASTWAVE';
    var chipTime = document.createElement('span');
    chipTime.className = 'bg360-chip';
    chipTime.textContent = '0:00';
    var chipRpm = document.createElement('span');
    chipRpm.className = 'bg360-chip bg360-chip--hot';
    chipRpm.textContent = '33⅓ RPM';
    chips.appendChild(chipCodec);
    chips.appendChild(chipTime);
    chips.appendChild(chipRpm);
    info.appendChild(chips);

    var progress = document.createElement('div');
    progress.className = 'bg360-vinyl-progress';
    var progressFill = document.createElement('div');
    progressFill.className = 'bg360-vinyl-progress-fill';
    progress.appendChild(progressFill);
    info.appendChild(progress);

    var timeLine = document.createElement('div');
    timeLine.className = 'bg360-vinyl-time';
    timeLine.textContent = '0:00 / 0:00';
    info.appendChild(timeLine);

    var transport = document.createElement('div');
    transport.className = 'bg360-vinyl-transport';
    info.appendChild(transport);

    var prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'bg360-gloss-btn bg360-vinyl-icon-btn';
    prevBtn.setAttribute('aria-label', 'Previous track');
    prevBtn.title = 'Previous';
    setHtmlIcon(prevBtn, ICONS.prev, true);
    prevBtn.addEventListener('click', function () { LastWave.player.previous(); });

    var playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'bg360-gloss-btn bg360-vinyl-icon-btn bg360-vinyl-play';
    playBtn.setAttribute('aria-label', 'Play or pause');
    playBtn.title = 'Play / Pause';
    setHtmlIcon(playBtn, ICONS.play, true);
    playBtn.addEventListener('click', function () { LastWave.player.togglePlay(); });

    var nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'bg360-gloss-btn bg360-vinyl-icon-btn';
    nextBtn.setAttribute('aria-label', 'Next track');
    nextBtn.title = 'Next';
    setHtmlIcon(nextBtn, ICONS.next, true);
    nextBtn.addEventListener('click', function () { LastWave.player.next(); });

    var likeBtn = document.createElement('button');
    likeBtn.type = 'button';
    likeBtn.className = 'bg360-gloss-btn bg360-vinyl-icon-btn';
    likeBtn.setAttribute('aria-label', 'Like track');
    likeBtn.title = 'Like';
    setHtmlIcon(likeBtn, ICONS.heart, false);
    likeBtn.addEventListener('click', function () {
      if (currentTrack) {
        LastWave.library.toggleLike(currentTrack);
        syncVinylControls();
      }
    });

    transport.appendChild(prevBtn);
    transport.appendChild(playBtn);
    transport.appendChild(nextBtn);
    transport.appendChild(likeBtn);

    var rotRow = document.createElement('div');
    rotRow.className = 'bg360-vinyl-rot';
    info.appendChild(rotRow);

    var pauseBtn = document.createElement('button');
    pauseBtn.type = 'button';
    pauseBtn.className = 'bg360-gloss-btn bg360-spin-pause';
    pauseBtn.textContent = 'Pause Vinyl';
    pauseBtn.setAttribute('aria-pressed', 'false');
    rotRow.appendChild(pauseBtn);

    var speedGroup = document.createElement('div');
    speedGroup.className = 'bg360-spin-speed';
    speedGroup.setAttribute('role', 'group');
    speedGroup.setAttribute('aria-label', 'Vinyl rotation speed');
    var speedBtns = {};
    [0.5, 1, 2].forEach(function (sp) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'bg360-gloss-btn bg360-spin-speed-btn';
      b.textContent = sp + '×';
      b.setAttribute('aria-pressed', prefs.vinylSpeed === sp ? 'true' : 'false');
      b.addEventListener('click', function () {
        prefs.vinylSpeed = sp;
        storage.set('vinylSpeed', sp);
        syncVinylControls();
      });
      speedBtns[sp] = b;
      speedGroup.appendChild(b);
    });
    rotRow.appendChild(speedGroup);

    var hint = document.createElement('span');
    hint.className = 'bg360-vinyl-hint';
    hint.textContent = 'Drag the record to spin';
    rotRow.appendChild(hint);

    // --- ROTATION + REACTIVITY STATE ---
    var angle = 0;
    var dragging = false;
    var dragX = 0;
    var lastFrame = 0;
    var lastTrackKey = '__none__';
    var lastPlaying = null;
    var timers = [];
    var vinylRaf = 0;
    var destroyed = false;
    // Cursor reaction (smoothed in the vinyl loop; transform/opacity only)
    var tiltXCur = 0, tiltYCur = 0, tiltXTgt = 0, tiltYTgt = 0;
    var glintXCur = 0, glintYCur = 0, glintXTgt = 0, glintYTgt = 0;
    var hoverCur = 0, hoverTgt = 0;
    // Tonearm: -8deg = outer groove at 0%, +16deg = inner groove at 100%.
    // The rest angle (-21deg) is lifted off the record when paused.
    var armAngleCur = -21;
    var armGrooveCur = -8;
    var liftCur = 1;

    function clearTimers() {
      for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
      timers = [];
    }

    function syncVinylControls() {
      var reduced = getReducedMotion();
      var autoOn = !prefs.vinylPaused && !reduced;
      pauseBtn.textContent = prefs.vinylPaused ? 'Resume Vinyl' : (reduced ? 'Vinyl Paused' : 'Pause Vinyl');
      pauseBtn.setAttribute('aria-pressed', prefs.vinylPaused ? 'true' : 'false');
      pauseBtn.classList.toggle('is-active', autoOn);
      pauseBtn.title = reduced ? 'Auto rotation is off because reduced motion or performance mode is on. Drag still works.' : '';
      Object.keys(speedBtns).forEach(function (k) {
        var on = Number(k) === prefs.vinylSpeed;
        speedBtns[k].classList.toggle('is-active', on);
        speedBtns[k].setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      var playing = false;
      try { playing = !!LastWave.player.isPlaying(); } catch (_) {}
      lastPlaying = playing;
      setHtmlIcon(playBtn, playing ? ICONS.pause : ICONS.play, true);
      var liked = currentTrack ? !!LastWave.library.isLiked(currentTrack.id || currentTrack.videoId) : false;
      likeBtn.classList.toggle('is-on', liked);
      likeBtn.setAttribute('aria-pressed', liked ? 'true' : 'false');
    }

    pauseBtn.addEventListener('click', function () {
      prefs.vinylPaused = !prefs.vinylPaused;
      storage.set('vinylPaused', prefs.vinylPaused);
      syncVinylControls();
    });

    function resetDeckCursor() {
      tiltXTgt = 0;
      tiltYTgt = 0;
      glintXTgt = 0;
      glintYTgt = 0;
      hoverTgt = 0;
    }
    var deckRectCache = null;
    var deckRectCacheAt = 0;
    function getDeckRect() {
      var now = performance.now();
      if (!deckRectCache || now - deckRectCacheAt > 250) {
        deckRectCache = deck.getBoundingClientRect();
        deckRectCacheAt = now;
      }
      return deckRectCache;
    }
    function trackDeckCursor(e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (!prefs.tiltEnabled || getReducedMotion()) {
        resetDeckCursor();
        return;
      }
      var rect = getDeckRect();
      if (!rect.width || !rect.height) return;
      var nx = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      var ny = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      tiltXTgt = ny * 5;
      tiltYTgt = -nx * 5;
      glintXTgt = nx;
      glintYTgt = ny;
      hoverTgt = 1;
    }
    function pointerDown(e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true;
      dragX = e.clientX;
      deck.classList.add('is-dragging');
      trackDeckCursor(e);
      try { deck.setPointerCapture(e.pointerId); } catch (_) {}
    }
    function pointerMove(e) {
      trackDeckCursor(e);
      if (!dragging) return;
      var dx = e.clientX - dragX;
      dragX = e.clientX;
      angle += dx * 0.6;
    }
    function pointerUp(e) {
      if (!dragging) return;
      dragging = false;
      deck.classList.remove('is-dragging');
      try { deck.releasePointerCapture(e.pointerId); } catch (_) {}
    }
    deck.addEventListener('pointerdown', pointerDown);
    deck.addEventListener('pointermove', pointerMove);
    deck.addEventListener('pointerup', pointerUp);
    deck.addEventListener('pointercancel', pointerUp);
    deck.addEventListener('pointerleave', function () {
      if (!dragging) resetDeckCursor();
    });
    deck.addEventListener('dblclick', function () {
      LastWave.player.togglePlay();
    });
    deck.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') {
        angle -= 15;
        e.preventDefault();
      } else if (e.key === 'ArrowRight') {
        angle += 15;
        e.preventDefault();
      } else if (e.key === ' ' || e.key === 'Enter') {
        LastWave.player.togglePlay();
        e.preventDefault();
      }
    });

    // Last values written to CSS: skip unchanged writes so idle frames cost nothing.
    var vinylPrev = { angle: null, arm: null, lift: null, tx: null, ty: null, gx: null, gy: null, glowx: null, glowy: null, hover: null, bass: null, rms: null };
    function vinylFrame(now) {
      if (destroyed || isDisposed) return;
      vinylRaf = requestAnimationFrame(vinylFrame);
      if (!wrap.isConnected || wrap.style.display === 'none') {
        lastFrame = now;
        return;
      }
      var dt = lastFrame ? Math.min(0.2, (now - lastFrame) / 1000) : 0;
      lastFrame = now;
      var reduced = getReducedMotion();
      var playing = getCachedPlaying();
      if (playing !== lastPlaying) {
        lastPlaying = playing;
        syncVinylControls();
      }
      // Continuous, steady rotation. 1x = 80 deg/s (4.5 s per full turn).
      if (!dragging && playing && !prefs.vinylPaused && !reduced) {
        angle += prefs.vinylSpeed * 80 * dt;
      }
      if (angle >= 3600) angle -= 3600; // 3600 is a full multiple of 360, so no visual jump
      if (angle <= -3600) angle += 3600;
      if (vinylPrev.angle == null || Math.abs(angle - vinylPrev.angle) > 0.005) {
        vinylPrev.angle = angle;
        disc.style.setProperty('--vinyl-angle', angle.toFixed(2) + 'deg');
      }

      // Tonearm: sweep across the groove with progress. The needle rests lifted
      // away from the record when paused and drops onto the record on play.
      // The eased move takes about 0.8 s and runs once, not in a loop.
      var armGrooveTgt = -8;
      var armDur = playerCache.dur || (currentTrack && Number(currentTrack.durationSec)) || 0;
      if (armDur > 0) armGrooveTgt = -8 + clamp(getCachedPosition() / armDur, 0, 1) * 24;
      var liftTgt = (playing && currentTrack) ? 0 : 1;
      if (reduced) {
        liftCur = liftTgt;
        armGrooveCur = armGrooveTgt;
      } else {
        liftCur += (liftTgt - liftCur) * (dt > 0 ? 1 - Math.exp(-dt * 4.4) : 0);
        if (Math.abs(liftTgt - liftCur) < 0.004) liftCur = liftTgt;
        armGrooveCur += (armGrooveTgt - armGrooveCur) * (dt > 0 ? 1 - Math.exp(-dt * 6) : 0);
      }
      var armTgt = armGrooveCur + (-21 - armGrooveCur) * liftCur;
      if (Math.abs(armTgt - armAngleCur) > 0.005) armAngleCur = armTgt;
      if (vinylPrev.arm == null || Math.abs(armAngleCur - vinylPrev.arm) > 0.02) {
        vinylPrev.arm = armAngleCur;
        tonearm.style.setProperty('--vinyl-arm-angle', armAngleCur.toFixed(2) + 'deg');
      }
      var liftPx = liftCur * 6;
      if (vinylPrev.lift == null || Math.abs(liftPx - vinylPrev.lift) > 0.05) {
        vinylPrev.lift = liftPx;
        tonearm.style.setProperty('--vinyl-arm-lift', liftPx.toFixed(2) + 'px');
      }

      // Smooth cursor follow. Exponential ease works the same at any frame rate.
      if (!prefs.tiltEnabled || reduced) resetDeckCursor();
      var follow = dt > 0 ? 1 - Math.exp(-dt * 12) : 0;
      tiltXCur += (tiltXTgt - tiltXCur) * follow;
      tiltYCur += (tiltYTgt - tiltYCur) * follow;
      glintXCur += (glintXTgt - glintXCur) * follow;
      glintYCur += (glintYTgt - glintYCur) * follow;
      hoverCur += (hoverTgt - hoverCur) * follow;
      if (tiltXTgt === 0 && Math.abs(tiltXCur) < 0.01) tiltXCur = 0;
      if (tiltYTgt === 0 && Math.abs(tiltYCur) < 0.01) tiltYCur = 0;
      if (glintXTgt === 0 && Math.abs(glintXCur) < 0.001) glintXCur = 0;
      if (glintYTgt === 0 && Math.abs(glintYCur) < 0.001) glintYCur = 0;
      if (hoverTgt === 0 && hoverCur < 0.002) hoverCur = 0;
      if (vinylPrev.tx == null || Math.abs(tiltXCur - vinylPrev.tx) > 0.02) {
        vinylPrev.tx = tiltXCur;
        deck.style.setProperty('--vinyl-tilt-x', tiltXCur.toFixed(2) + 'deg');
      }
      if (vinylPrev.ty == null || Math.abs(tiltYCur - vinylPrev.ty) > 0.02) {
        vinylPrev.ty = tiltYCur;
        deck.style.setProperty('--vinyl-tilt-y', tiltYCur.toFixed(2) + 'deg');
      }
      var glintXV = 50 + glintXCur * 34 * hoverCur;
      if (vinylPrev.gx == null || Math.abs(glintXV - vinylPrev.gx) > 0.1) {
        vinylPrev.gx = glintXV;
        wrap.style.setProperty('--vinyl-glint-x', glintXV.toFixed(1) + '%');
      }
      var glintYV = 50 + glintYCur * 34 * hoverCur;
      if (vinylPrev.gy == null || Math.abs(glintYV - vinylPrev.gy) > 0.1) {
        vinylPrev.gy = glintYV;
        wrap.style.setProperty('--vinyl-glint-y', glintYV.toFixed(1) + '%');
      }
      var glowXV = glintXCur * 16 * hoverCur;
      if (vinylPrev.glowx == null || Math.abs(glowXV - vinylPrev.glowx) > 0.02) {
        vinylPrev.glowx = glowXV;
        wrap.style.setProperty('--vinyl-glow-x', glowXV.toFixed(2) + 'px');
      }
      var glowYV = glintYCur * 12 * hoverCur;
      if (vinylPrev.glowy == null || Math.abs(glowYV - vinylPrev.glowy) > 0.02) {
        vinylPrev.glowy = glowYV;
        wrap.style.setProperty('--vinyl-glow-y', glowYV.toFixed(2) + 'px');
      }
      if (vinylPrev.hover == null || Math.abs(hoverCur - vinylPrev.hover) > 0.002) {
        vinylPrev.hover = hoverCur;
        wrap.style.setProperty('--vinyl-hover', hoverCur.toFixed(3));
      }

      // Real LastWave spectrum data only. Subtle glow and platter pulse.
      var bass = clamp(spectrumState.bass, 0, 1);
      var rms = clamp(spectrumState.rms, 0, 1);
      if (vinylPrev.bass == null || Math.abs(bass - vinylPrev.bass) > 0.002) {
        vinylPrev.bass = bass;
        wrap.style.setProperty('--vinyl-bass', bass.toFixed(3));
      }
      if (vinylPrev.rms == null || Math.abs(rms - vinylPrev.rms) > 0.002) {
        vinylPrev.rms = rms;
        wrap.style.setProperty('--vinyl-rms', rms.toFixed(3));
      }
    }
    vinylRaf = requestAnimationFrame(vinylFrame);
    rafIds.push(vinylRaf);

    function updateVinylWing(wing, track, side, animate) {
      var key = track ? (track.id || track.videoId || '') + '|' + (track.artworkUrl || '') : '';
      if (key === wing.key) return;
      wing.key = key;
      var el = wing.el;
      el.classList.remove('is-entering');
      if (!track) {
        el.classList.add('is-empty');
        el.setAttribute('aria-label', side === 'prev' ? 'No previous song' : 'No next song');
        el.title = '';
        wing.img.removeAttribute('src');
        wing.label.textContent = '';
        return;
      }
      el.classList.remove('is-empty');
      var tName = track.title || 'Untitled Track';
      el.setAttribute('aria-label', (side === 'prev' ? 'Play previous song: ' : 'Play next song: ') + tName + (track.artist ? ' by ' + track.artist : ''));
      el.title = side === 'prev' ? 'Play previous song' : 'Play next song';
      wing.label.textContent = tName;
      if (track.artworkUrl) {
        if (wing.img.getAttribute('src') !== track.artworkUrl) wing.img.src = track.artworkUrl;
        el.classList.remove('is-noart');
      } else {
        wing.img.removeAttribute('src');
        el.classList.add('is-noart');
      }
      if (animate && !getReducedMotion() && wrap.style.display !== 'none') {
        void el.offsetWidth;
        el.classList.add('is-entering');
        timers.push(setTimeout(function () {
          if (!destroyed && !isDisposed) el.classList.remove('is-entering');
        }, 840));
      }
    }

    function syncVinylWings(animate) {
      var t = currentTrack;
      var prevItem = null;
      var nextItem = null;
      if (t) {
        var lq = null;
        try { lq = LastWave.player.getQueue(); } catch (_) {}
        if (!lq || !lq.length) lq = queueCache || [];
        var tid = t.id || t.videoId;
        var qi = -1;
        if (tid && lq) {
          for (var qk = 0; qk < lq.length; qk++) {
            var cand = lq[qk];
            if (cand && (cand.id === tid || cand.videoId === tid)) { qi = qk; break; }
          }
        }
        if (qi >= 0) {
          if (qi > 0) prevItem = lq[qi - 1];
          if (qi + 1 < lq.length) nextItem = lq[qi + 1];
        }
      }
      updateVinylWing(vPrevWing, prevItem, 'prev', !!animate);
      updateVinylWing(vNextWing, nextItem, 'next', !!animate);
    }

    function syncVinylTrack(track) {
      var key = track ? (track.id || track.videoId || '') + '|' + (track.artworkUrl || '') : '';
      var changed = key !== lastTrackKey;
      var hadTrack = lastTrackKey !== '__none__' && lastTrackKey !== '';
      lastTrackKey = key;

      if (!track) {
        labelImg.style.opacity = '0';
        labelImg.removeAttribute('src');
        label.classList.remove('is-sweeping');
        label.classList.add('is-empty');
        titleEl.textContent = 'Ready to Spin';
        artistEl.textContent = 'Pick a track from your library';
        chipCodec.textContent = 'LASTWAVE';
        chipTime.textContent = '0:00';
        syncVinylWings(false);
        return;
      }

      chipCodec.textContent = track.codec ? String(track.codec).toUpperCase() : 'HI-FI';
      chipTime.textContent = track.durationSec ? formatTime(track.durationSec) : '0:00';
      titleEl.textContent = track.title || 'Untitled Track';
      artistEl.textContent = [track.artist, track.album].filter(Boolean).join(' · ') || 'LastWave Stream';

      if (changed) {
        if (track.artworkUrl) {
          if (getReducedMotion() || !hadTrack) {
            labelImg.src = track.artworkUrl;
            labelImg.style.opacity = '1';
          } else {
            labelImg.style.opacity = '0';
            timers.push(setTimeout(function () {
              if (destroyed || isDisposed) return;
              labelImg.src = track.artworkUrl;
              labelImg.style.opacity = '1';
              label.classList.add('is-sweeping');
              timers.push(setTimeout(function () {
                if (!destroyed && !isDisposed) label.classList.remove('is-sweeping');
              }, 700));
            }, 160));
          }
          label.classList.remove('is-empty');
        } else {
          labelImg.removeAttribute('src');
          labelImg.style.opacity = '0';
          label.classList.add('is-empty');
        }
        // Small tonearm nudge on song change. Rotation angle is never reset.
        if (hadTrack && !getReducedMotion() && wrap.style.display !== 'none') {
          wrap.classList.remove('is-changing');
          void wrap.offsetWidth;
          wrap.classList.add('is-changing');
          timers.push(setTimeout(function () {
            if (!destroyed && !isDisposed) wrap.classList.remove('is-changing');
          }, 760));
        }
      }
      syncVinylWings(changed && hadTrack);
    }

    function syncVinylProgress(pos, dur) {
      var p = Math.max(0, Number(pos) || 0);
      var d = Math.max(0, Number(dur) || 0);
      var ratio = d > 0 ? clamp(p / d, 0, 1) : 0;
      progressFill.style.width = (ratio * 100).toFixed(1) + '%';
      timeLine.textContent = formatTime(p) + ' / ' + formatTime(d);
    }

    return {
      el: wrap,
      syncTrack: syncVinylTrack,
      syncControls: syncVinylControls,
      syncProgress: syncVinylProgress,
      syncQueue: function (animate) { syncVinylWings(!!animate); },
      destroy: function () {
        destroyed = true;
        cancelAnimationFrame(vinylRaf);
        clearTimers();
      }
    };
  }

  // =========================================================================
  // 5. MOUNT 360° HOME STAGE INTO [data-lw="home-page"]
  // =========================================================================
  var homeCard = null;
  var spinCard = null;
  var vinylCard = null;
  var homeStage = null;
  var cardModeSyncers = [];

  function ensureHomeStage() {
    var home = document.querySelector('[data-lw="home-page"]');
    if (!home) return;
    if (homeStage && homeStage.parentNode === home) return;

    if (!homeStage) {
      homeStage = document.createElement('section');
      homeStage.className = 'bg360-home-stage';
      homeStage.setAttribute('data-bg360-ui', 'home-stage');

      var topBand = document.createElement('div');
      topBand.className = 'bg360-top-band';

      var titleWrap = document.createElement('div');
      var kicker = document.createElement('div');
      kicker.className = 'bg360-kicker';
      var liveDot = document.createElement('span');
      liveDot.className = 'bg360-live-dot';
      kicker.appendChild(liveDot);
      kicker.appendChild(document.createTextNode('BUBBLEGUM 360 // POP AUDIO ENGINE'));

      var oversize = document.createElement('h1');
      oversize.className = 'bg360-oversize-title';
      oversize.innerHTML = 'Bubblegum <span>360°</span>';

      titleWrap.appendChild(kicker);
      titleWrap.appendChild(oversize);

      var ribbonNav = document.createElement('div');
      ribbonNav.className = 'bg360-ribbon-nav';

      // Home-screen view switch: Rotating View | Normal View | Vinyl View
      var viewToggle = document.createElement('div');
      viewToggle.className = 'bg360-view-toggle';
      viewToggle.setAttribute('role', 'group');
      viewToggle.setAttribute('aria-label', 'Home song card view');

      var ROTATE_VIEW_ICON = ICONS.orbit;
      var NORMAL_VIEW_ICON = '<rect x="4" y="5" width="16" height="14" rx="3.6"/><path d="M8.2 13.4v-2.2M11.4 15.2V9.4M14.6 14v-3.4M17.8 13.4v-2.2"/>';
      var VINYL_VIEW_ICON = '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.6"/><circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none"/>';

      var rotateViewBtn = document.createElement('button');
      rotateViewBtn.type = 'button';
      rotateViewBtn.className = 'bg360-ribbon-pill bg360-view-btn bg360-view-icon';
      rotateViewBtn.setAttribute('aria-label', 'Rotating View');
      rotateViewBtn.innerHTML = iconSvg(ROTATE_VIEW_ICON);
      rotateViewBtn.title = 'Rotating View: show the 360° rotating album card';

      var normalViewBtn = document.createElement('button');
      normalViewBtn.type = 'button';
      normalViewBtn.className = 'bg360-ribbon-pill bg360-view-btn bg360-view-icon';
      normalViewBtn.setAttribute('aria-label', 'Normal View');
      normalViewBtn.innerHTML = iconSvg(NORMAL_VIEW_ICON);
      normalViewBtn.title = 'Normal View: show the reactive song card';

      var vinylViewBtn = document.createElement('button');
      vinylViewBtn.type = 'button';
      vinylViewBtn.className = 'bg360-ribbon-pill bg360-view-btn bg360-view-icon';
      vinylViewBtn.setAttribute('aria-label', 'Vinyl View');
      vinylViewBtn.innerHTML = iconSvg(VINYL_VIEW_ICON);
      vinylViewBtn.title = 'Vinyl View: show the rotating vinyl record';

      function syncHomeViewButtons() {
        var mode = prefs.cardMode;
        rotateViewBtn.classList.toggle('is-active', mode === 'spin');
        normalViewBtn.classList.toggle('is-active', mode === 'reactive');
        vinylViewBtn.classList.toggle('is-active', mode === 'vinyl');
        rotateViewBtn.setAttribute('aria-pressed', mode === 'spin' ? 'true' : 'false');
        normalViewBtn.setAttribute('aria-pressed', mode === 'reactive' ? 'true' : 'false');
        vinylViewBtn.setAttribute('aria-pressed', mode === 'vinyl' ? 'true' : 'false');
      }
      rotateViewBtn.addEventListener('click', function () { setCardMode('spin'); });
      normalViewBtn.addEventListener('click', function () { setCardMode('reactive'); });
      vinylViewBtn.addEventListener('click', function () { setCardMode('vinyl'); });
      cardModeSyncers.push(syncHomeViewButtons);
      syncHomeViewButtons();

      viewToggle.appendChild(rotateViewBtn);
      viewToggle.appendChild(normalViewBtn);
      viewToggle.appendChild(vinylViewBtn);
      ribbonNav.appendChild(viewToggle);

      var quickRoutes = [
        { label: '360° Studio', path: '/app/bubblegum-360', icon: ICONS.studio },
        { label: 'Library', path: '/library', icon: ICONS.library },
        { label: 'Liked Mix', path: '/liked', icon: ICONS.heart },
        { label: 'Stats', path: '/stats', icon: ICONS.stats },
        { label: 'Now Playing', path: '/now-playing', icon: ICONS.music }
      ];
      for (var i = 0; i < quickRoutes.length; i++) {
        (function (item) {
          var pill = document.createElement('button');
          pill.type = 'button';
          pill.className = 'bg360-ribbon-pill bg360-view-icon';
          pill.setAttribute('aria-label', item.label);
          pill.title = item.label;
          pill.innerHTML = iconSvg(item.icon);
          pill.addEventListener('click', function () {
            LastWave.nav.navigate(item.path);
          });
          ribbonNav.appendChild(pill);
        })(quickRoutes[i]);
      }

      topBand.appendChild(titleWrap);
      topBand.appendChild(ribbonNav);
      homeStage.appendChild(topBand);

      homeCard = create360SongCard();
      homeStage.appendChild(homeCard.el);
      spinCard = createSpinCard();
      homeStage.appendChild(spinCard.el);
      vinylCard = createVinylCard();
      homeStage.appendChild(vinylCard.el);
    }

    home.insertBefore(homeStage, home.firstChild);
    homeCard.syncTrack(currentTrack);
    homeCard.syncProgress(LastWave.player.getPosition(), LastWave.player.getDuration());
    applyHomeCardMode();
  }

  var modeToken = 0;
  var modeLeaveTimer = 0;

  function runModeEnter(activeEl) {
    if (!activeEl) return;
    activeEl.classList.remove('bg360-mode-enter');
    void activeEl.offsetWidth;
    activeEl.classList.add('bg360-mode-enter');
    activeEl.addEventListener('animationend', function () {
      activeEl.classList.remove('bg360-mode-enter');
    }, { once: true });
    setTimeout(function () {
      if (!isDisposed) activeEl.classList.remove('bg360-mode-enter');
    }, 520);
  }

  function applyHomeCardMode(animate) {
    if (!homeStage) return;
    var mode = prefs.cardMode;
    var showMode = function () {
      if (homeCard) homeCard.el.style.display = mode === 'reactive' ? '' : 'none';
      if (spinCard) spinCard.el.style.display = mode === 'spin' ? '' : 'none';
      if (vinylCard) vinylCard.el.style.display = mode === 'vinyl' ? '' : 'none';
      if (mode === 'spin' && spinCard) {
        spinCard.syncTrack(currentTrack);
        spinCard.syncControls();
      }
      if (mode === 'vinyl' && vinylCard) {
        vinylCard.syncTrack(currentTrack);
        vinylCard.syncControls();
        try {
          vinylCard.syncProgress(LastWave.player.getPosition(), LastWave.player.getDuration());
        } catch (_) {}
      }
    };
    var activeEl = mode === 'reactive' ? (homeCard && homeCard.el) : mode === 'spin' ? (spinCard && spinCard.el) : (vinylCard && vinylCard.el);

    // Cancel a mode switch that is still running.
    modeToken++;
    var token = modeToken;
    if (modeLeaveTimer) {
      clearTimeout(modeLeaveTimer);
      modeLeaveTimer = 0;
    }
    var allCards = [homeCard, spinCard, vinylCard];
    for (var mi = 0; mi < allCards.length; mi++) {
      if (!allCards[mi]) continue;
      allCards[mi].el.classList.remove('bg360-mode-leave');
      allCards[mi].el.style.pointerEvents = '';
    }

    if (!animate || getReducedMotion() || !activeEl) {
      showMode();
      if (animate && activeEl) runModeEnter(activeEl);
      return;
    }

    // Find the card that is on screen now.
    var leavingEl = null;
    for (var li = 0; li < allCards.length; li++) {
      var c = allCards[li];
      if (c && c.el !== activeEl && c.el.style.display !== 'none') leavingEl = c.el;
    }

    // Old card lifts out. Then the new card rises in.
    activeEl.classList.remove('bg360-mode-enter');
    activeEl.style.display = 'none';
    if (!leavingEl) {
      showMode();
      runModeEnter(activeEl);
      return;
    }
    leavingEl.classList.remove('bg360-mode-enter');
    leavingEl.style.pointerEvents = 'none';
    leavingEl.classList.add('bg360-mode-leave');
    modeLeaveTimer = setTimeout(function () {
      modeLeaveTimer = 0;
      if (isDisposed || token !== modeToken) return;
      leavingEl.classList.remove('bg360-mode-leave');
      leavingEl.style.pointerEvents = '';
      showMode();
      runModeEnter(activeEl);
    }, 165);
  }

  function setCardMode(mode) {
    prefs.cardMode = (mode === 'spin' || mode === 'vinyl') ? mode : 'reactive';
    storage.set('cardMode', prefs.cardMode);
    applyHomeCardMode(true);
    for (var i = 0; i < cardModeSyncers.length; i++) {
      try { cardModeSyncers[i](); } catch (_) {}
    }
  }

  // =========================================================================
  // 6. SETTINGS CONTROL ISLAND IN [data-lw="settings-page"]
  // =========================================================================
  var settingsStrip = null;
  function ensureSettingsStrip() {
    var settingsPage = document.querySelector('[data-lw="settings-page"]');
    if (!settingsPage) return;
    if (settingsStrip && settingsStrip.parentNode === settingsPage) return;

    settingsStrip = document.createElement('div');
    settingsStrip.className = 'bg360-island';
    settingsStrip.setAttribute('data-bg360-ui', 'settings-strip');
    settingsStrip.style.marginBottom = '18px';

    var head = document.createElement('div');
    head.className = 'bg360-back-head';
    var hText = document.createElement('div');
    hText.innerHTML = '<div class="bg360-kicker">BUBBLEGUM 360 CONTROLS</div><div style="font-family:var(--bg360-display);font-size:20px;font-weight:800;margin-top:2px;">Atmosphere &amp; 360° Motion</div>';

    var btnRow = document.createElement('div');
    btnRow.style.display = 'flex';
    btnRow.style.flexWrap = 'wrap';
    btnRow.style.gap = '8px';

    var atmoBtn = document.createElement('button');
    atmoBtn.type = 'button';
    atmoBtn.className = 'bg360-gloss-btn' + (prefs.atmoEnabled ? ' is-active' : '');
    atmoBtn.textContent = prefs.atmoEnabled ? 'Bubbles: ON' : 'Bubbles: OFF';
    atmoBtn.addEventListener('click', function () {
      prefs.atmoEnabled = !prefs.atmoEnabled;
      storage.set('atmoEnabled', prefs.atmoEnabled);
      atmoBtn.classList.toggle('is-active', prefs.atmoEnabled);
      atmoBtn.textContent = prefs.atmoEnabled ? 'Bubbles: ON' : 'Bubbles: OFF';
    });

    var tiltBtn = document.createElement('button');
    tiltBtn.type = 'button';
    tiltBtn.className = 'bg360-gloss-btn' + (prefs.tiltEnabled ? ' is-active' : '');
    tiltBtn.textContent = prefs.tiltEnabled ? '3D Tilt: ON' : '3D Tilt: OFF';
    tiltBtn.addEventListener('click', function () {
      prefs.tiltEnabled = !prefs.tiltEnabled;
      storage.set('tiltEnabled', prefs.tiltEnabled);
      tiltBtn.classList.toggle('is-active', prefs.tiltEnabled);
      tiltBtn.textContent = prefs.tiltEnabled ? '3D Tilt: ON' : '3D Tilt: OFF';
    });

    var studioBtn = document.createElement('button');
    studioBtn.type = 'button';
    studioBtn.className = 'bg360-gloss-btn';
    studioBtn.textContent = 'Open 360° Studio';
    studioBtn.addEventListener('click', function () {
      LastWave.nav.navigate('/app/bubblegum-360');
    });

    btnRow.appendChild(atmoBtn);
    btnRow.appendChild(tiltBtn);
    btnRow.appendChild(studioBtn);

    // Song card mode selector: Reactive Card | 360° Rotating Card | Rotating Vinyl
    var modeBlock = document.createElement('div');
    modeBlock.className = 'bg360-cardmode';
    var modeLabel = document.createElement('div');
    modeLabel.className = 'bg360-kicker';
    modeLabel.textContent = 'HOME SONG CARD MODE';
    var modeRow = document.createElement('div');
    modeRow.className = 'bg360-cardmode-row';

    var reactiveBtn = document.createElement('button');
    reactiveBtn.type = 'button';
    reactiveBtn.className = 'bg360-gloss-btn';
    reactiveBtn.textContent = 'Reactive Card';
    var spinBtn = document.createElement('button');
    spinBtn.type = 'button';
    spinBtn.className = 'bg360-gloss-btn';
    spinBtn.textContent = '360° Rotating Card';
    var vinylBtn = document.createElement('button');
    vinylBtn.type = 'button';
    vinylBtn.className = 'bg360-gloss-btn';
    vinylBtn.textContent = 'Rotating Vinyl';

    function syncModeButtons() {
      var mode = prefs.cardMode;
      reactiveBtn.classList.toggle('is-active', mode === 'reactive');
      spinBtn.classList.toggle('is-active', mode === 'spin');
      vinylBtn.classList.toggle('is-active', mode === 'vinyl');
      reactiveBtn.setAttribute('aria-pressed', mode === 'reactive' ? 'true' : 'false');
      spinBtn.setAttribute('aria-pressed', mode === 'spin' ? 'true' : 'false');
      vinylBtn.setAttribute('aria-pressed', mode === 'vinyl' ? 'true' : 'false');
    }
    reactiveBtn.addEventListener('click', function () { setCardMode('reactive'); });
    spinBtn.addEventListener('click', function () { setCardMode('spin'); });
    vinylBtn.addEventListener('click', function () { setCardMode('vinyl'); });
    cardModeSyncers.push(syncModeButtons);
    syncModeButtons();

    modeRow.appendChild(reactiveBtn);
    modeRow.appendChild(spinBtn);
    modeRow.appendChild(vinylBtn);
    modeBlock.appendChild(modeLabel);
    modeBlock.appendChild(modeRow);
    settingsStrip.appendChild(head);
    settingsStrip.appendChild(modeBlock);

    settingsPage.insertBefore(settingsStrip, settingsPage.firstChild);
  }

  // =========================================================================
  // 7. CUSTOM GLOSSY PLAYER BAR (registerPlayerBar)
  // =========================================================================
  var barHandles = null;

  LastWave.ui.registerPlayerBar({
    id: 'bubblegum-360-bar',
    mount: function (container) {
      container.innerHTML = '';

      var bar = document.createElement('div');
      bar.className = 'bg360-bar';
      container.appendChild(bar);

      // Left: Orbital Puck + Meta
      var left = document.createElement('div');
      left.className = 'bg360-bar-left';
      bar.appendChild(left);

      var puckBtn = document.createElement('button');
      puckBtn.type = 'button';
      puckBtn.className = 'bg360-puck-btn';
      puckBtn.title = 'Open Now Playing';
      puckBtn.addEventListener('click', function () { LastWave.nav.navigate('/now-playing'); });

      var puckR = 25;
      var puckCirc = 2 * Math.PI * puckR;
      var puckSvg = svgEl('svg', { class: 'bg360-puck-svg', viewBox: '0 0 58 58' }, [
        svgEl('circle', { class: 'bg360-puck-track', cx: '29', cy: '29', r: String(puckR) }),
        svgEl('circle', {
          class: 'bg360-puck-fill',
          cx: '29',
          cy: '29',
          r: String(puckR),
          'stroke-dasharray': puckCirc.toFixed(2),
          'stroke-dashoffset': puckCirc.toFixed(2)
        })
      ]);
      var puckFill = puckSvg.querySelector('.bg360-puck-fill');
      var puckArt = document.createElement('div');
      puckArt.className = 'bg360-puck-art';
      var puckImg = document.createElement('img');
      puckImg.alt = 'Cover';
      puckArt.appendChild(puckImg);
      puckBtn.appendChild(puckSvg);
      puckBtn.appendChild(puckArt);
      left.appendChild(puckBtn);

      var meta = document.createElement('div');
      meta.className = 'bg360-bar-meta';
      var titleBtn = document.createElement('button');
      titleBtn.type = 'button';
      titleBtn.className = 'bg360-bar-title';
      titleBtn.textContent = 'Not Playing';
      titleBtn.addEventListener('click', function () { LastWave.nav.navigate('/now-playing'); });

      var sub = document.createElement('div');
      sub.className = 'bg360-bar-sub';
      var timeBtn = document.createElement('button');
      timeBtn.type = 'button';
      timeBtn.className = 'bg360-bar-time';
      timeBtn.textContent = '0:00 / 0:00';
      timeBtn.addEventListener('click', function () {
        prefs.remainingTime = !prefs.remainingTime;
        storage.set('remainingTime', prefs.remainingTime);
        syncBarProgress(LastWave.player.getPosition(), LastWave.player.getDuration());
      });
      var artistSpan = document.createElement('span');
      artistSpan.className = 'bg360-bar-artist';
      artistSpan.textContent = 'Bubblegum 360 Engine';

      sub.appendChild(timeBtn);
      sub.appendChild(artistSpan);
      meta.appendChild(titleBtn);
      meta.appendChild(sub);
      left.appendChild(meta);

      // Center: Transport + Liquid Progress Scrubber
      var center = document.createElement('div');
      center.className = 'bg360-bar-center';
      bar.appendChild(center);

      var transport = document.createElement('div');
      transport.className = 'bg360-transport';
      center.appendChild(transport);

      function makeTBtn(label, svgMarkup, onClick, isFill) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'bg360-tbtn';
        b.setAttribute('aria-label', label);
        b.title = label;
        setHtmlIcon(b, svgMarkup, isFill);
        b.addEventListener('click', onClick);
        return b;
      }

      var shufBtn = makeTBtn('Shuffle', ICONS.shuffle, function () { LastWave.player.toggleShuffle(); syncBarState(); });
      var prevB = makeTBtn('Previous', ICONS.prev, function () { LastWave.player.previous(); }, true);
      var playOrb = document.createElement('button');
      playOrb.type = 'button';
      playOrb.className = 'bg360-play-orb';
      playOrb.setAttribute('aria-label', 'Play or Pause');
      setHtmlIcon(playOrb, ICONS.play, true);
      playOrb.addEventListener('click', function () { LastWave.player.togglePlay(); });

      var nextB = makeTBtn('Next', ICONS.next, function () { LastWave.player.next(); }, true);
      var repBtn = makeTBtn('Repeat', ICONS.repeat, function () { LastWave.player.cycleRepeat(); syncBarState(); });
      var likeB = makeTBtn('Like', ICONS.heart, function () {
        if (currentTrack) {
          LastWave.library.toggleLike(currentTrack);
          syncBarState();
        }
      });

      transport.appendChild(shufBtn);
      transport.appendChild(prevB);
      transport.appendChild(playOrb);
      transport.appendChild(nextB);
      transport.appendChild(repBtn);
      transport.appendChild(likeB);

      var scrub = document.createElement('div');
      scrub.className = 'bg360-scrub';
      var scrubTrack = document.createElement('div');
      scrubTrack.className = 'bg360-scrub-track';
      var scrubFill = document.createElement('div');
      scrubFill.className = 'bg360-scrub-fill';
      var scrubDroplet = document.createElement('div');
      scrubDroplet.className = 'bg360-scrub-droplet';
      scrubTrack.appendChild(scrubFill);
      scrub.appendChild(scrubTrack);
      scrub.appendChild(scrubDroplet);
      center.appendChild(scrub);

      var scrubbingBar = false;
      scrub.setAttribute('role', 'slider');
      scrub.setAttribute('aria-label', 'Seek');
      scrub.setAttribute('tabindex', '0');
      function scrubRatioFromEvent(e) {
        var r = scrub.getBoundingClientRect();
        return r.width ? clamp((e.clientX - r.left) / r.width, 0, 1) : 0;
      }
      function previewScrub(ratio) {
        scrubFill.style.width = (ratio * 100).toFixed(2) + '%';
        scrubDroplet.style.left = (ratio * 100).toFixed(2) + '%';
      }
      function commitSeek(ratio) {
        var dur = Number(LastWave.player.getDuration() || (currentTrack && currentTrack.durationSec) || 0);
        if (dur > 0) {
          LastWave.player.seek(ratio * dur);
          syncBarProgress(ratio * dur, dur);
        }
      }
      scrub.addEventListener('pointerdown', function (e) {
        scrubbingBar = true;
        try { scrub.setPointerCapture(e.pointerId); } catch (_) {}
        previewScrub(scrubRatioFromEvent(e));
      });
      scrub.addEventListener('pointermove', function (e) {
        if (scrubbingBar) previewScrub(scrubRatioFromEvent(e));
      });
      scrub.addEventListener('pointerup', function (e) {
        if (!scrubbingBar) return;
        var ratio = scrubRatioFromEvent(e);
        scrubbingBar = false;
        try { scrub.releasePointerCapture(e.pointerId); } catch (_) {}
        commitSeek(ratio);
      });
      scrub.addEventListener('pointercancel', function (e) {
        scrubbingBar = false;
        try { scrub.releasePointerCapture(e.pointerId); } catch (_) {}
        syncBarProgress(LastWave.player.getPosition(), LastWave.player.getDuration());
      });
      scrub.addEventListener('keydown', function (e) {
        var dur = Number(LastWave.player.getDuration() || (currentTrack && currentTrack.durationSec) || 0);
        if (!dur) return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          var step = e.key === 'ArrowRight' ? 5 : -5;
          var pos = clamp(Number(LastWave.player.getPosition() || 0) + step, 0, dur);
          LastWave.player.seek(pos);
          syncBarProgress(pos, dur);
          e.preventDefault();
        }
      });

      // Mini Beat-Reactive Bubble Vis Canvas
      var visCanvas = document.createElement('canvas');
      visCanvas.className = 'bg360-bar-vis';
      visCanvas.width = 228;
      visCanvas.height = 96;
      visCanvas.title = 'Open 360° Studio';
      visCanvas.addEventListener('click', function () { LastWave.nav.navigate('/app/bubblegum-360'); });
      bar.appendChild(visCanvas);

      var visCtx = visCanvas.getContext('2d');
      var barVisRaf = 0;
      // One fixed gradient for the whole canvas instead of 16 new gradients per frame.
      var visGrad = null;
      if (visCtx) {
        visGrad = visCtx.createLinearGradient(0, 0, 0, visCanvas.height);
        visGrad.addColorStop(0, '#ff85b3');
        visGrad.addColorStop(1, '#ff1744');
      }
      function drawMiniVis() {
        if (isDisposed || !bar.isConnected) return;
        barVisRaf = requestAnimationFrame(drawMiniVis);
        if (!visCtx) return;
        var vw = visCanvas.width, vh = visCanvas.height;
        visCtx.clearRect(0, 0, vw, vh);
        var cols = 16;
        var colW = vw / cols;
        visCtx.fillStyle = visGrad;
        for (var i = 0; i < cols; i++) {
          var v = spectrumState.smoothBins[i * 3] || 0.06;
          var bh = clamp(v, 0.08, 1) * (vh - 18);
          var x = i * colW + 3;
          var y = vh - bh - 6;
          visCtx.beginPath();
          if (visCtx.roundRect) {
            visCtx.roundRect(x, y, colW - 6, bh, 5);
          } else {
            visCtx.rect(x, y, colW - 6, bh);
          }
          visCtx.fill();
        }
      }
      barVisRaf = requestAnimationFrame(drawMiniVis);

      // Right: Volume + Sculpted OS Pills
      var right = document.createElement('div');
      right.className = 'bg360-bar-right';
      bar.appendChild(right);

      var muteBtn = makeTBtn('Mute', ICONS.vol, function () { LastWave.player.toggleMute(); syncVolume(); });
      var volScrub = document.createElement('div');
      volScrub.className = 'bg360-vol-scrub';
      var volTrack = document.createElement('div');
      volTrack.className = 'bg360-vol-track';
      var volFill = document.createElement('div');
      volFill.className = 'bg360-vol-fill';
      volTrack.appendChild(volFill);
      volScrub.appendChild(volTrack);

      var draggingVol = false;
      function setVolFromEvent(e) {
        var r = volScrub.getBoundingClientRect();
        var v = r.width ? clamp((e.clientX - r.left) / r.width, 0, 1) : 1;
        LastWave.player.setVolume(v);
        syncVolume();
      }
      volScrub.addEventListener('pointerdown', function (e) {
        draggingVol = true;
        try { volScrub.setPointerCapture(e.pointerId); } catch (_) {}
        setVolFromEvent(e);
      });
      volScrub.addEventListener('pointermove', function (e) {
        if (draggingVol) setVolFromEvent(e);
      });
      volScrub.addEventListener('pointerup', function (e) {
        draggingVol = false;
        try { volScrub.releasePointerCapture(e.pointerId); } catch (_) {}
      });

      var osPills = document.createElement('div');
      osPills.className = 'bg360-os-pills';

      var studioPill = document.createElement('button');
      studioPill.type = 'button';
      studioPill.className = 'bg360-pill bg360-icon-pill';
      studioPill.setAttribute('aria-label', '360° Studio');
      studioPill.title = '360° Studio';
      studioPill.innerHTML = iconSvg(ICONS.studio);
      studioPill.addEventListener('click', function () { LastWave.nav.navigate('/app/bubblegum-360'); });

      var qPill = document.createElement('button');
      qPill.type = 'button';
      qPill.className = 'bg360-pill bg360-icon-pill';
      qPill.setAttribute('aria-label', 'Queue');
      qPill.title = 'Queue';
      qPill.innerHTML = iconSvg(ICONS.queue);
      qPill.addEventListener('click', function () { LastWave.window.toggleRightPanel('queue'); syncDrawerPills(); });

      var eqPill = document.createElement('button');
      eqPill.type = 'button';
      eqPill.className = 'bg360-pill bg360-icon-pill bg360-hide-md';
      eqPill.setAttribute('aria-label', 'Equalizer');
      eqPill.title = 'Equalizer';
      eqPill.innerHTML = iconSvg(ICONS.eq);
      eqPill.addEventListener('click', function () { LastWave.window.toggleRightPanel('eq'); syncDrawerPills(); });

      var outPill = document.createElement('button');
      outPill.type = 'button';
      outPill.className = 'bg360-pill bg360-icon-pill bg360-hide-md';
      outPill.setAttribute('aria-label', 'Audio Output');
      outPill.title = 'Audio Output';
      outPill.innerHTML = iconSvg(ICONS.output);
      outPill.addEventListener('click', function () { LastWave.window.toggleRightPanel('output'); syncDrawerPills(); });

      var miniPill = document.createElement('button');
      miniPill.type = 'button';
      miniPill.className = 'bg360-pill bg360-icon-pill bg360-hide-md';
      miniPill.setAttribute('aria-label', 'Mini Player');
      miniPill.title = 'Mini Player';
      miniPill.innerHTML = iconSvg(ICONS.miniPlayer);
      miniPill.addEventListener('click', function () { LastWave.window.toggleMiniPlayer(); });

      osPills.appendChild(studioPill);
      osPills.appendChild(qPill);
      osPills.appendChild(eqPill);
      osPills.appendChild(outPill);
      osPills.appendChild(miniPill);

      right.appendChild(muteBtn);
      right.appendChild(volScrub);
      right.appendChild(osPills);

      function syncDrawerPills() {
        var rp = LastWave.window.getRightPanel ? LastWave.window.getRightPanel() : '';
        qPill.classList.toggle('is-on', rp === 'queue');
        eqPill.classList.toggle('is-on', rp === 'eq');
        outPill.classList.toggle('is-on', rp === 'output');
      }

      function syncVolume() {
        var muted = !!LastWave.player.isMuted();
        var vol = clamp(Number(LastWave.player.getVolume()), 0, 1);
        setHtmlIcon(muteBtn, muted ? ICONS.mute : ICONS.vol, false);
        muteBtn.classList.toggle('is-on', muted);
        volFill.style.width = ((muted ? 0 : vol) * 100).toFixed(1) + '%';
      }

      function syncBarState() {
        var playing = !!LastWave.player.isPlaying();
        setHtmlIcon(playOrb, playing ? ICONS.pause : ICONS.play, true);
        shufBtn.classList.toggle('is-on', !!LastWave.player.getShuffle());
        var rep = LastWave.player.getRepeat();
        repBtn.classList.toggle('is-on', rep !== 'off');
        repBtn.title = 'Repeat: ' + rep;
        var liked = currentTrack ? !!LastWave.library.isLiked(currentTrack.id || currentTrack.videoId) : false;
        likeB.classList.toggle('is-on', liked);
        syncVolume();
        syncDrawerPills();
      }

      function syncBarTrack(track) {
        if (!track) {
          titleBtn.textContent = 'Not Playing';
          artistSpan.textContent = 'Bubblegum 360 Engine';
          puckImg.removeAttribute('src');
        } else {
          titleBtn.textContent = track.title || 'Untitled';
          artistSpan.textContent = track.artist || 'Unknown Artist';
          if (track.artworkUrl) puckImg.src = track.artworkUrl;
          else puckImg.removeAttribute('src');
        }
        syncBarState();
      }

      function syncBarProgress(pos, dur) {
        var d = Number(dur || (currentTrack && currentTrack.durationSec) || 0);
        var p = clamp(Number(pos || 0), 0, d || 999999);
        var ratio = d > 0 ? clamp(p / d, 0, 1) : 0;
        puckFill.style.strokeDashoffset = (puckCirc * (1 - ratio)).toFixed(2);
        if (!scrubbingBar) {
          previewScrub(ratio);
        }
        scrub.setAttribute('aria-valuemin', '0');
        scrub.setAttribute('aria-valuemax', String(Math.round(d)));
        scrub.setAttribute('aria-valuenow', String(Math.round(p)));
        scrub.setAttribute('aria-valuetext', formatTime(p) + ' of ' + formatTime(d));
        timeBtn.textContent = prefs.remainingTime && d > 0
          ? '-' + formatTime(d - p) + ' / ' + formatTime(d)
          : formatTime(p) + ' / ' + formatTime(d);
      }

      barHandles = {
        syncTrack: syncBarTrack,
        syncState: syncBarState,
        syncProgress: syncBarProgress
      };

      syncBarTrack(currentTrack);
      syncBarProgress(LastWave.player.getPosition(), LastWave.player.getDuration());

      // Keep the progress bar, ring and clock smooth even when the app's
      // progress events are sparse (or carry older field names).
      var barTick = setInterval(function () {
        if (isDisposed || document.hidden || !bar.isConnected || scrubbingBar) return;
        try {
          syncBarProgress(LastWave.player.getPosition(), LastWave.player.getDuration());
        } catch (_) {}
      }, 200);

      return function unmountPlayerBar() {
        clearInterval(barTick);
        cancelAnimationFrame(barVisRaf);
        barHandles = null;
        container.innerHTML = '';
      };
    }
  }, pluginId);

  // =========================================================================
  // 8. DEDICATED 360° STUDIO PAGE (/app/bubblegum-360) + SIDEBAR ITEM
  // =========================================================================
  var studioCard = null;
  try {
    LastWave.ui.registerCustomApp({
      id: 'bubblegum-360-studio',
      route: '/app/bubblegum-360',
      title: 'Bubblegum 360 Studio',
      mount: function (container) {
        container.innerHTML = '';
        var rootEl = document.createElement('div');
        rootEl.className = 'bg360-studio';
        container.appendChild(rootEl);

        // Header + Mode Switcher
        var header = document.createElement('div');
        header.className = 'bg360-top-band';
        var hLeft = document.createElement('div');
        hLeft.innerHTML = '<div class="bg360-kicker"><span class="bg360-live-dot"></span>360° STUDIO // REACTIVE STAGE</div><h1 class="bg360-oversize-title">Sonic <span>Orbit</span></h1>';

        var modeNav = document.createElement('div');
        modeNav.className = 'bg360-ribbon-nav';
        var modes = [
          { id: 'corona', label: '360° Corona' },
          { id: 'bubbles', label: 'Bubble Columns' },
          { id: 'wave', label: 'Liquid Wave' }
        ];
        var modeBtns = {};
        modes.forEach(function (m) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'bg360-ribbon-pill';
          btn.textContent = m.label;
          if (prefs.visMode === m.id) {
            btn.style.background = 'linear-gradient(135deg, var(--bg360-hot), var(--bg360-cherry))';
            btn.style.color = '#ffffff';
          }
          btn.addEventListener('click', function () {
            prefs.visMode = m.id;
            storage.set('visMode', m.id);
            Object.keys(modeBtns).forEach(function (k) {
              var active = k === m.id;
              modeBtns[k].style.background = active ? 'linear-gradient(135deg, var(--bg360-hot), var(--bg360-cherry))' : '';
              modeBtns[k].style.color = active ? '#ffffff' : '';
            });
          });
          modeBtns[m.id] = btn;
          modeNav.appendChild(btn);
        });
        header.appendChild(hLeft);
        header.appendChild(modeNav);
        rootEl.appendChild(header);

        // Featured Studio 360° Card
        studioCard = create360SongCard({ hideStudioJump: true });
        studioCard.syncTrack(currentTrack);
        studioCard.syncProgress(LastWave.player.getPosition(), LastWave.player.getDuration());
        rootEl.appendChild(studioCard.el);

        // Dual Islands: Visualizer Canvas + Reactive Palette & Controls
        var grid = document.createElement('div');
        grid.className = 'bg360-studio-grid';
        rootEl.appendChild(grid);

        var visIsland = document.createElement('div');
        visIsland.className = 'bg360-island';
        var visHead = document.createElement('div');
        visHead.className = 'bg360-back-head bg360-stage-head';
        visHead.innerHTML = '<div><span class="bg360-kicker">BEAT-REACTIVE STAGE</span><div class="bg360-stage-title">Live Spectrum</div></div>';
        var metricsRow = document.createElement('div');
        metricsRow.className = 'bg360-metrics';
        var metricDefs = [
          { key: 'rms', label: 'RMS' },
          { key: 'bass', label: 'BASS' },
          { key: 'mid', label: 'MID' },
          { key: 'high', label: 'HIGH' }
        ];
        var metricRefs = {};
        metricDefs.forEach(function (m) {
          var cell = document.createElement('div');
          cell.className = 'bg360-metric';
          cell.setAttribute('data-metric', m.key);
          var top = document.createElement('div');
          top.className = 'bg360-metric-top';
          var lbl = document.createElement('span');
          lbl.className = 'bg360-metric-label';
          lbl.textContent = m.label;
          var val = document.createElement('span');
          val.className = 'bg360-metric-val';
          val.textContent = '0%';
          top.appendChild(lbl);
          top.appendChild(val);
          var bar = document.createElement('div');
          bar.className = 'bg360-metric-bar';
          var fill = document.createElement('i');
          fill.className = 'bg360-metric-fill';
          bar.appendChild(fill);
          cell.appendChild(top);
          cell.appendChild(bar);
          metricsRow.appendChild(cell);
          metricRefs[m.key] = { val: val, fill: fill, last: -1 };
        });
        visHead.appendChild(metricsRow);
        var studioCanvas = document.createElement('canvas');
        studioCanvas.className = 'bg360-studio-canvas';
        studioCanvas.setAttribute('aria-label', 'Beat-reactive visualizer');
        visIsland.appendChild(visHead);
        visIsland.appendChild(studioCanvas);
        grid.appendChild(visIsland);

        var ctrlIsland = document.createElement('div');
        ctrlIsland.className = 'bg360-island';
        var ctrlHead = document.createElement('div');
        ctrlHead.className = 'bg360-back-head';
        ctrlHead.innerHTML = '<span class="bg360-kicker">SONG PALETTE &amp; ATMOSPHERE</span><span class="bg360-chip bg360-chip--hot">LIVE</span>';
        ctrlIsland.appendChild(ctrlHead);

        var swGrid = document.createElement('div');
        swGrid.style.display = 'flex';
        swGrid.style.flexWrap = 'wrap';
        swGrid.style.gap = '10px';
        ctrlIsland.appendChild(swGrid);

        function updateSwatches(pal) {
          swGrid.innerHTML = '';
          (pal || artColors.palette).forEach(function (rgb, idx) {
            var card = document.createElement('div');
            card.className = 'bg360-chip';
            card.style.display = 'inline-flex';
            card.style.alignItems = 'center';
            card.style.gap = '8px';
            var dot = document.createElement('span');
            dot.className = 'bg360-swatch-dot';
            dot.style.backgroundColor = 'rgb(' + Math.round(rgb[0]) + ',' + Math.round(rgb[1]) + ',' + Math.round(rgb[2]) + ')';
            var txt = document.createElement('span');
            txt.textContent = 'TONE 0' + (idx + 1);
            card.appendChild(dot);
            card.appendChild(txt);
            swGrid.appendChild(card);
          });
        }
        updateSwatches(artColors.palette);
        var unsubStudioPal = onPaletteUpdate(updateSwatches);

        var toggles = document.createElement('div');
        toggles.style.display = 'flex';
        toggles.style.flexWrap = 'wrap';
        toggles.style.gap = '10px';
        toggles.style.marginTop = '6px';

        var atmoToggle = document.createElement('button');
        atmoToggle.type = 'button';
        atmoToggle.className = 'bg360-gloss-btn' + (prefs.atmoEnabled ? ' is-active' : '');
        atmoToggle.textContent = prefs.atmoEnabled ? 'Floating Bubbles: ON' : 'Floating Bubbles: OFF';
        atmoToggle.addEventListener('click', function () {
          prefs.atmoEnabled = !prefs.atmoEnabled;
          storage.set('atmoEnabled', prefs.atmoEnabled);
          atmoToggle.classList.toggle('is-active', prefs.atmoEnabled);
          atmoToggle.textContent = prefs.atmoEnabled ? 'Floating Bubbles: ON' : 'Floating Bubbles: OFF';
        });

        var tiltToggle = document.createElement('button');
        tiltToggle.type = 'button';
        tiltToggle.className = 'bg360-gloss-btn' + (prefs.tiltEnabled ? ' is-active' : '');
        tiltToggle.textContent = prefs.tiltEnabled ? '360° Card Tilt: ON' : '360° Card Tilt: OFF';
        tiltToggle.addEventListener('click', function () {
          prefs.tiltEnabled = !prefs.tiltEnabled;
          storage.set('tiltEnabled', prefs.tiltEnabled);
          tiltToggle.classList.toggle('is-active', prefs.tiltEnabled);
          tiltToggle.textContent = prefs.tiltEnabled ? '360° Card Tilt: ON' : '360° Card Tilt: OFF';
        });

        toggles.appendChild(atmoToggle);
        toggles.appendChild(tiltToggle);
        ctrlIsland.appendChild(toggles);

        var note = document.createElement('div');
        note.style.fontFamily = 'var(--bg360-sans)';
        note.style.fontSize = '13px';
        note.style.color = 'var(--bg360-ink-2)';
        note.style.lineHeight = '1.5';
        note.textContent = 'Song artwork pigments blend continuously into the stage backdrop while LastWave’s 48-band spectrum drives bass bubble buoyancy and high-frequency fizz.';
        ctrlIsland.appendChild(note);
        grid.appendChild(ctrlIsland);

        // Studio Visualizer Loop (HiDPI, three refined modes)
        var sCtx = studioCanvas.getContext('2d');
        var studioRaf = 0;
        var studioSize = { w: 0, h: 0, dpr: 0 };
        var bubbleCols = new Float32Array(16);

        function mixRgb(a, b, k) {
          return [
            Math.round(a[0] + (b[0] - a[0]) * k),
            Math.round(a[1] + (b[1] - a[1]) * k),
            Math.round(a[2] + (b[2] - a[2]) * k)
          ];
        }
        function rgbStr(c) {
          return c[0] + ',' + c[1] + ',' + c[2];
        }

        // Size is measured by ResizeObserver, not by reading clientWidth on every frame.
        var studioCssW = 760;
        var studioCssH = 300;
        var studioDpr = Math.min(window.devicePixelRatio || 1, 1.5);
        var studioMeasured = false;
        function measureStudioCanvas() {
          studioCssW = Math.max(240, Math.round(studioCanvas.clientWidth || 760));
          studioCssH = Math.max(180, Math.round(studioCanvas.clientHeight || 300));
          studioDpr = Math.min(window.devicePixelRatio || 1, 1.5);
          studioMeasured = true;
        }
        var studioRO = null;
        try {
          if (window.ResizeObserver) {
            studioRO = new ResizeObserver(measureStudioCanvas);
            studioRO.observe(studioCanvas);
          }
        } catch (_) {}
        window.addEventListener('resize', measureStudioCanvas);
        function syncStudioCanvas() {
          if (!studioMeasured) measureStudioCanvas();
          var cw = studioCssW, ch = studioCssH, dpr = studioDpr;
          if (studioSize.w !== cw || studioSize.h !== ch || studioSize.dpr !== dpr) {
            studioSize.w = cw;
            studioSize.h = ch;
            studioSize.dpr = dpr;
            studioCanvas.width = Math.round(cw * dpr);
            studioCanvas.height = Math.round(ch * dpr);
            if (sCtx) sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          }
          return studioSize;
        }

        function drawCoronaStage(w, h, t, playing, reduced) {
          var bins = spectrumState.smoothBins;
          var bass = spectrumState.bass;
          var cx = w / 2;
          var cy = h / 2;
          var minD = Math.min(w, h);
          var baseR = minD * 0.155;
          var orbR = baseR * (1 + bass * 0.085);
          var c1 = artColors.cur1;

          // Soft halo behind the orb in the artwork colour.
          var halo = sCtx.createRadialGradient(cx, cy, orbR * 0.5, cx, cy, minD * 0.52);
          halo.addColorStop(0, 'rgba(' + rgbStr(c1) + ',0.28)');
          halo.addColorStop(0.45, 'rgba(255,46,126,0.12)');
          halo.addColorStop(1, 'rgba(255,46,126,0)');
          sCtx.fillStyle = halo;
          sCtx.beginPath();
          sCtx.arc(cx, cy, minD * 0.52, 0, Math.PI * 2);
          sCtx.fill();

          // Faint orbit guide ring.
          var r0 = orbR + Math.max(16, minD * 0.045);
          var maxLen = minD * 0.25;
          sCtx.beginPath();
          sCtx.arc(cx, cy, r0 - 7, 0, Math.PI * 2);
          sCtx.strokeStyle = 'rgba(255,133,179,0.22)';
          sCtx.lineWidth = 1;
          sCtx.setLineDash([2, 7]);
          sCtx.stroke();
          sCtx.setLineDash([]);

          // 48 rounded radial bars.
          var rot = reduced ? 0 : t * 0.22;
          sCtx.lineCap = 'round';
          for (var i = 0; i < 48; i++) {
            var ang = -Math.PI / 2 + (i / 48) * Math.PI * 2 + rot;
            var val = bins[i] || 0;
            if (!playing && !reduced) val = Math.max(val, 0.10 + 0.055 * Math.sin(t * 1.7 + i * 0.36));
            var len = 8 + val * maxLen;
            var cosA = Math.cos(ang);
            var sinA = Math.sin(ang);
            sCtx.beginPath();
            sCtx.moveTo(cx + cosA * r0, cy + sinA * r0);
            sCtx.lineTo(cx + cosA * (r0 + len), cy + sinA * (r0 + len));
            sCtx.lineWidth = 3.6 + val * 3.2;
            var col = i < 16 ? '255,133,179' : (i < 32 ? '255,46,126' : '255,23,68');
            sCtx.strokeStyle = 'rgba(' + col + ',' + (0.42 + val * 0.55).toFixed(2) + ')';
            sCtx.stroke();
            // Bright tip dot on strong bands.
            if (val > 0.32) {
              sCtx.beginPath();
              sCtx.arc(cx + cosA * (r0 + len + 6), cy + sinA * (r0 + len + 6), 1.7, 0, Math.PI * 2);
              sCtx.fillStyle = 'rgba(255,236,244,' + (0.35 + val * 0.55).toFixed(2) + ')';
              sCtx.fill();
            }
          }

          // Outer bloom around the glossy orb.
          var bloom = sCtx.createRadialGradient(cx, cy, orbR * 0.75, cx, cy, orbR * 1.75);
          bloom.addColorStop(0, 'rgba(255,46,126,0.42)');
          bloom.addColorStop(0.55, 'rgba(255,23,68,0.16)');
          bloom.addColorStop(1, 'rgba(255,23,68,0)');
          sCtx.fillStyle = bloom;
          sCtx.beginPath();
          sCtx.arc(cx, cy, orbR * 1.75, 0, Math.PI * 2);
          sCtx.fill();

          // Glossy bubble orb.
          var sphere = sCtx.createRadialGradient(
            cx - orbR * 0.36, cy - orbR * 0.42, orbR * 0.06,
            cx, cy, orbR
          );
          sphere.addColorStop(0, 'rgba(255,255,255,0.98)');
          sphere.addColorStop(0.16, '#ffd3e3');
          sphere.addColorStop(0.46, '#ff5f98');
          sphere.addColorStop(0.8, '#e01b52');
          sphere.addColorStop(1, '#780a2b');
          sCtx.save();
          sCtx.beginPath();
          sCtx.arc(cx, cy, orbR, 0, Math.PI * 2);
          sCtx.fillStyle = sphere;
          sCtx.fill();
          sCtx.clip();
          // Inner shaded crescent bottom right.
          var shade = sCtx.createRadialGradient(
            cx + orbR * 0.4, cy + orbR * 0.5, orbR * 0.1,
            cx + orbR * 0.25, cy + orbR * 0.3, orbR * 1.15
          );
          shade.addColorStop(0, 'rgba(96,4,32,0.55)');
          shade.addColorStop(0.6, 'rgba(96,4,32,0.16)');
          shade.addColorStop(1, 'rgba(96,4,32,0)');
          sCtx.fillStyle = shade;
          sCtx.fillRect(cx - orbR, cy - orbR, orbR * 2, orbR * 2);
          // Specular highlight top left.
          sCtx.beginPath();
          sCtx.ellipse(cx - orbR * 0.34, cy - orbR * 0.46, orbR * 0.36, orbR * 0.2, -0.5, 0, Math.PI * 2);
          var spec = sCtx.createRadialGradient(
            cx - orbR * 0.42, cy - orbR * 0.5, 1,
            cx - orbR * 0.34, cy - orbR * 0.46, orbR * 0.4
          );
          spec.addColorStop(0, 'rgba(255,255,255,0.95)');
          spec.addColorStop(1, 'rgba(255,255,255,0)');
          sCtx.fillStyle = spec;
          sCtx.fill();
          sCtx.restore();
          // Thin glass rim.
          sCtx.beginPath();
          sCtx.arc(cx, cy, orbR, 0, Math.PI * 2);
          sCtx.strokeStyle = 'rgba(255,255,255,0.4)';
          sCtx.lineWidth = 1.5;
          sCtx.stroke();
        }

        // Pre-rendered bubble sprites per row: avoids 96 radial gradients per frame.
        var bubbleSprites = null;
        function getBubbleSprites() {
          if (bubbleSprites) return bubbleSprites;
          var hot = [255, 46, 126];
          var cherry = [255, 23, 68];
          var white = [255, 240, 246];
          var deep = [112, 6, 36];
          var rowsN = 6;
          bubbleSprites = [];
          for (var r = 0; r < rowsN; r++) {
            var up = r / (rowsN - 1);
            var baseCol = mixRgb(hot, cherry, up * 0.85);
            var lightCol = mixRgb(baseCol, white, 0.62);
            var darkCol = mixRgb(baseCol, deep, 0.55);
            var sp = document.createElement('canvas');
            sp.width = 96;
            sp.height = 96;
            var sc = sp.getContext('2d');
            if (!sc) { bubbleSprites.push(null); continue; }
            var c = 48, rr = 44;
            var g = sc.createRadialGradient(c - rr * 0.34, c - rr * 0.38, rr * 0.05, c, c, rr);
            g.addColorStop(0, 'rgba(255,255,255,0.97)');
            g.addColorStop(0.2, 'rgb(' + rgbStr(lightCol) + ')');
            g.addColorStop(0.62, 'rgb(' + rgbStr(baseCol) + ')');
            g.addColorStop(1, 'rgb(' + rgbStr(darkCol) + ')');
            sc.beginPath();
            sc.arc(c, c, rr, 0, Math.PI * 2);
            sc.fillStyle = g;
            sc.fill();
            sc.beginPath();
            sc.arc(c - rr * 0.36, c - rr * 0.4, rr * 0.14, 0, Math.PI * 2);
            sc.fillStyle = 'rgba(255,255,255,0.85)';
            sc.fill();
            bubbleSprites.push(sp);
          }
          return bubbleSprites;
        }

        function drawBubbleColumns(w, h, t, playing, reduced) {
          var bins = spectrumState.smoothBins;
          var cols = 16;
          var rows = 6;
          var padX = Math.max(20, w * 0.055);
          var padTop = h * 0.10;
          var padBottom = h * 0.08;
          var gridW = w - padX * 2;
          var gridH = h - padTop - padBottom;
          var cellW = gridW / cols;
          var cellH = gridH / rows;
          var maxR = Math.min(cellW, cellH) * 0.37;
          var sprites = getBubbleSprites();

          for (var c = 0; c < cols; c++) {
            var bIdx = c * 3;
            var band = ((bins[bIdx] || 0) + (bins[bIdx + 1] || 0) + (bins[bIdx + 2] || 0)) / 3;
            var target = clamp(Math.pow(band, 0.72) * 1.22, 0, 1);
            if (!playing && !reduced) {
              target = Math.max(target, 0.10 + 0.07 * Math.sin(t * 1.5 + c * 0.55));
            }
            if (reduced) target = band > 0.03 ? target : 0;
            bubbleCols[c] += (target - bubbleCols[c]) * (reduced ? 1 : 0.2);
            var level = bubbleCols[c] * rows;

            for (var r = 0; r < rows; r++) {
              var bx = padX + (c + 0.5) * cellW;
              var by = padBottom + gridH - (r + 0.5) * cellH;
              var frac = clamp(level - r, 0, 1);

              if (frac <= 0.02) {
                // Empty socket: quiet ring, keeps the grid readable.
                sCtx.beginPath();
                sCtx.arc(bx, by, maxR * 0.34, 0, Math.PI * 2);
                sCtx.fillStyle = 'rgba(255,255,255,0.035)';
                sCtx.fill();
                continue;
              }

              var rr = maxR * (0.42 + 0.58 * frac);

              // Soft contact shadow.
              sCtx.beginPath();
              sCtx.arc(bx + rr * 0.06, by + rr * 0.42, rr * 0.86, 0, Math.PI * 2);
              sCtx.fillStyle = 'rgba(46,0,16,0.30)';
              sCtx.fill();

              var sprite = sprites[r];
              if (sprite) {
                sCtx.drawImage(sprite, bx - rr, by - rr, rr * 2, rr * 2);
              }
            }
          }
        }

        var waveLayers = [
          { base: 0.62, amp: 0.46, speed: 0.55, phase: 0.0, top: 'rgba(255,150,190,0.42)', bot: 'rgba(255,46,126,0.05)', crest: 'rgba(255,210,228,0.55)' },
          { base: 0.72, amp: 0.38, speed: 0.8, phase: 1.5, top: 'rgba(255,86,145,0.52)', bot: 'rgba(255,23,68,0.12)', crest: 'rgba(255,190,214,0.65)' },
          { base: 0.83, amp: 0.30, speed: 1.1, phase: 2.7, top: 'rgba(255,36,96,0.78)', bot: 'rgba(183,7,52,0.42)', crest: 'rgba(255,225,238,0.85)' }
        ];
        var wavePts = new Float32Array(160);
        var waveGrads = [];
        var waveGradKey = '';
        function drawLiquidWave(w, h, t, playing, reduced) {
          var bins = spectrumState.smoothBins;
          var bass = spectrumState.bass;
          var step = Math.max(6, w / 110);
          var key = w + 'x' + h;
          if (key !== waveGradKey) {
            waveGradKey = key;
            waveGrads = [];
            for (var gI = 0; gI < waveLayers.length; gI++) {
              var gl = waveLayers[gI];
              var gr = sCtx.createLinearGradient(0, h * (gl.base - gl.amp), 0, h);
              gr.addColorStop(0, gl.top);
              gr.addColorStop(1, gl.bot);
              waveGrads.push(gr);
            }
          }
          var driftAmp = 5 + bass * h * 0.035;
          for (var L = 0; L < waveLayers.length; L++) {
            var lay = waveLayers[L];
            var n = 0;
            sCtx.beginPath();
            sCtx.moveTo(0, h);
            for (var x = 0; x <= w; x += step) {
              var u = x / w;
              var v = bins[Math.min(47, Math.floor(u * 47))] || 0;
              if (!playing && !reduced) v = 0.12 + 0.075 * Math.sin(t * 1.6 + u * 7 + lay.phase);
              var y = h * lay.base - (v * 0.86 + 0.08) * h * lay.amp * 0.62 + Math.sin(u * 6.4 + t * lay.speed + lay.phase) * driftAmp;
              wavePts[n++] = y;
              sCtx.lineTo(x, y);
            }
            sCtx.lineTo(w, h);
            sCtx.closePath();
            sCtx.fillStyle = waveGrads[L];
            sCtx.fill();
            // Bright crest line reuses the points computed above.
            sCtx.strokeStyle = lay.crest;
            sCtx.lineWidth = 1.4;
            sCtx.beginPath();
            for (var p = 0; p < n; p++) {
              var px = p * step;
              if (p === 0) sCtx.moveTo(px, wavePts[p]); else sCtx.lineTo(px, wavePts[p]);
            }
            sCtx.stroke();
          }
        }

        function drawStudio(now) {
          if (isDisposed || !rootEl.isConnected) return;
          studioRaf = requestAnimationFrame(drawStudio);
          if (!sCtx) return;
          var dim = syncStudioCanvas();
          var w = dim.w, h = dim.h;
          sCtx.clearRect(0, 0, w, h);

          var reduced = getReducedMotion();
          var playing = getCachedPlaying();
          var t = reduced ? 0 : now * 0.001;

          if (prefs.visMode === 'corona') {
            drawCoronaStage(w, h, t, playing, reduced);
          } else if (prefs.visMode === 'bubbles') {
            drawBubbleColumns(w, h, t, playing, reduced);
          } else {
            drawLiquidWave(w, h, t, playing, reduced);
          }

          // Metrics strip: fixed-width text and tiny meters.
          for (var m = 0; m < metricDefs.length; m++) {
            var def = metricDefs[m];
            var ref = metricRefs[def.key];
            var pct = Math.round(clamp(Number(spectrumState[def.key]) || 0, 0, 1) * 100);
            if (pct !== ref.last) {
              ref.last = pct;
              ref.val.textContent = pct + '%';
              ref.fill.style.transform = 'scaleX(' + clamp(pct / 100, 0, 1).toFixed(3) + ')';
            }
          }
        }
        studioRaf = requestAnimationFrame(drawStudio);

        return function unmountStudio() {
          cancelAnimationFrame(studioRaf);
          if (studioRO) {
            try { studioRO.disconnect(); } catch (_) {}
            studioRO = null;
          }
          window.removeEventListener('resize', measureStudioCanvas);
          unsubStudioPal();
          if (studioCard) {
            studioCard.destroy();
            studioCard = null;
          }
          container.innerHTML = '';
        };
      }
    }, pluginId);

    LastWave.ui.registerSidebarItem({
      id: 'bubblegum-360-nav',
      label: '360° Studio',
      route: '/app/bubblegum-360',
      icon: 'bubble360'
    }, pluginId);
  } catch (_) {}

  // =========================================================================
  // 9. PLAYER & THEME EVENT WIRING + ROUTE MUTATION OBSERVER
  // =========================================================================
  function refreshAllTrackViews(track) {
    currentTrack = track || null;
    var url = (track && track.artworkUrl) || '';
    if (url !== lastArtworkUrl || !track) {
      lastArtworkUrl = url;
      sampleTrackArtwork(track);
    }
    if (homeCard) homeCard.syncTrack(currentTrack);
    if (spinCard) spinCard.syncTrack(currentTrack);
    if (vinylCard) vinylCard.syncTrack(currentTrack);
    if (studioCard) studioCard.syncTrack(currentTrack);
    if (barHandles) barHandles.syncTrack(currentTrack);
    try {
      var q = LastWave.player.getQueue();
      if (Array.isArray(q)) queueCache = q;
    } catch (_) {}
    if (homeCard) homeCard.syncQueue();
  }

  function refreshAllControls() {
    syncPlayingCache();
    if (homeCard) homeCard.syncControls();
    if (spinCard) spinCard.syncControls();
    if (vinylCard) vinylCard.syncControls();
    if (studioCard) studioCard.syncControls();
    if (barHandles) barHandles.syncState();
  }

  function refreshAllProgress(pos, dur) {
    syncPlayerCache(pos, dur);
    var now = performance.now();
    if (now - lastTimeUpdate < 80) return;
    lastTimeUpdate = now;
    if (homeCard) homeCard.syncProgress(pos, dur);
    if (vinylCard) vinylCard.syncProgress(pos, dur);
    if (studioCard) studioCard.syncProgress(pos, dur);
    if (barHandles) barHandles.syncProgress(pos, dur);
  }

  unsubs.push(LastWave.events.on('trackChange', function (track) {
    playerCache.pos = 0;
    playerCache.posAt = performance.now();
    refreshAllTrackViews(track);
  }));
  unsubs.push(LastWave.events.on('playState', function () {
    refreshAllControls();
  }));
  unsubs.push(LastWave.events.on('progress', function (ev) {
    if (!ev) return;
    // LastWave sends positionSec/durationSec; accept older position/duration too.
    var pos = ev.positionSec != null ? ev.positionSec : ev.position;
    var dur = ev.durationSec != null ? ev.durationSec : ev.duration;
    if (pos == null) return;
    lastTimeUpdate = 0;
    refreshAllProgress(pos, dur);
  }));

  // Fallback poll: keeps progress, clock and track title live even if an event
  // is missed or the app is older than 3.0.
  var globalTick = setInterval(function () {
    if (isDisposed || document.hidden) return;
    try {
      var p = LastWave.player;
      var t = p.getCurrentTrack();
      var key = t ? (t.id || t.videoId || '') + '|' + (t.artworkUrl || '') : '';
      var curKey = currentTrack ? (currentTrack.id || currentTrack.videoId || '') + '|' + (currentTrack.artworkUrl || '') : '';
      if (key !== curKey) refreshAllTrackViews(t);
      syncPlayingCache();
      refreshAllProgress(p.getPosition(), p.getDuration());
    } catch (_) {}
  }, 250);
  intervals.push(globalTick);
  unsubs.push(LastWave.events.on('queueUpdate', function (q) {
    if (Array.isArray(q)) queueCache = q;
    try {
      var liveQ = LastWave.player.getQueue();
      if (Array.isArray(liveQ) && liveQ.length) queueCache = liveQ;
    } catch (_) {}
    if (homeCard) homeCard.syncQueue();
    if (spinCard) spinCard.syncQueue(false);
    if (vinylCard) vinylCard.syncQueue(false);
  }));

  if (LastWave.theme && LastWave.theme.onVariantChange) {
    unsubs.push(LastWave.theme.onVariantChange(function () {
      currentVariant = root.getAttribute('data-lw-theme-variant') || 'cherry-pop';
      sampleTrackArtwork(currentTrack);
    }));
  }

  // Hydrate initial state immediately
  try {
    queueCache = LastWave.player.getQueue() || [];
    refreshAllTrackViews(LastWave.player.getCurrentTrack());
    lastTimeUpdate = 0;
    syncPlayingCache();
    refreshAllProgress(LastWave.player.getPosition(), LastWave.player.getDuration());
  } catch (_) {}

  // Observe route DOM transitions so Home Stage & Settings Island stay mounted cleanly
  ensureHomeStage();
  ensureSettingsStrip();

  var shellObs = new MutationObserver(function () {
    if (isDisposed) return;
    ensureHomeStage();
    ensureSettingsStrip();
  });
  var appTarget = document.querySelector('[data-lw="main-content"]') || document.body;
  shellObs.observe(appTarget, { childList: true, subtree: true });
  observers.push(shellObs);

  // Also observe root variant attribute as fallback
  var attrObs = new MutationObserver(function () {
    if (isDisposed) return;
    currentVariant = root.getAttribute('data-lw-theme-variant') || 'cherry-pop';
    sampleTrackArtwork(currentTrack);
  });
  attrObs.observe(root, { attributes: true, attributeFilter: ['data-lw-theme-variant'] });
  observers.push(attrObs);

  // =========================================================================
  // 10. COMPLETE TEARDOWN / CLEANUP
  // =========================================================================
  return function cleanup() {
    isDisposed = true;
    var i;
    for (i = 0; i < observers.length; i++) {
      try { observers[i].disconnect(); } catch (_) {}
    }
    for (i = 0; i < unsubs.length; i++) {
      try { if (typeof unsubs[i] === 'function') unsubs[i](); } catch (_) {}
    }
    for (i = 0; i < rafIds.length; i++) {
      try { cancelAnimationFrame(rafIds[i]); } catch (_) {}
    }
    if (artColors.lerpRaf) cancelAnimationFrame(artColors.lerpRaf);
    for (i = 0; i < intervals.length; i++) {
      try { clearInterval(intervals[i]); } catch (_) {}
    }
    for (i = 0; i < cleanups.length; i++) {
      try { cleanups[i](); } catch (_) {}
    }
    if (homeCard) {
      try { homeCard.destroy(); } catch (_) {}
      homeCard = null;
    }
    if (spinCard) {
      try { spinCard.destroy(); } catch (_) {}
      spinCard = null;
    }
    if (vinylCard) {
      try { vinylCard.destroy(); } catch (_) {}
      vinylCard = null;
    }
    cardModeSyncers = [];
    if (homeStage && homeStage.parentNode) {
      homeStage.parentNode.removeChild(homeStage);
      homeStage = null;
    }
    if (settingsStrip && settingsStrip.parentNode) {
      settingsStrip.parentNode.removeChild(settingsStrip);
      settingsStrip = null;
    }
    if (studioCard) {
      try { studioCard.destroy(); } catch (_) {}
      studioCard = null;
    }

    var vars = [
      '--bg360-art1', '--bg360-art2', '--bg360-art3',
      '--bg360-bass', '--bg360-mid', '--bg360-high', '--bg360-rms'
    ];
    for (i = 0; i < vars.length; i++) {
      root.style.removeProperty(vars[i]);
    }
  };
})();
