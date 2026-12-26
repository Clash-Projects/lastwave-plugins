# After Hours

Google's Material 3 Expressive, coloured by the cover art, for **LastWave 3.0**.

![Home with the For You spotlight](previews/home.png)

![Now Playing with the wavy progress ring](previews/now-playing.png)

- **Colour**: the whole app takes its colours from the cover of the song in the player. With no song loaded, it uses the For You cover. The schemes are the 2025 "Vibrant" schemes from Google's [material-color-utilities](https://github.com/material-foundation/material-color-utilities), one for every 10° of hue, plus a neutral one for black-and-white covers.
- **Dark and light**: pick one with the chips on the theme's Store page. Music videos in Now Playing stay on a dark stage in both.
- **Home**: the For You cover fills the spotlight behind its title.
- **Shape**: M3's corner scale. Buttons square off when pressed, covers round out on hover, and the Home cover sits in a 12-sided cookie that relaxes into a rounded square. Loading runs through the seven shapes of Google's loading indicator, and Stats icons sit in four more.
- **Motion**: the six M3 Expressive springs, sampled from their published damping and stiffness. Shapes and positions bounce, colours don't. Presses ripple from where you click, for as long as you hold. Buttons that are on stay filled. Menus, tooltips, dialogs and side panels animate both in and out, and every page's sections rise as it opens.
- **Rows of covers**: like M3's carousel, a cover crossing the edge of its row on Home narrows with its corners intact instead of being sliced off.
- **Player**: the pressed transport button grows while its neighbours give way, the play button squares off while music plays, and the seek bar swells into a wave that sinks back when paused. A new song's title and artist slide in. Hovering the speaker button opens a vertical volume slider.
- **Navigation**: in the title bar instead of a side rail. The current page is spelled out in a pill that springs open from its middle; the others show their name in a tooltip. On narrow windows it gets a strip of its own.
- **Side panels**: rounded cards. On windows 1080px and wider they dock beside the page instead of covering it. The page slides along on the pane spring from Google's Material 3 Adaptive library (damping 0.8, stiffness 380), and covers that no longer fit fade out.
- **Now Playing**: three views built for this theme, picked with LastWave's own style switch. *Full Bleed* hangs a huge scalloped cover off the edge of the page. *Minimal* is a carousel: the cover inside a wavy progress ring, with the songs around it to click. *Old* is a deck of tonal cards for the cover, title, lyrics and what is up next. Music videos fill the page, unfold in the carousel or take the biggest card. Canvas clips, word-timed lyrics, fullscreen and hidden lyrics work in all three. In fullscreen Full Bleed, resting the mouse on a playing video hides everything but the lyrics.
- **Podcasts**: laid out like Jetcaster, Google's Material 3 podcast app: a search bar, rows of shows with the title on the cover, and episodes as list cards.
- **Type and icons**: Google Sans Flex and Material Symbols Rounded.

Performance Mode, LastWave's own reduced-motion setting and the system's all turn the animations off.

The font loads from Google Fonts; offline, the theme falls back to Segoe UI. Icon paths are from
[Material Symbols](https://github.com/google/material-design-icons) (Apache License 2.0).

## Install locally

**Settings → Plugins → Install Local Plugin**, then pick the `themes/after-hours` folder.
