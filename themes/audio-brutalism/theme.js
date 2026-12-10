/* ============================================================================
   AUDIO BRUTALISM — icon pack
   ----------------------------------------------------------------------------
   The CSS does the visual work. This script only swaps the glyphs for a
   squared, single-weight industrial set so the chrome matches the surfaces.

   Why so little: themes run as a function body (no import/export), and
   replacing a whole app region (player bar, title bar, Now Playing, side rail)
   throws away native behaviour — seeking, volume, window dragging, rail
   navigation, synced lyrics. Nothing here is a region replacement.

   Contract followed:
     · code runs at the script's top level, so the final `return` is the theme's
       cleanup (wrapping everything in an IIFE would silently drop it);
     · every register* receives `pluginId`;
     · the registration is feature-detected and wrapped in try/catch;
     · cleanup is idempotent and swallows a slot the host already dropped.
   ========================================================================== */

/* Shared geometry: 24×24, square caps, mitre joins, 1.6 stroke. Playback
   glyphs are solid blocks — a mechanism reads faster as a filled shape. */
var abStroke = function (body) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" ' +
    'stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true" focusable="false">' +
    body +
    "</svg>"
  );
};
var abSolid = function (body) {
  return (
    '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none" ' +
    'aria-hidden="true" focusable="false">' +
    body +
    "</svg>"
  );
};

/* Speaker body reused by the four volume states. */
var abSpeaker = "M4 9h3l4-3v12l-4-3H4z";

var AB_ICONS = {
  /* --- transport / playback --------------------------------------------- */
  play: abSolid('<path d="M8 5h2v14H8z"/><path d="M12 6l8 6-8 6z"/>'),
  pause: abSolid('<rect x="7" y="5" width="3.5" height="14"/><rect x="13.5" y="5" width="3.5" height="14"/>'),
  prev: abSolid('<rect x="6" y="5" width="2.5" height="14"/><path d="M19 6l-9 6 9 6z"/>'),
  next: abSolid('<rect x="15.5" y="5" width="2.5" height="14"/><path d="M5 6l9 6-9 6z"/>'),
  shuffle: abStroke('<path d="M3 7h4l10 10h4"/><path d="M17 14l4 3-4 3"/><path d="M3 17h4l3-3"/><path d="M17 4h4l-4 3"/>'),
  repeat: abStroke('<path d="M6 8h11v6"/><path d="M14 5l3 3-3 3"/><path d="M18 16H7v-6"/><path d="M10 19l-3-3 3-3"/>'),
  repeatOne: abStroke('<path d="M6 8h11v6"/><path d="M14 5l3 3-3 3"/><path d="M18 16H7v-6"/><path d="M10 19l-3-3 3-3"/><path d="M11.2 10.4l1-.8v4"/><path d="M10.4 14.2h2.6"/>'),

  /* --- volume ----------------------------------------------------------- */
  volume: abStroke('<path d="' + abSpeaker + '"/><path d="M15 10l3 4"/><path d="M18 10l-3 4"/>'),
  volumeLow: abStroke('<path d="' + abSpeaker + '"/><path d="M15 9.5a4 4 0 010 5"/>'),
  volumeHigh: abStroke('<path d="' + abSpeaker + '"/><path d="M15 9.5a4 4 0 010 5"/><path d="M17.5 7.5a7 7 0 010 9"/>'),
  volumeMute: abStroke('<path d="' + abSpeaker + '"/><path d="M15 9l4.5 6"/><path d="M19.5 9L15 15"/>'),

  /* --- library / navigation --------------------------------------------- */
  home: abStroke('<path d="M3 11l9-7 9 7"/><path d="M6 10v10h12V10"/>'),
  search: abStroke('<circle cx="10.5" cy="10.5" r="5.5"/><path d="M14.6 14.6L21 21"/>'),
  library: abStroke('<path d="M4 4v16"/><path d="M8 4v16"/><path d="M12 5v15"/><path d="M16 6l4 14"/>'),
  stats: abStroke('<path d="M4 20V11"/><path d="M9 20V5"/><path d="M14 20v-7"/><path d="M19 20V8"/>'),
  settings: abStroke('<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/><rect x="7" y="4" width="2.5" height="4"/><rect x="14" y="10" width="2.5" height="4"/><rect x="9" y="16" width="2.5" height="4"/>'),
  eq: abStroke('<path d="M7 4v16"/><path d="M12 4v16"/><path d="M17 4v16"/><rect x="5" y="12" width="4" height="3"/><rect x="10" y="7" width="4" height="3"/><rect x="15" y="14" width="4" height="3"/>'),
  heart: abStroke('<path d="M12 20l-7-6.6V8.5A4 4 0 0112 6a4 4 0 017 2.5v4.9z"/>'),
  queue: abStroke('<path d="M4 6h16"/><path d="M4 11h11"/><path d="M4 16h11"/><path d="M19 12l3 2-3 2z" fill="currentColor" stroke="none"/>'),
  deck: abStroke('<path d="M4 4v16"/><path d="M9 4v16"/><path d="M14 4v16"/><path d="M19 4v16"/><rect x="2" y="7" width="4" height="3"/><rect x="7" y="13" width="4" height="3"/><rect x="12" y="9" width="4" height="3"/><rect x="17" y="15" width="4" height="3"/>'),
  lyrics: abStroke('<path d="M4 6h16"/><path d="M4 10.5h12"/><path d="M4 15h16"/><path d="M4 19.5h8"/>'),
  album: abStroke('<rect x="4" y="4" width="16" height="16"/><circle cx="12" cy="12" r="4"/><rect x="11" y="11" width="2" height="2" fill="currentColor" stroke="none"/>'),
  artist: abStroke('<circle cx="12" cy="8.5" r="3.5"/><path d="M4 20c0-4 3.6-6 8-6s8 2 8 6"/>'),
  playlists: abStroke('<path d="M4 6h10"/><path d="M4 11h10"/><path d="M4 16h6"/><path d="M15 11l5 3-5 3z" fill="currentColor" stroke="none"/>'),
  radio: abStroke('<circle cx="12" cy="12" r="3"/><path d="M6.5 6.5a8 8 0 000 11"/><path d="M17.5 6.5a8 8 0 010 11"/>'),
  podcast: abStroke('<circle cx="12" cy="9" r="2.5"/><path d="M12 12v4"/><path d="M8 19a8 8 0 01-1-10"/><path d="M16 19a8 8 0 001-10"/>'),
  mixes: abStroke('<path d="M4 8h6l4 8h6"/><path d="M4 16h6l4-8h6"/><path d="M18 5l3 3-3 3"/>'),
  history: abStroke('<circle cx="12" cy="12" r="8"/><path d="M12 7v5l4 2"/>'),
  clock: abStroke('<circle cx="12" cy="12" r="8"/><path d="M12 7v5h4"/>'),
  sun: abStroke('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>'),
  moon: abStroke('<path d="M20 14A8 8 0 019 3a8 8 0 1011 11z"/>'),
  folder: abStroke('<path d="M3 6h6l2 3h10v10H3z"/>'),
  download: abStroke('<path d="M12 4v11"/><path d="M8 11l4 4 4-4"/><path d="M4 20h16"/>'),

  /* --- utility ---------------------------------------------------------- */
  plus: abStroke('<path d="M12 4v16"/><path d="M4 12h16"/>'),
  close: abStroke('<path d="M5 5l14 14"/><path d="M19 5L5 19"/>'),
  check: abStroke('<path d="M4 13l5 5L20 6"/>'),
  more: abSolid('<rect x="4" y="11" width="3" height="3"/><rect x="10.5" y="11" width="3" height="3"/><rect x="17" y="11" width="3" height="3"/>'),
  chevronDown: abStroke('<path d="M5 9l7 7 7-7"/>'),
  chevronLeft: abStroke('<path d="M15 4l-8 8 8 8"/>'),
  chevronRight: abStroke('<path d="M9 4l8 8-8 8"/>'),
  arrowLeft: abStroke('<path d="M20 12H5"/><path d="M10 6l-6 6 6 6"/>'),
  arrowRight: abStroke('<path d="M4 12h15"/><path d="M14 6l6 6-6 6"/>')
};

/* ---------------------------------------------------------------------------
   PRESS ROOM — the theme's own deck page.
   ---------------------------------------------------------------------------
   Additive only: one custom app route plus one sidebar item. No app region is
   replaced, so the player bar, seeking, drag and lyrics stay native.

   The analyser reads LastWave.player.onSpectrum, which gives 48 log-spaced
   bins (0..1). Nothing invents audio data: when frames stop arriving the deck
   prints STANDBY.
   ------------------------------------------------------------------------ */

var AB_DECK_ROUTE = "/app/press-room";
var AB_DECK_BARS = [24, 32, 48];

var abDeckStore = null;
try {
  if (typeof LastWave.storage === "function") abDeckStore = LastWave.storage(pluginId);
} catch (e) {
  abDeckStore = null;
}

var abDeckPref = function (key, fallback) {
  try {
    if (!abDeckStore) return fallback;
    var v = abDeckStore.get(key, fallback);
    return v === undefined || v === null ? fallback : v;
  } catch (e) {
    return fallback;
  }
};

var abDeckSave = function (key, value) {
  try {
    if (abDeckStore) abDeckStore.set(key, value);
  } catch (e) {
    /* Storage is a nicety; the deck still works without it. */
  }
};

var abClock = function (sec) {
  var s = Math.max(0, Math.floor(Number(sec) || 0));
  var m = Math.floor(s / 60);
  var r = s % 60;
  return m + ":" + (r < 10 ? "0" : "") + r;
};

/* textContent only: track titles come from the library and are never parsed. */
var abNode = function (tag, cls, text) {
  var n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined && text !== null) n.textContent = String(text);
  return n;
};

var abButton = function (label, aria, cls) {
  var b = abNode("button", cls || "abd-btn", label);
  b.type = "button";
  if (aria) b.setAttribute("aria-label", aria);
  return b;
};

function abMountDeck(container) {
  var p = LastWave.player;
  var root = abNode("div", "abd");
  root.setAttribute("role", "region");
  root.setAttribute("aria-label", "Press Room");

  /* ---- head ---- */
  var head = abNode("header", "abd-head");
  var headL = abNode("div", "abd-head-l");
  headL.append(
    abNode("p", "abd-kicker", "Audio Brutalism · mastering deck"),
    abNode("h1", "abd-title", "Press Room")
  );
  var headR = abNode("div", "abd-head-r");
  var bNp = abButton("Now playing", "Open Now Playing", "abd-btn abd-btn-ghost");
  bNp.addEventListener("click", function () {
    try {
      LastWave.nav.navigate("/now-playing");
    } catch (e) {
      /* Route names differ on older hosts; the button simply does nothing. */
    }
  });
  var bBack = abButton("Back", "Go back", "abd-btn abd-btn-ghost");
  bBack.addEventListener("click", function () {
    try {
      LastWave.nav.back();
    } catch (e) {
      /* No history: nothing to do. */
    }
  });
  headR.append(bNp, bBack);
  head.append(headL, headR);

  /* ---- now-playing plate ---- */
  var now = abNode("section", "abd-plate abd-now");
  now.setAttribute("aria-label", "Now playing");
  var art = abNode("div", "abd-art");
  var artImg = abNode("img");
  artImg.alt = "";
  artImg.decoding = "async";
  var artEmpty = abNode("span", "abd-art-empty", "No plate");
  art.append(artImg, artEmpty);

  var meta = abNode("div", "abd-meta");
  var mTitle = abNode("h2", "abd-track", "Nothing loaded");
  var mArtist = abNode("p", "abd-artist", "Pick a track from the run of show");
  var mSpec = abNode("p", "abd-spec", "— / —");
  meta.append(abNode("p", "abd-eyebrow", "On the plate"), mTitle, mArtist, mSpec);

  var seek = abNode("input", "abd-seek");
  seek.type = "range";
  seek.min = "0";
  seek.max = "1000";
  seek.value = "0";
  seek.setAttribute("aria-label", "Seek");
  var scrubbing = false;

  var transport = abNode("div", "abd-transport");
  var bPrev = abButton("Prev", "Previous track");
  var bPlay = abButton("Play", "Play or pause", "abd-btn abd-btn-lead");
  var bNext = abButton("Next", "Next track");
  var bShf = abButton("Shuffle", "Shuffle");
  var bRep = abButton("Repeat", "Cycle repeat");
  var bLike = abButton("Like", "Like this track");
  transport.append(bPrev, bPlay, bNext, bShf, bRep, bLike);
  bPrev.addEventListener("click", function () { try { p.previous(); } catch (e) {} });
  bNext.addEventListener("click", function () { try { p.next(); } catch (e) {} });
  bPlay.addEventListener("click", function () { try { p.togglePlay(); } catch (e) {} });
  bShf.addEventListener("click", function () { try { p.toggleShuffle(); } catch (e) {} });
  bRep.addEventListener("click", function () { try { p.cycleRepeat(); } catch (e) {} });
  bLike.addEventListener("click", function () {
    try {
      var t = p.getCurrentTrack();
      if (t) LastWave.library.toggleLike();
    } catch (e) {}
  });

  now.append(art, meta);
  now.append(seek, transport);

  /* ---- analyser ---- */
  var vis = abNode("section", "abd-plate abd-vis");
  vis.setAttribute("aria-label", "Analyser");
  var visHead = abNode("div", "abd-vis-head");
  visHead.append(abNode("span", "abd-eyebrow", "Analyser / 48 bands"));
  var visTools = abNode("div", "abd-vis-tools");
  var bMode = abButton(abDeckPref("mode", "bars") === "scope" ? "Scope" : "Bars", "Switch analyser style");
  var bBars = abButton(String(abDeckPref("bars", 32)), "Switch bar count");
  visTools.append(bMode, bBars);
  visHead.append(visTools);

  var canvas = abNode("canvas", "abd-canvas");
  canvas.setAttribute("aria-hidden", "true");
  var visFoot = abNode("div", "abd-vis-foot");
  /* The meter paints its own fill as a hard-stop gradient: a child element
     inside this flex row collapsed to zero width in WebView2. */
  var meter = abNode("div", "abd-meter");
  var readout = abNode("span", "abd-readout", "Rms 0.00 · 32 bands");
  visFoot.append(meter, readout);
  vis.append(visHead, canvas, visFoot);

  /* ---- run of show ---- */
  var list = abNode("section", "abd-plate abd-list");
  list.setAttribute("aria-label", "Run of show");
  var listHead = abNode("div", "abd-list-head");
  var listTitle = abNode("h2", "abd-list-title", "Run of show");
  var listCount = abNode("span", "abd-list-count", "0 tracks");
  listHead.append(listTitle, listCount);
  var rows = abNode("ol", "abd-rows");
  list.append(listHead, rows);

  root.append(head, now, vis, list);
  container.append(root);

  /* ---- analyser state ---- */
  var mode = abDeckPref("mode", "bars") === "scope" ? "scope" : "bars";
  var barCount = AB_DECK_BARS.indexOf(Number(abDeckPref("bars", 32))) >= 0 ? Number(abDeckPref("bars", 32)) : 32;
  var ctx = canvas.getContext("2d");
  var bins = [];
  var peaks = new Array(64).fill(0);
  var rms = 0;
  var lastFrame = 0;
  var cssW = 1;
  var cssH = 1;
  var raf = 0;
  var visible = true;
  var dirty = false;

  var palette = function () {
    var cs = getComputedStyle(document.documentElement);
    var v = function (name, fallback) {
      return (cs.getPropertyValue(name) || "").trim() || fallback;
    };
    return {
      accent: v("--lw-accent", "#ff5a1f"),
      cream: v("--ab-cream", "#e9dfc9"),
      rule: v("--ab-rule", "rgba(245,240,232,0.14)"),
      dim: v("--ab-ink-3", "#6f6a63"),
      paper: v("--ab-void", "#090909"),
    };
  };

  var sample = function (i, count) {
    if (!bins.length) return 0;
    /* Favour the low and mid bands, where music energy actually sits. */
    var a = Math.floor(Math.pow(i / count, 1.25) * bins.length);
    var b = Math.min(bins.length - 1, Math.max(a, Math.floor(Math.pow((i + 1) / count, 1.25) * bins.length)));
    var m = 0;
    for (var k = a; k <= b; k++) m = Math.max(m, Number(bins[k]) || 0);
    return Math.min(1, Math.max(0, m));
  };

  var grid = function (pal) {
    ctx.fillStyle = pal.paper;
    ctx.fillRect(0, 0, cssW, cssH);
    ctx.fillStyle = pal.rule;
    for (var g = 1; g < 8; g++) ctx.fillRect(0, Math.round((cssH * g) / 8), cssW, 1);
    for (var vx = 1; vx < 16; vx++) ctx.fillRect(Math.round((cssW * vx) / 16), 0, 1, cssH);
  };

  var drawBars = function (pal) {
    var n = barCount;
    var gut = 3;
    var bw = Math.max(2, (cssW - gut * (n + 1)) / n);
    var base = cssH - 14;
    var usable = base - 10;
    var seg = 5;
    var step = seg + 3;
    for (var i = 0; i < n; i++) {
      var v = sample(i, n);
      peaks[i] = Math.max(v, (peaks[i] || 0) - 0.012);
      var x = gut + i * (bw + gut);
      var blocks = Math.floor((v * usable) / step);
      /* Colour by how loud the band is, not by how high the block sits: a quiet
         band stays dim, a loud one is orange with a cream cap. */
      var body = v < 0.07 ? pal.dim : pal.accent;
      for (var s = 0; s < blocks; s++) {
        var rel = (s * step) / usable;
        ctx.fillStyle = rel > 0.78 ? pal.cream : body;
        ctx.fillRect(x, base - (s + 1) * step, bw, seg);
      }
      if (peaks[i] > 0.02) {
        ctx.fillStyle = pal.cream;
        ctx.fillRect(x, Math.max(2, base - peaks[i] * usable - 6), bw, 2);
      }
    }
    ctx.fillStyle = pal.accent;
    ctx.fillRect(0, base + 2, cssW, 2);
  };

  var drawScope = function (pal) {
    var mid = cssH / 2;
    var n = bins.length;
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2;
    ctx.lineJoin = "miter";
    ctx.beginPath();
    if (n > 1) {
      for (var i = 0; i < n; i++) {
        var x = (i / (n - 1)) * cssW;
        var y = mid - ((Number(bins[i]) || 0) - 0.5) * cssH * 0.78;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else {
      ctx.fillStyle = pal.rule;
      ctx.fillRect(0, mid, cssW, 1);
    }
    ctx.fillStyle = pal.cream;
    ctx.fillRect(0, Math.round(mid), 12, 2);
  };

  var draw = function () {
    if (!ctx || !cssW || !cssH) return;
    try {
      var pal = palette();
      grid(pal);
      if (mode === "scope") drawScope(pal);
      else drawBars(pal);
      if (performance.now() - lastFrame > 900) {
        var idleText = p.isPlaying() ? "No signal" : "Standby";
        ctx.fillStyle = pal.dim;
        ctx.font = "600 10px " + (getComputedStyle(document.documentElement).getPropertyValue("--ab-mono") || "monospace");
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(idleText.toUpperCase(), cssW / 2, cssH / 2 - 10);
        ctx.textAlign = "start";
      }
    } catch (e) {
      /* A paint error must never break the page. */
    }
  };

  var schedule = function () {
    if (raf || !visible) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      if (!dirty) return;
      dirty = false;
      draw();
    });
  };

  var resize = function () {
    var dpr = window.devicePixelRatio || 1;
    var r = canvas.getBoundingClientRect();
    cssW = Math.max(1, Math.round(r.width));
    cssH = Math.max(1, Math.round(r.height));
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dirty = true;
    draw();
  };

  var ro = new ResizeObserver(resize);
  ro.observe(canvas);

  var io = new IntersectionObserver(function (entries) {
    visible = entries.some(function (e) {
      return e.isIntersecting;
    });
    if (visible) {
      dirty = true;
      schedule();
    }
  });
  io.observe(root);

  var offSpectrum = null;
  try {
    if (typeof p.onSpectrum === "function") {
      offSpectrum = p.onSpectrum(function (frame) {
        if (!frame) return;
        if (Array.isArray(frame.bins) && frame.bins.length) bins = frame.bins;
        rms = Number(frame.rms) || 0;
        lastFrame = performance.now();
        meter.style.setProperty("--abd-rms", Math.round(Math.min(1, rms) * 100) + "%");
        readout.textContent = "Rms " + rms.toFixed(2) + " · " + barCount + " bands";
        dirty = true;
        schedule();
      });
    }
  } catch (e) {
    /* Older host: the canvas stays on STANDBY. */
  }

  var bModeClick = function () {
    mode = mode === "bars" ? "scope" : "bars";
    bMode.textContent = mode === "bars" ? "Bars" : "Scope";
    abDeckSave("mode", mode);
    dirty = true;
    schedule();
  };
  var bBarsClick = function () {
    var i = AB_DECK_BARS.indexOf(barCount);
    barCount = AB_DECK_BARS[(i + 1) % AB_DECK_BARS.length];
    bBars.textContent = String(barCount);
    abDeckSave("bars", barCount);
    readout.textContent = "Rms " + rms.toFixed(2) + " · " + barCount + " bands";
    dirty = true;
    schedule();
  };
  bMode.addEventListener("click", bModeClick);
  bBars.addEventListener("click", bBarsClick);

  /* ---- list + transport sync ---- */
  var rowEls = [];
  var listKey = "";
  var activeRow = null;

  var buildRows = function () {
    var q = [];
    try {
      q = p.getQueue() || [];
    } catch (e) {
      q = [];
    }
    var cur = null;
    try {
      cur = p.getCurrentTrack();
    } catch (e) {
      cur = null;
    }
    var curIdx = cur ? q.findIndex(function (x) { return x && x.id === cur.id; }) : -1;
    var key = q.length + "|" + curIdx;
    if (key === listKey) return;
    listKey = key;
    rows.textContent = "";
    rowEls = [];
    activeRow = null;
    listCount.textContent = q.length + (q.length === 1 ? " track" : " tracks");
    if (!q.length) {
      var empty = abNode("li", "abd-empty", "Queue is empty. Play something and it lands here.");
      rows.append(empty);
      return;
    }
    var frag = document.createDocumentFragment();
    var max = Math.min(q.length, 300);
    for (var i = 0; i < max; i++) {
      (function (idx) {
        var item = q[idx] || {};
        var li = abNode("li", "abd-row");
        var b = abNode("button", "abd-row-hit");
        b.type = "button";
        if (idx === curIdx) {
          b.setAttribute("aria-current", "true");
          activeRow = b;
        }
        b.append(
          abNode("span", "abd-row-num", String(idx + 1 < 10 ? "0" : "") + (idx + 1)),
          abNode("span", "abd-row-name", (item.title || "Unknown track") + " — " + (item.artist || "Unknown artist")),
          abNode("span", "abd-row-dur", item.durationSec > 0 ? abClock(item.durationSec) : "")
        );
        b.title = (item.title || "") + " — " + (item.artist || "");
        b.addEventListener("click", function () {
          try {
            if (typeof p.playAt === "function") p.playAt(idx);
          } catch (e) {
            /* Index may have moved; the next rebuild corrects the list. */
          }
        });
        li.append(b);
        frag.append(li);
      })(i);
    }
    rows.append(frag);
    if (activeRow) {
      var r = activeRow;
      /* Scroll the list only. scrollIntoView also scrolls the page, which threw
         the masthead off screen when the deck opened. */
      requestAnimationFrame(function () {
        var box = rows.getBoundingClientRect();
        var row = r.getBoundingClientRect();
        if (row.top < box.top || row.bottom > box.bottom) {
          rows.scrollTop += row.top - box.top - 36;
        }
      });
    }
  };

  var artKey = null;
  var sync = function () {
    var t = null;
    var pos = 0;
    var dur = 0;
    var playing = false;
    try {
      t = p.getCurrentTrack();
      pos = p.getPosition() || 0;
      dur = p.getDuration() || 0;
      playing = p.isPlaying();
    } catch (e) {
      /* Player not ready yet. */
    }

    var nextArt = (t && t.artworkUrl) || "";
    if (nextArt !== artKey) {
      artKey = nextArt;
      if (nextArt) {
        art.dataset.empty = "false";
        artImg.src = nextArt;
      } else {
        artImg.removeAttribute("src");
        art.dataset.empty = "true";
      }
    }

    mTitle.textContent = t ? t.title : "Nothing loaded";
    mArtist.textContent = t ? [t.artist, t.album].filter(Boolean).join(" · ") : "Pick a track from the run of show";
    var total = 0;
    try {
      total = (p.getQueue() || []).length;
    } catch (e) {
      total = 0;
    }
    var idx = 0;
    try {
      var q = p.getQueue() || [];
      idx = t ? q.findIndex(function (x) { return x && x.id === t.id; }) + 1 : 0;
    } catch (e) {
      idx = 0;
    }
    mSpec.textContent =
      (idx > 0 ? "Plate " + idx + " / " + total : total + " in the run") + " · " + abClock(pos) + " / " + abClock(dur);

    if (!scrubbing) seek.value = String(dur > 0 ? Math.round((pos / dur) * 1000) : 0);
    seek.setAttribute("aria-valuetext", abClock(pos) + " of " + abClock(dur));

    bPlay.textContent = playing ? "Pause" : "Play";
    bPlay.setAttribute("aria-pressed", playing ? "true" : "false");
    var shf = false;
    try {
      shf = Boolean(p.getShuffle());
    } catch (e) {}
    bShf.setAttribute("aria-pressed", shf ? "true" : "false");
    var rep = "off";
    try {
      rep = p.getRepeat() || "off";
    } catch (e) {}
    bRep.textContent = rep === "one" ? "Repeat 1" : rep === "all" ? "Repeat all" : "Repeat";
    bRep.setAttribute("aria-pressed", rep !== "off" ? "true" : "false");
    var liked = false;
    try {
      liked = Boolean(t && LastWave.library.isLiked(t.id));
    } catch (e) {}
    bLike.setAttribute("aria-pressed", liked ? "true" : "false");
    bLike.disabled = !t;
  };

  var tick = function () {
    sync();
    buildRows();
    if (performance.now() - lastFrame > 900) {
      meter.style.setProperty("--abd-rms", "0%");
      dirty = true;
      schedule();
    }
  };

  seek.addEventListener("pointerdown", function () {
    scrubbing = true;
  });
  seek.addEventListener("pointerup", function () {
    scrubbing = false;
  });
  seek.addEventListener("input", function () {
    scrubbing = true;
    var dur = 0;
    try {
      dur = p.getDuration() || 0;
    } catch (e) {}
    if (dur > 0) {
      try {
        p.seek((Number(seek.value) / 1000) * dur);
      } catch (e) {}
    }
  });
  seek.addEventListener("change", function () {
    scrubbing = false;
  });

  buildRows();
  sync();
  resize();
  var timer = setInterval(tick, 500);

  return function cleanupDeck() {
    clearInterval(timer);
    if (raf) cancelAnimationFrame(raf);
    try {
      ro.disconnect();
      io.disconnect();
    } catch (e) {}
    try {
      if (typeof offSpectrum === "function") offSpectrum();
    } catch (e) {}
    container.textContent = "";
  };
}

/* ---------------------------------------------------------------------------
   LIVE PRINTED BACKDROP
   ---------------------------------------------------------------------------
   The current cover is printed behind the whole shell: grey plate, accent
   wash, halftone screen, then a hard scrim. It cross-fades on track change.
   Nothing is blurred — a blurred photo reads as glass, which is the opposite
   of this theme.
   ------------------------------------------------------------------------ */

var AB_BG_ID = "ab-shell-bg";
var abBgRoot = null;
var abBgImg = null;
var abBgUrl = "";
var abBgObserver = null;
var abBgOff = null;

function abCreateBackdrop() {
  var wrap = document.createElement("div");
  wrap.id = AB_BG_ID;
  wrap.setAttribute("aria-hidden", "true");

  var base = document.createElement("div");
  base.className = "ab-bg-base";
  var tint = document.createElement("div");
  tint.className = "ab-bg-tint";
  var img = document.createElement("img");
  img.className = "ab-bg-art";
  img.alt = "";
  img.decoding = "async";
  var screen = document.createElement("div");
  screen.className = "ab-bg-screen";
  var scrim = document.createElement("div");
  scrim.className = "ab-bg-scrim";

  img.addEventListener("load", function () {
    if (abBgRoot === wrap && img.naturalWidth > 0 && abBgUrl) wrap.dataset.hasArt = "true";
  });
  img.addEventListener("error", function () {
    if (abBgRoot === wrap) delete wrap.dataset.hasArt;
  });

  wrap.append(base, tint, img, screen, scrim);
  return { wrap: wrap, img: img };
}

function abApplyBackdropTrack(track) {
  var url = track && typeof track.artworkUrl === "string" ? track.artworkUrl.trim() : "";
  if (!abBgRoot || !abBgImg) {
    abBgUrl = url;
    return;
  }
  if (!url) {
    abBgUrl = "";
    delete abBgRoot.dataset.hasArt;
    abBgImg.removeAttribute("src");
    return;
  }
  if (url === abBgUrl) return;
  abBgUrl = url;
  delete abBgRoot.dataset.hasArt;
  abBgImg.src = url;
  if (abBgImg.complete && abBgImg.naturalWidth > 0) abBgRoot.dataset.hasArt = "true";
}

function abMountBackdrop() {
  if (abBgRoot && abBgRoot.isConnected) return true;
  var shell = document.querySelector('[data-lw="app-shell"]');
  if (!shell) return false;
  var old = document.getElementById(AB_BG_ID);
  if (old) old.remove();
  var made = abCreateBackdrop();
  shell.prepend(made.wrap);
  abBgRoot = made.wrap;
  abBgImg = made.img;
  var track = null;
  try {
    track = LastWave.player.getCurrentTrack();
  } catch (e) {
    track = null;
  }
  abApplyBackdropTrack(track);
  return true;
}

var abCleanups = [];

try {
  if (LastWave && LastWave.ui && typeof LastWave.ui.registerIconPack === "function") {
    var abOffIcons = LastWave.ui.registerIconPack(AB_ICONS, pluginId);
    if (typeof abOffIcons === "function") abCleanups.push(abOffIcons);
  }
} catch (err) {
  /* The icon pack is a finishing layer; failing it must never block the theme. */
  if (window.console && console.warn) {
    console.warn("[audio-brutalism] icon pack skipped:", err);
  }
}

/* Backdrop: mount now, or wait for the shell to render. The Mini Player window
   has no shell and no backdrop, so it skips this branch entirely. */
try {
  if (
    !document.querySelector('[data-lw="mini-player"]') &&
    !abMountBackdrop() &&
    typeof MutationObserver === "function" &&
    document.body
  ) {
    abBgObserver = new MutationObserver(function () {
      if (abMountBackdrop() && abBgObserver) {
        abBgObserver.disconnect();
        abBgObserver = null;
      }
    });
    abBgObserver.observe(document.body, { childList: true, subtree: true });
  }
  if (LastWave.events && typeof LastWave.events.on === "function") {
    abBgOff = LastWave.events.on("trackChange", function (track) {
      abMountBackdrop();
      var next = track;
      if (!next) {
        try {
          next = LastWave.player.getCurrentTrack();
        } catch (e) {
          next = null;
        }
      }
      abApplyBackdropTrack(next);
    });
  }
} catch (err) {
  if (window.console && console.warn) {
    console.warn("[audio-brutalism] backdrop skipped:", err);
  }
}

abCleanups.push(function () {
  try {
    if (typeof abBgOff === "function") abBgOff();
  } catch (e) {}
  try {
    if (abBgObserver) abBgObserver.disconnect();
  } catch (e) {}
  var el = document.getElementById(AB_BG_ID);
  if (el) el.remove();
  abBgRoot = null;
  abBgImg = null;
});

/* ---------------------------------------------------------------------------
   MINI PLAYER — AB MINI
   --------------------------------------------------------------------------
   The Mini Player is a separate window. When its root is present the theme
   mounts its own compact card and hides the native one; if the mount fails the
   native card stays. This is the same takeover the Aura theme documents, with
   one difference: the native glyph buttons stay in the DOM (only hidden), so
   minimise, expand and close still go through the app's own handlers.

   No track data is invented: everything comes from LastWave.player and
   LastWave.events. Titles are written with textContent only.
   ------------------------------------------------------------------------ */

var ABM_ID = "ab-mini";
var abmCard = null;
var abmEls = null;
var abmArtUrl = "";
var abmScrub = false;
var abmPlaying = null;
var abmTimer = 0;
var abmOffs = [];

var ABM_MIN =
  '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" ' +
  'stroke-linecap="square" aria-hidden="true" focusable="false"><path d="M3 11h10"/></svg>';
var ABM_EXPAND =
  '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" ' +
  'stroke-linecap="square" aria-hidden="true" focusable="false">' +
  '<path d="M6 3H3v3"/><path d="M10 13h3v-3"/><path d="M3 6l4 4"/><path d="M13 10l-4-4"/></svg>';

/* Click a native window glyph. It is visually hidden, not removed, so the app's
   own minimise/expand/close handlers still run. */
var abmNativeGlyph = function (labels) {
  var root = document.querySelector('[data-lw="mini-player"]');
  if (!root) return false;
  for (var i = 0; i < labels.length; i++) {
    var b = root.querySelector('button[aria-label="' + labels[i] + '"]');
    if (b) {
      try {
        b.click();
        return true;
      } catch (e) {
        /* Try the next label. */
      }
    }
  }
  return false;
};

var abmToggleWindow = function () {
  try {
    if (LastWave.window && typeof LastWave.window.toggleMiniPlayer === "function") {
      LastWave.window.toggleMiniPlayer();
    }
  } catch (e) {
    /* No window API: the button simply does nothing. */
  }
};

var abUnmountMini = function () {
  if (abmCard) {
    try {
      abmCard.remove();
    } catch (e) {}
  }
  abmCard = null;
  abmEls = null;
  abmArtUrl = "";
  abmScrub = false;
  abmPlaying = null;
  try {
    document.body.classList.remove("abm-on");
  } catch (e) {}
};

window.abMountMini = function () {
  return abMountMini();
};

function abMountMini() {
  var root = document.querySelector('[data-lw="mini-player"]');
  if (!root) {
    if (abmCard) abUnmountMini();
    return;
  }
  if (abmCard && abmCard.isConnected) return;
  if (!document.body) return;
  if (abmCard) abUnmountMini();

  var el = document.createElement("aside");
  el.id = ABM_ID;
  el.className = "abm";
  el.setAttribute("role", "region");
  el.setAttribute("aria-label", "Audio Brutalism mini player");
  el.innerHTML =
    '<div class="abm-top" data-tauri-drag-region>' +
    '<span class="abm-brand"><b>Audio Brutalism</b><span class="abm-tag">Mini</span></span>' +
    '<div class="abm-tools">' +
    '<button type="button" class="abm-tool" data-abm="like" aria-label="Like track" aria-pressed="false">' +
    AB_ICONS.heart +
    "</button>" +
    '<button type="button" class="abm-tool" data-abm="min" aria-label="Minimize">' +
    ABM_MIN +
    "</button>" +
    '<button type="button" class="abm-tool" data-abm="expand" aria-label="Expand to window">' +
    ABM_EXPAND +
    "</button>" +
    '<button type="button" class="abm-tool abm-danger" data-abm="close" aria-label="Close mini player">' +
    AB_ICONS.close +
    "</button>" +
    "</div></div>" +
    '<div class="abm-body">' +
    '<button type="button" class="abm-art" data-abm="art" aria-label="Expand to window" data-empty="true">' +
    '<img alt="" decoding="async"><span>No plate</span></button>' +
    '<div class="abm-meta" data-tauri-drag-region>' +
    '<p class="abm-title">Nothing loaded</p>' +
    '<p class="abm-artist">Queue a track</p>' +
    "</div>" +
    '<div class="abm-transport">' +
    '<button type="button" class="abm-btn" data-abm="prev" aria-label="Previous track">' +
    AB_ICONS.prev +
    "</button>" +
    '<button type="button" class="abm-btn abm-play" data-abm="play" aria-label="Play or pause">' +
    AB_ICONS.play +
    "</button>" +
    '<button type="button" class="abm-btn" data-abm="next" aria-label="Next track">' +
    AB_ICONS.next +
    "</button>" +
    "</div></div>" +
    '<div class="abm-foot">' +
    '<span class="abm-time" data-abm="cur">0:00</span>' +
    '<input class="abm-seek" data-abm="seek" type="range" min="0" max="1000" step="1" value="0" aria-label="Seek">' +
    '<span class="abm-time" data-abm="dur">0:00</span>' +
    "</div>";

  document.body.appendChild(el);
  document.body.classList.add("abm-on");
  abmCard = el;
  abmEls = {
    title: el.querySelector(".abm-title"),
    artist: el.querySelector(".abm-artist"),
    art: el.querySelector(".abm-art"),
    img: el.querySelector(".abm-art img"),
    like: el.querySelector('[data-abm="like"]'),
    play: el.querySelector('[data-abm="play"]'),
    seek: el.querySelector('[data-abm="seek"]'),
    cur: el.querySelector('[data-abm="cur"]'),
    dur: el.querySelector('[data-abm="dur"]')
  };

  var p = LastWave.player;
  var on = function (key, fn) {
    var b = el.querySelector('[data-abm="' + key + '"]');
    if (b) b.addEventListener("click", fn);
  };

  on("prev", function () {
    try {
      p.previous();
    } catch (e) {}
  });
  on("next", function () {
    try {
      p.next();
    } catch (e) {}
  });
  on("play", function () {
    try {
      p.togglePlay();
    } catch (e) {}
    abSyncMini();
  });
  on("like", function () {
    try {
      LastWave.library.toggleLike();
    } catch (e) {}
    abSyncMini();
  });

  var expand = function () {
    if (abmNativeGlyph(["Expand to window", "Expand"])) return;
    abmToggleWindow();
  };
  on("expand", expand);
  on("art", expand);
  on("min", function () {
    if (abmNativeGlyph(["Minimize"])) return;
    try {
      window.__TAURI_INTERNALS__.invoke("plugin:window:minimize", { label: "main" });
    } catch (e) {}
  });
  on("close", function () {
    if (abmNativeGlyph(["Close mini player", "Close"])) return;
    try {
      window.__TAURI_INTERNALS__.invoke("plugin:window:close", { label: "main" });
    } catch (e) {}
    abmToggleWindow();
  });

  var seekEl = abmEls.seek;
  var paintSeek = function (value) {
    seekEl.style.setProperty("--abm-p", (Number(value) / 10).toFixed(2) + "%");
  };
  if (seekEl) {
    seekEl.addEventListener("pointerdown", function () {
      abmScrub = true;
    });
    seekEl.addEventListener("pointerup", function () {
      abmScrub = false;
    });
    seekEl.addEventListener("input", function () {
      abmScrub = true;
      paintSeek(seekEl.value);
      var dur = 0;
      try {
        dur = p.getDuration() || 0;
      } catch (e) {}
      if (dur > 0) {
        try {
          p.seek((Number(seekEl.value) / 1000) * dur);
        } catch (e) {}
      }
    });
    seekEl.addEventListener("change", function () {
      abmScrub = false;
    });
  }

  abSyncMini();
}

var abSyncMini = function () {
  if (!abmEls || !abmCard || !abmCard.isConnected) return;
  var p = LastWave.player;
  var t = null;
  var pos = 0;
  var dur = 0;
  var playing = false;
  try {
    t = p.getCurrentTrack();
    pos = p.getPosition() || 0;
    dur = p.getDuration() || 0;
    playing = Boolean(p.isPlaying());
  } catch (e) {
    /* Player not ready: keep the last printed state. */
  }

  abmEls.title.textContent = t && t.title ? String(t.title) : "Nothing loaded";
  abmEls.artist.textContent = t
    ? [t.artist, t.album].filter(Boolean).join(" · ") || "Unknown artist"
    : "Queue a track";

  var url = (t && typeof t.artworkUrl === "string" && t.artworkUrl) || "";
  if (url !== abmArtUrl) {
    abmArtUrl = url;
    if (url) {
      abmEls.img.src = url;
      abmEls.art.dataset.empty = "false";
    } else {
      abmEls.img.removeAttribute("src");
      abmEls.art.dataset.empty = "true";
    }
  }

  if (abmPlaying !== playing) {
    abmPlaying = playing;
    abmEls.play.innerHTML = playing ? AB_ICONS.pause : AB_ICONS.play;
    abmEls.play.setAttribute("aria-label", playing ? "Pause" : "Play");
  }

  var liked = false;
  try {
    liked = Boolean(t && LastWave.library.isLiked(t.id));
  } catch (e) {}
  abmEls.like.setAttribute("aria-pressed", liked ? "true" : "false");
  abmEls.like.disabled = !t;

  var ratio = dur > 0 ? Math.min(1, Math.max(0, pos / dur)) : 0;
  if (!abmScrub) {
    abmEls.seek.value = String(Math.round(ratio * 1000));
    abmEls.seek.style.setProperty("--abm-p", (ratio * 100).toFixed(2) + "%");
  }
  abmEls.cur.textContent = abClock(pos);
  abmEls.dur.textContent = abClock(dur);
  abmEls.seek.setAttribute("aria-valuetext", abClock(pos) + " of " + abClock(dur));
};

try {
  abMountMini();
  abmTimer = setInterval(function () {
    abMountMini();
    abSyncMini();
  }, 400);
  if (LastWave.events && typeof LastWave.events.on === "function") {
    var abmEvents = ["trackChange", "playState", "progress"];
    for (var abmI = 0; abmI < abmEvents.length; abmI++) {
      try {
        var abmOff = LastWave.events.on(abmEvents[abmI], abSyncMini);
        if (typeof abmOff === "function") abmOffs.push(abmOff);
      } catch (e) {}
    }
  }
} catch (err) {
  if (window.console && console.warn) {
    console.warn("[audio-brutalism] mini player skipped:", err);
  }
}

abCleanups.push(function () {
  if (abmTimer) {
    clearInterval(abmTimer);
    abmTimer = 0;
  }
  while (abmOffs.length) {
    var off = abmOffs.pop();
    try {
      if (typeof off === "function") off();
    } catch (e) {}
  }
  abUnmountMini();
});

/* ---------------------------------------------------------------------------
   Mini analyser — a printed meter on the player bar
   --------------------------------------------------------------------------
   The bar stays native, so nothing is replaced. A small canvas plate is added
   to it, the bar reserves the plate's width, and the meter reads
   LastWave.player.onSpectrum — the same 48 log-spaced bins the Press Room
   uses. When frames stop, the plate prints STANDBY. No audio data is invented.
   ------------------------------------------------------------------------ */

var ABV_ID = "ab-mini-vis";
var abvCleanup = null;
var abvTimer = 0;

function abMountMiniVis() {
  var bar = document.querySelector('[data-lw="player-bar"]');
  if (!bar || !bar.appendChild) return false;
  var old = document.getElementById(ABV_ID);
  if (old && old.parentNode === bar) return true;
  if (old && old.parentNode) old.parentNode.removeChild(old);

  var p = LastWave.player || {};
  var wrap = abNode("div", "abv");
  wrap.id = ABV_ID;
  wrap.setAttribute("aria-hidden", "true");
  var canvas = abNode("canvas", "abv-canvas");
  wrap.appendChild(canvas);
  bar.appendChild(wrap);

  var ctx = canvas.getContext("2d");
  var BARS = 20;
  var bins = [];
  var peaks = [];
  var lastFrame = 0;
  var raf = 0;
  var dirty = true;
  var visible = true;
  var w = 0;
  var h = 0;
  var ro = null;
  var io = null;
  var offSpectrum = null;

  var palette = function () {
    var cs = getComputedStyle(document.documentElement);
    var v = function (name, fallback) {
      return (cs.getPropertyValue(name) || "").trim() || fallback;
    };
    return {
      accent: v("--lw-accent", "#ff5a1f"),
      cream: v("--ab-cream", "#e9dfc9"),
      dim: v("--ab-ink-3", "#6f6a63"),
      paper: v("--ab-void", "#090909")
    };
  };

  var sample = function (i) {
    if (!bins.length) return 0;
    var a = Math.floor(Math.pow(i / BARS, 1.25) * bins.length);
    var b = Math.min(bins.length - 1, Math.max(a, Math.floor(Math.pow((i + 1) / BARS, 1.25) * bins.length)));
    var m = 0;
    for (var k = a; k <= b; k++) m = Math.max(m, Number(bins[k]) || 0);
    return Math.min(1, Math.max(0, m));
  };

  var draw = function () {
    if (!ctx || !w || !h) return;
    try {
      var pal = palette();
      ctx.fillStyle = pal.paper;
      ctx.fillRect(0, 0, w, h);
      /* One set of ruled ticks: the meter's printed graph paper. */
      ctx.fillStyle = "rgba(245,240,232,0.10)";
      for (var gy = 8; gy < h - 7; gy += 8) ctx.fillRect(0, gy, w, 1);
      var base = h - 4;
      var usable = base - 4;
      var gap = 2;
      var bw = Math.max(2, (w - gap * (BARS + 1)) / BARS);
      for (var i = 0; i < BARS; i++) {
        var v = sample(i);
        peaks[i] = Math.max(v, (peaks[i] || 0) - 0.02);
        var x = gap + i * (bw + gap);
        var bh = Math.round(v * usable);
        ctx.fillStyle = v < 0.05 ? pal.dim : pal.accent;
        if (bh > 0) ctx.fillRect(x, base - bh, bw, bh);
        if (bh > 3) {
          ctx.fillStyle = pal.cream;
          ctx.fillRect(x, base - bh, bw, 2);
        }
        if (peaks[i] > 0.03) {
          ctx.fillStyle = pal.cream;
          ctx.fillRect(x, Math.max(2, Math.round(base - peaks[i] * usable) - 3), bw, 1);
        }
      }
      ctx.fillStyle = pal.accent;
      ctx.fillRect(0, base, w, 2);
      if (performance.now() - lastFrame > 900) {
        ctx.fillStyle = pal.dim;
        ctx.font = "600 7px " + ((getComputedStyle(document.documentElement).getPropertyValue("--ab-mono") || "monospace").trim());
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(p.isPlaying && p.isPlaying() ? "NO SIGNAL" : "STANDBY", w / 2, h / 2 - 2);
        ctx.textAlign = "start";
      }
    } catch (e) {
      /* A paint error must never break the bar. */
    }
  };

  var schedule = function () {
    if (raf || !visible) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      if (!dirty) return;
      dirty = false;
      draw();
    });
  };

  var resize = function () {
    var dpr = window.devicePixelRatio || 1;
    var r = wrap.getBoundingClientRect();
    w = Math.max(1, Math.round(r.width));
    h = Math.max(1, Math.round(r.height));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dirty = true;
    draw();
  };

  try {
    if (typeof ResizeObserver === "function") {
      ro = new ResizeObserver(resize);
      ro.observe(wrap);
    }
  } catch (e) {}

  try {
    if (typeof IntersectionObserver === "function") {
      io = new IntersectionObserver(function (entries) {
        visible = entries.some(function (e) {
          return e.isIntersecting;
        });
        if (visible) {
          dirty = true;
          schedule();
        }
      });
      io.observe(wrap);
    }
  } catch (e) {}

  try {
    if (p && typeof p.onSpectrum === "function") {
      offSpectrum = p.onSpectrum(function (frame) {
        if (!frame) return;
        if (Array.isArray(frame.bins) && frame.bins.length) bins = frame.bins;
        lastFrame = performance.now();
        dirty = true;
        schedule();
      });
    }
  } catch (e) {
    /* Older host: the plate stays on STANDBY. */
  }

  resize();
  draw();

  abvCleanup = function () {
    try {
      if (ro) ro.disconnect();
    } catch (e) {}
    try {
      if (io) io.disconnect();
    } catch (e) {}
    try {
      if (typeof offSpectrum === "function") offSpectrum();
    } catch (e) {}
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    var el = document.getElementById(ABV_ID);
    if (el && el.parentNode) el.parentNode.removeChild(el);
    abvCleanup = null;
  };

  return true;
}

var abvTryMount = function () {
  var done = false;
  try {
    done = abMountMiniVis();
  } catch (e) {
    done = false;
  }
  if (done && abvTimer) {
    clearInterval(abvTimer);
    abvTimer = 0;
  }
};

/* The bar can mount after this script runs, so retry briefly, then stop. */
var abvTries = 0;
abvTryMount();
abvTimer = setInterval(function () {
  abvTries += 1;
  abvTryMount();
  if (abvTries > 60 && abvTimer) {
    clearInterval(abvTimer);
    abvTimer = 0;
  }
}, 500);

abCleanups.push(function () {
  if (abvTimer) {
    clearInterval(abvTimer);
    abvTimer = 0;
  }
  if (abvCleanup) abvCleanup();
});

/* The deck is additive: a route, a rail entry and a player-bar button. If a
   host lacks an API the theme still works, so each call is guarded. */
try {
  if (LastWave.ui) {
    if (typeof LastWave.ui.registerCustomApp === "function") {
      var abOffDeck = LastWave.ui.registerCustomApp(
        {
          id: "audio-brutalism-press-room",
          route: AB_DECK_ROUTE,
          title: "Press Room",
          mount: abMountDeck
        },
        pluginId
      );
      if (typeof abOffDeck === "function") abCleanups.push(abOffDeck);
    }
    if (typeof LastWave.ui.registerPlayerBarControl === "function") {
      var abOffBar = LastWave.ui.registerPlayerBarControl(
        {
          id: "ab-press-room-bar",
          label: "Press Room",
          icon: "deck",
          onClick: function () {
            try {
              LastWave.nav.navigate(AB_DECK_ROUTE);
            } catch (e) {
              /* No router on this host. */
            }
          }
        },
        pluginId
      );
      if (typeof abOffBar === "function") abCleanups.push(abOffBar);
    }
    if (typeof LastWave.ui.registerSidebarItem === "function") {
      var abOffDeckNav = LastWave.ui.registerSidebarItem(
        {
          id: "audio-brutalism-press-room-nav",
          label: "Press Room",
          route: AB_DECK_ROUTE,
          icon: "deck"
        },
        pluginId
      );
      if (typeof abOffDeckNav === "function") abCleanups.push(abOffDeckNav);
    }
  }
} catch (err) {
  if (window.console && console.warn) {
    console.warn("[audio-brutalism] press room skipped:", err);
  }
}

return function cleanupAudioBrutalism() {
  while (abCleanups.length) {
    var off = abCleanups.pop();
    try {
      if (typeof off === "function") off();
    } catch (_) {
      /* The host may already have dropped the slot; nothing left to undo. */
    }
  }
};
