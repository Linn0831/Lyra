# Lyra 的标志

两套标志，都画的是天琴座（Lyra），天上的那把琴。全部由 `gen.mjs` 用代码画出来（不用字体文件，也不是描图）：
`node brand/gen.mjs` 重新生成这里的所有文件，`node brand/gen.mjs --check` 检查文件是不是最新的。
播放器自己也画同样的标志（`src/js/76-brand.js`），`test/brand.test.mjs` 检查两边一致。

| | 标志 | 用在 |
|---|---|---|
| `star-lyre/` | 星琴，标准版：天琴座真实的六颗星转正，琴身是平行四边形，加两根弦，织女星是顶上的四角星；字标是细而疏朗的大写字母，A 的横画是一颗小星 | 星空外观（`look=star`，没有自己的图时放在中间）和项目页 |
| `star-candy/` | 星星糖，可爱版：圆角方块里，天琴座变成一串糖果点，织女星是一颗大圆星；字标是圆润的粗线 | 可爱外观（`look=cute`，没有自己的图时放在中间的徽章里） |

默认外观两套都不画。

## 用哪个文件

- `icon-*.svg`：方形图标，自带底色（星琴：`dark` 夜空、`light` 纸色；星星糖：`day`、`night`，圆角方块本身就是底）。
- `icon-*-small.svg`：线条更粗、细节更少，用在 16 到 48 像素（网页小图标、小尺寸 App 图标）。
- `mark-on-dark.svg`、`mark-on-light.svg`（星琴）：只有图形，没有底色，放在深色或浅色页面上。
- `wordmark-on-dark.svg`、`wordmark-on-light.svg`：只有文字，没有底色。
- `lockup-*.svg`：图形和文字并排；`lockup-dark`、`lockup-light`、`lockup-day`、`lockup-night` 带底色，
  `lockup-on-dark`、`lockup-on-light` 不带。

`app/`：把播放器装成应用时的图标（PNG，`node brand/app-icons.mjs` 从星琴的 SVG 画出来，加 `--check` 检查）。`icon-*.png` 是圆角方块；`maskable-*.png` 铺满底色，留给系统自己裁形状。

颜色：星琴夜空 `#0A0F24` 底、`#E9EDF8` 线、`#8FA3D6` 弦、`#F2D7A0` 织女星；纸色 `#F4F1EA`、`#151B36`、`#5E6E9E`、`#B5853A`。
星星糖白天：方块 `#7CC8F8` 渐变到 `#B4A3FF`，糖果点 `#FF9CCB` 和 `#FFF1C9`，织女星 `#FFD36E`；夜晚：方块 `#8FDCFF` 渐变到 `#C2B4FF`。

## 许可

这两套标志和本仓库的代码一样，用 MIT 许可（见 `LICENSE`）：可以用、可以改、可以随作品发布。
Linn，2026-12-18："除了linn art,其它的都是公开使用"。Linn art（Linn 自己播放器的美术）不在本仓库里，不在这个许可范围内。

English: `README.md`.
