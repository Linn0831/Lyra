# Twinkle

播放器可爱外观的夜晚，只换了一点点素材来过圣诞。画面由播放器自己的代码画；在 16:9 的窗口里，和播放器（开着 3D 层和瀑布流）的差别只有下面几处，一样换一样，没有多加东西：

1. 小行星换成玻璃挂球：球的大小、位置、花纹、表情和动法都不变，糖果环换成顶上的小帽。
2. 泡泡换成雪：数量一样，慢慢落。
3. 彩带和星环上的小星星换成彩灯的光点，五种颜色各跟一段频谱，响起来就亮一点。
4. 做成乐器样子的云换掉一部分：谱号、竖琴、耳机、八分音符换成礼物、圣诞树、雪人，钢琴、铃铛、小号、鼓留着，云的总数不变。
5. 从云海里升起来的音符换成铃铛、拐杖糖和小礼物：白边、大小、数量、动法都不变。歌名旁边的小音符换成星星。
6. 鼓鼓的立体星星换成姜饼星星：数量和动法不变。
7. 天上的月亮戴一顶帽子（正中的月牙不戴）。月亮挂低了一点，给帽子留位置；窗口竖着时换成左边一个小一点的，不然看不到。
8. 加了一样：远处很小很淡的雪，在云的后面。

整页是一个 HTML 文件，有按钮、第一次打开的问候和自己的歌，只有英文。播放器不会载入这里的任何东西。

| 文件 | 里面是什么 |
|---|---|
| `src/swaps.mjs`、`src/swaps.js` | 换掉的素材，别的都不在这里：对播放器代码的改动（每条必须正好找到一处，找不到就停止打包），和重新画的部分 |
| `src/sky.js` | 播放器画面以外的事：窗口形状（包括竖着的手机）、一帧里的先后、歌 |
| `src/ties.js` | 播放器的代码向其它部分要的东西的替身（存在浏览器里的设置、封面、模型、导出） |
| `join.mjs` | 从 `../src/js/` 里顺着名字只取画面用得到的部分。改了播放器的可爱外观，下次打包就会带上 |
| `src/buttons.js`、`src/buttons.css` | 每个功能一行，按钮和按键都从这一行来。不认识这一页，可以整份搬到别处用 |
| `src/page.html`、`page.css`、`page.js` | 网页：声音、按钮、问候、逐帧 |
| `src/rounded.woff2` | M PLUS Rounded 1c 粗体的拉丁字母（SIL OFL，`src/OFL-M-PLUS-Rounded-1c.txt`） |
| `song/song.py` | 歌：用代码编曲和合成 |
| `tools/shot.mjs`、`gl.mjs`、`replay.py` | 不用浏览器给网页出静态画面：2D 用 `@napi-rs/canvas`，3D 层用它自己的着色器在 Mesa 的软件 OpenGL 上跑 |
| `test/page.test.mjs` | 在 jsdom 里测网页的逻辑，声音和画布用替身 |

打包（要 Python 3 加 numpy、scipy，ffmpeg，Node 20 以上；找个文件夹 `npm i acorn eslint-scope esbuild`，`TOOLS` 指向它的 `node_modules`）：

    song/make.sh /tmp/twinkle                        # twinkle.wav、twinkle.mp3、song.json
    TOOLS=... node build.mjs /tmp/twinkle /tmp/out   # /tmp/out/twinkle.html
    TOOLS=... node build.mjs /tmp/twinkle /tmp/out --plain   # /tmp/out/plain.html：不带圣诞素材，和播放器的画面逐像素相同

动法都和播放器一样。系统设了减少动态时画面不动。

两首曲子是《小星星》（Ah! vous dirai-je, maman，1761 年）和《Jingle Bells》（1857 年），都已进入公有领域。编曲和声音是这个文件夹自己做的。
