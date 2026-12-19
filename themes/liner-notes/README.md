# Liner Notes

LastWave as a printed record booklet and a morning newspaper (`apiVersion: 1`).

## What it does

- **Real paper.** Each surface is cut from a different stock: rough page, bond, laid, board and ink. The textures are baked once at startup with the [Paper Shaders](https://github.com/paper-design/shaders) paper-texture shader and tiled seamlessly. They scroll with the content. Video and canvas are left alone.
- **Ink and cut edges.** Square corners, 1px ink borders and hard offset shadows on every sheet, card, chip and menu.
- **Front page Home.** Home becomes *The LastWave*, with a blackletter masthead, volume and issue number, dateline, now-playing ear, column rules and Old Standard / Newsreader type.
- **Day and Night Editions.** Pick a variant on the Store page. Night prints the same booklet on charcoal carbon paper in chalk-white ink with a lighter cobalt. Each edition's paper is baked and cached separately.
- **Sleeve page.** A new sidebar page prints the current song and your queue as the back of a record.
- **Now Playing as an article.** In the Full Bleed and Minimal layouts the song is set like a newspaper story: a kicker, the title as the headline, a standfirst and a ruled byline, the cover as a framed and captioned lead photo, and the lyrics as the body copy.
- **Quiet fullscreen.** In fullscreen, Full Bleed keeps the controls under the lyrics, and every layout hides the corner buttons until the mouse moves. In the classic layout the title sits next to "Now playing" and volume pops up vertically on hover.

## Install locally

1. In LastWave open **Store → Install Local**.
2. Pick the `themes/liner-notes` folder.

## Credits

Paper Shaders 0.0.84 is vendored inside `theme.js` under the Apache License 2.0. See `THIRD_PARTY_NOTICES.txt`.
