// ---------- a settings file for each look (Reverie, 2026-12-23; Linn 17:43: "要不要把每个主题都有个独立设置 / 让设置这块变得跟个配置文件一样,
// 而且可以容易自定义"). Every look keeps its own settings; the ones in LCSHARED (the song's clock, the lyrics' file and rows, the interface's
// language ...) stay one for all. opt still holds the settings in force, so the drawing code reads them as before: changing the look puts away
// the settings of the look being left and brings in the other's own (setOpt, wrapped below).
//
// Kept in this browser as localStorage['lyra.looks'] = { v: 1, looks: { default: {...}, cute: {...}, star: {...} }, undo: {...} }, each look with
// the settings it uses. The first time, every look starts from the settings kept before (one set for all), so nothing changes on the way.
// localStorage['lyra'] is still written as before (the settings in force). A URL param overrides its setting for the visit, whatever the look, and is
// not kept unless that setting is then changed. What the timeline sets for a moment (76-timeline.js, tlWith) never reaches these.
//
// A look's settings are also a file: lines of "name = value  # what it is" in the sections the settings window has, a small part of TOML.
//   format = "lyra-look"   version = 1   look = "cute"   name = "..." (optional)
// true / false for a switch, a number, or a word in quotes. A line left out means the default. A line that is wrong is named with its number
// and what it should be; that setting keeps the value it has, the other lines still count. looks/*.toml are the three looks' defaults
// (written by tools/look-files.mjs): copy one, change a few lines, import it. A preset (my presets) is a copy of one look's settings under a name ----------
const LCKEY = 'lyra.looks', LCV = 1;
const LCSHARED = ['lang', 'meter', 'group', 'sub', 'bpm', 'offset', 'sens', 'look', 'xfade', 'xfunit', 'xfbars', 'xfdip', 'hist', 'lyr', 'lshow', 'lorder'];
const LCT = {
  en: { lw_n_default: 'standard', lw_n_cute: 'cute', lw_n_star: 'star',
    lw_burst: 'Bursts and dust', lw_burst_x: 'how the blocks break and how far the pieces fly', lw_mid: 'Middle', lw_mid_x: 'the logo or picture in the middle', lw_mid_cute: 'Badge', lw_mid_cute_x: 'the round badge in the middle',
    lw_mid_star: 'Astrolabe and lyre', lw_mid_star_x: 'the astrolabe in the middle and the emblem in it', lw_spec: 'Spectrum and readouts', lw_spec_x: 'the shapes and numbers that follow the sound', lw_spec_star: 'Readouts', lw_spec_star_x: 'the lines and scales beside the astrolabe',
    lw_sky: 'Sky', lw_sky_x: 'clouds, stars, bubbles and the key visual', lw_sky_star: 'Night sky', lw_sky_star_x: 'stars, meteors and the turning sky', lw_disc: 'Disc', lw_disc_x: 'the cover or your picture, turning with the song',
    lw_words: 'Lyrics on screen', lw_words_x: 'where the lyrics go and how large; their file and rows are under Lyrics file', lw_g3: '3D', lw_g3_x: 'the solid layer behind the picture', lw_time: 'Beat and tempo', lw_time_x: 'goes with the song, the same in every look',
    lw_lrc: 'Lyrics file', lw_lrc_x: 'which lyrics, the same in every look', lw_lang: 'Language', lw_lang_x: 'the words of the interface',
    lw_g_shatter: 'Breaking', lw_g_dust: 'Particles', lw_g_pic: 'Picture', lw_g_size: 'Size and motion', lw_g_shapes: 'Shapes', lw_g_read: 'Readouts', lw_g_fx: 'Effects over the picture', lw_g_where: 'Where', lw_g_spin: 'Speed',
    lw_g_place: 'Place and size', lw_g_g3show: 'What shows', lw_g_cam: 'Camera', lw_g_model: 'Your model', lw_g_sky: 'In the sky', lw_g_kv: 'Key visual', lw_g_badge: 'In the badge', lw_g_up: 'Above', lw_g_down: 'Below',
    lw_g_astro: 'Astrolabe', lw_g_emblem: 'Emblem', lw_g_show: 'Shown', lw_g_meter: 'Meter', lw_g_tempo: 'Tempo', lw_g_file: 'File', lw_g_ui: 'Interface',
    l_fx: 'effects', lw_peaks: 'spectrum peaks', x_fx: 'written name@where:strength, joined by ; names: static, invert, blur, scan, glitch; where: back, logo, all. Example: blur@back:0.4', x_shared: 'The crossfade and the play history are in the playlist window (key L).',
    lc_top: 'Settings of the {look} look. One setting a line, # starts a note; a line left out means the default.', lc_to: '{a} to {b}', lc_fx: 'such as blur@back:0.4;scan@all:0.3 (static, invert, blur, scan, glitch; at back, logo or all)',
    lc_e_line: 'should read: name = value', lc_e_wide: 'has full-width {c}; use the plain {d}', lc_e_quote: 'a quote mark is missing or something follows it', lc_e_empty: '{k} has no value', lc_e_format: 'is not a Lyra look file (format = "lyra-look")',
    lc_e_look: 'look should be one of {list}, not {v}', lc_e_here: 'this is the {look} look’s file; to change another look, import a file for it', lc_e_twice: '{k} is already on line {n}; that one counts', lc_e_shared: '{k} is shared by every look and is not in this file; change it under {cat}',
    lc_e_other: '{k} is a setting of the {look} look', lc_e_key: 'there is no setting {k}', lc_e_like: 'there is no setting {k}; is it {like}?', lc_e_bool: '{k} takes true or false, not {v}', lc_e_pick: '{k} takes one of {list}, not {v}', lc_e_num: '{k} takes a number from {a} to {b}, not {v}',
    lc_e_fx: '{k} has a part that cannot be read: {v}', lc_e_none: 'No line here is a setting, so nothing was changed.', lc_kept: 'It keeps {v}; the other lines count.', lc_newer: 'made by a newer Lyra (version {v}); read as far as this one goes', lc_at: 'line {n}' },
  'zh-Hans': { lw_n_default: '标准', lw_n_cute: '可爱', lw_n_star: '星空',
    lw_burst: '碎裂和粒子', lw_burst_x: '方块怎么碎、碎片飞多远', lw_mid: '中间主体', lw_mid_x: '放在正中间的 logo 或图片', lw_mid_cute: '徽章', lw_mid_cute_x: '正中间的圆徽章',
    lw_mid_star: '星盘和天琴', lw_mid_star_x: '正中间的星盘，和里面的图标', lw_spec: '频谱和读数', lw_spec_x: '跟着声音动的图形和数字', lw_spec_star: '读数', lw_spec_star_x: '星盘两边的线和刻度',
    lw_sky: '天空', lw_sky_x: '云、星星、气泡和主视觉', lw_sky_star: '夜空', lw_sky_star_x: '星星、流星和转动的天', lw_disc: '唱盘', lw_disc_x: '歌曲封面或你的图片，跟着歌转',
    lw_words: '歌词样子', lw_words_x: '歌词摆哪、多大。歌词文件和行数在“歌词文件”', lw_g3: '3D', lw_g3_x: '画面后面的立体层', lw_time: '节拍和速度', lw_time_x: '跟歌走，换外观不变',
    lw_lrc: '歌词文件', lw_lrc_x: '哪些歌词，换外观不变', lw_lang: '语言', lw_lang_x: '界面的文字',
    lw_g_shatter: '碎裂', lw_g_dust: '粒子', lw_g_pic: '图片', lw_g_size: '大小和动作', lw_g_shapes: '图形', lw_g_read: '读数', lw_g_fx: '盖在画面上的特效', lw_g_where: '摆哪', lw_g_spin: '转速',
    lw_g_place: '位置和大小', lw_g_g3show: '显示什么', lw_g_cam: '镜头', lw_g_model: '你的模型', lw_g_sky: '天空里有什么', lw_g_kv: '主视觉', lw_g_badge: '徽章里放什么', lw_g_up: '天上', lw_g_down: '底下',
    lw_g_astro: '星盘', lw_g_emblem: '中间图标', lw_g_show: '显示', lw_g_meter: '拍号', lw_g_tempo: '速度', lw_g_file: '文件', lw_g_ui: '界面',
    l_fx: '特效', lw_peaks: '频谱峰值', x_fx: '写法：名字@位置:强度，用 ; 隔开。名字有 static 雪花、invert 反色、blur 模糊、scan 扫描线、glitch 错位；位置有 back 背景、logo 中间、all 全部。例如 blur@back:0.4', x_shared: '淡入淡出和播放记录在播放清单窗口（L 键）。',
    lc_top: '{look}外观的设置文件。一行一个设置，# 后面是说明；没写的行用默认值。', lc_to: '{a} 到 {b}', lc_fx: '例如 blur@back:0.4;scan@all:0.3（static 雪花、invert 反色、blur 模糊、scan 扫描线、glitch 错位；位置 back 背景、logo 中间、all 全部）',
    lc_e_line: '要写成：名字 = 值', lc_e_wide: '用了全角的 {c}，请改成半角的 {d}', lc_e_quote: '引号没有配对，或者引号后面多了字', lc_e_empty: '{k} 后面没有值', lc_e_format: '不是 Lyra 外观的设置文件（format = "lyra-look"）',
    lc_e_look: 'look 要填 {list} 其中一个，现在写的是 {v}', lc_e_here: '这份是{look}外观的；要改另一个外观，请用“导入”', lc_e_twice: '{k} 在第 {n} 行写过了，以那一行为准', lc_e_shared: '{k} 是三个外观共用的，不在这份文件里，请到“{cat}”改',
    lc_e_other: '{k} 是{look}外观才有的设置', lc_e_key: '没有 {k} 这个设置', lc_e_like: '没有 {k} 这个设置，是不是 {like}？', lc_e_bool: '{k} 要填 true 或 false，现在写的是 {v}', lc_e_pick: '{k} 要填 {list} 其中一个，现在写的是 {v}', lc_e_num: '{k} 要填 {a} 到 {b} 的数字，现在写的是 {v}',
    lc_e_fx: '{k} 里这一段看不懂：{v}', lc_e_none: '没有一行是设置，所以什么都没改。', lc_kept: '先用原来的 {v}，其他行照常。', lc_newer: '是更新的 Lyra 存的（版本 {v}），能读的都读了', lc_at: '第 {n} 行' },
  'zh-Hant': { lw_n_default: '標準', lw_n_cute: '可愛', lw_n_star: '星空',
    lw_burst: '碎裂和粒子', lw_burst_x: '方塊怎麼碎、碎片飛多遠', lw_mid: '中間主體', lw_mid_x: '放在正中間的 logo 或圖片', lw_mid_cute: '徽章', lw_mid_cute_x: '正中間的圓徽章',
    lw_mid_star: '星盤和天琴', lw_mid_star_x: '正中間的星盤，和裡面的圖標', lw_spec: '頻譜和讀數', lw_spec_x: '跟著聲音動的圖形和數字', lw_spec_star: '讀數', lw_spec_star_x: '星盤兩邊的線和刻度',
    lw_sky: '天空', lw_sky_x: '雲、星星、氣泡和主視覺', lw_sky_star: '夜空', lw_sky_star_x: '星星、流星和轉動的天', lw_disc: '唱盤', lw_disc_x: '歌曲封面或你的圖片，跟著歌轉',
    lw_words: '歌詞樣子', lw_words_x: '歌詞擺哪、多大。歌詞檔和行數在「歌詞檔」', lw_g3: '3D', lw_g3_x: '畫面後面的立體層', lw_time: '節拍和速度', lw_time_x: '跟歌走，換外觀不變',
    lw_lrc: '歌詞檔', lw_lrc_x: '哪些歌詞，換外觀不變', lw_lang: '語言', lw_lang_x: '介面的文字',
    lw_g_shatter: '碎裂', lw_g_dust: '粒子', lw_g_pic: '圖片', lw_g_size: '大小和動作', lw_g_shapes: '圖形', lw_g_read: '讀數', lw_g_fx: '蓋在畫面上的特效', lw_g_where: '擺哪', lw_g_spin: '轉速',
    lw_g_place: '位置和大小', lw_g_g3show: '顯示什麼', lw_g_cam: '鏡頭', lw_g_model: '你的模型', lw_g_sky: '天空裡有什麼', lw_g_kv: '主視覺', lw_g_badge: '徽章裡放什麼', lw_g_up: '天上', lw_g_down: '底下',
    lw_g_astro: '星盤', lw_g_emblem: '中間圖標', lw_g_show: '顯示', lw_g_meter: '拍號', lw_g_tempo: '速度', lw_g_file: '檔案', lw_g_ui: '介面',
    l_fx: '特效', lw_peaks: '頻譜峰值', x_fx: '寫法：名字@位置:強度，用 ; 隔開。名字有 static 雪花、invert 反色、blur 模糊、scan 掃描線、glitch 錯位；位置有 back 背景、logo 中間、all 全部。例如 blur@back:0.4', x_shared: '淡入淡出和播放記錄在播放清單視窗（L 鍵）。',
    lc_top: '{look}外觀的設定檔。一行一個設定，# 後面是說明；沒寫的行用預設值。', lc_to: '{a} 到 {b}', lc_fx: '例如 blur@back:0.4;scan@all:0.3（static 雪花、invert 反色、blur 模糊、scan 掃描線、glitch 錯位；位置 back 背景、logo 中間、all 全部）',
    lc_e_line: '要寫成：名字 = 值', lc_e_wide: '用了全形的 {c}，請改成半形的 {d}', lc_e_quote: '引號沒有配對，或者引號後面多了字', lc_e_empty: '{k} 後面沒有值', lc_e_format: '不是 Lyra 外觀的設定檔（format = "lyra-look"）',
    lc_e_look: 'look 要填 {list} 其中一個，現在寫的是 {v}', lc_e_here: '這份是{look}外觀的；要改另一個外觀，請用「匯入」', lc_e_twice: '{k} 在第 {n} 行寫過了，以那一行為準', lc_e_shared: '{k} 是三個外觀共用的，不在這份檔案裡，請到「{cat}」改',
    lc_e_other: '{k} 是{look}外觀才有的設定', lc_e_key: '沒有 {k} 這個設定', lc_e_like: '沒有 {k} 這個設定，是不是 {like}？', lc_e_bool: '{k} 要填 true 或 false，現在寫的是 {v}', lc_e_pick: '{k} 要填 {list} 其中一個，現在寫的是 {v}', lc_e_num: '{k} 要填 {a} 到 {b} 的數字，現在寫的是 {v}',
    lc_e_fx: '{k} 裡這一段看不懂：{v}', lc_e_none: '沒有一行是設定，所以什麼都沒改。', lc_kept: '先用原來的 {v}，其他行照常。', lc_newer: '是更新的 Lyra 存的（版本 {v}），能讀的都讀了', lc_at: '第 {n} 行' },
};
for (const l in LCT) Object.assign(I18N[l], LCT[l]);
const lcTr = (k, p, l) => { let s = l ? (I18N[l][k] !== undefined ? I18N[l][k] : I18N.en[k] !== undefined ? I18N.en[k] : k) : tr(k); for (const q2 in p || {}) s = s.replace('{' + q2 + '}', () => p[q2]); return s; };
const lcName = (look, l) => lcTr('lw_n_' + look, null, l);

// ---- which settings each look has, in the window's categories and the file's sections: [id (the file's section), title, icon, groups: [title, items]].
// An item is a setting, or for the window alone: @a,b (buttons), %id (a line of news), ~key (a note)
const LCG3 = (look, form) => ['layer3d', 'lw_g3', 'cube', [['lw_g_g3show', ['g3', 'g3pos', 'g3bars', ...form, 'g3stars', 'g3model', 'g3amt']], ['l_g3more', G3X[look]],
  ['lw_g_cam', ['g3yaw', 'g3pitch', 'g3dist', 'g3fov', 'g3h', 'g3spin', 'g3push']], ['lw_g_model', ['@g3pick,g3clear', '%g3info', 'g3msize', 'g3anim', 'g3abars', 'g3clip']]]];
const LCDISC = ['disc', 'lw_disc', 'disc', [['lw_g_where', ['disc', 'dstyle', 'dcap', 'dhole']], ['lw_g_spin', ['spin', 'rpm']], ['lw_g_pic', ['dsrc', '@imgpick,imgclear,crop', '%dinfo', '~x_disc']]]];
const LCWORDS = ['lyrics', 'lw_words', 'words', [['lw_g_place', ['lpos', 'lsize', 'lscale']]]];
const LCSUBJ = ['subj', '@subjpick,subjclear', '%sinfo', 'subjtint'], LCFX = ['lw_g_fx', ['fx', '~x_fx']];
const LCAT = {
  default: () => [['burst', 'lw_burst', 'shard', [['lw_g_shatter', ['shatter', 'travel', 'frame', 'idle']], ['lw_g_dust', ['particles', 'width']]]],
    ['middle', 'lw_mid', 'mid', [['lw_g_pic', LCSUBJ], ['lw_g_size', ['subjsize', 'subjy', 'subjpulse']]]],
    ['spectrum', 'lw_spec', 'bars', [['lw_g_shapes', ['waterfall', 'ring', 'waves', 'dbline', 'scope']], ['lw_g_read', ['meters', 'bar', 'loud', 'marks']], LCFX]], LCDISC, LCWORDS, LCG3('default', [])],
  cute: () => [['sky', 'lw_sky', 'cloud', [['lw_g_sky', ['csparkle', 'cbubble', 'cinst', 'cnotes']], ['lw_g_kv', ['kvfit', 'kvmove', '@kvpick,kvclear', '%kvinfo']]]],
    ['middle', 'lw_mid_cute', 'moon', [['lw_g_badge', ['cbadge', ...LCSUBJ]]]],
    ['spectrum', 'lw_spec', 'bars', [['lw_g_shapes', ['cspec', 'ring', 'waterfall', 'waves', 'scope']], ['lw_g_read', ['meters', 'bar', 'loud']], LCFX]], LCDISC, LCWORDS, LCG3('cute', [])],
  star: () => [['sky', 'lw_sky_star', 'star', [['lw_g_up', ['sstars', 'smeteor', 'sturn']], ['lw_g_down', ['waterfall', 'sbounce']]]],
    ['middle', 'lw_mid_star', 'astro', [['lw_g_astro', ['sspec', 'smove']], ['lw_g_emblem', ['slyre', ...LCSUBJ]]]],
    ['spectrum', 'lw_spec_star', 'bars', [['lw_g_show', ['meters', 'waves', 'scope']], LCFX]], LCDISC, LCWORDS, LCG3('star', ['g3form'])] };
const LCATS = [['time', 'lw_time', 'metro', [['lw_g_meter', ['n', 'd', 'group', 'sub']], ['lw_g_tempo', ['bmode', 'bpm', 'offset', 'sens']]]], // (shared: n and d are the meter's two parts, bmode is bpm auto or by hand)
  ['lrc', 'lw_lrc', 'file', [['lw_g_file', ['@lrcpick,lrcclear', '%linfo', 'loff', '~x_lyr']], ['lw_g_show', ['lyr', 'lshow', 'lorder', '%llangs']]]], ['lang', 'lw_lang', 'globe', [['lw_g_ui', ['lang', '~x_shared']]]]];
const LCNAME = { cute: { ring: 'lw_peaks' } }; // (a setting that does something else in that look)
const LCWHERE = { lang: 'lw_lang', lyr: 'lw_lrc', lshow: 'lw_lrc', lorder: 'lw_lrc' }; // (where a shared setting is; else beat and tempo)
const lcCache = {}, lcItems = c => c[3].flatMap(g => g[1]);
const lcCats = look => lcCache[look] = lcCache[look] || LCAT[look]();
const lcUsed = look => lcCats(look).flatMap(lcItems).filter(k => Object.hasOwn(PDEF, k)); // the settings a look has, in the file's order
const lcOwn = () => Object.keys(PDEF).filter(k => !LCSHARED.includes(k));
const lcWho = k => LOOKS.filter(l => lcUsed(l).includes(k)); // the looks that have a setting
const lcBool = k => k === 'subj' || k === 'g3' || PSHOW.includes(k) || PEXTRA.includes(k) || P3B.includes(k) || PLOOKB.includes(k);
const lcLabel = (look, k, l) => lcTr((LCNAME[look] || {})[k] || (lcBool(k) ? 'c_' : 'l_') + k, null, l);
const LCW = { disc: 'o_d_', dstyle: { picture: 'o_ds_pic', label: 'o_ds_label' }, spin: 'o_spin_', dsrc: 'o_dsrc_', kvfit: 'o_kv_', cspec: 'o_cs_', cbadge: 'o_cb_', sspec: 'o_ss_', slyre: 'o_sl_', lpos: 'o_lp_', lsize: 'o_ls_', subjtint: 'o_st_', g3pos: 'o_g3_', g3form: 'o_g3f_', g3anim: 'o_g3a_', idle: { 0: 'o_idle0', 0.5: 'o_idle05', 1: 'o_idle1', 2: 'o_idle2', 4: 'o_idle4' } };
const lcPicks = k => k === 'idle' ? IDLES : PDISC[k] || PCHO[k]; // the words (or numbers) a choice takes

// ---- the store
const lcDefaults = look => Object.fromEntries(lcUsed(look).map(k => [k, PDEF[k]]));
const lcFix = (look, s) => Object.fromEntries(lcUsed(look).map(k => [k, pFix(k, (s || {})[k])]));
function lcRaw() { try { const s = JSON.parse(localStorage.getItem(LCKEY)); return s && typeof s === 'object' && s.looks && typeof s.looks === 'object' ? s : null; } catch (e) { return null; } }
function lcStore(looks) { // the looks named, written over what is kept (another window's changes to the other looks stay)
  if (WE) return; const s = lcRaw() || { v: LCV, looks: {} };
  for (const l of looks) s.looks[l] = LC.looks[l]; s.undo = LC.undo || undefined;
  try { localStorage.setItem(LCKEY, JSON.stringify(s)); } catch (e) { /* storage off */ }
}
function lcNow(look = opt.look) { // a look's own settings as they are kept: the ones in force for the look on screen (a URL param's stays out until it is changed by hand)
  if (look !== opt.look) return { ...LC.looks[look] };
  return Object.fromEntries(lcUsed(look).map(k => [k, LC.url.has(k) ? LC.looks[look][k] : k === 'fx' ? savedFx : opt[k]]));
}
function lcKeep() { LC.looks[opt.look] = lcNow(); lcStore([opt.look]); } // (from optSave)
function lcLive() { // the look's own settings into force; a setting only other looks have shows the value it has there
  const S = LC.looks[opt.look], rpm0 = discRpm();
  for (const k of lcOwn()) { if (LC.url.has(k)) continue; const at = k in S ? S : LC.looks[lcWho(k)[0]]; if (at) opt[k] = at[k]; }
  if (!LC.url.has('fx')) savedFx = opt.fx;
  if (song) discPh += songT() * (rpm0 - discRpm()) / 60 * TAU; // (the disc turns on from where it is)
  field.width = opt.width;
}
function lcPut(look, S, mark = true) { // a whole set of settings for a look: kept, and in force if it is the look on screen. mark: the ones before can come back (lcUndo)
  if (mark) lcMark(look);
  if (look === opt.look) for (const k of lcUsed(look)) LC.url.delete(k);
  LC.looks[look] = lcFix(look, S);
  if (look === opt.look) { lcLive(); optSave(); } else lcStore([look]);
}
const lcMark = (look = opt.look) => { if (!LC.on) return; LC.undo = { ...(LC.undo || {}), [look]: lcNow(look) }; lcStore([look]); }; // (before several settings change at once: what the look had can come back)
const lcReset = (look = opt.look) => { lcPut(look, lcDefaults(look)); panelSync(); };
const lcCanUndo = (look = opt.look) => !!(LC.undo && LC.undo[look]);
const lcUndo = (look = opt.look) => { if (!lcCanUndo(look)) return false; lcPut(look, LC.undo[look]); panelSync(); return true; }; // (again: back to what it undid)
const lcDiff = (look = opt.look) => { const S = lcNow(look); return lcUsed(look).filter(k => S[k] !== PDEF[k]); }; // the settings that are not at their defaults
if (!WE) setOpt = (prev => function (k, v) {
  if (!LC.on) return prev(k, v);
  if (k === 'look') { const to = pFix('look', v), from = opt.look; if (to !== from) { LC.looks[from] = lcNow(); lcStore([from]); opt.look = to; lcLive(); } return prev('look', to); }
  LC.url.delete(k); prev(k, v);
  if (!LCSHARED.includes(k) && Object.hasOwn(PDEF, k) && !lcUsed(opt.look).includes(k)) { // set from another look (a script, an AI): it goes to the looks that have it
    const at = lcWho(k); for (const l of at) LC.looks[l][k] = opt[k]; lcStore(at); }
})(setOpt);
function lcBoot() { // once every look is registered: each look's settings from this browser, or (the first time) the one set kept before, for every look
  const s = lcRaw(); let flat = {}; if (!s) try { flat = JSON.parse(localStorage.getItem(PKEY)) || {}; } catch (e) { /* none, or storage off */ }
  for (const l of LOOKS) LC.looks[l] = lcFix(l, s ? s.looks[l] || (s.looks[l] = {}) : flat);
  LC.undo = s && s.undo && typeof s.undo === 'object' ? s.undo : null;
  for (const k of lcOwn()) if (q.has(k)) LC.url.add(k);
  LC.on = true; lcLive(); if (!s) lcStore(LOOKS);
  if (typeof addEventListener === 'function') addEventListener('storage', e => { // (another window changed a look that is not on screen here)
    if (e.key !== LCKEY) return; const n = lcRaw(); if (n) for (const l of LOOKS) if (l !== opt.look && n.looks[l]) LC.looks[l] = lcFix(l, n.looks[l]); });
}
if (!WE) lcBoot();

// ---- the file: written
const lcNum = v => String(+(+v).toFixed(3));
const lcVal = (k, v) => lcBool(k) ? (v === 'off' || v === 0 || v === '0' ? 'false' : 'true') : typeof v === 'number' ? lcNum(v) : JSON.stringify(String(v));
function lcHelp(look, k, l) { // what a setting is and what it takes, for the note after it
  const L = lcLabel(look, k, l), en = l === 'en', sep = en ? ', ' : '，', col = en ? ': ' : '：', and = en ? ', ' : '、'; if (lcBool(k)) return L; if (k === 'fx') return L + sep + lcTr('lc_fx', null, l);
  const p = lcPicks(k); if (p) return L + col + p.map(v => { const m = LCW[k], w = lcTr(typeof m === 'string' ? m + v : m[v], null, l); return w.toLowerCase() === String(v) ? v : `${v} = ${w}`; }).join(and);
  return PNUM[k] ? L + sep + lcTr('lc_to', { a: PNUM[k][0], b: PNUM[k][1] }, l) : L;
}
function lcWrite(look, S = lcNow(look), o = {}) { // a look's settings as the text of its file. o.name; o.langs: the notes' languages (else the interface's)
  const ls = o.langs || [LANG], both = f => ls.map(f).filter((x, i, a) => a.indexOf(x) === i).join(' · '), out = ls.map(l => '# ' + lcTr('lc_top', { look: lcName(look, l) }, l));
  out.push('format = "lyra-look"', `version = ${LCV}`, `look = "${look}"`); if (o.name) out.push('name = ' + JSON.stringify(o.name));
  for (const c of lcCats(look)) { out.push('', `[${c[0]}]  # ${both(l => lcTr(c[1], null, l))}`);
    for (const k of lcItems(c)) if (Object.hasOwn(PDEF, k)) out.push(`${k} = ${lcVal(k, S[k])}`.padEnd(26) + ` # ${both(l => lcHelp(look, k, l))}`); }
  return out.join('\n') + '\n';
}
// ---- the file: read
const lcSay = (code, p) => lcTr('lc_e_' + code, p);
function lcNear(k, list) { // the setting a mistyped name was meant to be
  const d = (a, b) => { let r = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(r[j] + 1, n[j - 1] + 1, r[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); r = n; } return r[b.length]; };
  const best = list.map(x => [d(k.toLowerCase(), x), x]).sort((a, b) => a[0] - b[0])[0]; return best && best[0] <= Math.max(1, Math.floor(k.length / 3)) ? best[1] : '';
}
function lcTake1(k, x) { // a value read from the file for the setting k: { v } or what is wrong with it
  const bad = (code, p) => ({ bad: lcSay(code, { k, v: String(x.raw), ...p }) }), v = x.v;
  if (lcBool(k)) { const b = { true: 1, 1: 1, on: 1, false: 0, 0: 0, off: 0 }[String(v).toLowerCase()]; return b === undefined ? bad('bool') : { v: k === 'subj' || k === 'g3' ? (b ? 'on' : 'off') : b }; }
  if (k === 'fx') { const parts = String(v).split(';').map(s => s.trim()).filter(Boolean), no = parts.find(s => !fxParse(s).length && !/:0*\.?0*$/.test(s)); return no ? bad('fx', { v: no }) : { v: fxNorm(String(v)) }; }
  const p = lcPicks(k); if (p) { const w = String(v).toLowerCase(), hit = p.find(y => String(y) === w || typeof y === 'number' && w.trim() !== '' && +w === y); return hit === undefined ? bad('pick', { list: p.join(LANG === 'en' ? ', ' : '、') }) : { v: hit }; }
  const n = typeof v === 'string' && v.trim() !== '' ? +v : v, [a, b] = PNUM[k] || [-Infinity, Infinity];
  return typeof n === 'number' && isFinite(n) && n >= a && n <= b ? { v: pFix(k, n) } : bad('num', { a, b });
}
function lcParse(text, o = {}) { // a file's text -> { look, name, set, miss (kept as they are), errs: [{ line, key, msg }], notes, n (settings read) }. o.look: the look it must be for (the window's text), o.now: the look when the file names none
  const errs = [], notes = [], rows = [], lines = String(text == null ? '' : text).replace(/^\uFEFF/, '').split(/\r\n|\r|\n/), head = {};
  const WIDE = { '＝': '=', '＃': '#', '“': '"', '”': '"', '「': '"', '」': '"', '：': '=', '【': '[', '】': ']', '，': ',' };
  lines.forEach((raw, i) => {
    const s = raw.trim(), line = i + 1, err = (code, p, key) => errs.push({ line, key: key || '', msg: typeof code === 'string' ? lcSay(code, p) : code.msg }); if (!s || s[0] === '#') return;
    if (/^\[[^\]]*\]\s*(#.*)?$/.test(s)) return; // (a section: only for the reader's eye)
    const m = /^([A-Za-z_][\w-]*)\s*=\s*(.*)$/.exec(s), w = /[＝＃【]/.exec(s);
    if (!m) { if (w || /^[A-Za-z_][\w-]*\s*：/.test(s)) { const c = w ? w[0] : '：'; err('wide', { c, d: WIDE[c] }); } else err('line'); const at = /^[A-Za-z_][\w-]*/.exec(s); if (at) rows.push({ k: at[0], line, x: null }); return; } // (the setting it was about keeps its value)
    const k = m[1]; let r = m[2], x;
    if (/^["']/.test(r)) { const e = (r[0] === '"' ? /^("(?:[^"\\]|\\.)*")\s*(#.*)?$/ : /^('[^']*')\s*(#.*)?$/).exec(r); if (!e) { err('quote', {}, k); rows.push({ k, line, x: null }); return; }
      const inner = e[1].slice(1, -1); x = { v: r[0] === '"' ? inner.replace(/\\(.)/g, (_, c) => c === 'n' ? '\n' : c === 't' ? '\t' : c) : inner, raw: e[1] }; }
    else { r = r.replace(/\s*#.*$/, '').trim(); if (!r) { err('empty', { k }, k); rows.push({ k, line, x: null }); return; }
      const c = /[“”「」]/.exec(r); if (c) { err('wide', { c: c[0], d: '"' }, k); rows.push({ k, line, x: null }); return; }
      x = { v: r === 'true' ? true : r === 'false' ? false : /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(r) ? +r : r, raw: r }; }
    if (['format', 'version', 'look', 'name'].includes(k)) { if (!(k in head)) head[k] = { ...x, line }; return; }
    rows.push({ k, line, x });
  });
  if (head.format && head.format.v !== 'lyra-look') errs.push({ line: head.format.line, key: 'format', msg: lcSay('format') });
  if (head.version && +head.version.v > LCV) notes.push(lcTr('lc_newer', { v: head.version.raw }));
  let look = o.look || (head.look && LOOKS.includes(String(head.look.v).toLowerCase()) ? String(head.look.v).toLowerCase() : o.now || opt.look);
  if (head.look && !LOOKS.includes(String(head.look.v).toLowerCase())) errs.push({ line: head.look.line, key: 'look', msg: lcSay('look', { list: LOOKS.join(LANG === 'en' ? ', ' : '、'), v: head.look.raw }) });
  else if (head.look && o.look && String(head.look.v).toLowerCase() !== o.look) errs.push({ line: head.look.line, key: 'look', msg: lcSay('here', { look: lcName(o.look) }) });
  const used = lcUsed(look), set = {}, miss = new Set(), seen = {}, now = lcNow(look); let n = 0;
  for (const { k, line, x } of rows) {
    const e = (msg, kept) => errs.push({ line, key: k, msg: msg + (kept ? (/[。？.?]$/.test(msg) ? '' : LANG === 'en' ? '. ' : '。') + lcTr('lc_kept', { v: lcVal(kept, now[kept]) }) : '') });
    if (seen[k]) { if (x) e(lcSay('twice', { k, n: seen[k] })); continue; } seen[k] = line;
    if (!used.includes(k)) {
      if (LCSHARED.includes(k)) e(lcSay('shared', { k, cat: tr(LCWHERE[k] || 'lw_time') }));
      else if (Object.hasOwn(PDEF, k)) e(lcSay('other', { k, look: lcName(lcWho(k)[0]) }));
      else { const like = lcNear(k, used); const free = like && !rows.some(r => r.k === like); if (free) miss.add(like); if (x) e(like ? lcSay('like', { k, like }) : lcSay('key', { k }), free ? like : ''); }
      continue; }
    if (!x) { miss.add(k); const had = errs.find(q2 => q2.line === line); if (had) had.msg += (LANG === 'en' ? '. ' : '。') + lcTr('lc_kept', { v: lcVal(k, now[k]) }); continue; }
    const t1 = lcTake1(k, x); if (t1.bad) { miss.add(k); e(t1.bad, k); } else { set[k] = t1.v; n++; }
  }
  errs.sort((a, b) => a.line - b.line);
  return { look, name: head.name ? presetName(head.name.v) : '', set, miss: [...miss], errs, notes, n, whole: !!head.format && head.format.v === 'lyra-look' };
}
function lcApply(text, o = {}) { // a file's text onto its look: every line that is right, the default for the ones left out, the value it has for the ones that are wrong
  const r = lcParse(text, o); r.done = false; if (!r.n && !(r.whole && !r.errs.length)) { r.errs.unshift({ line: 0, key: '', msg: lcTr('lc_e_none') }); return r; } // (nothing to use: nothing changes)
  const now = lcNow(r.look), S = lcDefaults(r.look); for (const k of r.miss) S[k] = now[k]; Object.assign(S, r.set);
  if (r.look !== opt.look) setOpt('look', r.look);
  lcPut(r.look, S); panelSync(); r.done = true; return r;
}
const lcIsText = s => /^\s*(format\s*=\s*["']lyra-look["']|look\s*=)/m.test(String(s)); // (a look's file, by what is in it)
const lcFileName = (look, name) => `lyra-${look}${name ? '-' + name : ''}.toml`;
async function lcTakeFile(file) { // a .toml dropped onto the player: onto its look, and a word on what came of it
  const x = pwImport(file.name, await file.text()); if (!x) return; const e = x.r.errs.find(y => y.line);
  note(() => [file.name, x.said + (e ? ` · ${lcTr('lc_at', { n: e.line })}: ${e.msg}` : '')]);
}
if (!WE) Object.assign(window.lyraBridge, {
  // a look's settings as a file, for the MCP server and scripts. {} or { look }: its text; { text, name }: onto its look (done, the settings read, the lines
  // that were wrong); { reset: true }, { undo: true }: the defaults, the set before the last whole change. look: which one (else the look on screen)
  lookFile(a = {}) {
    const look = a.look === undefined ? opt.look : String(a.look).toLowerCase(); if (!LOOKS.includes(look)) throw new Error(`look should be one of ${LOOKS.join(', ')}`);
    const out = l => ({ look: l, on_screen: l === opt.look, text: lcWrite(l, undefined, { langs: ['en'], name: a.name }), changed: lcDiff(l), can_undo: lcCanUndo(l), shared: LCSHARED.slice() });
    if (a.text !== undefined) { const r = lcApply(a.text, { now: look }); if (r.done && a.name) presetSave(a.name);
      return { did: r.done ? 'read' : null, read: r.n, errors: r.errs.map(e => ({ line: e.line, setting: e.key || undefined, problem: e.msg })), notes: r.notes, ...out(r.look) }; }
    if (a.reset) { lcReset(look); return { did: 'reset', ...out(look) }; }
    if (a.undo) { const ok = lcUndo(look); return { did: ok ? 'undone' : null, ...out(look) }; }
    return out(look);
  } });
