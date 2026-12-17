// ---------- scenes (2026-12-17): a look and a timeline to use on any song. A scene file (format lyra-scene, versioned) holds the look
// (the settings a preset keeps: not the song's clock or the language), the timeline's cues and the texts. Cues and texts placed by
// section role ("drop", "build#1-1": a bar before the first build, "高潮") or by bar fit any song: the roles come from the phrase
// strip's sections, detected or set by hand; ones placed in seconds fit the song they were made on. Using a scene sets the parts
// chosen (look, cues, texts) and replaces what the song had there; a cue or text that does not fit the song (past its end) is left out
// and named. Saved and used from the timeline window (K), dropped onto the player, or over MCP (lyra_scene) ----------
const SCENEV = 1, SCENE_PARTS = ['look', 'cues', 'texts'];
const SCT = {
  en: { sc_save: 'save as scene', sc_use: 'use a scene…', sc_title: 'SCENE', sc_used: '“{name}”: {parts}', sc_left: '{n} left out (they do not fit this song): {why}', sc_bad: 'not a Lyra scene file', sc_nosong: 'open a song first, then the scene' },
  'zh-Hans': { sc_save: '存成场景', sc_use: '用一个场景…', sc_title: '场景', sc_used: '“{name}”：{parts}', sc_left: '{n} 条没用上（这首歌放不下）：{why}', sc_bad: '不是 Lyra 的场景文件', sc_nosong: '先打开一首歌，再用场景' },
  'zh-Hant': { sc_save: '存成場景', sc_use: '用一個場景…', sc_title: '場景', sc_used: '「{name}」：{parts}', sc_left: '{n} 條沒用上（這首歌放不下）：{why}', sc_bad: '不是 Lyra 的場景檔', sc_nosong: '先打開一首歌，再用場景' },
  ja: { sc_save: 'シーンとして保存', sc_use: 'シーンを使う…', sc_title: 'シーン', sc_used: '「{name}」：{parts}', sc_left: '{n} 件は使えませんでした（この曲に収まらない）：{why}', sc_bad: 'Lyra のシーンファイルではありません', sc_nosong: '先に曲を開いてからシーンを使ってください' },
};
for (const l in SCT) Object.assign(I18N[l], SCT[l]);
function sceneMake(name) { // the look, cues and texts as set now, as a scene
  if (!song) throw new Error('no song is open');
  const nm = presetName(name) || stripExt(song.name);
  return { format: 'lyra-scene', version: SCENEV, name: nm,
    about: 'A Lyra scene: a look (settings), timeline cues and texts to use on any song. Times by section role ("drop", "build#1-1") or bar ("17.1.1") fit other songs; times in seconds fit the song it was made on.',
    made_on: { name: song.name, duration: r3(song.dur) }, look: Object.fromEntries(presetKeys().map(k => [k, opt[k]])),
    cues: tlCues(song).map(c => ({ ...c })), texts: txList(song).map(c => ({ ...c })) };
}
function sceneUse(sc, parts = SCENE_PARTS) { // a scene onto the open song: { name, applied, cues, texts, left: [{ part, index, why }] }
  if (!song) throw new Error(tr('sc_nosong'));
  if (!sc || sc.format !== 'lyra-scene') throw new Error(tr('sc_bad'));
  parts = (Array.isArray(parts) && parts.length ? parts : SCENE_PARTS).filter(p => SCENE_PARTS.includes(p));
  const s = song, applied = [], left = [], fit = (list, check, part) => (Array.isArray(list) ? list : []).flatMap((c, index) => {
    try { return [check(c, s)]; } catch (e) { if (e instanceof TlError) { left.push({ part, index, why: e.message }); return []; } throw e; } });
  const cues = parts.includes('cues') ? fit(sc.cues, tlCheck, 'cues').slice(0, TLMAX) : null, texts = parts.includes('texts') ? fit(sc.texts, txCheck, 'texts').slice(0, TXMAX) : null;
  if (parts.includes('look') && sc.look && typeof sc.look === 'object') { presetUse(sc.look); applied.push('look'); }
  if (cues) { s.tl = cues; tlKeep(s); applied.push('cues'); }
  if (texts) { s.tx = texts; txKeep(s); applied.push('texts'); }
  if (+sc.version > SCENEV) left.push({ part: 'file', index: 0, why: `made by a newer Lyra (version ${sc.version}); read as far as this one goes` });
  if (typeof tlpBuild === 'function' && tlPanelEl && !tlPanelEl.hidden) { tlpVal = null; tlpBuild(); }
  return { name: String(sc.name || ''), applied, cues: cues ? cues.length : null, texts: texts ? texts.length : null, left };
}
function sceneSay(r) { // what using a scene did, in a line or two for a note
  const parts = r.applied.map(p => p === 'look' ? tr('pw_title').toLowerCase() : p === 'cues' ? `${tr('tl_cues')} ${r.cues}` : `${tr('tl_texts')} ${r.texts}`).join(' · ');
  return [tr('sc_title'), tr('sc_used').replace('{name}', r.name).replace('{parts}', parts) + (r.left.length ? ' · ' + tr('sc_left').replace('{n}', r.left.length).replace('{why}', r.left.slice(0, 2).map(x => x.why).join('; ')) : '')];
}
function sceneTake(o) { // a scene file dropped onto the player
  if (!song) { note(() => [tr('sc_title'), tr('sc_nosong')]); return; }
  try { const r = sceneUse(o); note(() => sceneSay(r)); } catch (e) { note(() => [tr('sc_title'), e.message]); }
}
function brScene(o = {}) { // make: { name } -> the scene as set now; use: a scene, parts -> what it did
  if (o.use) { try { return sceneUse(o.use, o.parts); } catch (e) { throw new Error(e.message); } }
  return sceneMake(o.name);
}
if (!WE) Object.assign(window.lyraBridge, { scene: brScene });
