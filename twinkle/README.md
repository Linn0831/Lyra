# Twinkle

The player's `cute` look by night, dressed for Christmas, as one self-contained HTML file: choose a song, or drop one on the page, and it moves to it. English only, one look. The player loads nothing of it, and it shows nothing of the player's name.

It is the player's whole page (every part of `../src/js/` but five) with edits, so its lyrics, disc, meters, settings window and video export are the player's own. In a 16:9 window the picture differs from the player's (3D layer and waterfall on) only by these swaps, one thing for one thing, and one thing added (8):

1. The little planets are glass baubles: the same balls, sizes, places, patterns, faces and bobbing, with a cap in the place of the candy ring.
2. The bubbles are snow: as many, falling slowly.
3. The little stars on the ribbons and on the rings are the lights of a Christmas string, each brighter as its fifth of the spectrum sounds.
4. Some of the clouds shaped as instruments (the clef, the lyre, the headphones, the quaver) are shaped as a present, a fir, a snowman; the piano, the bell, the trumpet and the drum stay, and there are as many clouds as before.
5. The notes that rise from the clouds are bells, candy canes and small presents: the same white edge, size, number and movement. The little note in the song's name is a star.
6. The puffy stars are gingerbread stars: as many, moving as they did.
7. The moon in the sky wears a hat (the crescent in the middle does not). It hangs a little lower, to leave the hat room; in an upright window it is a smaller one at the left, where it can be seen.
8. Added: small pale snow far off, behind the clouds.

## What the page adds, and what it leaves out

- **Buttons** for what the player does by keys, along the foot with the time and the song's outline; the keys work too: Space or K, ← →, O, M, F, P (settings), E (video), / (find a setting).
- **A greeting** on the first visit.
- **The window**: the picture fills it, whatever its shape. It is drawn as finely as the player draws (2560 × 1440 in a 16:9 window), on a phone or tablet at 0.7 of that; Settings > Sky > picture changes it. The size is set only at the head of a frame, so no frame is ever empty.
- **Settings**, the player's window with this page's categories: sky (snow, how fine), badge (a picture in place of the moon), spectrum and readouts, 3D, disc, lyrics (`.lrc`, with a reading and a translation), lyrics on screen, beat and tempo, video. Two are new: how much snow far off, and how fine the picture is. The disc, the vectorscope and the spectrum's peaks are off at first.
- **Lyrics** stand on a card, as the song's name does.
- **Video**: the player's export. The film's bytes go into blobs of 16 MB as they are made, which a browser may keep on disk; what would pass about 1.6 GB is refused with a word on what to change. A page of its own downloads the file (or writes it straight to disk where the browser offers that). Shown inside Claude, a page may not download by itself and asks Claude to save the file; where that is not possible, as for most visitors of a shared page, the panel says so before anything is drawn.
- **Left out**: the other looks and the day, the other languages, the playlist and the history, the bridges to other programs, the installed app.

## Files

| File | What it holds |
|---|---|
| `src/edits.mjs` | Every change to the player's text, each with the text it replaces, which must be found exactly once, or the build stops. `FIT`: the window; `PAGE`: one look, the settings, the sound, saving; `SWAPS`: Christmas; `DROP`: the parts left out |
| `src/view.js` | The window's shape and fineness, the upright view's words, the lyrics' card |
| `src/swaps.js` | What Christmas draws anew |
| `src/front.js` | The buttons, the strip, the greeting, a song the page may carry, saving, this page's words |
| `src/buttons.js`, `buttons.css` | Every action in one table: its button and its keys from the same line. Knows nothing of this page, so it can be taken elsewhere |
| `src/page.html`, `page.css` | The page; the player's styles come before these |
| `src/browser.txt` | Names a browser gives, for the build's check that nothing asked for is missing |
| `src/rounded.woff2` | M PLUS Rounded 1c Bold, Latin (SIL OFL, `src/OFL-M-PLUS-Rounded-1c.txt`) |
| `tools/shot.mjs`, `gl.mjs`, `replay.py` | Stills without a browser: the page in jsdom, its canvases on `@napi-rs/canvas`, the 3D layer's own shaders on Mesa's software OpenGL |
| `test/page.test.mjs` | The page in jsdom, with stand-ins for the sound, the canvas and the encoders |

## Build and test

Node 20 or later; `npm i acorn eslint-scope esbuild` in some folder, `TOOLS` its `node_modules`:

    TOOLS=... node build.mjs /tmp/out            # /tmp/out/twinkle.html
    TOOLS=... node build.mjs /tmp/out --plain    # /tmp/out/plain.html: without the swaps, the same picture as the player's, pixel for pixel
    TWINKLE=/tmp/out/twinkle.html JSDOM=<path of jsdom> node --test test/

A change in the player's `../src/` is in the next build; a change to a line that is edited here stops the build and names it.

To make a page that carries a song, give a folder after the first: `node build.mjs /tmp/out SONGDIR`, with `song.json` (`{ "file", "len" (seconds), "bpm", "name", "about" }`) and the file it names. `credit.html` in it, if there is one, stands as small print in the greeting. Use only a song you may give away with the page.

What was never tried here: a real browser. The stills and the tests run without one.
