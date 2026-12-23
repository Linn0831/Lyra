# The star look (`look=star`)

Lyra's own look, named after the constellation Lyra (the lyre). It is a third choice beside `default` and `cute` (see
[LOOKS.md](LOOKS.md)); choosing it changes nothing in the other two.

This page is about what is in the picture and how to set it. For how it was made, and how to make a look of your own, see
[How the star look was made](MAKING-LOOK-STAR.md).

- **The sky**: a night sky that turns slowly round a pole above the view, with a Milky Way, faint nebulae, a few thousand stars
  that twinkle with the highs, and two ranges of dark hills with a glow over them.
- **Lyra**: the constellation's six stars, from their real positions (J2000), with the lyre's body holding three strings. The
  lines light up one by one on the beat and brighten at the start of a section; the strings sway with the bands; Vega, the
  brightest star, breathes with the kick.
- **The spectrum** (`sspec`): `astrolabe` (hairlines out from the middle, the low bands at the top, inside a graduated ring that
  turns slowly, as on an astrolabe), `horizon` (pillars of light rising from the foot of the hills) or `off`.
- **Meteors** on the song's hits, each flying out from Vega's side of the sky, as the Lyrids do.
- **The middle**: your own subject picture (the subject slot), or Lyra's own logo, 星琴 (star-lyre, `brand/star-lyre/`): Vega breathes
  with the kick and the two strings bow with the lows. The logo's line lights up in gold with the constellation's, beat by beat.
- **Motion in the middle** (`smove`, with the `astrolabe` spectrum): three small stars go round on tilted orbits, as in an armillary
  sphere (once in 2, 4 and 8 bars, bright with the highs, mids and lows), passing behind the logo on the far side; an alidade (an
  astrolabe's sighting rule) sweeps half a round a bar with a fading light behind it; a thin ring goes out from the middle on each
  kick, a gold one with four small stars on a bar's first beat; six small stars on the dotted ring step on a notch each beat; a faint
  eight-point compass rose turns slowly behind the logo and swells with the song. Each move comes quick on the beat and eases before
  the next. With a dial disc, only the ring outside the picture and the pointers. `smove=0` leaves the middle as it was.
- **The record disc** (P > DISC): `behind` and `dial` draw the picture as a solid round plate in a dark rim with a gold hairline (ink on
  paper in the chart), never see-through. Behind, it sits in front of the sky and its faint stars and behind Lyra, the hills and the
  sound parts, under a dark veil (a pale one in the chart) so the astrolabe and the lyrics read; `dial` puts it in the middle of the
  astrolabe in place of the logo. `corner` is the default look's record.
- **Type**: the title and the artist at the top left in a spaced serif with a hairline and a small star; the beat as a row of
  small stars at the top right; the lyrics in a serif.
- **The default look's switches** work here too, in this look's style: the waterfall (the last 2.4 s of the spectrum as rows of
  stars going back to the hills), the waves (thin lines of light at mid-height), the meters (graduated scales at the edges with a
  star for the peak) and the vectorscope (a small star chart under the title).
- **The waterfall's bounce** (`sbounce`): on each kick the rows of stars jump up and settle, the near rows first and the far ones a
  moment later, so the jump runs back into the distance; the stars swell and brighten with it, and the snares and hats add a little
  swell. `sbounce=0` leaves the waterfall as it was.
- **The light theme** turns it into a star chart: ink on paper, with a grid round the pole (press T to switch).

Switch in the settings panel (P > look), with `?look=star` in the address, or through the MCP server (`lyra_look` with
`{"look": "star"}`, or `lyra_set`).

## Settings

| Setting | Values | What it does |
| --- | --- | --- |
| `sspec` | `astrolabe` (default), `horizon`, `off` | the spectrum |
| `sstars` | 0 to 1 (0.7) | how many stars |
| `smeteor` | 0 to 1 (0.5) | how many meteors fly on the hits (0: none) |
| `sturn` | 0 to 1 (0.4) | how fast the sky turns |
| `smove` | 0 to 1 (0.6) | how much moves in the middle of the astrolabe with the beat (0: none) |
| `sbounce` | 0 to 1 (0.6) | how much the waterfall jumps on the kicks (0: none) |
| `slyre` | `light` (default), `atlas`, `inlay`, `plain` | how the constellation in the middle is drawn (see below) |

Everything moves from the song's time, so a video export draws the same frame every time. With reduced motion turned on in the
system, it holds still. It is not in the Wallpaper Engine version.

The 3D layer (P > 3D) works in the star look too, in the night sky's or the star chart's colours, its spectrum five tilted rings
by default (`g3form=strings` gives seven strings of light falling from Vega to a gold bridge instead, offered in the star look only), with a celestial grid, planets and galaxies behind them (`g3dome`, `g3planet`, `g3galaxy`), `back` over the sky and the
Milky Way, behind the stars, Lyra and the hills, `front` over the hills. The star look does not use `bar`, `loud`, `ring` or the
default look's broken blocks, particles, corner marks and subject placing; the settings window greys them (see [LOOKS.md](LOOKS.md)).

## The middle emblem (`slyre`)

With no subject, the middle of the astrolabe holds the constellation Lyra, drawn one of four ways (P > LOOK > middle emblem):

- `atlas`: as on an old star atlas. The lyre's own figure in fine gold behind the stars (the sound box, two horns, the yoke and
  a bridge), seven strings from the yoke to the bridge, each trembling with its band; the lines broken at the stars, each star sized by its
  magnitude with fine rays, and its Greek letter beside it.
- `light` (default, chosen by Linn on 2026-12-22): the lines as light, a soft glow under a fine core; a faint nebula in the lyre's body that breathes with the lows; five strings of
  light, a spark running down one of them on each beat; the stars with diffraction spikes that twinkle with the highs; a ring round Vega on the kick.
- `inlay`: engraved, tapered strokes with a gold inlay, a light running along the beat's line; the stars as cut gems, Vega a faceted gold star;
  the body finely hatched; three gold strings.
- `plain`: Lyra's logo, 星琴, as before.

In all of them Vega breathes with the kick and the beat's line lights up with the constellation's. The logo itself (`brand/`, the site's icon,
the demo page) stays as it is.

## Fonts

The look names fonts and uses them only if they are installed: Cormorant Garamond, EB Garamond, Noto Serif / Noto Serif CJK and
Source Serif 4 (all under the SIL Open Font License), then the system's serif, Mincho or Song faces. No font files are shipped.

## Code

`src/js/75-look-star.js`. It adds `star` to the looks and wraps the look functions of `src/js/74-look.js`, so it can be read and
changed on its own. Tests: `test/look-star.test.mjs`.
