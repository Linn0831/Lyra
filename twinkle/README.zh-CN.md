# Twinkle

从播放器可爱外观的夜晚做出来的一页圣诞：雪夜的云海上有一棵大灯树，树顶是月牙，歌一个音一个音把灯点亮。整页是一个 HTML 文件，画面全用代码画在 2D 画布上，没有图片、采样和外部库。它是单独的一页，播放器不会载入这里的任何东西。

| 文件 | 里面是什么 |
|---|---|
| `src/scene.js` | 画面：云、树、月亮和它的频谱环、玻璃球、小屋、雪橇、雪、灯串字、贺卡。给一个状态就画一帧 |
| `src/show.js` | 演出：从歌的时间算出那个状态（镜头、哪些灯亮、鼓点做什么）；`listen()` 给访客自己的歌算出同样的安排 |
| `src/buttons.js`、`src/buttons.css` | 每个功能一行，按钮和按键都从这一行来。不认识这一页，可以整份搬到别处用 |
| `src/page.html`、`page.css`、`page.js` | 网页：声音、按钮、第一次打开的贺卡、逐帧；简体、繁体、英文 |
| `song/song.py` | 歌：用代码编曲和合成 |
| `tools/shot.mjs` | 不用浏览器出静态画面（`@napi-rs/canvas`） |
| `test/page.test.mjs` | 在 jsdom 里测网页的逻辑，声音和画布用替身 |

打包（要 Python 3 加 numpy、scipy，ffmpeg，Node 20 以上）：

    song/make.sh /tmp/twinkle            # twinkle.wav、twinkle.mp3、song.json
    node build.mjs /tmp/twinkle /tmp/out # /tmp/out/twinkle.html

跟着音乐动的只有灯：底鼓和拍手让亮度在几种颜色的灯之间传；安静段每个音从树尖往下点亮几盏；月亮外面那圈是频谱。镜头、树、云和雪只慢慢滑，不跳。系统设了减少动态时，画面不动，只有灯在变。

两首曲子是《小星星》（Ah! vous dirai-je, maman，1761 年）和《Jingle Bells》（1857 年），都已进入公有领域。编曲和声音是这个文件夹自己做的。
