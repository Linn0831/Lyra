# Twinkle

A Christmas page made from the night of the player's `cute` look: a snowy sea of clouds, a big tree of lights with the crescent moon on top, and a song that lights it bulb by bulb. One self-contained HTML file, drawn by code on a 2D canvas, with no pictures, samples or libraries. It is a page of its own; the player does not load any of it.

| File | What it holds |
|---|---|
| `src/scene.js` | The picture: clouds, tree, moon and its ring, baubles, houses, sleigh, snow, the lettering, the greeting card. A pure drawing of a state |
| `src/show.js` | The show: from the song's time to that state (camera, which bulbs are on, what the drums do), and `listen()`, which makes the same map from a visitor's own song |
| `src/buttons.js`, `src/buttons.css` | Every action in one table: its button and its keys from the same line. Knows nothing of this page, so it can be taken elsewhere |
| `src/page.html`, `page.css`, `page.js` | The page: sound, buttons, the greeting on the first visit, the frames; English, 简体中文, 繁體中文 |
| `song/song.py` | The song, written and synthesized by code |
| `tools/shot.mjs` | Stills of the picture without a browser (`@napi-rs/canvas`) |
| `test/page.test.mjs` | The page's logic in jsdom, with stand-ins for the sound and the canvas |

Build it (Python 3 with numpy and scipy, ffmpeg, Node 20+):

    song/make.sh /tmp/twinkle            # twinkle.wav, twinkle.mp3, song.json
    node build.mjs /tmp/twinkle /tmp/out # /tmp/out/twinkle.html

What moves with the music: the kick and the clap only pass the brightness from one colour of bulb to the next, each note of the quiet tune lights the next bulbs from the tip down, and the ring round the moon is the spectrum. The camera, the tree, the clouds and the snow only glide. With reduced motion the view holds still and only the lights change.

The tunes are "Ah! vous dirai-je, maman" (Twinkle, Twinkle, Little Star, 1761) and "Jingle Bells" (1857), both in the public domain. The arrangement and the sounds are this folder's own.
