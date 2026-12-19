/* Pixel Night — theme script (apiVersion: 1)
 * 1. Loads the pixel fonts.
 * 2. Generates the pixel night landscape (stars, moon, stepped hills, a little
 *    town with lit windows) and puts it in --pn-scene for theme.css.
 * 3. Builds a pixel mouse pointer into --pn-pointer.
 * 4. Registers an 8-bit icon pack drawn from 8x8 bitmaps.
 * Runs as a function body with LastWave & pluginId in scope. */

const root = document.documentElement;
const cleanups = [];

/* --- 1. Fonts ------------------------------------------------------------ */

const FONT_LINK_ID = 'pixel-night-fonts';
document.getElementById(FONT_LINK_ID)?.remove();
const link = document.createElement('link');
link.id = FONT_LINK_ID;
link.rel = 'stylesheet';
link.href = 'https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;500;600;700&family=Silkscreen&display=swap';
document.head.append(link);
cleanups.push(() => link.remove());

const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

/* --- 2. The pixel landscape ---------------------------------------------- */

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function scene() {
  const W = 320, H = 180, r = rng(7);
  const out = [];
  const rect = (x, y, w, h, fill, op = 1) =>
    out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${op < 1 ? ` opacity="${op}"` : ''}/>`);

  // Sky in hard bands, darkest at the top
  const bands = ['#0b0d1a', '#0e1022', '#12152a', '#171a35', '#1d1d40', '#26214a', '#2d2350'];
  const bandH = Math.ceil(H * 0.72 / bands.length);
  bands.forEach((c, i) => rect(0, i * bandH, W, bandH + 1, c));
  rect(0, bands.length * bandH, W, H, '#2d2350');

  // Stars: sparse and dim so they never read as marks on the text above them
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(r() * W), y = Math.floor(r() * H * 0.5);
    rect(x, y, 1, 1, r() > 0.7 ? '#ffc38f' : '#f4f1ff', 0.15 + r() * 0.3);
  }
  for (let i = 0; i < 3; i++) {
    const x = 10 + Math.floor(r() * (W - 20)), y = 6 + Math.floor(r() * H * 0.3);
    rect(x - 1, y, 3, 1, '#ffffff', 0.4);
    rect(x, y - 1, 1, 3, '#ffffff', 0.4);
  }

  // Moon: a small stepped disc near the top-right corner, with a glow ring
  const mx = 292, my = 28, mr = 6; // y16 was cropped under the title bar by background-size: cover
  for (let dy = -mr - 3; dy <= mr + 3; dy++) {
    const half = Math.floor(Math.sqrt(Math.max(0, (mr + 3) ** 2 - dy * dy)));
    rect(mx - half, my + dy, half * 2, 1, '#ffe6b8', 0.08);
  }
  for (let dy = -mr; dy <= mr; dy++) {
    const half = Math.floor(Math.sqrt(mr * mr - dy * dy));
    rect(mx - half, my + dy, half * 2, 1, '#ffe6b8');
  }
  rect(mx - 3, my - 2, 2, 2, '#f2cf96');
  rect(mx + 1, my + 2, 2, 1, '#f2cf96');

  // Three layers of stepped hills, back to front
  const layers = [
    { base: 0.66, amp: 14, freq: 0.045, color: '#3a2a5c' },
    { base: 0.76, amp: 10, freq: 0.07, color: '#24203f' },
    { base: 0.86, amp: 7, freq: 0.11, color: '#141428' },
  ];
  layers.forEach((l, li) => {
    let d = `M0 ${H}`;
    for (let x = 0; x <= W; x += 4) {
      const y = Math.floor(H * l.base + Math.sin(x * l.freq + li * 2) * l.amp + Math.cos(x * l.freq * 2.3 + li) * l.amp * 0.35);
      d += ` V${y} H${x + 4}`;
    }
    d += ` V${H} Z`;
    out.push(`<path d="${d}" fill="${l.color}"/>`);

    // A small town on the middle layer, with warm lit windows
    if (li === 1) {
      for (let i = 0; i < 9; i++) {
        const x = 20 + i * 32 + Math.floor(r() * 10), w = 10 + Math.floor(r() * 8), h = 8 + Math.floor(r() * 16);
        const y = Math.floor(H * l.base) - h + 4;
        rect(x, y, w, h + 8, '#1b1934');
        rect(x - 1, y - 2, w + 2, 2, '#1b1934');
        for (let wy = y + 3; wy < y + h; wy += 4) {
          for (let wx = x + 2; wx < x + w - 2; wx += 3) {
            if (r() > 0.55) rect(wx, wy, 1, 2, r() > 0.3 ? '#ffc38f' : '#ffb36b', 0.45);
          }
        }
      }
    }
  });

  // Fireflies over the front hills
  for (let i = 0; i < 14; i++) {
    rect(Math.floor(r() * W), Math.floor(H * 0.8 + r() * H * 0.15), 1, 1, '#8affc1', 0.45);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges">${out.join('')}</svg>`;
}

root.style.setProperty('--pn-scene', svgUrl(scene()));
cleanups.push(() => root.style.removeProperty('--pn-scene'));

/* --- 3. Pixel pointer ---------------------------------------------------- */

/* X = outline, o = fill. Drawn at 2x so each art pixel is 2 screen pixels. */
const POINTER = [
  'X..........',
  'XX.........',
  'XoX........',
  'XooX.......',
  'XoooX......',
  'XooooX.....',
  'XoooooX....',
  'XooooooX...',
  'XoooooooX..',
  'XooooooooX.',
  'XoooooXXXXX',
  'XooXooX....',
  'XoX.XooX...',
  'XX..XooX...',
  'X....XooX..',
  '.....XXX...',
];

function pointer() {
  let rects = '';
  POINTER.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === 'X') rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="#05060a"/>`;
    if (c === 'o') rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="#f4f1ff"/>`;
  }));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="32" viewBox="0 0 11 16" shape-rendering="crispEdges">${rects}</svg>`;
}

root.style.setProperty('--pn-pointer', `${svgUrl(pointer())} 0 0, auto`);
cleanups.push(() => root.style.removeProperty('--pn-pointer'));

/* --- 4. 8-bit icons ------------------------------------------------------ */

/* 8x8 bitmap -> 24x24 SVG: each '#' is a 3x3 square. */
function px(rows) {
  if (rows.length !== 8 || rows.some((row) => row.length !== 8)) {
    throw new Error('Pixel Night: icon bitmaps must be 8x8');
  }
  let d = '';
  rows.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '#') d += `M${x * 3} ${y * 3}h3v3h-3z`;
  }));
  return `<svg viewBox="0 0 24 24" shape-rendering="crispEdges"><path fill="currentColor" d="${d}"/></svg>`;
}

const ICONS = {
  play: px(['.#......', '.##.....', '.###....', '.####...', '.####...', '.###....', '.##.....', '.#......']),
  pause: px(['.##..##.', '.##..##.', '.##..##.', '.##..##.', '.##..##.', '.##..##.', '.##..##.', '.##..##.']),
  next: px(['.#....#.', '.##...#.', '.###..#.', '.####.#.', '.####.#.', '.###..#.', '.##...#.', '.#....#.']),
  prev: px(['.#....#.', '.#...##.', '.#..###.', '.#.####.', '.#.####.', '.#..###.', '.#...##.', '.#....#.']),
  heart: px(['.##..##.', '########', '########', '########', '.######.', '..####..', '...##...', '........']),
  home: px(['...##...', '..####..', '.######.', '########', '.#....#.', '.#.##.#.', '.#.##.#.', '.######.']),
  search: px(['.####...', '#....#..', '#....#..', '#....#..', '#....#..', '.####...', '.....##.', '......##']),
  library: px(['#.#.#...', '#.#.#.#.', '#.#.#.#.', '#.#.#..#', '#.#.#..#', '#.#.#..#', '#.#.#..#', '########']),
  shuffle: px(['.....#..', '##..####', '..##.#..', '...#....', '....#...', '..##.#..', '##..####', '.....#..']),
  repeat: px(['.....#..', '.######.', '.#...#..', '.#......', '......#.', '..#...#.', '.######.', '..#.....']),
  volume: px(['...#....', '..##..#.', '####...#', '####.#.#', '####.#.#', '####...#', '..##..#.', '...#....']),
  settings: px(['...##...', '.######.', '.##..##.', '###..###', '###..###', '.##..##.', '.######.', '...##...']),
  stats: px(['......##', '......##', '...##.##', '...##.##', '##.##.##', '##.##.##', '##.##.##', '########']),
  queue: px(['........', '##.#####', '........', '##.#####', '........', '##.#####', '........', '........']),
  lyrics: px(['..######', '..#....#', '..#....#', '..#....#', '.##...##', '###..###', '###..###', '.#....#.']),
  close: px(['##....##', '.##..##.', '..####..', '...##...', '...##...', '..####..', '.##..##.', '##....##']),
  plus: px(['...##...', '...##...', '...##...', '########', '########', '...##...', '...##...', '...##...']),
  store: px(['..####..', '.#....#.', '########', '#......#', '#.#..#.#', '#......#', '#......#', '########']),
  more: px(['........', '........', '........', '##.##.##', '##.##.##', '........', '........', '........']),
  check: px(['........', '.......#', '......##', '#....##.', '##..##..', '.####...', '..##....', '........']),
  chevronDown: px(['........', '........', '#......#', '##....##', '.##..##.', '..####..', '...##...', '........']),
  chevronRight: px(['..#.....', '..##....', '...##...', '....##..', '....##..', '...##...', '..##....', '..#.....']),
  chevronLeft: px(['.....#..', '....##..', '...##...', '..##....', '..##....', '...##...', '....##..', '.....#..']),
  arrowLeft: px(['........', '..#.....', '.##.....', '########', '########', '.##.....', '..#.....', '........']),
  expand: px(['###..###', '#......#', '#......#', '........', '........', '#......#', '#......#', '###..###']),
  minimize: px(['........', '........', '........', '........', '........', '........', '########', '########']),
  sparkles: px(['...#....', '...#....', '..###...', '#######.', '..###...', '...#..#.', '...#.###', '......#.']),
  moon: px(['..####..', '.###....', '###.....', '###.....', '###.....', '###.....', '.###....', '..####..']),
};
ICONS.volumeHigh = ICONS.volume;

if (typeof LastWave?.ui?.registerIconPack === 'function') {
  cleanups.push(LastWave.ui.registerIconPack(ICONS, pluginId));
}

/* ---- Now Playing: a live 8-bit equalizer under the CRT cover ----
   Appended at the end of the Now Playing root (not between React's own nodes)
   and pinned under the cover by measuring it each frame. */
const COLS = 24, ROWS = 6, GAP = 2;
const ROW_COLORS = ['#8affc1', '#8affc1', '#8affc1', '#5ec8ff', '#ffb36b', '#ff6b8b'];
const eq = document.createElement('canvas');
eq.className = 'pn-eq';
eq.setAttribute('aria-hidden', 'true');
const levels = new Array(COLS).fill(1);
const peaks = new Array(COLS).fill(1);
const peakHold = new Array(COLS).fill(0);
let idleTimer = 0;

function placeEq() {
  const host = document.querySelector('[data-lw="now-playing"]');
  const cover = host && host.querySelector('.now-cover');
  if (!cover) { eq.remove(); return null; }
  if (eq.parentNode !== host) host.appendChild(eq);
  const h = host.getBoundingClientRect();
  const c = cover.getBoundingClientRect();
  eq.style.left = `${c.left - h.left + host.scrollLeft}px`;
  eq.style.top = `${c.bottom - h.top + host.scrollTop + 32}px`;
  eq.style.width = `${c.width}px`;
  return eq;
}

function drawEq() {
  if (!placeEq()) return;
  const dpr = window.devicePixelRatio || 1;
  const w = eq.clientWidth, hgt = eq.clientHeight;
  if (!w || !hgt) return;
  if (eq.width !== Math.round(w * dpr)) eq.width = Math.round(w * dpr);
  if (eq.height !== Math.round(hgt * dpr)) eq.height = Math.round(hgt * dpr);
  const g = eq.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, hgt);
  const bw = (w - GAP * (COLS - 1)) / COLS;
  const bh = (hgt - GAP * (ROWS - 1)) / ROWS;
  for (let x = 0; x < COLS; x++) {
    const px0 = Math.round(x * (bw + GAP));
    for (let y = 0; y < ROWS; y++) {
      const py = Math.round(hgt - (y + 1) * bh - y * GAP);
      const lit = y < levels[x];
      g.fillStyle = y === peaks[x] - 1 && !lit ? '#ffc38f' : lit ? ROW_COLORS[y] : 'rgba(255,255,255,0.07)';
      g.fillRect(px0, py, Math.round(bw), Math.round(bh));
    }
  }
}

function idle() {
  levels.fill(1);
  peaks.fill(1);
  drawEq();
}

if (typeof LastWave?.player?.onSpectrum === 'function') {
  cleanups.push(LastWave.player.onSpectrum((frame) => {
    const bins = frame && frame.bins;
    if (!bins || !bins.length) return;
    const per = bins.length / COLS;
    for (let x = 0; x < COLS; x++) {
      let v = 0;
      for (let i = Math.floor(x * per); i < Math.floor((x + 1) * per); i++) v = Math.max(v, bins[i]);
      levels[x] = Math.max(1, Math.min(ROWS, Math.round(v * ROWS)));
      if (levels[x] >= peaks[x]) { peaks[x] = levels[x]; peakHold[x] = 6; }
      else if (peakHold[x] > 0) peakHold[x]--;
      else { peaks[x] = Math.max(levels[x], peaks[x] - 1); peakHold[x] = 2; }
    }
    drawEq();
    clearTimeout(idleTimer);
    idleTimer = setTimeout(idle, 400); // frames stop when paused, hidden or in Performance Mode
  }));
}


// Re-attach when the user opens Now Playing (no spectrum frames arrive while paused).
let queued = false;
const watcher = new MutationObserver(() => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    if (!eq.isConnected || !eq.clientWidth) drawEq();
  });
});
watcher.observe(document.body, { childList: true, subtree: true });
window.addEventListener('resize', drawEq);
idle();
cleanups.push(() => {
  watcher.disconnect();
  window.removeEventListener('resize', drawEq);
  clearTimeout(idleTimer);
  eq.remove();
});

return () => cleanups.forEach((off) => off());
