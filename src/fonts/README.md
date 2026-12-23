# The settings window's faces

The settings window (key P) wears the look on screen, its lettering too: round in the cute look, a serif in the star look. The standard look uses
the system's own sans. Few computers have such faces for Chinese, so the page brings its own, cut down to the characters the window shows
(about 390 KB, inside `lyra.html`, so it stays one file and nothing is fetched). Only the window uses them; the picture and the lyrics do not, and the
wallpaper is built without them. Your own words (a preset's name, a file's name) fall back to the system's face where a character is missing.

设置窗口（P 键）跟着外观换字体：可爱外观用圆体，星空外观用宋体，标准外观用系统自带的黑体。一般电脑没有这样的中文圆体，所以把字体裁到只剩窗口用到的字，放进页面里
（约 390 KB）。只有设置窗口用它们。窗口里加了新字，跑一次下面的脚本再 `node tools/build.mjs`；`test/look-config.test.mjs` 会查有没有漏字。

| in the page | made from | copyright | licence |
| --- | --- | --- | --- |
| Lyra Round | [Huninn](https://github.com/justfont/Huninn) (粉圓) | 2025 The Huninn Project Authors | SIL OFL 1.1, `OFL-Huninn.txt` |
| Lyra Round SC | [Chiron GoRound TC](https://github.com/chiron-fonts/chiron-go-round-tc) (昭源環方), weight 450 | 2025 The Chiron GoRound TC Project Authors | SIL OFL 1.1, `OFL-Chiron-GoRound-TC.txt` |
| Lyra Serif | [Noto Serif TC](https://fonts.google.com/noto/specimen/Noto+Serif+TC), weight 500 | 2012 Google Inc. | SIL OFL 1.1, `OFL-Noto-Serif-TC.txt` |
| Lyra Serif SC | [Noto Serif SC](https://fonts.google.com/noto/specimen/Noto+Serif+SC), weight 500 | 2012 Google Inc. | SIL OFL 1.1, `OFL-Noto-Serif-SC.txt` |
| Lyra Garamond | [Cormorant Garamond](https://github.com/CatharsisFonts/Cormorant), weight 600, Latin only | 2015 The Cormorant Project Authors | SIL OFL 1.1, `OFL-Cormorant-Garamond.txt` |

These five files are changed versions (fewer characters, one weight) and stay under the SIL Open Font License, not the repository's own licence.

To cut them again: put the source files in a folder as `tools/window-fonts.py` says, then `python3 tools/window-fonts.py FOLDER` and `node tools/build.mjs`.
