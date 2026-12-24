# Twinkle

The player's `cute` look by night, with a little of its material changed for Christmas. The picture is drawn by the player's own code; in a 16:9 window the only differences from the player (3D layer and waterfall on) are these swaps, one thing for one thing, nothing added:

1. The little planets are glass baubles: the same balls, sizes, places, patterns, faces and bobbing, with a cap in the place of the candy ring.
2. The bubbles are snow: as many, falling slowly.
3. The little stars on the ribbons and on the rings are the lights of a Christmas string, each brighter as its fifth of the spectrum sounds.
4. One of the clouds shaped as instruments (the lyre) is shaped as a fir.

It is one self-contained HTML file with buttons, a greeting on the first visit and a song of its own. English only. The player does not load any of it.

| File | What it holds |
|---|---|
| `src/swaps.mjs`, `src/swaps.js` | The swaps, and nothing else: edits to the player's text (each must match exactly once, or the build stops) and the parts drawn anew |
| `src/sky.js` | What stands round the player's drawing: the window's shape (an upright phone too), the order of a frame, the song |
| `src/ties.js` | Stand-ins for what the player's parts ask of the rest of it (settings kept in the browser, a cover, a model, exports) |
| `join.mjs` | Takes from `../src/js/` only what the picture calls for, followed from name to name. Change the player's cute look and the next build has it |
| `src/buttons.js`, `src/buttons.css` | Every action in one table: its button and its keys from the same line. Knows nothing of this page, so it can be taken elsewhere |
| `src/page.html`, `page.css`, `page.js` | The page: sound, buttons, the greeting, the frames |
| `src/rounded.woff2` | M PLUS Rounded 1c Bold, Latin (SIL OFL, `src/OFL-M-PLUS-Rounded-1c.txt`) |
| `song/song.py` | The song, written and synthesized by code |
| `tools/shot.mjs`, `gl.mjs`, `replay.py` | Stills of the built page's picture without a browser: the 2D part on `@napi-rs/canvas`, the 3D layer's own shaders on Mesa's software OpenGL |
| `test/page.test.mjs` | The page's logic in jsdom, with stand-ins for the sound and the canvas |

Build it (Python 3 with numpy and scipy, ffmpeg, Node 20+; `npm i acorn eslint-scope esbuild` in some folder, `TOOLS` its `node_modules`):

    song/make.sh /tmp/twinkle                        # twinkle.wav, twinkle.mp3, song.json
    TOOLS=... node build.mjs /tmp/twinkle /tmp/out   # /tmp/out/twinkle.html
    TOOLS=... node build.mjs /tmp/twinkle /tmp/out --plain   # /tmp/out/plain.html: without the swaps, the same picture as the player's, pixel for pixel

Everything moves as it does in the player. With reduced motion the view holds still.

The tunes are "Ah! vous dirai-je, maman" (Twinkle, Twinkle, Little Star, 1761) and "Jingle Bells" (1857), both in the public domain. The arrangement and the sounds are this folder's own.
