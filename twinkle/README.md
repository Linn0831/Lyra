# Twinkle

A Christmas page made from the night of the player's `cute` look. The layout is the player's: the crescent moon in the middle with the spectrum round it, the song's name, the tempo and its beats, the loudness, a level tube at each side, the two waveforms, the vectorscope, the waterfall. On it lies Christmas: the soft ribbons of the player's 3D layer with Christmas lights lying on them, glass baubles in the place of the planets, a garland, a few pale firs in the clouds, snow. The middle is kept as clean as the player's: nothing passes over the spectrum. One self-contained HTML file, drawn by code on a 2D canvas, no pictures, samples or requests. It is a page of its own; the player does not load any of it.

| File | What it holds |
|---|---|
| `src/sky.js` | The picture, written over the player's own parts: a name declared here takes the place of the player's |
| `src/ties.js` | Stand-ins for what those parts ask of the rest of the player (settings kept in the browser, 3D layer, exports) |
| `join.mjs` | Takes from `../src/js/` only what the picture calls for, followed from name to name, and makes one closed piece of script of it. Change the player's cute look and the next build has it |
| `src/kit.js` | Pieces drawn once: baubles, sleigh, snow crystals, the words written in lights, the greeting card |
| `src/show.js` | From the song's time to how the lights stand (which are on, what the drums do, how dark it is), and `listen()`, which makes the same map from a visitor's own song |
| `src/buttons.js`, `src/buttons.css` | Every action in one table: its button and its keys from the same line. Knows nothing of this page, so it can be taken elsewhere |
| `src/page.html`, `page.css`, `page.js` | The page: sound, buttons, the greeting on the first visit, the frames. English only |
| `src/rounded.woff2` | M PLUS Rounded 1c Bold, Latin (SIL OFL, `src/OFL-M-PLUS-Rounded-1c.txt`) |
| `song/song.py` | The song, written and synthesized by code |
| `tools/shot.mjs` | Stills of the built page's picture without a browser (`@napi-rs/canvas`) |
| `test/page.test.mjs` | The page's logic in jsdom, with stand-ins for the sound and the canvas |

Build it (Python 3 with numpy and scipy, ffmpeg, Node 20+; `npm i acorn eslint-scope esbuild` in some folder, `TOOLS` its `node_modules`):

    song/make.sh /tmp/twinkle                        # twinkle.wav, twinkle.mp3, song.json
    TOOLS=... node build.mjs /tmp/twinkle /tmp/out   # /tmp/out/twinkle.html

What moves with the music: the spectrum, the levels, the waves, the hills, as in the player; the kick and the clap only pass the brightness from one colour of light to the next, and each note of the quiet tune lights the next one on the ribbons. The ribbons, the baubles and the snow only glide. With reduced motion the view holds still.

The tunes are "Ah! vous dirai-je, maman" (Twinkle, Twinkle, Little Star, 1761) and "Jingle Bells" (1857), both in the public domain. The arrangement and the sounds are this folder's own.
