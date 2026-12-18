// ---------- the bridge (round 9): the view and what the song does, for After Effects, Blender or any other tool. The page stays as it
// is; what leaves it is plain files: numbered PNG frames (transparent background if wanted, the logo alone or everything but the
// logo), lyra-data.json (the same amounts the layers move by, per frame, plus the beat grid and the onsets) and the range's sound as a
// .wav. bridge/ in the repository holds the format (DATA-FORMAT.md), a script for each program and the instructions.
// window.lyraBridge is the same for scripts: lyraBridge.data({ fps, from, to, bands }) returns the data object ----------
const BRV = 1; // the data format's version (bridge/DATA-FORMAT.md)
const BRI18N = { // the bridge's own interface text (16 languages, merged into the table above; kept here with its code)
  en: { br_words: 'words', o_br_win: 'in the frames', o_br_wapart: 'apart (text in AE, Blender)', br_layers: 'layers', o_br_all: 'everything', o_br_logo: 'logo only', o_br_around: 'all but the logo', br_bg: 'background', o_br_clear: 'transparent', br_bands: 'spectrum', o_br_bands: '{n} bands',
    br_go: 'PNG SEQUENCE + DATA', br_data: 'DATA ONLY (.json)', br_zip: 'this browser cannot write into a folder: the frames are collected into one .zip',
    br_big: 'about {mb} MB would not fit in memory: use Chrome or Edge, or a shorter range or a smaller size', br_done: '{n} frames + data · {time}', br_saved: 'saved {name}',
    br_note: 'for After Effects, Blender and other tools: numbered PNG frames, lyra-data.json (what the song does on every frame) and lyra-audio.wav go into a folder you choose · the size, frame rate and range above apply · scripts and instructions: the bridge folder of the repository' },
  de: { br_words: 'Text', o_br_win: 'in den Bildern', o_br_wapart: 'getrennt (Text in AE, Blender)', br_layers: 'Ebenen', o_br_all: 'alles', o_br_logo: 'nur das Logo', o_br_around: 'alles außer dem Logo', br_bg: 'Hintergrund', o_br_clear: 'transparent', br_bands: 'Spektrum', o_br_bands: '{n} Bänder',
    br_go: 'PNG-SEQUENZ + DATEN', br_data: 'NUR DATEN (.json)', br_zip: 'dieser Browser kann nicht in einen Ordner schreiben: die Bilder werden in einer .zip gesammelt',
    br_big: 'etwa {mb} MB passen nicht in den Speicher: Chrome oder Edge verwenden, oder einen kürzeren Bereich oder eine kleinere Größe', br_done: '{n} Bilder + Daten · {time}', br_saved: '{name} gespeichert',
    br_note: 'für After Effects, Blender und andere Programme: nummerierte PNG-Bilder, lyra-data.json (was der Song in jedem Bild tut) und lyra-audio.wav kommen in einen Ordner deiner Wahl · Größe, Bildrate und Bereich von oben gelten · Skripte und Anleitung: Ordner bridge im Repository' },
  es: { br_words: 'texto', o_br_win: 'en los fotogramas', o_br_wapart: 'aparte (texto en AE, Blender)', br_layers: 'capas', o_br_all: 'todo', o_br_logo: 'solo el logo', o_br_around: 'todo menos el logo', br_bg: 'fondo', o_br_clear: 'transparente', br_bands: 'espectro', o_br_bands: '{n} bandas',
    br_go: 'SECUENCIA PNG + DATOS', br_data: 'SOLO DATOS (.json)', br_zip: 'este navegador no puede escribir en una carpeta: los fotogramas se reúnen en un .zip',
    br_big: 'unos {mb} MB no caben en memoria: usa Chrome o Edge, o un intervalo más corto o un tamaño menor', br_done: '{n} fotogramas + datos · {time}', br_saved: '{name} guardado',
    br_note: 'para After Effects, Blender y otras herramientas: fotogramas PNG numerados, lyra-data.json (lo que hace la canción en cada fotograma) y lyra-audio.wav van a una carpeta que elijas · se usan el tamaño, la velocidad y el intervalo de arriba · scripts e instrucciones: carpeta bridge del repositorio' },
  fr: { br_words: 'texte', o_br_win: 'dans les images', o_br_wapart: 'à part (texte dans AE, Blender)', br_layers: 'calques', o_br_all: 'tout', o_br_logo: 'logo seul', o_br_around: 'tout sauf le logo', br_bg: 'arrière-plan', o_br_clear: 'transparent', br_bands: 'spectre', o_br_bands: '{n} bandes',
    br_go: 'SÉQUENCE PNG + DONNÉES', br_data: 'DONNÉES SEULES (.json)', br_zip: 'ce navigateur ne peut pas écrire dans un dossier : les images sont réunies dans un .zip',
    br_big: 'environ {mb} Mo ne tiendraient pas en mémoire : utilisez Chrome ou Edge, ou une plage plus courte ou une taille plus petite', br_done: '{n} images + données · {time}', br_saved: '{name} enregistré',
    br_note: 'pour After Effects, Blender et d’autres outils : images PNG numérotées, lyra-data.json (ce que fait le morceau à chaque image) et lyra-audio.wav vont dans un dossier de votre choix · la taille, la cadence et la plage ci-dessus s’appliquent · scripts et mode d’emploi : dossier bridge du dépôt' },
  id: { br_words: 'teks', o_br_win: 'di dalam bingkai', o_br_wapart: 'terpisah (teks di AE, Blender)', br_layers: 'lapisan', o_br_all: 'semuanya', o_br_logo: 'hanya logo', o_br_around: 'semua kecuali logo', br_bg: 'latar', o_br_clear: 'transparan', br_bands: 'spektrum', o_br_bands: '{n} pita',
    br_go: 'URUTAN PNG + DATA', br_data: 'HANYA DATA (.json)', br_zip: 'peramban ini tidak bisa menulis ke folder: bingkai dikumpulkan dalam satu .zip',
    br_big: 'sekitar {mb} MB tidak muat di memori: gunakan Chrome atau Edge, atau rentang lebih pendek atau ukuran lebih kecil', br_done: '{n} bingkai + data · {time}', br_saved: '{name} disimpan',
    br_note: 'untuk After Effects, Blender, dan alat lain: bingkai PNG bernomor, lyra-data.json (apa yang dilakukan lagu di setiap bingkai) dan lyra-audio.wav masuk ke folder pilihan Anda · ukuran, laju bingkai, dan rentang di atas berlaku · skrip dan petunjuk: folder bridge di repositori' },
  it: { br_words: 'testo', o_br_win: 'nei fotogrammi', o_br_wapart: 'a parte (testo in AE, Blender)', br_layers: 'livelli', o_br_all: 'tutto', o_br_logo: 'solo il logo', o_br_around: 'tutto tranne il logo', br_bg: 'sfondo', o_br_clear: 'trasparente', br_bands: 'spettro', o_br_bands: '{n} bande',
    br_go: 'SEQUENZA PNG + DATI', br_data: 'SOLO DATI (.json)', br_zip: 'questo browser non può scrivere in una cartella: i fotogrammi vengono raccolti in un .zip',
    br_big: 'circa {mb} MB non entrano in memoria: usa Chrome o Edge, oppure un intervallo più breve o una dimensione minore', br_done: '{n} fotogrammi + dati · {time}', br_saved: '{name} salvato',
    br_note: 'per After Effects, Blender e altri strumenti: fotogrammi PNG numerati, lyra-data.json (cosa fa il brano in ogni fotogramma) e lyra-audio.wav vanno in una cartella a tua scelta · valgono dimensione, frequenza e intervallo qui sopra · script e istruzioni: cartella bridge del repository' },
  ja: { br_words: '文字', o_br_win: 'フレームに描く', o_br_wapart: '別に（AE・Blender の文字）', br_layers: 'レイヤー', o_br_all: 'すべて', o_br_logo: 'ロゴのみ', o_br_around: 'ロゴ以外', br_bg: '背景', o_br_clear: '透明', br_bands: 'スペクトル', o_br_bands: '{n} バンド',
    br_go: 'PNG 連番 + データ', br_data: 'データのみ (.json)', br_zip: 'このブラウザーはフォルダーに書き込めません：フレームは 1 つの .zip にまとめます',
    br_big: '約 {mb} MB はメモリに収まりません：Chrome か Edge を使うか、範囲を短く、またはサイズを小さくしてください', br_done: '{n} フレーム + データ · {time}', br_saved: '{name} を保存しました',
    br_note: 'After Effects、Blender などのツール用：連番 PNG、lyra-data.json（各フレームで曲が何をしているか）、lyra-audio.wav を選んだフォルダーに書き出します · 上のサイズ、フレームレート、範囲を使います · スクリプトと手順：リポジトリの bridge フォルダー' },
  ko: { br_words: '글자', o_br_win: '프레임에 그림', o_br_wapart: '따로 (AE, Blender 텍스트)', br_layers: '레이어', o_br_all: '전체', o_br_logo: '로고만', o_br_around: '로고 제외 전체', br_bg: '배경', o_br_clear: '투명', br_bands: '스펙트럼', o_br_bands: '{n}개 대역',
    br_go: 'PNG 시퀀스 + 데이터', br_data: '데이터만 (.json)', br_zip: '이 브라우저는 폴더에 쓸 수 없습니다: 프레임을 .zip 하나로 모읍니다',
    br_big: '약 {mb} MB는 메모리에 들어가지 않습니다: Chrome이나 Edge를 쓰거나, 범위를 줄이거나 크기를 작게 하세요', br_done: '프레임 {n}개 + 데이터 · {time}', br_saved: '{name} 저장됨',
    br_note: 'After Effects, Blender 등 다른 도구용: 번호가 붙은 PNG 프레임, lyra-data.json(프레임마다 곡이 하는 일), lyra-audio.wav를 선택한 폴더에 씁니다 · 위의 크기, 프레임 속도, 범위를 사용합니다 · 스크립트와 사용법: 저장소의 bridge 폴더' },
  pl: { br_words: 'tekst', o_br_win: 'w klatkach', o_br_wapart: 'osobno (tekst w AE, Blender)', br_layers: 'warstwy', o_br_all: 'wszystko', o_br_logo: 'samo logo', o_br_around: 'wszystko oprócz logo', br_bg: 'tło', o_br_clear: 'przezroczyste', br_bands: 'widmo', o_br_bands: 'pasma: {n}',
    br_go: 'SEKWENCJA PNG + DANE', br_data: 'TYLKO DANE (.json)', br_zip: 'ta przeglądarka nie może zapisywać do folderu: klatki trafią do jednego pliku .zip',
    br_big: 'około {mb} MB nie zmieści się w pamięci: użyj Chrome lub Edge albo krótszego zakresu lub mniejszego rozmiaru', br_done: 'klatki: {n} + dane · {time}', br_saved: 'zapisano {name}',
    br_note: 'dla After Effects, Blendera i innych narzędzi: numerowane klatki PNG, lyra-data.json (co utwór robi w każdej klatce) i lyra-audio.wav trafiają do wybranego folderu · obowiązują rozmiar, liczba klatek i zakres powyżej · skrypty i instrukcja: folder bridge w repozytorium' },
  pt: { br_words: 'texto', o_br_win: 'nos quadros', o_br_wapart: 'à parte (texto no AE, Blender)', br_layers: 'camadas', o_br_all: 'tudo', o_br_logo: 'só o logo', o_br_around: 'tudo menos o logo', br_bg: 'fundo', o_br_clear: 'transparente', br_bands: 'espectro', o_br_bands: '{n} bandas',
    br_go: 'SEQUÊNCIA PNG + DADOS', br_data: 'SÓ DADOS (.json)', br_zip: 'este navegador não consegue gravar em uma pasta: os quadros são reunidos em um .zip',
    br_big: 'cerca de {mb} MB não cabem na memória: use o Chrome ou o Edge, ou um intervalo mais curto ou um tamanho menor', br_done: '{n} quadros + dados · {time}', br_saved: '{name} salvo',
    br_note: 'para After Effects, Blender e outras ferramentas: quadros PNG numerados, lyra-data.json (o que a música faz em cada quadro) e lyra-audio.wav vão para uma pasta à sua escolha · valem o tamanho, a taxa de quadros e o intervalo acima · scripts e instruções: pasta bridge do repositório' },
  ru: { br_words: 'текст', o_br_win: 'в кадрах', o_br_wapart: 'отдельно (текст в AE, Blender)', br_layers: 'слои', o_br_all: 'всё', o_br_logo: 'только логотип', o_br_around: 'всё, кроме логотипа', br_bg: 'фон', o_br_clear: 'прозрачный', br_bands: 'спектр', o_br_bands: 'полос: {n}',
    br_go: 'PNG-СЕКВЕНЦИЯ + ДАННЫЕ', br_data: 'ТОЛЬКО ДАННЫЕ (.json)', br_zip: 'этот браузер не может писать в папку: кадры собираются в один .zip',
    br_big: 'около {mb} МБ не поместится в память: используйте Chrome или Edge, либо более короткий диапазон или меньший размер', br_done: 'кадров: {n} + данные · {time}', br_saved: 'сохранено: {name}',
    br_note: 'для After Effects, Blender и других программ: нумерованные кадры PNG, lyra-data.json (что делает трек в каждом кадре) и lyra-audio.wav записываются в выбранную папку · действуют размер, частота кадров и диапазон выше · скрипты и инструкция: папка bridge в репозитории' },
  th: { br_words: 'ข้อความ', o_br_win: 'อยู่ในเฟรม', o_br_wapart: 'แยกออก (ข้อความใน AE, Blender)', br_layers: 'เลเยอร์', o_br_all: 'ทั้งหมด', o_br_logo: 'เฉพาะโลโก้', o_br_around: 'ทุกอย่างยกเว้นโลโก้', br_bg: 'พื้นหลัง', o_br_clear: 'โปร่งใส', br_bands: 'สเปกตรัม', o_br_bands: '{n} แบนด์',
    br_go: 'ลำดับภาพ PNG + ข้อมูล', br_data: 'เฉพาะข้อมูล (.json)', br_zip: 'เบราว์เซอร์นี้เขียนลงโฟลเดอร์ไม่ได้: เฟรมจะถูกรวมเป็นไฟล์ .zip เดียว',
    br_big: 'ประมาณ {mb} MB ไม่พอดีกับหน่วยความจำ: ใช้ Chrome หรือ Edge หรือเลือกช่วงที่สั้นลงหรือขนาดที่เล็กลง', br_done: '{n} เฟรม + ข้อมูล · {time}', br_saved: 'บันทึก {name} แล้ว',
    br_note: 'สำหรับ After Effects, Blender และเครื่องมืออื่น: เฟรม PNG เรียงเลข, lyra-data.json (เพลงทำอะไรในแต่ละเฟรม) และ lyra-audio.wav จะถูกบันทึกลงในโฟลเดอร์ที่คุณเลือก · ใช้ขนาด อัตราเฟรม และช่วงด้านบน · สคริปต์และวิธีใช้: โฟลเดอร์ bridge ในที่เก็บโค้ด' },
  tr: { br_words: 'yazı', o_br_win: 'karelerin içinde', o_br_wapart: 'ayrı (AE, Blender yazısı)', br_layers: 'katmanlar', o_br_all: 'her şey', o_br_logo: 'yalnızca logo', o_br_around: 'logo dışında her şey', br_bg: 'arka plan', o_br_clear: 'saydam', br_bands: 'spektrum', o_br_bands: '{n} bant',
    br_go: 'PNG DİZİSİ + VERİ', br_data: 'YALNIZCA VERİ (.json)', br_zip: 'bu tarayıcı bir klasöre yazamıyor: kareler tek bir .zip içinde toplanır',
    br_big: 'yaklaşık {mb} MB belleğe sığmaz: Chrome veya Edge kullanın ya da daha kısa bir aralık veya daha küçük bir boyut seçin', br_done: '{n} kare + veri · {time}', br_saved: '{name} kaydedildi',
    br_note: 'After Effects, Blender ve diğer araçlar için: numaralı PNG kareleri, lyra-data.json (şarkının her karede ne yaptığı) ve lyra-audio.wav seçtiğiniz klasöre yazılır · yukarıdaki boyut, kare hızı ve aralık geçerlidir · betikler ve yönergeler: depodaki bridge klasörü' },
  vi: { br_words: 'chữ', o_br_win: 'trong khung hình', o_br_wapart: 'tách riêng (chữ trong AE, Blender)', br_layers: 'lớp', o_br_all: 'tất cả', o_br_logo: 'chỉ logo', o_br_around: 'tất cả trừ logo', br_bg: 'nền', o_br_clear: 'trong suốt', br_bands: 'phổ', o_br_bands: '{n} dải',
    br_go: 'CHUỖI PNG + DỮ LIỆU', br_data: 'CHỈ DỮ LIỆU (.json)', br_zip: 'trình duyệt này không ghi được vào thư mục: các khung được gom vào một tệp .zip',
    br_big: 'khoảng {mb} MB không vừa bộ nhớ: hãy dùng Chrome hoặc Edge, hoặc khoảng ngắn hơn hay kích thước nhỏ hơn', br_done: '{n} khung + dữ liệu · {time}', br_saved: 'đã lưu {name}',
    br_note: 'cho After Effects, Blender và các công cụ khác: các khung PNG đánh số, lyra-data.json (bài hát làm gì ở mỗi khung) và lyra-audio.wav được ghi vào thư mục bạn chọn · dùng kích thước, tốc độ khung và khoảng ở trên · script và hướng dẫn: thư mục bridge trong kho mã' },
  'zh-Hans': { br_words: '文字', o_br_win: '画在帧里', o_br_wapart: '单独给（AE、Blender 里成文字）', br_layers: '图层', o_br_all: '全部', o_br_logo: '只要 logo', o_br_around: '除 logo 以外', br_bg: '背景', o_br_clear: '透明', br_bands: '频谱', o_br_bands: '{n} 段',
    br_go: 'PNG 序列 + 数据', br_data: '只导数据 (.json)', br_zip: '这个浏览器不能直接写入文件夹：帧会打包成一个 .zip',
    br_big: '约 {mb} MB，内存放不下：请用 Chrome 或 Edge，或缩短范围、降低分辨率', br_done: '{n} 帧 + 数据 · {time}', br_saved: '已保存 {name}',
    br_note: '给 After Effects、Blender 和其他软件用：带编号的 PNG 帧、lyra-data.json（每一帧歌曲在做什么）和 lyra-audio.wav 会写进你选的文件夹 · 沿用上面的分辨率、帧率和范围 · 脚本和用法见仓库的 bridge 文件夹' },
  'zh-Hant': { br_words: '文字', o_br_win: '畫在影格裡', o_br_wapart: '單獨給（AE、Blender 裡成文字）', br_layers: '圖層', o_br_all: '全部', o_br_logo: '只要 logo', o_br_around: '除 logo 以外', br_bg: '背景', o_br_clear: '透明', br_bands: '頻譜', o_br_bands: '{n} 段',
    br_go: 'PNG 序列 + 資料', br_data: '只匯出資料 (.json)', br_zip: '這個瀏覽器不能直接寫入資料夾：影格會打包成一個 .zip',
    br_big: '約 {mb} MB，記憶體放不下：請用 Chrome 或 Edge，或縮短範圍、降低解析度', br_done: '{n} 格 + 資料 · {time}', br_saved: '已儲存 {name}',
    br_note: '給 After Effects、Blender 和其他軟體用：帶編號的 PNG 影格、lyra-data.json（每一格歌曲在做什麼）和 lyra-audio.wav 會寫進你選的資料夾 · 沿用上面的解析度、影格率和範圍 · 腳本和用法見儲存庫的 bridge 資料夾' },
};
for (const l in BRI18N) if (I18N[l]) Object.assign(I18N[l], BRI18N[l]);
const brO = { only: 'all', bg: 'clear', bands: '16', words: 'in' }; // the panel's choices (kept in this browser)
if (!WE) try { const s = JSON.parse(localStorage.getItem(PKEY + '-bridge')) || {};
  if (['all', 'logo', 'around'].includes(s.only)) brO.only = s.only; if (['clear', 'solid'].includes(s.bg)) brO.bg = s.bg; if (['8', '16', '32', '64'].includes(s.bands)) brO.bands = s.bands; if (['in', 'apart'].includes(s.words)) brO.words = s.words; } catch (e) { /* none yet, or storage off */ }
const brStem = () => stripExt(song.name || 'song').replace(/[\\/:*?"<>|]+/g, '_').replace(/[. ]+$/, '') || 'song';
const brMsg = (text, cls = 'msg') => { const el = document.getElementById('br_msg'); if (el) { el.className = cls; el.textContent = text; } };
const BRINFO = { // one line per channel, written into the file so it explains itself
  song_time: 'seconds from the start of the song', beat: 'quarter-note beats since the first downbeat (fractional; negative before it)',
  cam_x: 'the 3D camera, x (units; the 3D layer\'s space: y up, the floor at 0, the model in the middle; at turn 0 the camera looks from +z)', cam_y: 'the 3D camera, y (height)', cam_z: 'the 3D camera, z',
  cam_aim_x: 'the point the 3D camera looks at, x', cam_aim_y: 'the point the 3D camera looks at, y', cam_aim_z: 'the point the 3D camera looks at, z', cam_fov: 'the 3D camera\'s vertical field of view, degrees',
  model_clip: 'the model\'s animation playing (its number in meta.camera.model.animations; 0: none, the model stands as it is)', model_t: 'seconds into that animation',
  bar: 'bar number, 1 = the bar of the first downbeat', beat_phase: '0 to 1 across each quarter-note beat (0 on the beat)', bar_phase: '0 to 1 across each bar (0 on the downbeat)',
  kick: '0 to about 1: jumps on a kick and decays in about 0.13 s; smaller in quiet sections', hat: '0 to about 1: jumps on a snare or hat and decays in about 0.16 s; smaller in quiet sections',
  energy: '0 to 1: how full the section is (overall level, smoothed)', low: '0 to 1: bass level (under 110 Hz), smoothed', mid: '0 to 1: mid level (300 Hz to 2.5 kHz), smoothed',
  break: '0 to 1, eased: 1 while the section is full or a kick / snare / hat lands hard, 0 when calm',
  level_l: '0 to 1: left channel RMS as linear amplitude (a full-scale sine reads 1)', level_r: '0 to 1: right channel RMS as linear amplitude',
  lufs: 'momentary loudness in LUFS (400 ms, ITU-R BS.1770), floored at -70',
  section: 'section number, 1 = the first (P > the phrase strip, key M: detected, set by hand, by MCP or from DAW markers)', section_phase: '0 to 1 across the section',
  phrase: 'phrase number in the song, 1 = the first (a phrase is meta.phrase_bars bars, counted from each section start)', phrase_phase: '0 to 1 across the phrase',
  bar_in_phrase: 'bar inside the phrase, 1 = its first bar',
  band: 'spectrum, {lo} to {hi} Hz, left and right averaged; one scale for all bands (1 = the song\'s 99th percentile), so high bands read lower than low ones' };
// the data: one value per frame for each channel, the frame k at song time from + k / fps. Pure: the same call gives the same object
function brData(o = {}) {
  if (!song) return null;
  const fps = +o.fps > 0 && +o.fps <= 240 ? +o.fps : +xo.fps, [ra, rb] = xRange(), a = o.from === undefined ? ra : Math.min(song.dur, Math.max(0, +o.from || 0)), b = o.to === undefined ? rb : Math.min(song.dur, Math.max(a, +o.to || 0));
  const nb = [8, 16, 32, 64].includes(+o.bands) ? +o.bands : +brO.bands, n = Math.max(1, Math.round((b - a) * fps));
  const m = meter(), map = song.map, f = song.f, off = opt.offset / 1000, r4 = v => Number.isFinite(v) ? Math.round(v * 1e4) / 1e4 : 0, amp = db => Math.min(1, 10 ** (db / 20));
  const ch = {}; for (const k of ['song_time', 'beat', 'bar', 'beat_phase', 'bar_phase', 'kick', 'hat', 'energy', 'low', 'mid', 'break', 'level_l', 'level_r', 'lufs', 'section', 'section_phase', 'phrase', 'phrase_phase', 'bar_in_phrase']) ch[k] = new Array(n);
  const bn = Array.from({ length: nb }, (_, j) => 'band_' + String(j + 1).padStart(2, '0')); for (const k of bn) ch[k] = new Array(n);
  const cam = o.camera !== undefined ? !!o.camera : opt.g3 === 'on', CAMK = ['cam_x', 'cam_y', 'cam_z', 'cam_aim_x', 'cam_aim_y', 'cam_aim_z', 'cam_fov']; // (the 3D camera: 80-gl3d.js; with the 3D layer on, or asked for)
  if (cam) for (const k of CAMK) ch[k] = new Array(n);
  const anim = cam && G3M.mod && G3M.mod.clips && G3M.mod.clips.length > 0; if (anim) { ch.model_clip = new Array(n); ch.model_t = new Array(n); } // (the model's own animation: 80-gl3d.js)
  const B = song.bands, nf = B.length / (2 * NBAND), per = NBAND / nb;
  for (let k = 0; k < n; k++) {
    const tt = a + k / fps, Fx = features(tt), qp = beatPos(tt - off, map) - map.first, bar = Math.floor(qp / m.qBar);
    ch.song_time[k] = r4(tt); ch.beat[k] = r4(qp); ch.bar[k] = bar + 1; ch.beat_phase[k] = r4(qp - Math.floor(qp)); ch.bar_phase[k] = r4(qp / m.qBar - bar);
    ch.kick[k] = r4(Fx.kick); ch.hat[k] = r4(Fx.hi); ch.energy[k] = r4(dr(at(f.en, tt))); ch.low[k] = r4(dr(at(f.low, tt))); ch.mid[k] = r4(dr(at(f.mid, tt))); ch.break[k] = r4(Fx.brk);
    ch.level_l[k] = r4(amp(at(f.mL, tt))); ch.level_r[k] = r4(amp(at(f.mR, tt))); ch.lufs[k] = Math.round(Math.max(-70, loudAt(tt).m || -70) * 100) / 100;
    const P = phrNow(tt); ch.section[k] = P.section + 1; ch.section_phase[k] = r4(P.sectionPhase); ch.phrase[k] = P.phrase + 1; ch.phrase_phase[k] = r4(P.phrasePhase); ch.bar_in_phrase[k] = P.barInPhrase + 1;
    const x = Math.min(nf - 1, Math.max(0, tt * BRATE)), i = Math.max(0, Math.min(nf - 2, Math.floor(x))), u = x - i, p0 = i * 2 * NBAND, p1 = p0 + 2 * NBAND; // (the bands between their 30 Hz frames, as songBands)
    for (let j = 0; j < nb; j++) { let s = 0; for (let c = j * per; c < (j + 1) * per; c++) s += (B[p0 + c] + B[p0 + NBAND + c]) * (1 - u) + (B[p1 + c] + B[p1 + NBAND + c]) * u; ch[bn[j]][k] = r4(s / (2 * per)); }
    if (cam) { const o3 = Object.assign({}, opt, tlAt(song, tt) || {}), c = g3Cam(tt, o3, Fx.kick); // (the cues laid over the settings, as on screen)
      [ch.cam_x[k], ch.cam_y[k], ch.cam_z[k]] = c.eye.map(r4); [ch.cam_aim_x[k], ch.cam_aim_y[k], ch.cam_aim_z[k]] = c.at.map(r4); ch.cam_fov[k] = r4(c.fovy * 180 / Math.PI);
      if (anim) { const ca = +o3.g3model ? g3ClipAt(tt, o3) : null; ch.model_clip[k] = ca ? ca.ci + 1 : 0; ch.model_t[k] = ca ? r4(ca.t) : 0; } }
  }
  // the grid and the onsets inside the range, in seconds from its start (frame = seconds x fps)
  const ev = { beats: [], bars: [], kicks: [], hats: [] }, qA = beatPos(a - off, map) - map.first, qB = beatPos(b - off, map) - map.first;
  for (let q2 = Math.ceil(qA - 1e-9); q2 < qB; q2++) { const t0 = qTime(q2 + map.first, map) + off - a; if (t0 >= 0 && t0 < b - a) ev.beats.push(r4(t0)); }
  for (let i = Math.ceil(qA / m.qBar - 1e-9); i * m.qBar < qB; i++) { const t0 = qTime(i * m.qBar + map.first, map) + off - a; if (t0 >= 0 && t0 < b - a) ev.bars.push(r4(t0)); }
  const PV = phrView(song); ev.sections = []; ev.phrases = []; ev.lyrics = []; // (the groundwork: the sections, phrases and lyric lines inside the range)
  for (const c of PV.sections) if (c.t >= a - 1e-6 && c.t < b) ev.sections.push([r4(c.t - a), c.label, c.role]);
  for (const p2 of PV.phrases) if (p2.t >= a - 1e-6 && p2.t < b) ev.phrases.push(r4(p2.t - a));
  if (LY.cur && LY.cur.lines) { const sh = LY.cur.off / 1000, ls = LY.cur.lines;
    ls.forEach((l, i) => { const t0 = l.t + sh, rs = lyrRows(l); if (rs.length && t0 >= a && t0 < b) ev.lyrics.push([r4(t0 - a), r4(Math.min(b, i + 1 < ls.length ? ls[i + 1].t + sh : b) - a), ...rs]); }); }
  ev.texts = []; for (const r of txResolved(song)) if (r.t < b && r.t1 > a) { const { at, text, ...look } = r.c; ev.texts.push([r4(r.t - a), r4(r.t1 - a), text, look]); } // (the text layer: 77-text-layer.js; its own start and end, before or after the range when it runs over)
  for (const [list, out] of [[song.kicks, ev.kicks], [song.hits, ev.hats]]) for (const e of list) if (e.t >= a && e.t < b) out.push([r4(e.t - a), r4(e.s)]);
  const edges = Array.from({ length: nb + 1 }, (_, j) => Math.round(40 * 400 ** (j / nb) * 10) / 10), info = {};
  for (const k in ch) info[k] = BRINFO[k] || BRINFO.band.replace('{lo}', edges[+k.slice(5) - 1]).replace('{hi}', edges[+k.slice(5)]);
  return { meta: { format: 'lyra-data', version: BRV, fps, frames: n, duration: r4(n / fps), song_in: r4(a), song_out: r4(b), title: NOW ? NOW.title : stripExt(song.name), artist: NOW ? NOW.artist : '',
      bpm: r4(map.bpm), meter: m.label, quarters_per_bar: m.qBar, sensitivity: opt.sens,
      bands: { count: nb, edges_hz: edges },
      ...(cam ? { camera: { space: 'y up, the floor at y 0, the model fitted to the middle; at turn 0 the camera looks from +z towards -z. Blender: (x, -z, y); After Effects: x right, y down, z away',
        aspect: r4((VX1 - VX0) / (VY1 - VY0)), model: G3M.mod ? { name: G3M.name, ...((f2 => ({ scale: r4(f2.scale), move: f2.move.map(r4), across: r4(f2.scale * 2 * G3M.mod.bounds.radius) }))(g3FitOf(G3M.mod, +opt.g3msize))),
          animations: (G3M.mod.clips || []).map((c2, i) => ({ number: i + 1, name: c2.name, gltf_index: c2.index, seconds: r4(c2.len) })) } : null } } : {}),
      ...(cam && opt.g3 === 'on' ? { layer3d: g3Export(nb, ch.cam_fov[0]) } : {}), // (the stars and pillars: 80-gl3d.js; Blender builds them)
      phrase_bars: PV.phrase_bars, sections: PV.sections.map(c => ({ start: r4(c.t), end: r4(c.end), bars: c.bars, label: c.label, role: c.role, source: c.source, confidence: c.confidence })),
      events: { beats: 'seconds: quarter-note beats', bars: 'seconds: downbeats', kicks: '[seconds, strength 0 to 1]: low-band onsets', hats: '[seconds, strength 0 to 1]: snare / hat onsets', sections: '[seconds, label, role]: section starts (role: intro, build, drop, break, main, outro)', phrases: 'seconds: phrase starts', lyrics: '[seconds, end seconds, text, ...more rows]: the lyric lines shown, each row as P > LYRICS shows them (languages, order, how many), with the song\'s lyric timing', texts: '[seconds, end seconds (its own, so less than 0 or past the end when it runs over the range), text (lines split by \\n), { place, size, anim, style, color }]: the text layer\'s words (lyra_text); in an export folder each also has frame: where the page draws it, in the frames\' pixels' },
      channels: info },
    channels: ch, events: ev };
}
function brJson(d) { // the object as text: the description indented, then one channel a line (reads well in an editor, small on disk)
  const lines = o => Object.keys(o).map(k => `  ${JSON.stringify(k)}: ${JSON.stringify(o[k])}`).join(',\n');
  return `{\n "meta": ${JSON.stringify(d.meta, null, 1).replace(/\n/g, '\n ')},\n "channels": {\n${lines(d.channels)}\n },\n "events": {\n${lines(d.events)}\n }\n}\n`;
}
function brWav(a, b) { // the range's sound as a 24-bit PCM .wav (the samples as decoded)
  const sr = song.sr, i0 = Math.round(a * sr), n = Math.max(0, Math.min(song.chL.length, Math.round(b * sr)) - i0), out = new Uint8Array(44 + n * 6), v = new DataView(out.buffer);
  const tag = (p, s) => { for (let i = 0; i < 4; i++) out[p + i] = s.charCodeAt(i); };
  tag(0, 'RIFF'); v.setUint32(4, 36 + n * 6, true); tag(8, 'WAVE'); tag(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 6, true); v.setUint16(32, 6, true); v.setUint16(34, 24, true); tag(36, 'data'); v.setUint32(40, n * 6, true);
  for (let i = 0, p = 44; i < n; i++) for (const c of [song.chL, song.chR]) { let s = Math.round(Math.max(-1, Math.min(1, c[i0 + i])) * 8388607); if (s < 0) s += 16777216; out[p++] = s & 255; out[p++] = (s >> 8) & 255; out[p++] = s >> 16; }
  return out;
}
function brZip() { // a .zip written here (stored, no compression: PNG is compressed already), for browsers that cannot write into a folder
  const te = new TextEncoder(), parts = [], cd = []; let pos = 0, n = 0;
  const T = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[i] = c >>> 0; }
  const crc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const rec = (central, name, c, size, at0) => { const h = new Uint8Array((central ? 46 : 30) + name.length), v = new DataView(h.buffer); let p = 0;
    const u16 = x => { v.setUint16(p, x, true); p += 2; }, u32 = x => { v.setUint32(p, x, true); p += 4; };
    u32(central ? 0x02014b50 : 0x04034b50); if (central) u16(20); u16(20); u16(0x0800); u16(0); u16(0); u16(0x21); u32(c); u32(size); u32(size); u16(name.length); u16(0);
    if (central) { u16(0); u16(0); u16(0); u32(0); u32(at0); } h.set(name, p); return h; };
  return { get size() { return pos; },
    add(name, data) { const nm = te.encode(name), c = crc(data); parts.push(rec(false, nm, c, data.length, 0), data); cd.push(rec(true, nm, c, data.length, pos)); pos += 30 + nm.length + data.length; n++; },
    blob() { const size = cd.reduce((s, x) => s + x.length, 0), e = new Uint8Array(22), v = new DataView(e.buffer);
      v.setUint32(0, 0x06054b50, true); v.setUint16(8, n, true); v.setUint16(10, n, true); v.setUint32(12, size, true); v.setUint32(16, pos, true);
      return new Blob([...parts, ...cd, e], { type: 'application/zip' }); } };
}
function brDownload(blob, name) { const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
function brSaveData() { // DATA ONLY: lyra-data.json for the range and frame rate above, as a download
  if (!song || xRun) return;
  const name = `${brStem()}_lyra-data_${xo.fps}fps.json`; brDownload(new Blob([brJson(brData())], { type: 'application/json' }), name); brMsg(tr('br_saved').replace('{name}', name));
}
// the frames: rendered as a video export's (from the song's time, into a canvas of the chosen size), each kept as a PNG. Chrome / Edge
// write them into a folder of their own inside the one chosen; elsewhere they are collected into a .zip (in memory: short ranges only)
async function brFrames(o = {}) { // o.zip: collect into a .zip even where a folder could be written (no dialog: for scripts)
  if (!song || xRun) return;
  const [w, h] = xDims(xo), fps = +xo.fps, [a, b] = xRange(), nF = Math.max(1, Math.round((b - a) * fps)), only = brO.only, clear = brO.bg === 'clear';
  const folder = brFolder(xo.res, xo.fps, only) + (XSHAPE_TAG[xo.shape] || ''), te = new TextEncoder();
  let root = null, dir = null, zip = null;
  if (window.showDirectoryPicker && !o.zip) { try { root = await window.showDirectoryPicker({ id: 'lyra-bridge', mode: 'readwrite' }); } catch (e) { if (e && e.name === 'AbortError') return; root = null; } }
  if (xRun) return;
  const run = xRun = { stop: false, t0: performance.now(), br: true }; panelXSync(); xProg(0);
  try {
    if (root) dir = await root.getDirectoryHandle(folder, { create: true }); else { zip = brZip(); brMsg(tr('br_zip'), 'warn'); }
    const put = async (name, data) => { // data: text, bytes or a Blob
      if (typeof data === 'string') data = te.encode(data);
      if (dir) { const fh = await dir.getFileHandle(name, { create: true }), wr = await fh.createWritable(); await wr.write(data); await wr.close(); }
      else zip.add(name, data instanceof Uint8Array ? data : new Uint8Array(await data.arrayBuffer()));
    };
    if (playing) pause();
    const pk = brPack({ fps, from: a, to: b, w, h, only, clear, shape: xo.shape, words: brO.words });
    await put(pk.names.data, pk.data); await put(pk.names.info, pk.info); await put(pk.names.audio, brWav(a, b));
    const xc = document.createElement('canvas'); xc.width = w; xc.height = h;
    const mainCtx = ctx, xctx = xc.getContext('2d');
    xp = { t: a, clear, only: only === 'all' ? '' : only, shape: xo.shape, apart: brO.words === 'apart' }; field.reset();
    try {
      for (let k = 0; k < nF; k++) {
        if (run.stop) break;
        xp.t = a + k / fps;
        brDraw(xc, xctx, w, h);
        const png = await new Promise(r => xc.toBlob(r, 'image/png')); if (!png) throw new Error('PNG');
        if (zip && k === 0 && zip.size + png.size * nF > 1.5e9) throw new Error(tr('br_big').replace('{mb}', Math.round((zip.size + png.size * nF) / 1048576)));
        await put(brFrameName(pk.names.frames, k + 1), png);
        if (k % 10 === 0) { mainCtx.setTransform(1, 0, 0, 1, 0, 0); if (clear) { mainCtx.fillStyle = T.bg; mainCtx.fillRect(0, 0, cv.width, cv.height); } mainCtx.drawImage(xc, 0, 0, cv.width, cv.height); }
        if (k % 4 === 0) { const el = (performance.now() - run.t0) / 1000, rate = (k + 1) / el;
          xProg((k + 1) / nF); brMsg(`${tr('x_frames').replace('{i}', k + 1).replace('{n}', nF)} · ${tr('x_speed').replace('{fps}', rate.toFixed(1)).replace('{left}', xTime((nF - k - 1) / rate))}`, zip ? 'warn' : 'msg');
          await new Promise(r => setTimeout(r, 0)); }
      }
    } finally { xp = null; field.reset(); }
    if (run.stop) throw new DOMException('cancelled', 'AbortError');
    if (zip) { brMsg(tr('x_finish')); brDownload(zip.blob(), folder + '.zip'); }
    xProg(1); brMsg(`${tr('br_done').replace('{n}', nF).replace('{time}', xTime((performance.now() - run.t0) / 1000))} · ${folder}${zip ? '.zip' : ''}`);
    window.__bridge = { frames: nF, folder, zip: !!zip, seconds: (performance.now() - run.t0) / 1000 }; // (tests)
  } catch (e) {
    if (e && e.name === 'AbortError') { xProg(0); brMsg(tr('x_cancelled')); } else brMsg(tr('x_fail').replace('{e}', String(e && e.message || e)), 'warn');
  } finally { xRun = null; panelXSync(); }
}
const brFolder = (res, fps, only) => `${brStem()}_lyra_${res}p${fps}${only === 'all' ? '' : '_' + only}`; // an export's folder
const brFrameName = (pattern, k) => pattern.replace(/#+/, m => String(k).padStart(m.length, '0')); // the k-th frame's file (from 1)
function brDraw(xc, xctx, w, h) { // one picture at the song time xp.t, drawn into the canvas xc (w x h) instead of the page's
  const keep = { cv, ctx, VS, VOX, VOY, VX0, VY0, VX1, VY1 };
  cv = xc; ctx = xctx; frameView(w, h, xp && xp.shape);
  try { tlRender(); } finally { ({ cv, ctx, VS, VOX, VOY, VX0, VY0, VX1, VY1 } = keep); }
}
// where the page draws the words, in the frames' own pixels, so After Effects and Blender can set the same words as text of their own
// (with words: 'apart' the frames are drawn without them). meta.words.lyrics: the lyric block (each line's first row on a baseline, the
// other rows under it); each events.texts entry gets frame: { x, y (the middle of each of its lines), size, align, color, style }
function brWords(d, w, h, shape) {
  const keep = { VS, VOX, VOY, VX0, VY0, VX1, VY1 }, r1 = v => Math.round(v * 10) / 10, hex = c => /^#[0-9a-f]{6}/i.test(c) ? c.slice(0, 7).toUpperCase() : c;
  frameView(w, h, shape); const X = x => r1(VOX + VS * x), Y = y => r1(VOY + VS * y), S = v => r1(VS * v);
  try {
    const px = LYSZ[opt.lsize] || 46, ps = Math.round(px * opt.lscale / 100), top = opt.lpos === 'top', y0 = top ? 214 + px * 0.5 : 1120 + px * 0.5, yS = y0 + px * 0.72;
    d.meta.words = { about: 'where the page draws the words, in the frames\' pixels (files.words: in = drawn into the frames too, apart = left out of them)',
      lyrics: { x: X(W / 2), y: Y(y0), size: S(px), rows_y: Y(yS + 6), rows_gap: S(ps * 1.25), rows_size: S(ps), rows_edge_width: S(Math.max(4, ps * 0.16)), align: 'center', baseline: 'alphabetic',
        color: hex(T.fg), rows_color: top || light ? hex(T.fg) : '#C9C9DA', rows_alpha: 0.85, edge: hex(T.bg), edge_width: S(Math.max(4, px * 0.16)), rise: 0.22,
        on: !!(opt.lyr && LY.cur), fit: 'a line wider than ' + Math.round(S(narrow() ? 2 * XHALF - 120 : top ? 1120 : 1600)) + ' px is drawn smaller (to 70 %), then cut with …' } };
    for (const e of d.events.texts) {
      const c = e[3], place = c.place || 'lower', vw = VX1 - VX0, vh = VY1 - VY0, lines = e[2].split('\n'), p0 = TX.size[c.size || 'M'], lh = p0 * 1.25;
      const yc = place === 'center' || place === 'left' || place === 'right' ? VY0 + 0.5 * vh : place === 'upper' ? VY0 + 0.3 * vh : place === 'top' ? VY0 + 0.12 * vh : place === 'bottom' ? VY0 + 0.88 * vh : VY0 + 0.72 * vh;
      const x = place === 'left' ? VX0 + 0.07 * vw : place === 'right' ? VX1 - 0.07 * vw : (VX0 + VX1) / 2;
      const col = c.color && c.color[0] === '#' ? c.color : c.color && c.color !== 'fg' ? A[c.color] : T.fg;
      c.frame = { x: X(x), y: lines.map((_, li) => Y(yc + (li - (lines.length - 1) / 2) * lh)), size: S(p0), line_gap: S(lh), align: place === 'left' ? 'left' : place === 'right' ? 'right' : 'center',
        baseline: 'middle', color: hex(col), style: c.style || 'plain', anim: c.anim || 'fade', ...(c.style === 'wide' ? { tracking: 0.32 } : {}) };
    }
  } finally { ({ VS, VOX, VOY, VX0, VY0, VX1, VY1 } = keep); }
}
// what an export folder holds besides the frames and the sound: the data, its small companion, and the files' names
function brPack({ fps, from: a, to: b, w, h, only = 'all', clear = true, bands, camera, shape = 'wide', words = 'in' }) {
  const d = brData({ fps, from: a, to: b, bands, camera }), nF = d.meta.frames;
  if (d.meta.camera) d.meta.camera.aspect = Math.round(w / h * 1e4) / 1e4; // (the frames' own shape)
  d.meta.files = { frames: 'lyra_######.png', first: 1, count: nF, width: w, height: h, background: clear ? 'transparent' : 'solid', layers: only, theme: light ? 'light' : 'dark', audio: 'lyra-audio.wav',
    words: words === 'apart' ? 'apart' : 'in' };
  brWords(d, w, h, shape);
  const fr = l => l.map(t0 => Math.round(t0 * fps)); // (the small companion: the description and the grid without the per-frame channels, for tools and assistants that should not load those)
  const info = JSON.stringify({ about: 'the small companion of lyra-data.json: its meta and the bar / beat grid (frames count from 0 at the first frame, lyra_000001.png)', meta: d.meta,
    bars: { seconds: d.events.bars, frames: fr(d.events.bars) }, beats: { seconds: d.events.beats, frames: fr(d.events.beats) } }, null, 1) + '\n';
  return { data: brJson(d), info, frames: nF, folder: brFolder(Math.min(w, h), fps, only), names: { data: 'lyra-data.json', info: 'lyra-info.json', audio: d.meta.files.audio, frames: d.meta.files.frames } };
}
// ---------- for the MCP server (mcp/ in the repository), which runs this page in a browser without a window: what the page is doing,
// its settings, and pictures one at a time (a still, or a sequence: begin, next for each frame in order, end) ----------
const r4b = v => Number.isFinite(v) ? Math.round(v * 1e4) / 1e4 : 0;
function brStatus() {
  const s = song, nt = dropEl.hidden ? '' : document.getElementById('dropT').textContent;
  let so = null;
  if (s) { const m = meter(), map = s.map, first = qTime(map.first, map) + opt.offset / 1000;
    so = { file: s.name, title: NOW ? NOW.title : stripExt(s.name), artist: NOW ? NOW.artist : '', album: NOW ? NOW.album : '', duration: r4b(s.dur), sample_rate: s.sr,
      bpm: r4b(map.bpm), bpm_auto: r4b(s.auto.bpm), meter: m.label, quarters_per_bar: m.qBar, first_downbeat: r4b(first), cover: !!(NOW && NOW.cover), lyric_lines: LY.cur ? LY.cur.lines.length : 0 }; }
  const xm = document.getElementById('x_msg');
  return { version: BRV, busy, exporting: !!xRun, sequence: !!brSeq, video_message: xRun && !xRun.seq && !xRun.br && xm ? xm.textContent : '', playing, theme: light ? 'light' : 'dark', song: so,
    failed: nt && nt === tr('d_fail') ? document.getElementById('dropS').textContent : '' };
}
function brDescribe() { // every setting: its value, its default and what it takes
  const o = {};
  for (const k in PDEF) {
    const e = { value: opt[k], default: PDEF[k] };
    if (PNUM[k]) e.range = PNUM[k].slice();
    else if (PDISC[k] || PCHO[k]) e.choices = (PDISC[k] || PCHO[k]).slice();
    else if (PSHOW.includes(k) || PEXTRA.includes(k)) e.choices = [0, 1];
    else if (k === 'sub') e.choices = ['8', '16', 't'];
    else if (k === 'idle') e.choices = IDLES.slice();
    else if (k === 'bpm') { e.range = [40, 300]; e.or = 'auto'; }
    else if (k === 'meter') e.pattern = 'N/D: N 2 to 7, D 4 or 8';
    else if (k === 'group') e.pattern = 'group lengths joined by + that add up to N (empty: the usual grouping)';
    else if (k === 'fx') e.pattern = fxDescribe();
    o[k] = e;
  }
  return { options: o, theme: light ? 'light' : 'dark', themes: ['dark', 'light'], layers: ['all', 'logo', 'around'], backgrounds: ['solid', 'clear'],
    sizes: Object.keys(XRES).map(Number), shapes: XSHAPES, bands: [8, 16, 32, 64], channels: JSON.parse(JSON.stringify(BRINFO)) };
}
function brSet(o = {}) { // settings by name (as brDescribe gives them) and theme: dark | light; returns what each became, and the names not taken
  const set = {}, skipped = [];
  for (const k in o) {
    if (k === 'theme' && (o[k] === 'light' || o[k] === 'dark')) { light = o[k] === 'light'; set.theme = o[k]; continue; }
    if (!Object.hasOwn(PDEF, k) || k === 'hist') { skipped.push(k); continue; }
    setOpt(k, o[k]); set[k] = opt[k];
  }
  return { set, skipped };
}
let brSeq = null;
function brBegin(o = {}) { // o.width: 160 to 3840 (2160 tall or square; the height follows the shape); o.shape: wide (16:9) | tall (9:16) | square;
  // o.layers: all | logo | around; o.background: solid | clear
  if (!song) throw new Error('no song is open');
  if (xRun) throw new Error('the page is busy with an export');
  const shape = XSHAPES.includes(o.shape) ? o.shape : 'wide', wide = shape === 'wide';
  const w = Math.round(Math.min(wide ? 3840 : 2160, Math.max(160, +o.width || (wide ? 1920 : 1080))) / 2) * 2;
  const h = shape === 'tall' ? Math.round(w * 16 / 9 / 2) * 2 : shape === 'square' ? w : Math.round(w * H / W / 2) * 2, only = ['logo', 'around'].includes(o.layers) ? o.layers : '';
  if (playing) pause();
  const xc = mk(w, h); brSeq = { xc, xctx: xc.getContext('2d'), w, h };
  xRun = { stop: false, t0: performance.now(), seq: true }; panelXSync();
  xp = { t: 0, clear: o.background === 'clear', only, shape, apart: o.words === 'apart' }; field.reset();
  return { width: w, height: h, shape };
}
function brNext(t, type = 'png', quality = 0.86) { // the picture at song time t, as a data: URL (the particles move on from the last picture: ask in order)
  if (!brSeq) throw new Error('no sequence: call begin first');
  xp.t = Math.min(song.dur, Math.max(0, +t || 0));
  brDraw(brSeq.xc, brSeq.xctx, brSeq.w, brSeq.h);
  return brSeq.xc.toDataURL(type === 'jpeg' ? 'image/jpeg' : 'image/png', quality);
}
function brEnd() { if (!brSeq) return; brSeq = null; xp = null; field.reset(); xRun = null; panelXSync(); }
function brStill(o = {}) { // one picture at o.t; the second before it is drawn first, so the particles look as they do when the song plays
  brBegin(o);
  try { const t = Math.min(song.dur, Math.max(0, +o.t || 0)), warm = Math.min(t, 1);
    for (let k = Math.round(warm * 30); k > 0; k--) { xp.t = t - k / 30; brDraw(brSeq.xc, brSeq.xctx, brSeq.w, brSeq.h); }
    return brNext(t, o.type, o.quality); } finally { brEnd(); }
}
// an MP4 as the export panel (E) makes it, kept in this page (xLast) instead of saved; the server reads it out with videoPart.
// o.size 1080 | 1440 | 2160 (the short side), o.shape wide | tall | square, o.fps 30 | 60, o.from / o.to in seconds, o.quality 0 to 3, o.audio auto | aac | opus, o.lyrics on | off
async function brVideo(o = {}) {
  if (!song) throw new Error('no song is open');
  if (xRun) throw new Error('the page is busy with an export');
  const keep = { ...xo }, io = [xpIn, xpOut], pick = Object.getOwnPropertyDescriptor(window, 'showSaveFilePicker');
  if (XRES[o.size]) xo.res = String(o.size); xo.shape = XSHAPES.includes(o.shape) ? o.shape : 'wide'; if (['30', '60'].includes(String(o.fps))) xo.fps = String(o.fps);
  if (['0', '1', '2', '3'].includes(String(o.quality))) xo.q = String(o.quality); if (['auto', 'aac', 'opus'].includes(o.audio)) xo.audio = o.audio; if (['on', 'off'].includes(o.lyrics)) xo.lyr = o.lyrics;
  xo.range = 'inout'; xpIn = Math.min(song.dur, Math.max(0, +o.from || 0)); xpOut = o.to === undefined ? song.dur : Math.min(song.dur, Math.max(xpIn, +o.to || 0));
  const mb = xBitrate(xo) * (xpOut - xpIn) / 8 / 1048576;
  try {
    if (mb > 1500) throw new Error(`about ${Math.round(mb)} MB would not fit in memory: choose a shorter range, a smaller size or a lower quality`);
    xLast = null; window.__export = null;
    if (pick) Object.defineProperty(window, 'showSaveFilePicker', { value: undefined, configurable: true, writable: true }); // (in memory, never a dialog)
    await exportVideo();
  } finally { if (pick) Object.defineProperty(window, 'showSaveFilePicker', pick); Object.assign(xo, keep); [xpIn, xpOut] = io; }
  if (!xLast || !window.__export) { const m = document.getElementById('x_msg'); throw new Error(m && m.textContent || 'the video was not made'); }
  return { ...window.__export, name: xLast.name, bytes: xLast.blob.size };
}
async function brVideoPart(from, length) { // bytes of the video just made, as base64
  if (!xLast) throw new Error('no video in this page');
  const b = xLast.blob.slice(from, from + length);
  return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => no(r.error); r.readAsDataURL(b); });
}
function brBuild() { // the bridge's part of the export panel, under the video's
  const sel = (id, items) => `<select id="br_${id}">${items.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>`, row = (lab, ctl) => `<label><span>${lab}</span>${ctl}<output></output></label>`;
  const box = document.createElement('div'); box.id = 'br';
  box.innerHTML = '<h4>AE · BLENDER · RESOLVE</h4>' + row(tr('br_layers'), sel('only', [['all', tr('o_br_all')], ['logo', tr('o_br_logo')], ['around', tr('o_br_around')]]))
    + row(tr('br_bg'), sel('bg', [['clear', tr('o_br_clear')], ['solid', tr('o_xl_on')]])) + row(tr('br_words'), sel('words', [['in', tr('o_br_win')], ['apart', tr('o_br_wapart')]])) + row(tr('br_bands'), sel('bands', ['8', '16', '32', '64'].map(v => [v, tr('o_br_bands').replace('{n}', v)])))
    + `<button id="br_go" class="go"></button><button id="br_data">${tr('br_data')}</button><small id="br_msg" class="msg"></small><small>${tr('br_note')}</small>`;
  xpanelEl.appendChild(box);
  const $ = id => document.getElementById('br_' + id);
  for (const k of ['only', 'bg', 'bands', 'words']) $(k).addEventListener('change', e => { brO[k] = e.target.value; try { localStorage.setItem(PKEY + '-bridge', JSON.stringify(brO)); } catch (er) { /* off */ } e.target.blur(); });
  $('go').addEventListener('click', e => { e.target.blur(); if (xRun) { if (xRun.br) xRun.stop = true; } else brFrames(); });
  $('data').addEventListener('click', e => { e.target.blur(); brSaveData(); });
}
function brSync() { // the bridge's controls show their choices (and CANCEL while its frames render)
  const $ = id => document.getElementById('br_' + id); if (!$('go')) return;
  for (const k of ['only', 'bg', 'bands', 'words']) { $(k).value = brO[k]; $(k).disabled = !!xRun; }
  const mine = !!xRun && !!xRun.br; $('go').textContent = mine ? tr('x_cancel') : tr('br_go'); $('go').disabled = !song || (!!xRun && !mine) || XD.busy; $('data').disabled = !song || !!xRun || XD.busy;
}
if (!WE) window.lyraBridge = { version: BRV, data: brData, json: brJson, saveData: brSaveData, exportFrames: brFrames, options: brO, fxDescribe,
  status: brStatus, describe: brDescribe, set: brSet, pack: brPack, audio: o => brWav(Math.max(0, +o.from || 0), Math.min(song.dur, +o.to || song.dur)),
  pause: () => { if (playing) pause(); }, stop: () => { if (xRun) xRun.stop = true; }, still: brStill, begin: brBegin, next: brNext, end: brEnd,
  video: brVideo, videoPart: brVideoPart }; // (status ... videoPart: the MCP server, mcp/ in the repository)

