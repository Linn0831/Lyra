# Lyra's logos

Two logos, both drawn from the constellation Lyra (天琴座), the lyre in the sky. They are drawn from code by `gen.mjs` (no font
files, no traced pictures): `node brand/gen.mjs` writes every file here, `node brand/gen.mjs --check` checks they are current.
The player draws the same marks itself (`src/js/76-brand.js`); `test/brand.test.mjs` checks that the two agree.

| | Logo | Used by |
|---|---|---|
| `star-lyre/` | 星琴 star-lyre, the standard logo: the six real stars of Lyra turned upright, the body a lyre with two strings, Vega a four-point star on top; the wordmark in thin, widely spaced capitals with a small star for the A's bar | the star look (`look=star`, in the middle when there is no picture of your own) and the project page |
| `star-candy/` | 星星糖 star-candy, the cute logo: the constellation as candy dots on a soft round tile, Vega a big round star; a soft rounded wordmark | the cute look (`look=cute`, in the badge when there is no picture of your own) |

The default look draws neither.

## Which file

- `icon-*.svg`: a square icon with its own background (星琴: `dark` night sky, `light` paper; 星星糖: `day`, `night`, the tile is the background).
- `icon-*-small.svg`: the same with thicker lines and fewer details, for 16 to 48 px (a favicon, a small app icon).
- `mark-on-dark.svg`, `mark-on-light.svg` (星琴): the mark alone, no background, to set on a dark or a light page.
- `wordmark-on-dark.svg`, `wordmark-on-light.svg`: the name alone, no background.
- `lockup-*.svg`: the mark and the name side by side; `lockup-dark`, `lockup-light`, `lockup-day`, `lockup-night` with a background,
  `lockup-on-dark`, `lockup-on-light` without.

`app/`: the icons of the player installed as an app (PNG, drawn from the star-lyre SVG by `node brand/app-icons.mjs`; `--check` checks them). `icon-*.png` is a tile with round corners; `maskable-*.png` fills the square and leaves the shape to the system.

Colours: 星琴 night `#0A0F24` ground, `#E9EDF8` lines, `#8FA3D6` strings, `#F2D7A0` Vega; paper `#F4F1EA`, `#151B36`, `#5E6E9E`,
`#B5853A`. 星星糖 day: tile `#7CC8F8` to `#B4A3FF`, dots `#FF9CCB` and `#FFF1C9`, Vega `#FFD36E`; night: tile `#8FDCFF` to `#C2B4FF`.

## Licence

The logos are under the same MIT licence as the code of this repository (see `LICENSE`): use them, change them, ship them.
Linn, 2026-12-18: "除了linn art,其它的都是公开使用" (everything except Linn art is for public use). Linn art, the artwork of
Linn's own player, is not in this repository and is not covered by this licence.

中文：`README.zh-CN.md`.
