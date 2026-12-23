# Looks

A look restyles the whole view of the player. There are two:

- `default`: the player as it has always been (the studio around the stereo spectrum). Choosing it changes nothing.
- `cute`: a soft, pastel look for gentle songs. A sky fills the view (a day sky with the light theme, a night sky with the dark
  one; press T to switch), with drifting clouds, rising bubbles and twinkling stars. The spectrum becomes candy-coloured capsules
  round a badge that moves with the music (a crescent moon, or Lyra's cute logo 星星糖), or a row of rounded bars. A title card sits at the top left, one dot per beat at the top right, and the
  lyrics use a rounded face.

Switch in the settings window (P, the top line), with `?look=cute` in the address, or through the MCP server (`lyra_look`,
or `lyra_set` with `{"look": "cute"}`). The choice is kept in this browser like any other setting.

## The key visual

The cute look has a place for one illustration of your own: the key visual. Choose it in P > sky > choose a key visual
(PNG, JPEG or WebP), give it to the MCP server (`lyra_look` with `file`), or put `?kv=` and its address in the page's address (a picture from another site stops video and frame exports: the browser keeps such a canvas from being read).
It is kept in this browser until you remove it.

- It moves gently with the music: it breathes slowly over each section, pushes in a little at a section start (a drop the most),
  bounces slightly on the kick and sways. `kvmove` sets how far (0: it holds still).
- `kvfit` `full`: the picture covers the view, with a light wash at the foot so the lyrics stay readable. `card`: the picture
  sits in a rounded white card in the drawn sky.
- With no picture of your own, the look draws its own sky (a soft sun, a faint rainbow and a sea of clouds by day; a moon,
  stars and lavender clouds by night). It holds no figure or character.

Only use pictures you may use. Nothing is uploaded: the picture stays in the browser.

## Settings

| Setting | Values | Default | What it does |
| --- | --- | --- | --- |
| `look` | `default`, `cute` | `default` | the whole look |
| `kvfit` | `full`, `card` | `full` | the key visual covers the view, or sits in a card |
| `cspec` | `auto`, `ring`, `bars`, `both`, `off` | `auto` | the spectrum; `auto`: the ring with no picture of your own, the bars with one (so they keep clear of a face in the middle); `both`: the ring and the bars together |
| `cbadge` | `moon`, `candy` | `moon` | what the badge in the middle of the ring holds: a crescent moon, or Lyra's cute logo 星星糖 |
| `csparkle` | 0 to 1 | 0.6 | how many stars twinkle, and burst on the song's hits |
| `cbubble` | 0 to 1 | 0.6 | how many bubbles rise (0: none) |
| `cinst` | 0 or 1 | 1 | clouds shaped as instruments (a quaver, a clef, a drum, a lyre, a keyboard, a trumpet, a bell, headphones), drifting across with the other clouds, far ones small and faint, near ones big and half sunk in the sea of clouds; they move with the music only a little |
| `cnotes` | 0 or 1 | 1 | candy notes rising out of the sea of clouds on some of the snare and hat hits, bigger for a bigger hit (none with reduced motion) |
| `kvmove` | 0 to 1 | 0.5 | how far the key visual moves with the beat and the sections |

The record disc still works in the cute look (`disc` corner or behind; `dial` puts it in the middle in place of the badge).
Behind and dial, the picture is a solid round print in a white rim, never see-through: the sky and the far clouds stay behind
it, the near clouds and the hills of the waterfall in front of it. `behind` puts a pale veil over it so the spectrum and the
lyrics read.
With no subject, the badge holds a crescent moon (`cbadge` `moon`) or Lyra's cute logo 星星糖 (`cbadge` `candy`, `brand/star-candy/`).
Whatever it holds moves with the music: it rocks from side to side beat by beat and hops on the kick, the badge swells a little with a soft
glow behind it, its dotted ring turns a notch on each beat, and three small stars circle it, growing with the low, middle and high parts of
the spectrum and flashing white on the snares and hats. With reduced motion it holds still.
The subject (P > badge, or a page's own logo) shows inside the badge in the cute look, in place of the logo, in the
theme's ink or its own colours (`subjtint`); `subjsize` and `subjy` are for the default look.
The audio parts follow the same switches as in the default look (P > spectrum and readouts), drawn in the look's own way:

| Switch | In the cute look |
| --- | --- |
| `meters` (on) | two candy tubes at the edges: the channel's level fills from the foot, a star holds its peak, the cap turns pink once it clipped |
| `waves` (on) | the two channels' waveforms as a soft ribbon flowing in towards the ring |
| `loud` (on) | a pill under the beat dots: short-term and integrated LUFS (pink once the true peak goes over 0 dBTP) |
| `bar` (on) | the beat dots and the BPM, top right |
| `waterfall` (off) | the spectrum of the last 2.4 s as rounded pastel hills on the cloud sea, the live one at the front |
| `ring` (off) | a little star over each band of the spectrum at its peak of the last 0.4 s (ring or bars) |
| `scope` (off) | the vectorscope as a bubble under the title card |

The corner marks and the particles have no part in the cute look (its stars and bubbles have their own settings).

The 3D layer (P > 3D, `g3=on`) works in the cute and star looks as in the default look: its stars, spectrum and model, `g3pos`
`back` (over the sky, behind the clouds or the hills) or `front` (over them, under the audio parts), and the camera. Its colours
follow the look: the cute look's candy and sky colours by day and by night, the star look's night sky or star chart. A data
export (`meta.layer3d`) carries those colours, so After Effects and Blender build the stars and the spectrum in them. Since
2026-12-19 the spectrum is no longer a ring of pillars (P > 3D > spectrum as, `g3form`). Since 2026-12-20 every look's own is
five tilted rings with little stars running round them, in the look's colours; the star look can have seven strings of light
falling from Vega to a gold bridge instead (`g3form=strings`), which ring with their bands. The pillars are no longer offered (a
project or preset that asks for them gets the rings). It is still off by default.

Since 2026-12-20 the 3D layer has three more things in its background in each look, each with its own switch (P > 3D > in the
background; all on unless switched off), drawn behind the spectrum and placed round the middle:

| look | things | settings |
| --- | --- | --- |
| star | a celestial grid all round (the pole up and to the left, the ecliptic in gold, turning slowly); planets near and far, banded gas giants, cratered rocks, icy ones with polar caps and plain ones, some ringed, one in five with a moon; spiral galaxies near and far | `g3dome`, `g3planet`, `g3galaxy` |
| default | a grid floor round the upright under the rings; a horizon ring and, on each kick, a ring of light running out over the floor, both right behind the rings from wherever the camera looks; wireframe solids turning at depth; streaks of light flying towards the camera | `g3floor`, `g3solids`, `g3streaks` |
| cute | candy stars tumbling, hopping on the kick; candy planets, pastel jelly with a little face (wavy stripes, big dots, swirls and a cream belt; some with a fat candy ring), all above the sea of clouds and bobbing on the beat; ribbon loops near and far round the middle, across and aslant | `g3candy`, `g3cplanet`, `g3ribbon` |

Since 2026-12-21 these stand all round the middle, not only on the far side from the first camera place, so the camera finds them
from any side as it turns; the planets are lit from one place in the world, so from the far side they show as crescents.

The default look's 0 dB dashes and label beside the waveforms are off since 2026-12-20; `dbline=1` (P > spectrum and readouts > 0 dB lines)
brings them back. So are its corner marks (the code strips at the top, the print marks at the foot), since 2026-12-21:
`marks=1` (P > spectrum and readouts > corner marks) brings them back.

Each look has a settings file of its own (see [SETTINGS.md](SETTINGS.md)), and the settings window lists only what the look on screen uses. The cute look does
not use `shatter`, `travel`, `frame`, `width`, `idle`, `particles`, `marks`, `subjsize`, `subjy` or `subjpulse` (the default
look's broken blocks, particles, corner marks and subject placing); the star look does not use those, nor `bar`, `loud` or
`ring`. They are kept with the looks that use them. Which settings a look has: `LCAT` in `src/js/85-look-config.js`.

Everything moves from the song's own time, so a video or frame export draws exactly what the player shows. With reduced motion
set in the system, the cute look holds still. The Wallpaper Engine build always uses the default look.

## Fonts

The rounded face is taken from the fonts on the computer, the first one found: M PLUS Rounded 1c, Zen Maru Gothic,
Varela Round, Nunito, Arial Rounded MT Bold, Hiragino Maru Gothic (macOS), HG丸ｺﾞｼｯｸM-PRO (Windows with Microsoft Office),
YouYuan (Chinese Windows). M PLUS Rounded 1c and Zen Maru Gothic are free (SIL Open Font License) and cover Japanese; install
one of them for the intended look. Without any of them the usual sans-serif face is used.

## For developers

The look is one part, `src/js/74-look.js`. The rest of the player calls it from a few places only: `render()` (the look sets
the theme and draws the background in place of the studio), `logo()`, `bursts()`, `typeLayer()`, `scopeView()` and `subject()` (each hands over to the
look when it is on), `lyrFont()` (the face), the settings list in `03-settings.js` and the panel (`lookPanel()`, `lookSync()`).
A new look adds its palettes and its drawing there and its name to `LOOKS`.

## What has been tested

- `test/look.test.mjs`: the default look draws exactly the same frames as before; the cute look draws the same frame twice from
  the song's time, follows the theme and gives the colours back when switched off; its settings are checked and described.
- `mcp/test/look.test.mjs`: `lyra_look` switches the look and checks its input; `lyra_describe` and `lyra_set` know the settings.
- In headless Chrome 160 with the made-up test song from `tools/synth.mjs`: day and night, ring and bars, a key visual (a
  made-up abstract picture) full and in a card, and back to the default look.
- Not yet tested: a real song, Windows and macOS fonts, a long video export in the cute look.
