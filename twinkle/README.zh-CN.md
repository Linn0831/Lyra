# Twinkle

从播放器可爱外观的夜晚做出来的一页圣诞。界面照播放器摆：月牙圆盘在正中，外面一圈频谱，歌名、节拍、响度、左右音量柱、两条波形、立体声示波、瀑布流都在原来的位置。圣诞是加在上面的：播放器 3D 层里那种柔和的丝带横过天空，上面落着彩灯的光点，小行星换成挂着的玻璃球，还有松枝、云里几棵淡淡的松树和雪。中间照播放器保持清爽，没有东西盖过频谱。整页是一个 HTML 文件，画面全用代码画在 2D 画布上，没有图片和采样，不向外面请求任何东西。它是单独的一页，播放器不会载入这里的任何东西。

| 文件 | 里面是什么 |
|---|---|
| `src/sky.js` | 画面，写在播放器自己的代码之上：这里声明过的名字会顶替播放器里同名的那个 |
| `src/ties.js` | 那些代码向播放器其它部分要的东西的替身（存在浏览器里的设置、3D 层、导出） |
| `join.mjs` | 从 `../src/js/` 里顺着名字只取画面用得到的部分，合成一段独立的脚本。改了播放器的可爱外观，下次打包就会带上 |
| `src/kit.js` | 画一次就存起来的小件：玻璃球、雪橇、雪花、灯串字、贺卡 |
| `src/show.js` | 从歌的时间算出灯的状态（哪些亮、鼓点做什么、天多暗）；`listen()` 给访客自己的歌算出同样的安排 |
| `src/buttons.js`、`src/buttons.css` | 每个功能一行，按钮和按键都从这一行来。不认识这一页，可以整份搬到别处用 |
| `src/page.html`、`page.css`、`page.js` | 网页：声音、按钮、第一次打开的贺卡、逐帧。只有英文 |
| `src/rounded.woff2` | M PLUS Rounded 1c 粗体的拉丁字母（SIL OFL，`src/OFL-M-PLUS-Rounded-1c.txt`） |
| `song/song.py` | 歌：用代码编曲和合成 |
| `tools/shot.mjs` | 不用浏览器，给打包好的网页出静态画面（`@napi-rs/canvas`） |
| `test/page.test.mjs` | 在 jsdom 里测网页的逻辑，声音和画布用替身 |

打包（要 Python 3 加 numpy、scipy，ffmpeg，Node 20 以上；找个文件夹 `npm i acorn eslint-scope esbuild`，`TOOLS` 指向它的 `node_modules`）：

    song/make.sh /tmp/twinkle                        # twinkle.wav、twinkle.mp3、song.json
    TOOLS=... node build.mjs /tmp/twinkle /tmp/out   # /tmp/out/twinkle.html

跟着音乐动的：频谱、音量、波形、雪山，和播放器一样；底鼓和拍手只让亮度在几种颜色的灯之间传，安静段每个音点亮丝带上接下去的几盏。丝带、玻璃球和雪只慢慢滑，不跳。系统设了减少动态时画面不动。

两首曲子是《小星星》（Ah! vous dirai-je, maman，1761 年）和《Jingle Bells》（1857 年），都已进入公有领域。编曲和声音是这个文件夹自己做的。
