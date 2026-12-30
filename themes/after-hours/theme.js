/* After Hours — theme script (apiVersion: 1)
 * Loads Google Sans Flex, registers Material Symbols (Rounded) and feeds the CSS what it
 * cannot know by itself: the cover's colours, play state, seek position and where a press landed.
 * Runs as a function body with LastWave & pluginId in scope. */

const FONT_LINK_ID = 'after-hours-fonts';
document.getElementById(FONT_LINK_ID)?.remove();
const link = document.createElement('link');
link.id = FONT_LINK_ID;
link.rel = 'stylesheet';
link.href =
  'https://fonts.googleapis.com/css2?family=Google+Sans+Flex:opsz,wght,ROND@6..144,400..800,0..100&display=swap';
document.head.append(link);

const root = document.documentElement;

/* Colour: Material's 2025 Vibrant scheme depends only on hue, so SCHEMES holds what Google's
   material-color-utilities returns for every 10 degrees of OKLab hue, then a neutral scheme for
   colourless covers. Each row is a light and a dark hex colour per role. */
const ROLES = ['primary', 'on-primary', 'primary-container', 'on-primary-container', 'secondary', 'secondary-container', 'on-secondary-container', 'error', 'surface', 'surface-container-low', 'surface-container', 'surface-container-high', 'surface-container-highest', 'on-surface', 'on-surface-variant', 'outline', 'outline-variant', 'inverse-surface', 'inverse-on-surface', 'inverse-primary'];
const SCHEMES = [
  'ae1d55ff8aa8ffeff162002aff719aff719a4c001f4c001f98366ff885c2ffc0dd7e205a7f215affbedcb31b25ff716cfff4f6220215ffecf22a041bffe0ec330822ffd8e83c0d29ffd0e4451230492137ffdcea7c4d64d49bb59a688099667fd69db7663a50220215fff8f8c48da775475efc5c8eb32258',
  'af213dff8c96ffefef64001aff7483ff74834e00124e00129d365efc81acffc1d282204983214affbfd1b02500ff7351fff4f523020fffecf02b0414ffe1e735081bffd9e23e0d21ffd1dd4712274b2130ffdde57f4c5dd89aac9e67789d6676da9cae69394923020ffff8f8c88c9e784656ff5d73b42540',
  'af2527ff8e86ffefed650009ff766eff766e4f00054f00059f364ef67991ffc2ca84213a84213bffc0c8b02500ff7351fff4f424020affecee2c040effe1e4350814ffd9dd3f0d19ffd2d748121f4d2129ffdde1814c55db9aa3a167709f656edd9ca56b394224020afff8f7cb8c957a464ffc5d58b4292a',
  'ad2b06ff8f73ffefec5e1100ff7856ff7856490b00490b00a0373dfc7c7fffc3c284222a85232affc1c0b41340ff6e84fff4f3240305ffedec2c0508ffe1e036090cffdad93f0e11ffd2d14912164e2122ffdedd834c4cdd9a99a26767a16565df9c9b6c393a240305fff8f7cd8c8b7b4646fe643eb22e0a',
  '9e3d00ff915dfff0ea541d00ff7a36ff7a36411400411400924700fc8f3cffc6a1964900733600fff6f2b31b25ff716cfff4f01d0900ffede4240d00ffe3d32e1200ffdcc7371700ffd4bb401c004a2507ffdfcd805030da9e779f6b489d6a47dca079693d1e1d0900fff8f5ca906a784a2afd6c1aa43f00',
  '914700ff9647fff0e8502500fd8100fd81003f1b003f1b00874d00f09222ffc7938c50006b3c00fff6f1b02500ff7351fff4ee1a0a00ffeee1210f00ffe3cd2a1400ffdcbf321900ffd5b03b1f00472701ffe0c67c5329d5a1709b6d41996c40d7a372653f171a0a00fff8f5c59363744c23fd8100964a00',
  '864e00ffac53fff0e5583100ff9800ff98004a29004a29007e5200fbab22ffc87c825500634000fff6efb02500ff7351fff5ec170c00ffeedc1e1000ffe4c4261600ffddb32e1c00ffd6a2372100432900ffe1bc765524cea46b95703c936f3bd0a66d604212170c00fff8f4be965e6f4f1eff98008b5100',
  '7e5300ffbd5bfff0e15c3b00fdaa00fdaa00503300503300765600f9bd26ffca557a59005d4300fff6edb02500ff7351fff5e9150d00ffefd51c1200ffe5b6231800ffdea12b1d00ffd88a3323003e2c00ffe2ac705822c6a7698e733a8d7239c8a96b5b4410150d00fff8f2b7995c69511cfdaa00835600',
  '755700ffd16dfff1db614700febf00febf00553e00553e006d5a00fdd73efdd73e705d005c4b00fff7e7b02500ff7351fff6e1130e00fff0c5191300ffe797201900fae18b271f00f6dc812e2500392e00fae59f695b23bdaa6a86763b85753abfac6c544711130e00fff8efae9c5d62541dfebf007a5a00',
  '776300ffe482ffffff635200fdd400fdd400594a00594a006d6600f2e651f2e651676000595300fff9d0be2d06ff7351fffbff100f00fffae2161400fff6a51d1a00f9f19b232000f4eb902a27003d3905f5eda86b662eb3ad6e8882487c773ec2bb7b4d4914100f00fffae2a59f615b5621fdd400715e00',
  '625e00fffaddfff77c666100fbf000fbf0005d59005d59006f5900fed33afed33a725c005b4900fff7e9b02500ff7351fff6e3130e00fff0c9191300ffe7a0211900fde18b281f00f8db802f25003a2d00fce49e6b5a23bfaa6a88753b86743ac1ac6c564610130e00fff8f0b09b5d64541dfef300666100',
  '576100def423e9ff3e515a00dcf21fd0e6044f5800495100665c00f8e54ef8e54e695f005b5200fff8dcb02500ff7351fff7d2110e00fef2a6171400f6ea991e1a00f1e48f242000ecdf852b2600352f00f8eca7645c25b6ac6d80783e7f763db8ae6e4f4913110e00fff9e8a79e605d561fdcf21f5a6500',
  '4d6e00c1fe4fffffff426000c1fe4f91ca16426000293d00646900e3eb5de3eb5d5e6300515600f9ff8cbe2d06ff7351ffffd30e0f00fbfeb4131500f5f9aa191b00eff3a01f2100e9ee96262800383a09f6f8b5656832acaf7281844c767942babd7f484b180e0f00fbfeba9ea165555824c1fe4f496900',
  '29730099fe6affffff21600099fe6a56b5292160000a2900546d00cdf06fcdf06f4f6600445900efffbebe2d06ff7351faffe30a1000f3ffcc0f1600e9fcb3141c00e2f6aa192300dcf1a01e2a00303c10e5f5b75c6a39a3b1797886526d7b48b1c086404d1f0a1000f3ffcc94a36c4d5a2b99fe6a276d00',
  '006a256dff84d0ffcc005f216dff8417bc4b005f21002d0b006a3d77f2a977f2a9006d3f005933e2ffe7b02500ff7351ddffe4001206c8fdd700180abcf6cd001f0eb3f1c5002612a9ecbe002d1707361fccfcd939644988b695548063537f628ab897255037001206e9ffec7aa788335e436dff84006f27',
  '006a3d76ffafcbffd90060371ffc9a06f695005b3300573100694c66f9c266f9c2006c4e005c42e0ffeeb31b25ff716cdaffeb00120ac2fee100170eb5f6d7001e14abf1d1002519a1ecca002c1e003625bbf1d733655082b69e4f816b4d7f6a84b8a01e513d00120ae7fff174a8902c5e4a1ffc9a006e3f',
  '00694cacffd9c7ffe300654900fdbc00fdbc005c42005c4200685753fcd853fcd8006b59005d4ddefff4b31b25ff716cd7fff200110dbdfeeb001712b0f6e2001e18a6f1dc00251d9becd6002c2300362cc0fae82e65587eb6a64a8173497f7180b8a816514400110de6fff670a898265e5100fdbc006d4f',
  '006856b8ffeac3ffed00665500f9d100ffd600594a005d4d00675f37f6e537f6e5006a62005852dcfff9b31b25ff716cd5fff800110fbbfdf4001714aef6ec001e1ba3f1e600252197ece1002b28003531bef9f12a655e7cb6ae47817a467f787eb8b010514b00110fe4fffa6ea7a0225e5800ffd6006c59',
  '00675eb3fff4bffff500665d00f7e400fde9005951005c5400666722f2f222f2f2006a6a005656d9fffeb31b25ff716cd2fffe001111bafdfc001717adf5f4001e1ea2f0f000242496ebeb002b2b003535baf6f52864647bb5b5468080457f7f7db7b70d5050001111e2fffe6da7a6215e5e00fde9006b62',
  '006666c1fffebbfffe00676700f5f500ffff005858005d5e00666e0eeafd0eeafd006972005159e5fcffb31b25ff716ce1fbff001113cbf9ff001619aef4fd001d21a3eff900242897eaf5002b2f003439bbf5fd29646a7cb4bc477f86457e857eb6be0e5056001113ebfdff6ea6ad215d6400ffff006a6a',
  '00666e8bf2ffd3faff005b6300eafd00eafd00515900515900657600d9fc64e1ff00687a004f5decfaffb31b25ff716ce8f9ff001115d8f6ff00161cbef0ff001d23abedff00242b9ae9fe002a3300343eb8eefe2c63707eb3c2497e8c487d8b80b5c4124f5c001115f0fbff70a5b3245c6900eafd006972',
  '0065767fe5ffddf7ff0053610edcff0edcff00495600495600647e00cbfe89ddff006782004e63eff9ffb31b25ff716cedf8ff001017dff4ff00161ecaeeff001d27bbe9ff00232face5ff002a37003343c3ecff30617582b2c74d7d914c7c9084b4c9184e60001017f3faff74a4b9295b6e0edcff00687a',
  '00647e69d6ffe3f6ff00485c00cbfd00cbfd003e50003e5000628722bdfe9dd9ff00658b004d6bf2f8ffb31b25ff716ceff7ff00101ae4f3ff001521d1ecff001c2ac5e7ff002232b8e2ff00293b003348cbeaff36607986b0cc527c95517a9488b3ce1f4c6400101af5faff78a2bd2f5a7200cbfd006783',
  '00628763c9ffe7f4ff003f580cbdff0cbdff00354a00354a0060933cb0feaad6ff006397004b74f4f8ffb31b25ff716cf2f7ff000f1de7f2ff001525d7eaff001b2ecce5ff002237c1e0ff00284106314cd2e8ff3c5f7c8cafd0587a995679978eb1d2274b67000f1df7f9ff7ea1c13558750cbdff00668c',
  '00609452b5ffebf3ff00314f00a8fe00a8fe00253d00253d005da453a4fdb6d4ff0060a9004982f6f7ffb31b25ff716cf4f6ff000f21eaf1ff00142adce9ff001a35d3e4ff00203fc9deff00274913304fd8e6ff435d7f93add35f789c5d779a95afd52f496a000f21f8f9ff859fc43c567800a8fe006499',
  '005da370b1ffedf3ff0030574ea4ff4ea4ff0024440024441458b6699cfebed1ff0251af004495dfe7ffb31b25ff716cf5f6ff000d28edf0ff001232e0e8ff00183ed8e2ff001e49cfddff0024551c2e51dce5ff4a5b8099abd465779d64759c9badd736486c000d28f9f9ff8b9dc643557a0094fd0061a9',
  '0057bf87adfff0f2ff002c676f9fff6f9fff0021500021503b53b78197ffc7cfff233da1243da2c6ceffb31b25ff716cf7f5ff030a2ff0efff050f38e5e7ff0a1542dde1ff0f1b4cd6dbff142156242c51e1e4ff515981a1a9d56d759e6b739da3abd73e466c030a2ffbf8ff939bc64b537a4f8eff005ac5',
  '1a48e598a9fff2f1ff002184859aff859aff001868001868514eb69592ffcfcdff3c37a03c38a1cecbffb41340ff6e84f9f5ff0a082ff2efff0f0d38e9e5ff151341e2dfff1a194bdcd9ff201e552b2a51e6e2ff585781a9a7d574739e73719caba9d745446c0a082ffcf8ff9a98c652517a6e88ff214ce8',
  '4c3fe2a8a4fff5f1ff1f009e9994ff9994ff16007d16007d6448b1aa8ffdd8caff4e329b4f329bd7c8ffb41340ff6e84fbf4ff11062df5eeff160a36ede4ff1d103fe8ddff231649e3d7ff2a1b5232284febe1ff60557fb1a4d37c709c7a6f9bb3a6d54c426a11062dfdf7ffa296c4594f788781ff5043e5',
  '6537dab6a0fff7f0ff350090aa8fffaa8fff2800712800717144aac292ffe1c7ff5b2d945c2e94e0c5ffb41340ff6e84fdf4ff16052af8edff1c0933f2e2ff230e3ceedcff2a1445ead5ff31194f37274df0dfff66537db8a2d0826f9a816d98baa4d352406816052afff7ffa994c25f4d769a7aff693bde',
  '7b2ecdc799fffaefff440080bd87ffbd87ff3400643400647e3f9fda95fceec2ff672888682989edc1ffb41340ff6e84fff3fe1a0426fdebff21072ef9e0ff280c37f6d9ff301140f3d1ff3817493d2549f7ddff6c5278c0a0cc896c95886b94c2a2ce583e641a0426fff7fcb192bd664b72b170ff7e33d1',
  '8a27bdda90fffeeeff4d0070d27cffd27cff3c00583c0058883c92f199f7fdbcff71257c71257cfdbaffb41340ff6e84fff3fa1d0321ffebfb240629ffdefc2d0b31ffd6fd35103affcdfe3d1542422444ffdafd725073c79ec68f6b908e698ec9a0c85d3d5f1d0321fff7fab890b76b4a6dcb6bfe8e2cc1',
  '9622aaf183ffffeefb540062ed76fce671f749005541004c903984f993e5ffbeee78226e78236effbceeb41340ff6e84fff3f820031cffebf6270523ffdff430092bffd7f2380e33ffcff041133b45223fffdbf3774e6ecd9dbf95698a936888cf9fc2613b5920031cfff7f9be8fb1704867ed76fc9b27ae',
  'a01e94ff7eeaffeef7590053f46ce0f46ce0450040450040843d98eb9bfef6bfff6d26816e2782f5bdffb41340ff6e84fff3fc1c0324ffebfe23062bfddfff2b0b34fcd7ff33103cfacfff3b1645402446fcdbff705176c49fc98d6b928b6a91c6a1cb5b3d611c0324fff7fbb591ba694a6ff46ce0a52398',
  'a71c7fff84cfffeef45d0045fe69c8fe69c84900354900358d3a8bfd9df6ffbcf6742375752475ffbaf6b41340ff6e84fff3f91e031fffebf8260526ffdff72e0a2effd6f7370f36ffcef73f143f432341ffdbf7754f70ca9dc3926a8d91698bcc9fc55f3c5c1e031ffff7f9bb8fb46e496afe69c8ab2182',
  'ab1c69ff87b9ffeff2600037ff6dafff6daf4b002a4b002a93387dfa8fdbffbee77a21677b2268ffbce7b41340ff6e84fff4f720021affecf5280521ffe0f1310928ffd8ee3a0e30ffcfec42133747223cffdcef794e6bcf9cbc976987956785d19ebe633b5620021afff8f9c08eae724864fb5fa8b0216d',
  '576062bfc8caf0f9fb394243dbe4e63f484a4a5355c8d2d45c60609b9e9fe1e3e3393c3d4f5253bdc0c09f403dee7d77fbf9f80e0e0ef5f3f3121414eeeeed181a1ae8e8e81e2020e2e2e3242627303333e5e5e65d5f60aaabab797b7b747676b1b2b24648490e0e0efbf9f89e9d9c555555e6f0f1576162',
];
const NEUTRAL = SCHEMES.length - 1;
const store = LastWave.storage(pluginId);
const applyScheme = (index) => {
  const colours = (SCHEMES[index] ?? SCHEMES[NEUTRAL]).match(/.{6}/g);
  ROLES.forEach((role, i) =>
    root.style.setProperty(`--md-${role}`, `light-dark(#${colours[2 * i]}, #${colours[2 * i + 1]})`)
  );
};
applyScheme(store.get('scheme', NEUTRAL)); // last session's colours until a cover loads

/* The hue most of the cover's colour sits in, as an index into SCHEMES. */
const pickScheme = (pixels) => {
  const bins = new Array(NEUTRAL).fill(0);
  const linear = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  let colourful = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]].map(linear);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    const chroma = Math.hypot(A, B);
    if (chroma < 0.04) continue;
    colourful++;
    bins[Math.floor(((Math.atan2(B, A) / Math.PI) * 180 + 360) / 10) % NEUTRAL] += chroma;
  }
  if (colourful < pixels.length / 4 / 20) return NEUTRAL;
  const score = (i) => bins.at(i - 1) + 2 * bins[i] + bins[(i + 1) % NEUTRAL];
  return bins.reduce((best, _, i) => (score(i) > score(best) ? i : best), 0);
};

const HERO_COVER = '[data-lw="home-page"] section .blur-3xl + div img';
const SIDE = 32;
/* Apple and Google serve covers at any size; other addresses stay as they are. */
const sized = (url, px) =>
  url.replace(/\/\d+x\d+bb/, `/${px}x${px}bb`).replace(/=w\d+-h\d+/, `=w${px}-h${px}`);
/* Resolves to a SIDE x SIDE copy of the cover's pixels; rejects if the host forbids reading it. */
const readPixels = (url) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      const ctx = new OffscreenCanvas(SIDE, SIDE).getContext('2d', { willReadFrequently: true });
      ctx.drawImage(image, 0, 0, SIDE, SIDE);
      resolve(ctx.getImageData(0, 0, SIDE, SIDE).data);
    };
    image.onerror = reject;
    image.src = sized(url, 100);
  });

let forYouUrl = '';
let colouredFrom = '';
/* The track in the player decides; with nothing loaded, the For You cover does. */
const recolour = () => {
  const track = LastWave.player.getCurrentTrack();
  const url = track?.artworkUrl || forYouUrl;
  if (!url || url === colouredFrom) return;
  colouredFrom = url;
  readPixels(url)
    /* An unreadable cover: use the app's own accent for the track, if it has one. */
    .catch(() => track?.accentColor?.match(/[0-9a-f]{2}/gi)?.slice(0, 3).map((h) => parseInt(h, 16)).concat(255))
    .then((pixels) => {
      if (!pixels || url !== colouredFrom) return;
      const index = pickScheme(pixels);
      applyScheme(index);
      store.set('scheme', index);
    });
};

/* YouTube pads square covers with black bars. Returns how many columns are black on both sides. */
const barWidth = (pixels) => {
  const isBlack = (x) => {
    for (let i = x * 4; i < pixels.length; i += SIDE * 4) {
      if (Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) > 20) return false;
    }
    return true;
  };
  let bar = 0;
  while (bar < SIDE / 3 && isBlack(bar) && isBlack(SIDE - 1 - bar)) bar++;
  return bar;
};

/* The spotlight backdrop shows a large copy over the one already loaded. */
const showForYou = () => {
  const url = document.querySelector(HERO_COVER)?.currentSrc;
  if (!url || url === forYouUrl) return;
  forYouUrl = url;
  root.style.setProperty('--ah-cover', `url(${JSON.stringify(sized(url, 1200))}), url(${JSON.stringify(url)})`);
  root.style.removeProperty('--ah-cover-size');
  if (!url.includes('ytimg.com')) return;
  readPixels(url).then(
    (pixels) => {
      const bar = barWidth(pixels);
      if (url !== forYouUrl || bar < 3) return;
      /* Zoomed until the bars, and the column they end in, fall outside. */
      root.style.setProperty('--ah-cover-size', `${100 / (1 - (2 * (bar + 1)) / SIDE)}% auto`);
    },
    () => {}
  );
};

const onImageLoad = (event) => {
  if (event.target.tagName !== 'IMG') return;
  showForYou();
  recolour();
};
document.addEventListener('load', onImageLoad, true);
showForYou();
recolour();
const offCoverTrack = LastWave.events.on('trackChange', recolour);

/* Play state: shapes the play button, picks its icon and starts the wave. After a press the app
   reports the new state, the old one and the new one again within 200ms, so the first change is
   shown at once and the rest are ignored until things settle. */
const SETTLE_MS = 400;
let settling = 0;
const setPlaying = (on) => root.toggleAttribute('data-ah-playing', on);
const onPlayState = ({ isPlaying }) => {
  if (settling || isPlaying === root.hasAttribute('data-ah-playing')) return;
  setPlaying(isPlaying);
  settling = setTimeout(() => {
    settling = 0;
    setPlaying(LastWave.player.isPlaying());
  }, SETTLE_MS);
};
setPlaying(LastWave.player.isPlaying());
const offPlayState = LastWave.events.on('playState', onPlayState);

/* The app stretches its seek fill with scaleX, which would stretch the wave too, so the
   position is mirrored into --ah-p. Reading the fill keeps dragging in step. */
const VOLUME = '.dock-vol-slider';
const SEEK_FILL = '.dock-slider:not(.dock-vol-slider) .dock-slider-fill';
let watched = [];
const mirror = (fill) => {
  const { transform, width } = fill.style;
  const scale = /scale(?:X|3d)?\(([\d.]+)/.exec(transform)?.[1];
  const position = scale ?? (width.endsWith('%') ? parseFloat(width) / 100 : null);
  if (position !== null) fill.closest('.dock-slider').style.setProperty('--ah-p', position);
};
const fillObserver = new MutationObserver((records) => records.forEach((r) => mirror(r.target)));
const watchFills = () => {
  document.querySelectorAll(VOLUME).forEach((slider) => slider.setAttribute('aria-orientation', 'vertical'));
  const fills = [...document.querySelectorAll(SEEK_FILL)];
  if (fills.length === watched.length && fills.every((f, i) => f === watched[i])) return;
  fillObserver.disconnect();
  watched = fills;
  fills.forEach((fill) => {
    mirror(fill);
    fill.closest('.dock-slider').setAttribute('data-ah-seek', '');
    fillObserver.observe(fill, { attributes: true, attributeFilter: ['style'] });
  });
};
watchFills();

/* The CSS runs a 1ms animation on every new fill, so a rebuilt seek bar is caught without polling. */
const onAnimationStart = (event) => {
  if (event.animationName === 'ah-mounted') watchFills();
};
document.addEventListener('animationstart', onAnimationStart, true);

/* Read from the page, so Performance Mode and both reduced-motion settings all count. */
const isMotionOff = () =>
  root.dataset.performance === 'true' ||
  root.hasAttribute('data-reduced-motion') ||
  matchMedia('(prefers-reduced-motion: reduce)').matches;

/* The app only swaps the text of a new song, so its title and artist slide in here, one after the other. */
let titled = LastWave.player.getCurrentTrack()?.title;
const offTitleTrack = LastWave.events.on('trackChange', () => {
  const title = LastWave.player.getCurrentTrack()?.title;
  if (title === titled) return;
  titled = title;
  if (isMotionOff()) return;
  requestAnimationFrame(() =>
    document.querySelectorAll('[data-lw="player-bar"] :is(.dock-title, .dock-artist)').forEach((el, i) =>
      el.animate(
        { opacity: [0, 1], translate: ['24px 0', '0 0'] },
        { duration: 450, delay: i * 50, easing: 'cubic-bezier(0.05, 0.7, 0.1, 1)', fill: 'backwards' }
      )
    )
  );
});

/* Side panels: the page makes room for whichever is open. */
const PAGE_ROOM = matchMedia('(min-width: 1080px)');
let docked = 0;
/* The motion of panes in Google's Material 3 Adaptive library: one spring moves the pane and resizes
   the page (damping 0.8, stiffness 380: M3 Expressive's default spatial). Fades take the default
   effects spring (damping 1, stiffness 1600), which does not bounce. Both give what is left to go. */
const paneSpring = (ms) => {
  const x = (Math.sqrt(380) * ms) / 1000;
  return Math.exp(-0.8 * x) * (Math.cos(0.6 * x) + (0.8 / 0.6) * Math.sin(0.6 * x));
};
const fadeSpring = (ms, stiffness = 1600) => {
  const x = (Math.sqrt(stiffness) * Math.max(0, ms)) / 1000;
  return (1 + x) * Math.exp(-x);
};
const GLIDE_MS = 480;
const TIMES = Array.from({ length: 25 }, (_, n) => (GLIDE_MS * n) / 24);
const LEFT_TO_GO = TIMES.map((ms) => (ms === GLIDE_MS ? 0 : paneSpring(ms)));
/* A row of covers is cut off at an edge that moves with the panel. Covers beyond its last place leave
   on screen, not over its side, so by M3 they fade: as the edge reaches them, and back in behind it. */
const shelfGlides = (shelf, right, extra) => {
  const edges = LEFT_TO_GO.map((left) => right - extra + extra * left);
  const outer = Math.max(right, right - extra);
  const inner = Math.min(right, right - extra);
  const radius = getComputedStyle(shelf).borderRadius;
  const room = radius === '0px' ? '-24px' : '0px';
  const cut = edges.map((edge) => ({ clipPath: `inset(${room} ${outer - edge}px ${room} ${room} round ${radius})` }));
  const covers = [...(shelf.querySelector('.shelf-track') ?? shelf).children]
    .map((el) => ({ el, box: el.getBoundingClientRect() }))
    .filter(({ box }) => box.left >= inner && box.left < outer);
  const fade = ({ el, box }) => {
    // Leaving starts a little before the edge arrives; coming back once a third is uncovered.
    const isLeaving = extra > 0;
    const from = TIMES[edges.findIndex((edge) => (isLeaving ? edge < box.right + box.width / 2 : edge > box.left + box.width / 3))];
    const frames = TIMES.map((ms) => {
      const left = from === undefined || ms < from ? 1 : fadeSpring(ms - from);
      const shown = isLeaving ? left : 1 - left;
      return { opacity: shown, transform: `scale(${0.85 + 0.15 * shown})` };
    });
    return el.animate(frames, GLIDE_MS);
  };
  return [shelf.animate(cut, GLIDE_MS), ...covers.map(fade)];
};
/* What is painted on screen, taken as whole as possible: a card or a title, not the boxes around it.
   Also the wide boxes that would cut a piece off at the page's new edge. */
const piecesOf = (page) => {
  const view = page.getBoundingClientRect();
  const pieces = [];
  const clippers = [];
  const visit = (el, parent) => {
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height || box.bottom < view.top || box.top > view.bottom) return;
    if (box.left > view.right || box.right < view.left) return;
    const style = getComputedStyle(el);
    const isMedia = el.matches('img, svg, canvas, video');
    const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
    const isWhole = isMedia || hasText || [...el.children].some((c) => getComputedStyle(c).display === 'inline');
    const isPainted =
      isWhole || el.matches('button, input') || style.backgroundColor !== 'rgba(0, 0, 0, 0)' || style.backgroundImage !== 'none';
    // A card is a backdrop: it stretches, and what lies on it moves by itself.
    const isBackdrop = !isWhole && (!el.childElementCount || box.width > 200);
    // A box on a card that cuts off its text must keep its shape too.
    const isFrame = parent && style.overflowX !== 'visible';
    let piece = parent;
    if ((isPainted || isFrame) && box.height < view.height * 0.8 && style.display !== 'inline') {
      // Shelf cards cut off at the side keep their place.
      if (box.left < view.left - 1 || box.right > view.right + 1) return;
      piece = { el, box, parent, canStretch: (isPainted && isBackdrop) || el.matches('img, canvas, video') };
      pieces.push(piece);
      if (!isBackdrop && !(isFrame && !isWhole)) return;
    } else if (el !== page && box.width > view.width * 0.6 && (style.overflowX !== 'visible' || style.contentVisibility === 'auto')) {
      clippers.push({ el, isScroller: style.overflowX !== 'visible' });
    }
    [...el.children].forEach((child) => visit(child, piece));
  };
  visit(page, null);
  return { pieces, clippers };
};
let glides = [];
let shown = null; // the open panel
const slid = new WeakMap(); // panel: where its last slide went from and to, in % of its width
let patched = []; // [element, its style attribute before]
const patch = (el, styles) => {
  patched.push([el, el.getAttribute('style')]);
  Object.assign(el.style, styles);
};
const endGlide = () => {
  glides.forEach((a) => a.cancel());
  patched.reverse().forEach(([el, style]) => (style === null ? el.removeAttribute('style') : el.setAttribute('style', style)));
  glides = [];
  patched = [];
};
/* The page makes room in one step, as a layout per frame would stutter. Each piece that moved then
   slides from where it was, on the compositor. */
const syncDock = () => {
  const stage = document.querySelector('[data-lw="main-stage"]');
  const panel = stage?.querySelector('.shell-panels > .shell-panel:not([inert])') ?? null;
  const width = panel?.firstElementChild?.offsetWidth ?? 0; // the cell itself fits the widest while two swap
  if (!stage || (width === docked && panel === shown)) return;
  const before = shown;
  shown = panel;
  const isSwap = !!panel && !!before?.inert && before.isConnected;
  const extra = width - docked;
  docked = width;
  const page = [...stage.children].find((el) => !el.matches('.shell-panels, .absolute') && el.offsetWidth);
  // Now Playing lies over the page and does not move.
  const isCovered = stage.querySelector(':scope > .absolute .now-playing');
  const isStill = isMotionOff() || !PAGE_ROOM.matches || isCovered || !page;
  const { pieces, clippers } = isStill ? { pieces: [], clippers: [] } : piecesOf(page);
  const shelves = clippers.filter(({ el }) => el.matches('.lw-scroll-x')).map(({ el }) => ({ el, right: el.getBoundingClientRect().right }));
  // Clicked again halfway: panels go on from where they are.
  const wasLeft = glides.length ? paneSpring(glides[0].currentTime ?? 0) : 0;
  endGlide();
  root.style.setProperty('--ah-docked', `${docked}px`);
  if (isMotionOff() || (isStill && !isSwap)) return;
  if (extra > 0 && !isStill) {
    // Padding instead of a narrower box, so nothing is cut off while it slides in.
    const padding = (el) => `${parseFloat(getComputedStyle(el).paddingRight) + extra}px`;
    patch(page, { width: `calc(100% - ${docked - extra}px)`, paddingRight: padding(page) });
    clippers.forEach(({ el, isScroller }) =>
      patch(el, isScroller ? { width: `calc(100% + ${extra}px)`, maxWidth: 'none', marginRight: `-${extra}px`, paddingRight: padding(el) } : { contentVisibility: 'visible', contain: 'none' })
    );
  }
  pieces.forEach((piece) => {
    const { el, box, parent, canStretch } = piece;
    const now = el.getBoundingClientRect();
    piece.now = now;
    piece.dx = box.left - now.left;
    piece.dy = box.top - now.top;
    piece.sx = canStretch && now.width ? box.width / now.width - 1 : 0;
    piece.sy = canStretch && now.height ? box.height / now.height - 1 : 0;
    piece.isMoving =
      !!parent?.isMoving || Math.abs(piece.dx) + Math.abs(piece.dy) >= 1 || Math.abs(piece.sx) + Math.abs(piece.sy) > 0.005;
  });
  const moving = pieces.filter((piece) => piece.isMoving);
  const frames = moving.map(({ el, now, parent, dx, dy, sx, sy }) => {
    const style = getComputedStyle(el);
    const own = style.transform === 'none' ? '' : style.transform;
    const [originX, originY] = style.transformOrigin.split(' ').map(parseFloat);
    // Undoes what the card under it does, which is stretched as a whole.
    return LEFT_TO_GO.map((left) => {
      const on = parent?.isMoving ? parent : { now, dx: 0, dy: 0, sx: 0, sy: 0 };
      const [onX, onY] = [1 + on.sx * left, 1 + on.sy * left];
      const [scaleX, scaleY] = [(1 + sx * left) / onX, (1 + sy * left) / onY];
      const [atX, atY] = [now.left - on.now.left, now.top - on.now.top];
      const x = (atX + (dx - on.dx) * left) / onX - atX - (1 - scaleX) * originX;
      const y = (atY + (dy - on.dy) * left) / onY - atY - (1 - scaleY) * originY;
      return { transform: `translate(${x}px, ${y}px) scale(${scaleX}, ${scaleY}) ${own}` };
    });
  });
  // Two panels in one place: M3's fade through. The surface stays, its content fades out, then the new one in.
  if (isSwap) patch(panel, { zIndex: 1 });
  const fadeOut = isSwap
    ? [...before.firstElementChild.children].map((el) =>
        el.animate(TIMES.map((ms) => ({ opacity: fadeSpring(ms, 3800) * getComputedStyle(el).opacity })), GLIDE_MS)
      )
    : [];
  const stepsOf = (p) => {
    if (isSwap && p === panel) {
      return LEFT_TO_GO.map((left, n) => ({ transform: `translateX(${extra * left}px)`, opacity: 1 - fadeSpring(TIMES[n] - 85) }));
    }
    if (isSwap && p === before) return LEFT_TO_GO.map((left) => ({ transform: `translateX(${extra * (left - 1)}px)` }));
    const to = p.inert ? 100 : 0;
    const was = slid.get(p);
    const from = was ? was.to + (was.from - was.to) * wasLeft : 100 - to;
    slid.set(p, { from, to });
    return LEFT_TO_GO.map((left) => ({ transform: `translateX(${to + (from - to) * left}%)` }));
  };
  const hold = (animation) => (animation.pause(), animation);
  glides = [
    ...fadeOut,
    ...moving.map(({ el }, n) => el.animate(frames[n], GLIDE_MS)),
    ...shelves.flatMap(({ el, right }) => shelfGlides(el, right, extra)),
  ].map(hold);
  const mine = glides;
  // The panel waits for the page's new layout to be drawn, then both start on the same tick.
  requestAnimationFrame(() => {
    if (mine !== glides) return;
    const slides = [...stage.querySelectorAll('.shell-panel')].flatMap((p) => {
      const steps = stepsOf(p);
      return p.getAnimations().map((slide) => {
        slide.effect.setKeyframes(steps);
        slide.effect.updateTiming({ duration: GLIDE_MS, easing: 'linear' });
        slide.currentTime = 0;
        return hold(slide);
      });
    });
    requestAnimationFrame(() => {
      [...slides, ...mine].forEach((a) => {
        if (a.playState === 'paused') a.startTime = document.timeline.currentTime;
      });
      Promise.all(mine.map((a) => a.finished)).then(() => mine === glides && endGlide()).catch(() => {}); // cancelled by a newer one
    });
  });
};
/* Now Playing: the CSS lays out three views of its own over the app's player. This names the view and
   adds the parts the app has no element for: title, progress ring and the songs around this one. */
const RING = (amplitude) =>
  `path("M${Array.from({ length: 361 }, (_, deg) => {
    const [angle, r] = [(deg * Math.PI) / 180, 48 + amplitude * Math.cos((deg * Math.PI) / 6)];
    return `${(50 + r * Math.sin(angle)).toFixed(2)} ${(50 - r * Math.cos(angle)).toFixed(2)}`;
  }).join('L')}Z")`;
const ringLine = `<svg viewBox="0 0 100 100" aria-hidden="true" style='--flat:${RING(0)};--wave:${RING(1.2)}'><path/></svg>`;
const create = (tag, props = {}, children = []) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children);
  return el;
};
let staged = ''; // what the parts show now
let stagedTrack = '';
let queue = LastWave.player.getQueue(); // kept, as each call copies the whole queue
const viewOf = (np) => {
  if (np.querySelector(':scope > .now-body')) return 'deck';
  if (np.querySelector(':scope > div > [style*="mask-image"]')) return 'stage';
  return np.querySelector(':scope > div > .z-10 .shrink-0') ? 'focus' : '';
};
const showProgress = () => {
  const duration = LastWave.player.getDuration();
  const played = duration > 0 ? Math.min(1, LastWave.player.getPosition() / duration) : 0;
  document.querySelector('.ah-np-ring')?.style.setProperty('--ah-np-p', played);
};
/* Marks the player while it holds a video, which is wider than a cover. Not a :has([style]) in the CSS:
   with one, every move of the seek bar restyled the whole app. */
let picture = null;
const markWide = () => {
  const ratio = picture?.style.aspectRatio;
  picture?.closest('[data-lw="now-playing"]')?.toggleAttribute('data-ah-wide', !!ratio && !/^1( \/ 1)?$/.test(ratio));
};
const pictureObserver = new MutationObserver(markWide);
const watchPicture = (np) => {
  const found = np.querySelector('[style*="aspect-ratio"]');
  if (found === picture) return;
  pictureObserver.disconnect();
  picture = found;
  if (!picture) return np.removeAttribute('data-ah-wide');
  pictureObserver.observe(picture, { attributes: true, attributeFilter: ['style'] });
  markWide();
};
const syncStage = () => {
  const np = document.querySelector('[data-lw="now-playing"]');
  if (!np) return;
  watchPicture(np);
  const track = LastWave.player.getCurrentTrack();
  const view = track ? viewOf(np) : '';
  // shortcut: a song queued twice counts as its first place, until the API gives the queue position.
  const at = track ? queue.findIndex(({ id }) => id === track.id) : -1;
  const near = (step) => (at < 0 || !queue[at + step] ? [] : [at + step]);
  const around = view === 'focus' ? [-2, -1, 1, 2].map(near) : view === 'deck' ? [1, 2, 3].map(near) : [];
  const key = JSON.stringify([view, track?.id, track?.title, track?.artist, around.map(([i]) => queue[i]?.id)]);
  const old = np.querySelector(':scope > .ah-np');
  if (key === staged && (old || !view)) return;
  staged = key;
  old?.remove();
  if (!view) {
    np.removeAttribute('data-ah-np');
    return;
  }
  np.setAttribute('data-ah-np', view);
  const song = (index, className = '') => {
    const { title, artist, artworkUrl } = queue[index];
    const button = create('button', { type: 'button', className, title: `${title} · ${artist}`, onclick: () => LastWave.player.playAt(index) });
    button.setAttribute('aria-label', `Play ${title} by ${artist}`);
    button.append(artworkUrl ? create('img', { src: sized(artworkUrl, 400), alt: '' }) : create('div', { className: 'ah-np-blank' }));
    if (view === 'deck') button.append(create('span', { textContent: title }), create('span', { textContent: artist }));
    return button;
  };
  const title = create('div', { className: 'ah-np-title' }, [
    create('h1', { textContent: track.title }),
    create('p', { textContent: track.artist }),
  ]);
  title.toggleAttribute('data-new', `${view}${track.id}` !== stagedTrack);
  stagedTrack = `${view}${track.id}`;
  const parts = [title];
  if (view === 'focus') {
    // At either end of the queue plain blocks hold the places, so the cover stays the middle of a row.
    const place = ([i], className) => (i === undefined ? create('div', { className }) : song(i, className));
    const [before2, before, after, after2] = [place(around[0], ''), place(around[1], 'near'), place(around[2], 'near'), place(around[3], '')];
    const side = (...places) => create('div', { className: 'ah-np-side' }, places);
    parts.unshift(
      create('div', { className: 'ah-np-row' }, [
        side(before2, before),
        create('div', { className: 'ah-np-ring', innerHTML: `<span>${ringLine}</span><span class="played"><span>${ringLine}</span></span>` }),
        side(after, after2),
      ])
    );
  }
  if (view === 'deck' && around.flat().length) {
    const next = create('div', { className: 'ah-np-queue' }, around.flat().map((i) => song(i)));
    next.setAttribute('role', 'group');
    next.setAttribute('aria-label', 'Up next');
    parts.push(next);
  }
  np.append(create('div', { className: 'ah-np' }, parts));
  showProgress();
};
const onQueue = () => {
  queue = LastWave.player.getQueue();
  syncStage();
};
const offStage = [
  LastWave.events.on('trackChange', onQueue),
  LastWave.events.on('queueUpdate', onQueue),
  LastWave.events.on('progress', showProgress),
];

const dockObserver = new MutationObserver(() => {
  syncDock();
  syncStage();
});
dockObserver.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['inert'] });
syncDock();
syncStage();

/* Marks a row of covers while it scrolls, for the CSS to narrow the ones at its edges. */
const onShelfScroll = ({ target, type }) => {
  if (target.matches?.('.shelf-viewport')) target.toggleAttribute('data-ah-scrolling', type === 'scroll' && !glides.length);
};
document.addEventListener('scroll', onShelfScroll, true);
document.addEventListener('scrollend', onShelfScroll, true);

/* Some tabs and filters keep their list and only swap its rows, so the CSS has nothing new to
   animate. Everything below the one that was picked rises again. */
const PICKERS =
  '[data-lw="stats-page"] :is([role="tab"], [role="radio"]), [data-lw="plugin-store-header"] [aria-pressed]';
const onPick = (event) => {
  const picker = event.target.closest?.(PICKERS);
  const isPicked = ['aria-selected', 'aria-checked', 'aria-pressed'].some((a) => picker?.getAttribute(a) === 'true');
  if (!picker || isPicked || isMotionOff()) return;
  let section = picker.closest('[data-lw="plugin-store-header"], .stage-scroll > .lw-route-enter > * > *');
  // The app swaps the rows before the next frame.
  requestAnimationFrame(() => {
    const below = [];
    while ((section = section?.nextElementSibling)) if (!section.matches('dialog, [role="tablist"]')) below.push(section);
    below.forEach((el) => {
      el.setAttribute('data-ah-swapped', '');
      el.style.setProperty('animation', 'none', 'important');
    });
    void document.body.offsetWidth; // restarts them
    below.forEach((el) => el.style.removeProperty('animation'));
  });
};
document.addEventListener('click', onPick, true);

/* The volume slider stands upright, but the app only reads the pointer from left to right. */
let dragged = null;
const setVolumeAt = (y) => {
  const { bottom, height } = dragged.getBoundingClientRect();
  LastWave.player.setVolume(Math.min(1, Math.max(0, (bottom - y) / height)));
};
const onVolumeDown = (event) => {
  const slider = event.target.closest?.(VOLUME);
  if (!slider) return;
  event.stopPropagation(); // keeps the app's own handler out
  const { top, bottom } = slider.getBoundingClientRect();
  // The label and padding belong to the slider too; a click there must not jump to full volume.
  if (event.button !== 0 || event.clientY < top - 4 || event.clientY > bottom + 4) return;
  dragged = slider;
  slider.setAttribute('data-ah-dragging', '');
  slider.setPointerCapture(event.pointerId);
  setVolumeAt(event.clientY);
};
const onVolumeMove = (event) => {
  if (dragged) setVolumeAt(event.clientY);
};
const onVolumeEnd = () => {
  dragged?.removeAttribute('data-ah-dragging');
  dragged = null;
};
document.addEventListener('pointerdown', onVolumeDown, true);
document.addEventListener('pointermove', onVolumeMove, true);
document.addEventListener('lostpointercapture', onVolumeEnd, true);

/* Ripple: a gradient on the pressed control, so no elements are added to the app's DOM. */
const RIPPLE_TARGETS = 'button, .lw-menu-row, [data-lw="track-row"]';
const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'].map((c) => `border-${c}-radius`);
const RIPPLE_PROPS = ['--ah-x', '--ah-y', ...CORNERS];
const MIN_CORNER = 12;
const ripples = new WeakMap(); // control -> the animations of its newest ripple
let held = null; // the control under the pointer, and when it was pressed
const clearRipple = (el) => {
  ripples.get(el)?.forEach((a) => a.cancel());
  ripples.delete(el);
  el.removeAttribute('data-ah-ripple');
  RIPPLE_PROPS.forEach((p) => el.style.removeProperty(p));
};
const onPointerDown = (event) => {
  onRelease();
  const el = event.target.closest?.(RIPPLE_TARGETS);
  if (!el || el.disabled || isMotionOff()) return;
  clearRipple(el);
  const box = el.getBoundingClientRect();
  const x = event.clientX - box.left;
  const y = event.clientY - box.top;
  const reach = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y));
  el.style.setProperty('--ah-x', `${x}px`);
  el.style.setProperty('--ah-y', `${y}px`);
  /* The ripple fills the control's shape, and many controls without a background are square.
     Tabs keep their flat bottom, which carries the underline. */
  if (!el.matches('.border-b-2')) {
    const style = getComputedStyle(el);
    CORNERS.filter((c) => parseFloat(style.getPropertyValue(c)) < MIN_CORNER).forEach((c) =>
      el.style.setProperty(c, `${MIN_CORNER}px`, 'important')
    );
  }
  el.setAttribute('data-ah-ripple', '');
  /* Not a CSS animation: a control that has one of those already could only run one of the two. */
  const grow = el.animate(
    { '--ah-ripple': ['0px', `${reach * 1.6}px`] },
    { duration: 450, easing: 'cubic-bezier(0.2, 0, 0, 1)', fill: 'forwards' }
  );
  ripples.set(el, [grow]);
  held = { el, pressedAt: performance.now() };
};
/* The ripple stays for as long as the control is held. A quick click still shows it for 225ms. */
const onRelease = () => {
  if (!held) return;
  const { el, pressedAt } = held;
  held = null;
  const animations = ripples.get(el);
  if (!animations) return;
  const fade = el.animate(
    { '--ah-ripple-tint': ['14%', '0%'] },
    { duration: 300, delay: Math.max(0, 225 - (performance.now() - pressedAt)), fill: 'forwards' }
  );
  animations.push(fade);
  fade.onfinish = () => clearRipple(el);
};
document.addEventListener('pointerdown', onPointerDown, true);
document.addEventListener('pointerup', onRelease, true);
document.addEventListener('pointercancel', onRelease, true);
window.addEventListener('blur', onRelease);

/* Submenus and the seek label are removed the moment they close. A copy fades out in their place. */
const leave = ({ target, removedNodes }) => {
  for (const node of removedNodes) {
    if (node.nodeType !== 1 || node.hasAttribute('data-ah-leaving')) continue;
    const isSubmenu = node.getAttribute('role') === 'menu' && target.closest('.lw-popover');
    if (!isSubmenu && !node.classList.contains('dock-seek-tooltip')) continue;
    if (!target.isConnected || isMotionOff()) continue;
    const copy = node.cloneNode(true);
    copy.inert = true;
    copy.setAttribute('aria-hidden', 'true');
    copy.setAttribute('data-ah-leaving', '');
    target.append(copy);
    setTimeout(() => copy.remove(), 250);
  }
};
const leaveObserver = new MutationObserver((records) => records.forEach(leave));
leaveObserver.observe(document.body, { childList: true, subtree: true });

/* Material Symbols Rounded, Google, Apache License 2.0. */
const symbol = (d) =>
  `<svg viewBox="0 0 24 24" fill="currentColor"><path transform="translate(0 24) scale(.025)" d="${d}"/></svg>`;
/* A few symbols are still published on the older 24px grid. */
const symbol24 = (d) => `<svg viewBox="0 0 24 24" fill="currentColor"><path d="${d}"/></svg>`;

const offIcons = LastWave.ui.registerIconPack(
  {
    home: symbol('M160-200v-360q0-19 8.5-36t23.5-28l240-180q21-16 48-16t48 16l240 180q15 11 23.5 28t8.5 36v360q0 33-23.5 56.5T720-120H600q-17 0-28.5-11.5T560-160v-200q0-17-11.5-28.5T520-400h-80q-17 0-28.5 11.5T400-360v200q0 17-11.5 28.5T360-120H240q-33 0-56.5-23.5T160-200Z'),
    search: symbol('M380-320q-109 0-184.5-75.5T120-580q0-109 75.5-184.5T380-840q109 0 184.5 75.5T640-580q0 44-14 83t-38 69l224 224q11 11 11 28t-11 28q-11 11-28 11t-28-11L532-372q-30 24-69 38t-83 14Zm0-80q75 0 127.5-52.5T560-580q0-75-52.5-127.5T380-760q-75 0-127.5 52.5T200-580q0 75 52.5 127.5T380-400Z'),
    library: symbol('M500-360q42 0 71-29t29-71v-220h80q17 0 28.5-11.5T720-720q0-17-11.5-28.5T680-760h-80q-17 0-28.5 11.5T560-720v180q-13-10-28-15t-32-5q-42 0-71 29t-29 71q0 42 29 71t71 29ZM320-240q-33 0-56.5-23.5T240-320v-480q0-33 23.5-56.5T320-880h480q33 0 56.5 23.5T880-800v480q0 33-23.5 56.5T800-240H320ZM160-80q-33 0-56.5-23.5T80-160v-520q0-17 11.5-28.5T120-720q17 0 28.5 11.5T160-680v520h520q17 0 28.5 11.5T720-120q0 17-11.5 28.5T680-80H160Z'),
    playlists: symbol('M640-160q-50 0-85-35t-35-85q0-50 35-85t85-35q11 0 21 1.5t19 6.5v-288q0-17 11.5-28.5T720-720h120q17 0 28.5 11.5T880-680q0 17-11.5 28.5T840-640h-80v360q0 50-35 85t-85 35ZM160-320q-17 0-28.5-11.5T120-360q0-17 11.5-28.5T160-400h240q17 0 28.5 11.5T440-360q0 17-11.5 28.5T400-320H160Zm0-160q-17 0-28.5-11.5T120-520q0-17 11.5-28.5T160-560h400q17 0 28.5 11.5T600-520q0 17-11.5 28.5T560-480H160Zm0-160q-17 0-28.5-11.5T120-680q0-17 11.5-28.5T160-720h400q17 0 28.5 11.5T600-680q0 17-11.5 28.5T560-640H160Z'),
    queue: symbol('M640-160q-50 0-85-35t-35-85q0-50 35-85t85-35q11 0 21 1.5t19 6.5v-288q0-17 11.5-28.5T720-720h120q17 0 28.5 11.5T880-680q0 17-11.5 28.5T840-640h-80v360q0 50-35 85t-85 35ZM160-320q-17 0-28.5-11.5T120-360q0-17 11.5-28.5T160-400h240q17 0 28.5 11.5T440-360q0 17-11.5 28.5T400-320H160Zm0-160q-17 0-28.5-11.5T120-520q0-17 11.5-28.5T160-560h400q17 0 28.5 11.5T600-520q0 17-11.5 28.5T560-480H160Zm0-160q-17 0-28.5-11.5T120-680q0-17 11.5-28.5T160-720h400q17 0 28.5 11.5T600-680q0 17-11.5 28.5T560-640H160Z'),
    stats: symbol('M680-160q-17 0-28.5-11.5T640-200v-200q0-17 11.5-28.5T680-440h80q17 0 28.5 11.5T800-400v200q0 17-11.5 28.5T760-160h-80Zm-240 0q-17 0-28.5-11.5T400-200v-560q0-17 11.5-28.5T440-800h80q17 0 28.5 11.5T560-760v560q0 17-11.5 28.5T520-160h-80Zm-240 0q-17 0-28.5-11.5T160-200v-360q0-17 11.5-28.5T200-600h80q17 0 28.5 11.5T320-560v360q0 17-11.5 28.5T280-160h-80Z'),
    store: symbol('M240-80q-33 0-56.5-23.5T160-160v-480q0-33 23.5-56.5T240-720h80q0-66 47-113t113-47q66 0 113 47t47 113h80q33 0 56.5 23.5T800-640v480q0 33-23.5 56.5T720-80H240Zm160-640h160q0-33-23.5-56.5T480-800q-33 0-56.5 23.5T400-720Zm200 200q17 0 28.5-11.5T640-560v-80h-80v80q0 17 11.5 28.5T600-520Zm-240 0q17 0 28.5-11.5T400-560v-80h-80v80q0 17 11.5 28.5T360-520Z'),
    settings: symbol('M433-80q-27 0-46.5-18T363-142l-9-66q-13-5-24.5-12T307-235l-62 26q-25 11-50 2t-39-32l-47-82q-14-23-8-49t27-43l53-40q-1-7-1-13.5v-27q0-6.5 1-13.5l-53-40q-21-17-27-43t8-49l47-82q14-23 39-32t50 2l62 26q11-8 23-15t24-12l9-66q4-26 23.5-44t46.5-18h94q27 0 46.5 18t23.5 44l9 66q13 5 24.5 12t22.5 15l62-26q25-11 50-2t39 32l47 82q14 23 8 49t-27 43l-53 40q1 7 1 13.5v27q0 6.5-2 13.5l53 40q21 17 27 43t-8 49l-48 82q-14 23-39 32t-50-2l-60-26q-11 8-23 15t-24 12l-9 66q-4 26-23.5 44T527-80h-94Zm49-260q58 0 99-41t41-99q0-58-41-99t-99-41q-59 0-99.5 41T342-480q0 58 40.5 99t99.5 41Z'),
    podcast: symbol('M440-120v-291q-18-11-29-28.5T400-480q0-33 23.5-56.5T480-560q33 0 56.5 23.5T560-480q0 23-11 41t-29 28v291q0 17-11.5 28.5T480-80q-17 0-28.5-11.5T440-120Zm-207-99q-12 12-29 12t-28-13q-45-53-70.5-119T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 75-25.5 141T784-220q-11 13-27.5 13.5T728-218q-11-11-11-28t11-30q34-42 53-94t19-110q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 58 19 109.5t54 93.5q11 13 11.5 29.5T233-219Zm113-113q-12 12-29 12.5T290-333q-23-31-36.5-68T240-480q0-100 70-170t170-70q100 0 170 70t70 170q0 42-13.5 79.5T670-333q-10 13-27 13.5T614-331q-11-11-11.5-28t9.5-31q13-20 20.5-42.5T640-480q0-66-47-113t-113-47q-66 0-113 47t-47 113q0 26 7.5 48t20.5 42q10 14 9.5 30.5T346-332Z'),
    jam: symbol('M40-272q0-34 17.5-62.5T104-378q62-31 126-46.5T360-440q66 0 130 15.5T616-378q29 15 46.5 43.5T680-272v32q0 33-23.5 56.5T600-160H120q-33 0-56.5-23.5T40-240v-32Zm698 112q11-18 16.5-38.5T760-240v-40q0-44-24.5-84.5T666-434q51 6 96 20.5t84 35.5q36 20 55 44.5t19 53.5v40q0 33-23.5 56.5T840-160H738ZM360-480q-66 0-113-47t-47-113q0-66 47-113t113-47q66 0 113 47t47 113q0 66-47 113t-113 47Zm400-160q0 66-47 113t-113 47q-11 0-28-2.5t-28-5.5q27-32 41.5-71t14.5-81q0-42-14.5-81T544-792q14-5 28-6.5t28-1.5q66 0 113 47t47 113Z'),
    chevronLeft: symbol('m432-480 156 156q11 11 11 28t-11 28q-11 11-28 11t-28-11L348-452q-6-6-8.5-13t-2.5-15q0-8 2.5-15t8.5-13l184-184q11-11 28-11t28 11q11 11 11 28t-11 28L432-480Z'),
    chevronRight: symbol('M504-480 348-636q-11-11-11-28t11-28q11-11 28-11t28 11l184 184q6 6 8.5 13t2.5 15q0 8-2.5 15t-8.5 13L404-268q-11 11-28 11t-28-11q-11-11-11-28t11-28l156-156Z'),
    chevronDown: symbol('M480-361q-8 0-15-2.5t-13-8.5L268-556q-11-11-11-28t11-28q11-11 28-11t28 11l156 156 156-156q11-11 28-11t28 11q11 11 11 28t-11 28L508-372q-6 6-13 8.5t-15 2.5Z'),
    chevronUp: symbol('M480-528 324-372q-11 11-28 11t-28-11q-11-11-11-28t11-28l184-184q12-12 28-12t28 12l184 184q11 11 11 28t-11 28q-11 11-28 11t-28-11L480-528Z'),
    arrowLeft: symbol('m313-440 196 196q12 12 11.5 28T508-188q-12 11-28 11.5T452-188L188-452q-6-6-8.5-13t-2.5-15q0-8 2.5-15t8.5-13l264-264q11-11 27.5-11t28.5 11q12 12 12 28.5T508-715L313-520h447q17 0 28.5 11.5T800-480q0 17-11.5 28.5T760-440H313Z'),
    arrowRight: symbol('M647-440H200q-17 0-28.5-11.5T160-480q0-17 11.5-28.5T200-520h447L451-716q-12-12-11.5-28t12.5-28q12-11 28-11.5t28 11.5l264 264q6 6 8.5 13t2.5 15q0 8-2.5 15t-8.5 13L508-188q-11 11-27.5 11T452-188q-12-12-12-28.5t12-28.5l195-195Z'),
    chromeMinimize: symbol('M240-440q-17 0-28.5-11.5T200-480q0-17 11.5-28.5T240-520h480q17 0 28.5 11.5T760-480q0 17-11.5 28.5T720-440H240Z'),
    chromeMaximize: symbol('M200-120q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h560q33 0 56.5 23.5T840-760v560q0 33-23.5 56.5T760-120H200Zm0-80h560v-560H200v560Zm0 0v-560 560Z'),
    chromeRestore: symbol('M320-240q-33 0-56.5-23.5T240-320v-480q0-33 23.5-56.5T320-880h480q33 0 56.5 23.5T880-800v480q0 33-23.5 56.5T800-240H320Zm0-80h480v-480H320v480ZM160-80q-33 0-56.5-23.5T80-160v-520q0-17 11.5-28.5T120-720q17 0 28.5 11.5T160-680v520h520q17 0 28.5 11.5T720-120q0 17-11.5 28.5T680-80H160Zm160-720v480-480Z'),
    close: symbol('M480-424 284-228q-11 11-28 11t-28-11q-11-11-11-28t11-28l196-196-196-196q-11-11-11-28t11-28q11-11 28-11t28 11l196 196 196-196q11-11 28-11t28 11q11 11 11 28t-11 28L536-480l196 196q11 11 11 28t-11 28q-11 11-28 11t-28-11L480-424Z'),
    clear: symbol('M480-424 284-228q-11 11-28 11t-28-11q-11-11-11-28t11-28l196-196-196-196q-11-11-11-28t11-28q11-11 28-11t28 11l196 196 196-196q11-11 28-11t28 11q11 11 11 28t-11 28L536-480l196 196q11 11 11 28t-11 28q-11 11-28 11t-28-11L480-424Z'),
    check: symbol('m382-354 339-339q12-12 28-12t28 12q12 12 12 28.5T777-636L410-268q-12 12-28 12t-28-12L182-440q-12-12-11.5-28.5T183-497q12-12 28.5-12t28.5 12l142 143Z'),
    panelLeft: symbol('M200-120q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h560q33 0 56.5 23.5T840-760v560q0 33-23.5 56.5T760-120H200Zm120-80v-560H200v560h120Zm80 0h360v-560H400v560Zm-80 0H200h120Z'),
    play: symbol('M320-273v-414q0-17 12-28.5t28-11.5q5 0 10.5 1.5T381-721l326 207q9 6 13.5 15t4.5 19q0 10-4.5 19T707-446L381-239q-5 3-10.5 4.5T360-233q-16 0-28-11.5T320-273Z'),
    pause: symbol('M640-200q-33 0-56.5-23.5T560-280v-400q0-33 23.5-56.5T640-760q33 0 56.5 23.5T720-680v400q0 33-23.5 56.5T640-200Zm-320 0q-33 0-56.5-23.5T240-280v-400q0-33 23.5-56.5T320-760q33 0 56.5 23.5T400-680v400q0 33-23.5 56.5T320-200Z'),
    next: symbol('M660-280v-400q0-17 11.5-28.5T700-720q17 0 28.5 11.5T740-680v400q0 17-11.5 28.5T700-240q-17 0-28.5-11.5T660-280Zm-440-35v-330q0-18 12-29t28-11q5 0 11 1t11 5l248 166q9 6 13.5 14.5T548-480q0 10-4.5 18.5T530-447L282-281q-5 4-11 5t-11 1q-16 0-28-11t-12-29Z'),
    prev: symbol('M220-280v-400q0-17 11.5-28.5T260-720q17 0 28.5 11.5T300-680v400q0 17-11.5 28.5T260-240q-17 0-28.5-11.5T220-280Zm458-1L430-447q-9-6-13.5-14.5T412-480q0-10 4.5-18.5T430-513l248-166q5-4 11-5t11-1q16 0 28 11t12 29v330q0 18-12 29t-28 11q-5 0-11-1t-11-5Z'),
    shuffle: symbol('M600-160q-17 0-28.5-11.5T560-200q0-17 11.5-28.5T600-240h64l-99-99q-12-12-11.5-28.5T566-396q12-12 28.5-12t28.5 12l97 98v-62q0-17 11.5-28.5T760-400q17 0 28.5 11.5T800-360v160q0 17-11.5 28.5T760-160H600Zm-428-12q-11-11-11-28t11-28l492-492h-64q-17 0-28.5-11.5T560-760q0-17 11.5-28.5T600-800h160q17 0 28.5 11.5T800-760v160q0 17-11.5 28.5T760-560q-17 0-28.5-11.5T720-600v-64L228-172q-11 11-28 11t-28-11Zm-1-560q-11-11-11-28t11-28q11-11 27.5-11t28.5 11l168 167q11 11 11.5 27.5T395-565q-11 11-28 11t-28-11L171-732Z'),
    repeat: symbol('m274-200 34 34q12 12 11.5 28T308-110q-12 12-28.5 12.5T251-109L148-212q-6-6-8.5-13t-2.5-15q0-8 2.5-15t8.5-13l103-103q12-12 28.5-11.5T308-370q11 12 11.5 28T308-314l-34 34h406v-120q0-17 11.5-28.5T720-440q17 0 28.5 11.5T760-400v120q0 33-23.5 56.5T680-200H274Zm412-480H280v120q0 17-11.5 28.5T240-520q-17 0-28.5-11.5T200-560v-120q0-33 23.5-56.5T280-760h406l-34-34q-12-12-11.5-28t11.5-28q12-12 28.5-12.5T709-851l103 103q6 6 8.5 13t2.5 15q0 8-2.5 15t-8.5 13L709-589q-12 12-28.5 11.5T652-590q-11-12-11.5-28t11.5-28l34-34Z'),
    repeatOne: symbol('M460-540h-30q-13 0-21.5-8.5T400-570q0-13 8.5-21.5T430-600h50q17 0 28.5 11.5T520-560v170q0 13-8.5 21.5T490-360q-13 0-21.5-8.5T460-390v-150ZM274-200l34 34q12 12 11.5 28T308-110q-12 12-28.5 12.5T251-109L148-212q-6-6-8.5-13t-2.5-15q0-8 2.5-15t8.5-13l103-103q12-12 28.5-11.5T308-370q11 12 11.5 28T308-314l-34 34h406v-120q0-17 11.5-28.5T720-440q17 0 28.5 11.5T760-400v120q0 33-23.5 56.5T680-200H274Zm412-480H280v120q0 17-11.5 28.5T240-520q-17 0-28.5-11.5T200-560v-120q0-33 23.5-56.5T280-760h406l-34-34q-12-12-11.5-28t11.5-28q12-12 28.5-12.5T709-851l103 103q6 6 8.5 13t2.5 15q0 8-2.5 15t-8.5 13L709-589q-12 12-28.5 11.5T652-590q-11-12-11.5-28t11.5-28l34-34Z'),
    heart: symbol('M480-147q-14 0-28.5-5T426-168l-69-63q-106-97-191.5-192.5T80-634q0-94 63-157t157-63q53 0 100 22.5t80 61.5q33-39 80-61.5T660-854q94 0 157 63t63 157q0 115-85 211T602-230l-68 62q-11 11-25.5 16t-28.5 5Zm-38-543q-29-41-62-62.5T300-774q-60 0-100 40t-40 100q0 52 37 110.5T285.5-410q51.5 55 106 103t88.5 79q34-31 88.5-79t106-103Q726-465 763-523.5T800-634q0-60-40-100t-100-40q-47 0-80 21.5T518-690q-7 10-17 15t-21 5q-11 0-21-5t-17-15Zm38 189Z'),
    lyrics: symbol('M280-400h80q17 0 28.5-11.5T400-440q0-17-11.5-28.5T360-480h-80q-17 0-28.5 11.5T240-440q0 17 11.5 28.5T280-400Zm480-80q-50 0-85-35t-35-85q0-50 35-85t85-35q11 0 21 2t19 5v-167q0-17 11.5-28.5T840-920h80q17 0 28.5 11.5T960-880q0 17-11.5 28.5T920-840h-40v240q0 50-35 85t-85 35Zm-480-40h200q17 0 28.5-11.5T520-560q0-17-11.5-28.5T480-600H280q-17 0-28.5 11.5T240-560q0 17 11.5 28.5T280-520Zm0-120h200q17 0 28.5-11.5T520-680q0-17-11.5-28.5T480-720H280q-17 0-28.5 11.5T240-680q0 17 11.5 28.5T280-640Zm-40 400-92 92q-19 19-43.5 8.5T80-177v-623q0-33 23.5-56.5T160-880h440q31 0 54.5 19t23.5 49q0 14-6.5 25T654-769q-44 27-69 72t-25 97q0 54 26.5 100t73.5 73q22 13 35 34.5t13 47.5q0 45-31.5 75T600-240H240Z'),
    volume: symbol('M760-481q0-83-44-151.5T598-735q-15-7-22-21.5t-2-29.5q6-16 21.5-23t31.5 0q97 43 155 131.5T840-481q0 108-58 196.5T627-153q-16 7-31.5 0T574-176q-5-15 2-29.5t22-21.5q74-34 118-102.5T760-481ZM280-360H160q-17 0-28.5-11.5T120-400v-160q0-17 11.5-28.5T160-600h120l132-132q19-19 43.5-8.5T480-703v446q0 27-24.5 37.5T412-228L280-360Zm380-120q0 42-19 79.5T591-339q-10 6-20.5.5T560-356v-250q0-12 10.5-17.5t20.5.5q31 25 50 63t19 80Z'),
    volumeHigh: symbol('M760-481q0-83-44-151.5T598-735q-15-7-22-21.5t-2-29.5q6-16 21.5-23t31.5 0q97 43 155 131.5T840-481q0 108-58 196.5T627-153q-16 7-31.5 0T574-176q-5-15 2-29.5t22-21.5q74-34 118-102.5T760-481ZM280-360H160q-17 0-28.5-11.5T120-400v-160q0-17 11.5-28.5T160-600h120l132-132q19-19 43.5-8.5T480-703v446q0 27-24.5 37.5T412-228L280-360Zm380-120q0 42-19 79.5T591-339q-10 6-20.5.5T560-356v-250q0-12 10.5-17.5t20.5.5q31 25 50 63t19 80Z'),
    volumeLow: symbol('M360-360H240q-17 0-28.5-11.5T200-400v-160q0-17 11.5-28.5T240-600h120l132-132q19-19 43.5-8.5T560-703v446q0 27-24.5 37.5T492-228L360-360Zm380-120q0 42-19 79.5T671-339q-10 6-20.5.5T640-356v-250q0-12 10.5-17.5t20.5.5q31 25 50 63t19 80Z'),
    volumeMute: symbol('M671-177q-11 7-22 13t-23 11q-15 7-30.5 0T574-176q-6-15 1.5-29.5T598-227q7-3 13-6.5t12-7.5L480-368v111q0 27-24.5 37.5T412-228L280-360H160q-17 0-28.5-11.5T120-400v-160q0-17 11.5-28.5T160-600h88L84-764q-11-11-11-28t11-28q11-11 28-11t28 11l680 680q11 11 11 28t-11 28q-11 11-28 11t-28-11l-93-93Zm89-304q0-83-44-151.5T598-735q-15-7-22-21.5t-2-29.5q6-16 21.5-23t31.5 0q97 43 155 131t58 197q0 33-6 65.5T817-353q-8 22-24.5 27.5t-30.5.5q-14-5-22.5-18t-.5-30q11-26 16-52.5t5-55.5ZM591-623q33 21 51 63t18 80v10q0 5-1 10-2 13-14 17t-22-6l-51-51q-6-6-9-13.5t-3-15.5v-77q0-12 10.5-17.5t20.5.5Zm-201-59q-6-6-6-14t6-14l22-22q19-19 43.5-8.5T480-703v63q0 14-12 19t-22-5l-56-56Z'),
    miniPlayer: symbol('M160-160q-33 0-56.5-23.5T80-240v-480q0-33 23.5-56.5T160-800h640q33 0 56.5 23.5T880-720v480q0 33-23.5 56.5T800-160H160Zm320-120h240q17 0 28.5-11.5T760-320v-160q0-17-11.5-28.5T720-520H480q-17 0-28.5 11.5T440-480v160q0 17 11.5 28.5T480-280Zm120-120Z'),
    clock: symbol('M520-496v-144q0-17-11.5-28.5T480-680q-17 0-28.5 11.5T440-640v159q0 8 3 15.5t9 13.5l132 132q11 11 28 11t28-11q11-11 11-28t-11-28L520-496ZM480-80q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-400Zm0 320q133 0 226.5-93.5T800-480q0-133-93.5-226.5T480-800q-133 0-226.5 93.5T160-480q0 133 93.5 226.5T480-160Z'),
    history: symbol('M480-120q-126 0-223-76.5T131-392q-4-15 6-27.5t27-14.5q16-2 29 6t18 24q24 90 99 147t170 57q117 0 198.5-81.5T760-480q0-117-81.5-198.5T480-760q-69 0-129 32t-101 88h70q17 0 28.5 11.5T360-600q0 17-11.5 28.5T320-560H160q-17 0-28.5-11.5T120-600v-160q0-17 11.5-28.5T160-800q17 0 28.5 11.5T200-760v54q51-64 124.5-99T480-840q75 0 140.5 28.5t114 77q48.5 48.5 77 114T840-480q0 75-28.5 140.5t-77 114q-48.5 48.5-114 77T480-120Zm40-376 100 100q11 11 11 28t-11 28q-11 11-28 11t-28-11L452-452q-6-6-9-13.5t-3-15.5v-159q0-17 11.5-28.5T480-680q17 0 28.5 11.5T520-640v144Z'),
    sparkles: symbol24('M19 8.3q-.125 0-.262-.075Q18.6 8.15 18.55 8l-.8-1.75-1.75-.8q-.15-.05-.225-.188Q15.7 5.125 15.7 5t.075-.263Q15.85 4.6 16 4.55l1.75-.8.8-1.75q.05-.15.188-.225.137-.075.262-.075t.263.075q.137.075.187.225l.8 1.75 1.75.8q.15.05.225.187.075.138.075.263t-.075.262Q22.15 5.4 22 5.45l-1.75.8-.8 1.75q-.05.15-.187.225-.138.075-.263.075Zm0 14q-.125 0-.262-.075-.138-.075-.188-.225l-.8-1.75-1.75-.8q-.15-.05-.225-.188-.075-.137-.075-.262t.075-.262q.075-.138.225-.188l1.75-.8.8-1.75q.05-.15.188-.225.137-.075.262-.075t.263.075q.137.075.187.225l.8 1.75 1.75.8q.15.05.225.188.075.137.075.262t-.075.262q-.075.138-.225.188l-1.75.8-.8 1.75q-.05.15-.187.225-.138.075-.263.075ZM9 18.575q-.275 0-.525-.15T8.1 18l-1.6-3.5L3 12.9q-.275-.125-.425-.375-.15-.25-.15-.525t.15-.525q.15-.25.425-.375l3.5-1.6L8.1 6q.125-.275.375-.425.25-.15.525-.15t.525.15q.25.15.375.425l1.6 3.5 3.5 1.6q.275.125.425.375.15.25.15.525t-.15.525q-.15.25-.425.375l-3.5 1.6L9.9 18q-.125.275-.375.425-.25.15-.525.15Z'),
    more: symbol('M240-400q-33 0-56.5-23.5T160-480q0-33 23.5-56.5T240-560q33 0 56.5 23.5T320-480q0 33-23.5 56.5T240-400Zm240 0q-33 0-56.5-23.5T400-480q0-33 23.5-56.5T480-560q33 0 56.5 23.5T560-480q0 33-23.5 56.5T480-400Zm240 0q-33 0-56.5-23.5T640-480q0-33 23.5-56.5T720-560q33 0 56.5 23.5T800-480q0 33-23.5 56.5T720-400Z'),
    plus: symbol('M440-440H240q-17 0-28.5-11.5T200-480q0-17 11.5-28.5T240-520h200v-200q0-17 11.5-28.5T480-760q17 0 28.5 11.5T520-720v200h200q17 0 28.5 11.5T760-480q0 17-11.5 28.5T720-440H520v200q0 17-11.5 28.5T480-200q-17 0-28.5-11.5T440-240v-200Z'),
    download: symbol('M480-337q-8 0-15-2.5t-13-8.5L308-492q-12-12-11.5-28t11.5-28q12-12 28.5-12.5T365-549l75 75v-286q0-17 11.5-28.5T480-800q17 0 28.5 11.5T520-760v286l75-75q12-12 28.5-11.5T652-548q11 12 11.5 28T652-492L508-348q-6 6-13 8.5t-15 2.5ZM240-160q-33 0-56.5-23.5T160-240v-80q0-17 11.5-28.5T200-360q17 0 28.5 11.5T240-320v80h480v-80q0-17 11.5-28.5T760-360q17 0 28.5 11.5T800-320v80q0 33-23.5 56.5T720-160H240Z'),
    addToQueue: symbol('M440-480v80q0 17 11.5 28.5T480-360q17 0 28.5-11.5T520-400v-80h80q17 0 28.5-11.5T640-520q0-17-11.5-28.5T600-560h-80v-80q0-17-11.5-28.5T480-680q-17 0-28.5 11.5T440-640v80h-80q-17 0-28.5 11.5T320-520q0 17 11.5 28.5T360-480h80ZM160-200q-33 0-56.5-23.5T80-280v-480q0-33 23.5-56.5T160-840h640q33 0 56.5 23.5T880-760v480q0 33-23.5 56.5T800-200H640v40q0 17-11.5 28.5T600-120H360q-17 0-28.5-11.5T320-160v-40H160Zm0-80h640v-480H160v480Zm0 0v-480 480Z'),
    album: symbol('M480-300q75 0 127.5-52.5T660-480q0-75-52.5-127.5T480-660q-75 0-127.5 52.5T300-480q0 75 52.5 127.5T480-300Zm0-140q-17 0-28.5-11.5T440-480q0-17 11.5-28.5T480-520q17 0 28.5 11.5T520-480q0 17-11.5 28.5T480-440Zm0 360q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Z'),
    artist: symbol('M480-480q-66 0-113-47t-47-113q0-66 47-113t113-47q66 0 113 47t47 113q0 66-47 113t-113 47ZM160-240v-32q0-34 17.5-62.5T224-378q62-31 126-46.5T480-440q66 0 130 15.5T736-378q29 15 46.5 43.5T800-272v32q0 33-23.5 56.5T720-160H240q-33 0-56.5-23.5T160-240Z'),
    music: symbol('M400-120q-66 0-113-47t-47-113q0-66 47-113t113-47q23 0 42.5 5.5T480-418v-382q0-17 11.5-28.5T520-840h160q17 0 28.5 11.5T720-800v80q0 17-11.5 28.5T680-680H560v400q0 66-47 113t-113 47Z'),
    genres: symbol('M856-390 570-104q-12 12-27 18t-30 6q-15 0-30-6t-27-18L103-457q-11-11-17-25.5T80-513v-287q0-33 23.5-56.5T160-880h287q16 0 31 6.5t26 17.5l352 353q12 12 17.5 27t5.5 30q0 15-5.5 29.5T856-390ZM260-640q25 0 42.5-17.5T320-700q0-25-17.5-42.5T260-760q-25 0-42.5 17.5T200-700q0 25 17.5 42.5T260-640Z'),
    headphones: symbol('M280-120h-80q-33 0-56.5-23.5T120-200v-280q0-75 28.5-140.5t77-114q48.5-48.5 114-77T480-840q75 0 140.5 28.5t114 77q48.5 48.5 77 114T840-480v280q0 33-23.5 56.5T760-120h-80q-33 0-56.5-23.5T600-200v-160q0-33 23.5-56.5T680-440h80v-40q0-117-81.5-198.5T480-760q-117 0-198.5 81.5T200-480v40h80q33 0 56.5 23.5T360-360v160q0 33-23.5 56.5T280-120Z'),
    radio: symbol('M160-80q-33 0-56.5-23.5T80-160v-534l523-213q14-5 27.5.5T649-887q5 14-.5 27.5T629-841L332-720h468q33 0 56.5 23.5T880-640v480q0 33-23.5 56.5T800-80H160Zm160-120q42 0 71-29t29-71q0-42-29-71t-71-29q-42 0-71 29t-29 71q0 42 29 71t71 29ZM160-520h480v-40q0-17 11.5-28.5T680-600q17 0 28.5 11.5T720-560v40h80v-120H160v120Z'),
    link: symbol('M280-280q-83 0-141.5-58.5T80-480q0-83 58.5-141.5T280-680h120q17 0 28.5 11.5T440-640q0 17-11.5 28.5T400-600H280q-50 0-85 35t-35 85q0 50 35 85t85 35h120q17 0 28.5 11.5T440-320q0 17-11.5 28.5T400-280H280Zm80-160q-17 0-28.5-11.5T320-480q0-17 11.5-28.5T360-520h240q17 0 28.5 11.5T640-480q0 17-11.5 28.5T600-440H360Zm200 160q-17 0-28.5-11.5T520-320q0-17 11.5-28.5T560-360h120q50 0 85-35t35-85q0-50-35-85t-85-35H560q-17 0-28.5-11.5T520-640q0-17 11.5-28.5T560-680h120q83 0 141.5 58.5T880-480q0 83-58.5 141.5T680-280H560Z'),
    copy: symbol('M360-240q-33 0-56.5-23.5T280-320v-480q0-33 23.5-56.5T360-880h360q33 0 56.5 23.5T800-800v480q0 33-23.5 56.5T720-240H360Zm0-80h360v-480H360v480ZM200-80q-33 0-56.5-23.5T120-160v-520q0-17 11.5-28.5T160-720q17 0 28.5 11.5T200-680v520h400q17 0 28.5 11.5T640-120q0 17-11.5 28.5T600-80H200Zm160-240v-480 480Z'),
    info: symbol('M480-280q17 0 28.5-11.5T520-320v-160q0-17-11.5-28.5T480-520q-17 0-28.5 11.5T440-480v160q0 17 11.5 28.5T480-280Zm0-320q17 0 28.5-11.5T520-640q0-17-11.5-28.5T480-680q-17 0-28.5 11.5T440-640q0 17 11.5 28.5T480-600Zm0 520q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z'),
    blocked: symbol('M480-80q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q54 0 104-17.5t92-50.5L228-676q-33 42-50.5 92T160-480q0 134 93 227t227 93Zm252-124q33-42 50.5-92T800-480q0-134-93-227t-227-93q-54 0-104 17.5T284-732l448 448Z'),
    lock: symbol('M240-80q-33 0-56.5-23.5T160-160v-400q0-33 23.5-56.5T240-640h40v-80q0-83 58.5-141.5T480-920q83 0 141.5 58.5T680-720v80h40q33 0 56.5 23.5T800-560v400q0 33-23.5 56.5T720-80H240Zm240-200q33 0 56.5-23.5T560-360q0-33-23.5-56.5T480-440q-33 0-56.5 23.5T400-360q0 33 23.5 56.5T480-280ZM360-640h240v-80q0-50-35-85t-85-35q-50 0-85 35t-35 85v80Z'),
    unlock: symbol('M240-80q-33 0-56.5-23.5T160-160v-400q0-33 23.5-56.5T240-640h360v-80q0-50-35-85t-85-35q-42 0-73.5 25.5T364-751q-4 14-16.5 22.5T320-720q-17 0-28.5-11t-8.5-26q14-69 69-116t128-47q83 0 141.5 58.5T680-720v80h40q33 0 56.5 23.5T800-560v400q0 33-23.5 56.5T720-80H240Zm0-80h480v-400H240v400Zm240-120q33 0 56.5-23.5T560-360q0-33-23.5-56.5T480-440q-33 0-56.5 23.5T400-360q0 33 23.5 56.5T480-280ZM240-160v-400 400Z'),
    eq: symbol('M480-120q-17 0-28.5-11.5T440-160v-160q0-17 11.5-28.5T480-360q17 0 28.5 11.5T520-320v40h280q17 0 28.5 11.5T840-240q0 17-11.5 28.5T800-200H520v40q0 17-11.5 28.5T480-120Zm-320-80q-17 0-28.5-11.5T120-240q0-17 11.5-28.5T160-280h160q17 0 28.5 11.5T360-240q0 17-11.5 28.5T320-200H160Zm160-160q-17 0-28.5-11.5T280-400v-40H160q-17 0-28.5-11.5T120-480q0-17 11.5-28.5T160-520h120v-40q0-17 11.5-28.5T320-600q17 0 28.5 11.5T360-560v160q0 17-11.5 28.5T320-360Zm160-80q-17 0-28.5-11.5T440-480q0-17 11.5-28.5T480-520h320q17 0 28.5 11.5T840-480q0 17-11.5 28.5T800-440H480Zm160-160q-17 0-28.5-11.5T600-640v-160q0-17 11.5-28.5T640-840q17 0 28.5 11.5T680-800v40h120q17 0 28.5 11.5T840-720q0 17-11.5 28.5T800-680H680v40q0 17-11.5 28.5T640-600Zm-480-80q-17 0-28.5-11.5T120-720q0-17 11.5-28.5T160-760h320q17 0 28.5 11.5T520-720q0 17-11.5 28.5T480-680H160Z'),
    expand: symbol('M160-120q-17 0-28.5-11.5T120-160v-240q0-17 11.5-28.5T160-440q17 0 28.5 11.5T200-400v144l504-504H560q-17 0-28.5-11.5T520-800q0-17 11.5-28.5T560-840h240q17 0 28.5 11.5T840-800v240q0 17-11.5 28.5T800-520q-17 0-28.5-11.5T760-560v-144L256-200h144q17 0 28.5 11.5T440-160q0 17-11.5 28.5T400-120H160Z'),
    exitFullscreen: symbol('M400-344 164-108q-11 11-28 11t-28-11q-11-11-11-28t11-28l236-236H200q-17 0-28.5-11.5T160-440q0-17 11.5-28.5T200-480h240q17 0 28.5 11.5T480-440v240q0 17-11.5 28.5T440-160q-17 0-28.5-11.5T400-200v-144Zm216-216h144q17 0 28.5 11.5T800-520q0 17-11.5 28.5T760-480H520q-17 0-28.5-11.5T480-520v-240q0-17 11.5-28.5T520-800q17 0 28.5 11.5T560-760v144l236-236q11-11 28-11t28 11q11 11 11 28t-11 28L616-560Z'),
    refresh: symbol('M480-160q-134 0-227-93t-93-227q0-134 93-227t227-93q69 0 132 28.5T720-690v-70q0-17 11.5-28.5T760-800q17 0 28.5 11.5T800-760v200q0 17-11.5 28.5T760-520H560q-17 0-28.5-11.5T520-560q0-17 11.5-28.5T560-600h128q-32-56-87.5-88T480-720q-100 0-170 70t-70 170q0 100 70 170t170 70q68 0 124.5-34.5T692-367q8-14 22.5-19.5t29.5-.5q16 5 23 21t-1 30q-41 80-117 128t-169 48Z'),
    folder: symbol('M160-160q-33 0-56.5-23.5T80-240v-480q0-33 23.5-56.5T160-800h207q16 0 30.5 6t25.5 17l57 57h320q33 0 56.5 23.5T880-640v400q0 33-23.5 56.5T800-160H160Z'),
    folderOpen: symbol('M160-160q-33 0-56.5-23.5T80-240v-480q0-33 23.5-56.5T160-800h207q16 0 30.5 6t25.5 17l57 57h360q17 0 28.5 11.5T880-680q0 17-11.5 28.5T840-640H447l-80-80H160v480l79-263q8-26 29.5-41.5T316-560h516q41 0 64.5 32.5T909-457l-72 240q-8 26-29.5 41.5T760-160H160Zm84-80h516l72-240H316l-72 240Zm-84-262v-218 218Zm84 262 72-240-72 240Z'),
    trash: symbol('M280-120q-33 0-56.5-23.5T200-200v-520q-17 0-28.5-11.5T160-760q0-17 11.5-28.5T200-800h160q0-17 11.5-28.5T400-840h160q17 0 28.5 11.5T600-800h160q17 0 28.5 11.5T800-760q0 17-11.5 28.5T760-720v520q0 33-23.5 56.5T680-120H280Zm120-160q17 0 28.5-11.5T440-320v-280q0-17-11.5-28.5T400-640q-17 0-28.5 11.5T360-600v280q0 17 11.5 28.5T400-280Zm160 0q17 0 28.5-11.5T600-320v-280q0-17-11.5-28.5T560-640q-17 0-28.5 11.5T520-600v280q0 17 11.5 28.5T560-280Z'),
    remove: symbol('M240-440q-17 0-28.5-11.5T200-480q0-17 11.5-28.5T240-520h480q17 0 28.5 11.5T760-480q0 17-11.5 28.5T720-440H240Z'),
    edit: symbol('M160-120q-17 0-28.5-11.5T120-160v-97q0-16 6-30.5t17-25.5l505-504q12-11 26.5-17t30.5-6q16 0 31 6t26 18l55 56q12 11 17.5 26t5.5 30q0 16-5.5 30.5T817-647L313-143q-11 11-25.5 17t-30.5 6h-97Zm544-528 56-56-56-56-56 56 56 56Z'),
    share: symbol('M720-80q-50 0-85-35t-35-85q0-7 1-14.5t3-13.5L322-392q-17 15-38 23.5t-44 8.5q-50 0-85-35t-35-85q0-50 35-85t85-35q23 0 44 8.5t38 23.5l282-164q-2-6-3-13.5t-1-14.5q0-50 35-85t85-35q50 0 85 35t35 85q0 50-35 85t-85 35q-23 0-44-8.5T638-672L356-508q2 6 3 13.5t1 14.5q0 7-1 14.5t-3 13.5l282 164q17-15 38-23.5t44-8.5q50 0 85 35t35 85q0 50-35 85t-85 35Z'),
    star: symbol('M480-269 314-169q-11 7-23 6t-21-8q-9-7-14-17.5t-2-23.5l44-189-147-127q-10-9-12.5-20.5T140-571q4-11 12-18t22-9l194-17 75-178q5-12 15.5-18t21.5-6q11 0 21.5 6t15.5 18l75 178 194 17q14 2 22 9t12 18q4 11 1.5 22.5T809-528L662-401l44 189q3 13-2 23.5T690-171q-9 7-21 8t-23-6L480-269Z'),
    sun: symbol('M480-280q-83 0-141.5-58.5T280-480q0-83 58.5-141.5T480-680q83 0 141.5 58.5T680-480q0 83-58.5 141.5T480-280ZM80-440q-17 0-28.5-11.5T40-480q0-17 11.5-28.5T80-520h80q17 0 28.5 11.5T200-480q0 17-11.5 28.5T160-440H80Zm720 0q-17 0-28.5-11.5T760-480q0-17 11.5-28.5T800-520h80q17 0 28.5 11.5T920-480q0 17-11.5 28.5T880-440h-80ZM480-760q-17 0-28.5-11.5T440-800v-80q0-17 11.5-28.5T480-920q17 0 28.5 11.5T520-880v80q0 17-11.5 28.5T480-760Zm0 720q-17 0-28.5-11.5T440-80v-80q0-17 11.5-28.5T480-200q17 0 28.5 11.5T520-160v80q0 17-11.5 28.5T480-40ZM226-678l-43-42q-12-11-11.5-28t11.5-29q12-12 29-12t28 12l42 43q11 12 11 28t-11 28q-11 12-27.5 11.5T226-678Zm494 495-42-43q-11-12-11-28.5t11-27.5q11-12 27.5-11.5T734-282l43 42q12 11 11.5 28T777-183q-12 12-29 12t-28-12Zm-42-495q-12-11-11.5-27.5T678-734l42-43q11-12 28-11.5t29 11.5q12 12 12 29t-12 28l-43 42q-12 11-28 11t-28-11ZM183-183q-12-12-12-29t12-28l43-42q12-11 28.5-11t27.5 11q12 11 11.5 27.5T282-226l-42 43q-11 12-28 11.5T183-183Z'),
    moon: symbol('M480-120q-151 0-255.5-104.5T120-480q0-138 90-239.5T440-838q13-2 23 3.5t16 14.5q6 9 6.5 21t-7.5 23q-17 26-25.5 55t-8.5 61q0 90 63 153t153 63q31 0 61.5-9t54.5-25q11-7 22.5-6.5T819-479q10 5 15.5 15t3.5 24q-14 138-117.5 229T480-120Z'),
    palette: symbol('M480-80q-82 0-155-31.5t-127.5-86Q143-252 111.5-325T80-480q0-83 32.5-156t88-127Q256-817 330-848.5T488-880q80 0 151 27.5t124.5 76q53.5 48.5 85 115T880-518q0 115-70 176.5T640-280h-74q-9 0-12.5 5t-3.5 11q0 12 15 34.5t15 51.5q0 50-27.5 74T480-80ZM260-440q26 0 43-17t17-43q0-26-17-43t-43-17q-26 0-43 17t-17 43q0 26 17 43t43 17Zm120-160q26 0 43-17t17-43q0-26-17-43t-43-17q-26 0-43 17t-17 43q0 26 17 43t43 17Zm200 0q26 0 43-17t17-43q0-26-17-43t-43-17q-26 0-43 17t-17 43q0 26 17 43t43 17Zm120 160q26 0 43-17t17-43q0-26-17-43t-43-17q-26 0-43 17t-17 43q0 26 17 43t43 17Z'),
    brush: symbol('M240-120q-45 0-89-22t-71-58q26 0 53-20.5t27-59.5q0-50 35-85t85-35q50 0 85 35t35 85q0 66-47 113t-113 47Zm230-240L360-470l358-358q11-11 27.5-11.5T774-828l54 54q12 12 12 28t-12 28L470-360Z'),
    cloud: symbol('M260-160q-91 0-155.5-63T40-377q0-78 47-139t123-78q25-92 100-149t170-57q117 0 198.5 81.5T760-520q69 8 114.5 59.5T920-340q0 75-52.5 127.5T740-160H260Z'),
    compass: symbol('M480-440q-17 0-28.5-11.5T440-480q0-17 11.5-28.5T480-520q17 0 28.5 11.5T520-480q0 17-11.5 28.5T480-440Zm0 360q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0 0q-134 0-227-93t-93-227q0-134 93-227t227-93q134 0 227 93t93 227q0 134-93 227t-227 93Zm67-234q6-3 11-8t8-11l117-250q5-10-2.5-17.5T663-683L413-566q-6 3-11 8t-8 11L277-297q-5 10 2.5 17.5T297-277l250-117Z'),
    gauge: symbol('M418-340q24 24 62 23.5t56-27.5l169-253q9-14-2.5-25.5T677-625L424-456q-27 18-28.5 55t22.5 61Zm62-460q36 0 71 6t68 19q16 6 34 22.5t10 31.5q-8 15-36 20t-45-1q-25-9-50.5-13.5T480-720q-133 0-226.5 93.5T160-400q0 42 11.5 83t32.5 77h552q23-38 33.5-79t10.5-85q0-26-4.5-51T782-504q-6-17-2-33t18-27q13-10 28.5-6t21.5 18q15 35 23 71.5t9 74.5q1 57-13 109t-41 99q-11 18-30 28t-40 10H204q-21 0-40-10t-30-28q-26-45-40-95.5T80-400q0-83 31.5-155.5t86-127Q252-737 325-768.5T480-800Zm7 313Z'),
    activity: symbol('M160-120q-17 0-28.5-11.5T120-160v-40q0-17 11.5-28.5T160-240q17 0 28.5 11.5T200-200v40q0 17-11.5 28.5T160-120Zm160 0q-17 0-28.5-11.5T280-160v-220q0-17 11.5-28.5T320-420q17 0 28.5 11.5T360-380v220q0 17-11.5 28.5T320-120Zm160 0q-17 0-28.5-11.5T440-160v-140q0-17 11.5-28.5T480-340q17 0 28.5 11.5T520-300v140q0 17-11.5 28.5T480-120Zm160 0q-17 0-28.5-11.5T600-160v-200q0-17 11.5-28.5T640-400q17 0 28.5 11.5T680-360v200q0 17-11.5 28.5T640-120Zm160 0q-17 0-28.5-11.5T760-160v-360q0-17 11.5-28.5T800-560q17 0 28.5 11.5T840-520v360q0 17-11.5 28.5T800-120ZM560-481q-16 0-30.5-6T503-504L400-607 188-395q-12 12-28.5 11.5T131-396q-11-12-10.5-28.5T132-452l211-211q12-12 26.5-17.5T400-686q16 0 31 5.5t26 17.5l103 103 212-212q12-12 28.5-11.5T829-771q11 12 10.5 28.5T828-715L617-504q-11 11-26 17t-31 6Z'),
    globe: symbol('M480-80q-82 0-155-31.5t-127.5-86Q143-252 111.5-325T80-480q0-83 31.5-155.5t86-127Q252-817 325-848.5T480-880q83 0 155.5 31.5t127 86q54.5 54.5 86 127T880-480q0 82-31.5 155t-86 127.5q-54.5 54.5-127 86T480-80Zm0-82q26-36 45-75t31-83H404q12 44 31 83t45 75Zm-104-16q-18-33-31.5-68.5T322-320H204q29 50 72.5 87t99.5 55Zm208 0q56-18 99.5-55t72.5-87H638q-9 38-22.5 73.5T584-178ZM170-400h136q-3-20-4.5-39.5T300-480q0-21 1.5-40.5T306-560H170q-5 20-7.5 39.5T160-480q0 21 2.5 40.5T170-400Zm216 0h188q3-20 4.5-39.5T580-480q0-21-1.5-40.5T574-560H386q-3 20-4.5 39.5T380-480q0 21 1.5 40.5T386-400Zm268 0h136q5-20 7.5-39.5T800-480q0-21-2.5-40.5T790-560H654q3 20 4.5 39.5T660-480q0 21-1.5 40.5T654-400Zm-16-240h118q-29-50-72.5-87T584-782q18 33 31.5 68.5T638-640Zm-234 0h152q-12-44-31-83t-45-75q-26 36-45 75t-31 83Zm-200 0h118q9-38 22.5-73.5T376-782q-56 18-99.5 55T204-640Z'),
    gripper: symbol('M360-160q-33 0-56.5-23.5T280-240q0-33 23.5-56.5T360-320q33 0 56.5 23.5T440-240q0 33-23.5 56.5T360-160Zm240 0q-33 0-56.5-23.5T520-240q0-33 23.5-56.5T600-320q33 0 56.5 23.5T680-240q0 33-23.5 56.5T600-160ZM360-400q-33 0-56.5-23.5T280-480q0-33 23.5-56.5T360-560q33 0 56.5 23.5T440-480q0 33-23.5 56.5T360-400Zm240 0q-33 0-56.5-23.5T520-480q0-33 23.5-56.5T600-560q33 0 56.5 23.5T680-480q0 33-23.5 56.5T600-400ZM360-640q-33 0-56.5-23.5T280-720q0-33 23.5-56.5T360-800q33 0 56.5 23.5T440-720q0 33-23.5 56.5T360-640Zm240 0q-33 0-56.5-23.5T520-720q0-33 23.5-56.5T600-800q33 0 56.5 23.5T680-720q0 33-23.5 56.5T600-640Z'),
    pin: symbol('M640-760v280l68 68q6 6 9 13.5t3 15.5v23q0 17-11.5 28.5T680-320H520v223q0 8-3 15.5T508-68l-14 14q-6 6-14 6t-14-6l-14-14q-6-6-9-13.5T440-97v-223H280q-17 0-28.5-11.5T240-360v-23q0-8 3-15.5t9-13.5l68-68v-280q-17 0-28.5-11.5T280-800q0-17 11.5-28.5T320-840h320q17 0 28.5 11.5T680-800q0 17-11.5 28.5T640-760Z'),
    unpin: symbol('M560-760H400v87L290-783q-5-5-7.5-11t-2.5-12q0-13 9-23.5t24-10.5h327q17 0 28.5 11.5T680-800q0 16-14.5 22.5T640-760v240q0 17-11.5 28.5T600-480q-17 0-28.5-11.5T560-520v-240ZM440-80v-240H296q-25 0-40-17.5T241-377q0-11 4.5-22t14.5-21l60-60v-46L84-764q-11-11-11.5-27.5T84-820q11-11 28-11t28 11l679 679q12 12 11.5 28.5T818-84q-12 11-28 11.5T762-84L526-320h-6v240q0 17-11.5 28.5T480-40q-17 0-28.5-11.5T440-80Zm-86-320h92l-44-44-2-2-46 46Zm126-193Zm-78 149Z'),
    mixes: symbol('M440-120H200q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h240v720Zm80-400v-320h240q33 0 56.5 23.5T840-760v240H520Zm0 400v-320h320v240q0 33-23.5 56.5T760-120H520Z'),
    command: symbol('M160-160q-33 0-56.5-23.5T80-240v-480q0-33 23.5-56.5T160-800h640q33 0 56.5 23.5T880-720v480q0 33-23.5 56.5T800-160H160Zm0-80h640v-400H160v400Zm187-200-76-76q-12-12-11.5-28t12.5-28q12-11 28-11.5t28 11.5l104 104q12 12 12 28t-12 28L328-308q-11 11-27.5 11.5T272-308q-11-11-11-28t11-28l75-76Zm173 160q-17 0-28.5-11.5T480-320q0-17 11.5-28.5T520-360h160q17 0 28.5 11.5T720-320q0 17-11.5 28.5T680-280H520Z'),
    terminal: symbol('M160-160q-33 0-56.5-23.5T80-240v-480q0-33 23.5-56.5T160-800h640q33 0 56.5 23.5T880-720v480q0 33-23.5 56.5T800-160H160Zm0-80h640v-400H160v400Zm187-200-76-76q-12-12-11.5-28t12.5-28q12-11 28-11.5t28 11.5l104 104q12 12 12 28t-12 28L328-308q-11 11-27.5 11.5T272-308q-11-11-11-28t11-28l75-76Zm173 160q-17 0-28.5-11.5T480-320q0-17 11.5-28.5T520-360h160q17 0 28.5 11.5T720-320q0 17-11.5 28.5T680-280H520Z'),
    list: symbol('M320-600q-17 0-28.5-11.5T280-640q0-17 11.5-28.5T320-680h480q17 0 28.5 11.5T840-640q0 17-11.5 28.5T800-600H320Zm0 160q-17 0-28.5-11.5T280-480q0-17 11.5-28.5T320-520h480q17 0 28.5 11.5T840-480q0 17-11.5 28.5T800-440H320Zm0 160q-17 0-28.5-11.5T280-320q0-17 11.5-28.5T320-360h480q17 0 28.5 11.5T840-320q0 17-11.5 28.5T800-280H320ZM160-600q-17 0-28.5-11.5T120-640q0-17 11.5-28.5T160-680q17 0 28.5 11.5T200-640q0 17-11.5 28.5T160-600Zm0 160q-17 0-28.5-11.5T120-480q0-17 11.5-28.5T160-520q17 0 28.5 11.5T200-480q0 17-11.5 28.5T160-440Zm0 160q-17 0-28.5-11.5T120-320q0-17 11.5-28.5T160-360q17 0 28.5 11.5T200-320q0 17-11.5 28.5T160-280Z'),
    sort: symbol('M160-240q-17 0-28.5-11.5T120-280q0-17 11.5-28.5T160-320h160q17 0 28.5 11.5T360-280q0 17-11.5 28.5T320-240H160Zm0-200q-17 0-28.5-11.5T120-480q0-17 11.5-28.5T160-520h400q17 0 28.5 11.5T600-480q0 17-11.5 28.5T560-440H160Zm0-200q-17 0-28.5-11.5T120-680q0-17 11.5-28.5T160-720h640q17 0 28.5 11.5T840-680q0 17-11.5 28.5T800-640H160Z'),
    upload: symbol('M240-160q-33 0-56.5-23.5T160-240v-80q0-17 11.5-28.5T200-360q17 0 28.5 11.5T240-320v80h480v-80q0-17 11.5-28.5T760-360q17 0 28.5 11.5T800-320v80q0 33-23.5 56.5T720-160H240Zm200-486-75 75q-12 12-28.5 11.5T308-572q-11-12-11.5-28t11.5-28l144-144q6-6 13-8.5t15-2.5q8 0 15 2.5t13 8.5l144 144q12 12 11.5 28T652-572q-12 12-28.5 12.5T595-571l-75-75v286q0 17-11.5 28.5T480-320q-17 0-28.5-11.5T440-360v-286Z'),
    external: symbol('M200-120q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h240q17 0 28.5 11.5T480-800q0 17-11.5 28.5T440-760H200v560h560v-240q0-17 11.5-28.5T800-480q17 0 28.5 11.5T840-440v240q0 33-23.5 56.5T760-120H200Zm560-584L416-360q-11 11-28 11t-28-11q-11-11-11-28t11-28l344-344H600q-17 0-28.5-11.5T560-800q0-17 11.5-28.5T600-840h200q17 0 28.5 11.5T840-800v200q0 17-11.5 28.5T800-560q-17 0-28.5-11.5T760-600v-104Z'),
    speaker: symbol('M680-80H280q-33 0-56.5-23.5T200-160v-640q0-33 23.5-56.5T280-880h400q33 0 56.5 23.5T760-800v640q0 33-23.5 56.5T680-80ZM480-600q33 0 56.5-23.5T560-680q0-33-23.5-56.5T480-760q-33 0-56.5 23.5T400-680q0 33 23.5 56.5T480-600Zm0 400q66 0 113-47t47-113q0-66-47-113t-113-47q-66 0-113 47t-47 113q0 66 47 113t113 47Zm0-80q-33 0-56.5-23.5T400-360q0-33 23.5-56.5T480-440q33 0 56.5 23.5T560-360q0 33-23.5 56.5T480-280Z'),
    video: symbol('m411-320 223-143q9-6 9-17t-9-17L411-640q-10-7-20.5-1T380-623v286q0 12 10.5 18t20.5-1ZM160-160q-33 0-56.5-23.5T80-240v-480q0-33 23.5-56.5T160-800h640q33 0 56.5 23.5T880-720v480q0 33-23.5 56.5T800-160H160Z'),
    photo: symbol('M200-120q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h560q33 0 56.5 23.5T840-760v560q0 33-23.5 56.5T760-120H200Zm80-160h400q12 0 18-11t-2-21L586-459q-6-8-16-8t-16 8L450-320l-74-99q-6-8-16-8t-16 8l-80 107q-8 10-2 21t18 11Z'),
    alert: symbol('M109-120q-11 0-20-5.5T75-140q-5-9-5.5-19.5T75-180l370-640q6-10 15.5-15t19.5-5q10 0 19.5 5t15.5 15l370 640q6 10 5.5 20.5T885-140q-5 9-14 14.5t-20 5.5H109Zm371-120q17 0 28.5-11.5T520-280q0-17-11.5-28.5T480-320q-17 0-28.5 11.5T440-280q0 17 11.5 28.5T480-240Zm0-120q17 0 28.5-11.5T520-400v-120q0-17-11.5-28.5T480-560q-17 0-28.5 11.5T440-520v120q0 17 11.5 28.5T480-360Z'),
    error: symbol('M480-280q17 0 28.5-11.5T520-320q0-17-11.5-28.5T480-360q-17 0-28.5 11.5T440-320q0 17 11.5 28.5T480-280Zm0-160q17 0 28.5-11.5T520-480v-160q0-17-11.5-28.5T480-680q-17 0-28.5 11.5T440-640v160q0 17 11.5 28.5T480-440Zm0 360q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Z'),
    contact: symbol('M480-480q-66 0-113-47t-47-113q0-66 47-113t113-47q66 0 113 47t47 113q0 66-47 113t-113 47ZM160-240v-32q0-34 17.5-62.5T224-378q62-31 126-46.5T480-440q66 0 130 15.5T736-378q29 15 46.5 43.5T800-272v32q0 33-23.5 56.5T720-160H240q-33 0-56.5-23.5T160-240Z'),
    miniContract: symbol('M400-344 164-108q-11 11-28 11t-28-11q-11-11-11-28t11-28l236-236H200q-17 0-28.5-11.5T160-440q0-17 11.5-28.5T200-480h240q17 0 28.5 11.5T480-440v240q0 17-11.5 28.5T440-160q-17 0-28.5-11.5T400-200v-144Zm216-216h144q17 0 28.5 11.5T800-520q0 17-11.5 28.5T760-480H520q-17 0-28.5-11.5T480-520v-240q0-17 11.5-28.5T520-800q17 0 28.5 11.5T560-760v144l236-236q11-11 28-11t28 11q11 11 11 28t-11 28L616-560Z'),
    maximize: symbol('M160-120q-17 0-28.5-11.5T120-160v-240q0-17 11.5-28.5T160-440q17 0 28.5 11.5T200-400v144l504-504H560q-17 0-28.5-11.5T520-800q0-17 11.5-28.5T560-840h240q17 0 28.5 11.5T840-800v240q0 17-11.5 28.5T800-520q-17 0-28.5-11.5T760-560v-144L256-200h144q17 0 28.5 11.5T440-160q0 17-11.5 28.5T400-120H160Z'),
  },
  pluginId
);

return () => {
  offIcons();
  offCoverTrack();
  offTitleTrack();
  document.removeEventListener('load', onImageLoad, true);
  colouredFrom = null; // drops a cover that is still loading
  forYouUrl = null;
  root.style.removeProperty('--ah-cover');
  root.style.removeProperty('--ah-cover-size');
  ROLES.forEach((role) => root.style.removeProperty(`--md-${role}`));
  offPlayState();
  clearTimeout(settling);
  leaveObserver.disconnect();
  dockObserver.disconnect();
  pictureObserver.disconnect();
  document.querySelectorAll('[data-ah-wide]').forEach((np) => np.removeAttribute('data-ah-wide'));
  offStage.forEach((off) => off());
  document.querySelectorAll('.ah-np').forEach((parts) => parts.remove());
  document.querySelectorAll('[data-ah-np]').forEach((np) => np.removeAttribute('data-ah-np'));
  endGlide();
  document.removeEventListener('scroll', onShelfScroll, true);
  document.removeEventListener('scrollend', onShelfScroll, true);
  document.querySelectorAll('[data-ah-scrolling]').forEach((shelf) => shelf.removeAttribute('data-ah-scrolling'));
  root.style.removeProperty('--ah-docked');
  document.querySelectorAll('[data-ah-leaving]').forEach((copy) => copy.remove());
  fillObserver.disconnect();
  document.querySelectorAll('[data-ah-seek]').forEach((slider) => {
    slider.removeAttribute('data-ah-seek');
    slider.style.removeProperty('--ah-p');
  });
  document.removeEventListener('animationstart', onAnimationStart, true);
  document.removeEventListener('click', onPick, true);
  document.querySelectorAll('[data-ah-swapped]').forEach((el) => el.removeAttribute('data-ah-swapped'));
  document.removeEventListener('pointerdown', onVolumeDown, true);
  document.removeEventListener('pointermove', onVolumeMove, true);
  document.removeEventListener('lostpointercapture', onVolumeEnd, true);
  onVolumeEnd();
  document.querySelectorAll(VOLUME).forEach((slider) => slider.removeAttribute('aria-orientation'));
  document.removeEventListener('pointerdown', onPointerDown, true);
  document.removeEventListener('pointerup', onRelease, true);
  document.removeEventListener('pointercancel', onRelease, true);
  window.removeEventListener('blur', onRelease);
  document.querySelectorAll('[data-ah-ripple]').forEach(clearRipple);
  root.removeAttribute('data-ah-playing');
  link.remove();
};
