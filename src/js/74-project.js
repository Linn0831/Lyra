// ---------- the project file (2026-12-16): one JSON file, format lyra-project with a version number, holding what a video of one
// song is made of: which song it is for (name, size, length, tempo: a reference; the audio itself is never in it), the settings, the
// phrases and sections set by hand / MCP / DAW markers, the lyrics with every language track and their notes, and the subject picture
// set by the user. Ctrl+S (Cmd+S) in the player saves it as "<song>.lyra.json"; dropping it onto the player (with its song, or after
// it) brings it all back; over MCP: lyra_project_save, lyra_project_open. Version 2 adds the timeline's cues (76-timeline.js); later
// versions add the scene and assets: a reader
// takes the parts it knows and says which it left, and a file from a newer Lyra is read as far as it goes ----------
const PRJV = 2, PRJSKIP = new Set(['lang', 'hist']); // (the page's own language and the play history are the person's, not the project's)
let PRJQ = null; // a project dropped with its song: applied once that song has loaded
const b64of = async blob => { const b = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };
async function prjMake(o = {}) {
  if (!song) throw new Error('No song is open.');
  const B = window.lyraBridge, settings = {};
  for (const k in PDEF) if (!PRJSKIP.has(k)) settings[k] = opt[k];
  await lyrxLoad(song); const x = lyrxGet(song) || { tracks: {}, wanted: [] }, mv = LRCQ && !song.it ? { text: LRCQ, name: 'lrc', off: LY.cur ? LY.cur.off : 0 } : LYM.get(lyrKey(song));
  const lyrics = { wanted: x.wanted || [], main: mv && mv.text ? { name: mv.name || 'lyrics.lrc', text: mv.text, offset_ms: LY.cur ? LY.cur.off : +mv.off || 0, lang: x.main_lang || null, source: x.main_source || 'user', checked: !!x.main_checked } : null,
    tracks: Object.fromEntries(Object.entries(x.tracks || {}).map(([tag, t]) => [tag, { name: t.name, text: t.text, source: t.source, checked: !!t.checked, shift_ms: +t.off || 0 }])) };
  let subject = null;
  if (o.subject !== false && SUBJ.from === 'own' && SUBJ.blob && SUBJ.blob.size <= 8e6) subject = { name: SUBJ.name, type: SUBJ.blob.type || 'image/png', base64: await b64of(SUBJ.blob) };
  return { format: 'lyra-project', version: PRJV, saved: new Date().toISOString(),
    about: 'A Lyra project: the settings, phrases, lyrics, subject, timeline cues and texts for one song. The song itself is not in it: open the song, then this file.',
    song: { name: song.name, size: song.size || 0, duration: Math.round(song.dur * 1000) / 1000, bpm: Math.round(song.map.bpm * 1000) / 1000, meter: meter().label, first_downbeat: Math.round(barStart(0) * 1000) / 1000 },
    settings, phrases: B.phrases(), lyrics, subject, timeline: { cues: tlCues(song), texts: txList(song).slice() } };
}
async function prjApply(p) { // a project onto the open song: what it took, what it left, and whether the song looks like the one it was saved with
  if (!song) throw new Error('No song is open: open the song first, then the project.');
  if (!p || p.format !== 'lyra-project') throw new Error('Not a Lyra project file (format lyra-project).');
  const B = window.lyraBridge, took = [], left = [], notes = [];
  if (+p.version > PRJV) notes.push(`made by a newer Lyra (version ${p.version}); read as far as this one goes`);
  const ps = p.song || {}, same = ps.name === song.name && (!ps.size || !song.size || ps.size === song.size);
  if (!same) notes.push(`saved for ${ps.name || 'another song'}, opened on ${song.name}`);
  if (p.settings && typeof p.settings === 'object') { let n = 0; for (const [k, v] of Object.entries(p.settings)) if (k in PDEF && !PRJSKIP.has(k)) { setOpt(k, v); n++; } if (n) took.push('settings'); }
  if (p.phrases && p.phrases.format === 'lyra-phrases') { try { B.phraseImport({ text: JSON.stringify(p.phrases), name: 'project.phrases.json' }); took.push('phrases'); } catch (e) { notes.push('phrases: ' + e.message); } }
  const L = p.lyrics;
  if (L && typeof L === 'object') {
    const ops = [];
    if (L.main && L.main.text) { await B.lyricsImport({ text: L.main.text, name: L.main.name || 'lyrics.lrc', lang: 'main', source: L.main.source, checked: !!L.main.checked, ...(L.main.lang ? { main_lang: L.main.lang } : {}) });
      if (+L.main.offset_ms) ops.push({ op: 'offset', ms: +L.main.offset_ms }); }
    for (const [tag, t] of Object.entries(L.tracks || {})) { if (!t || !t.text || !LANGTAG.test(tag)) continue;
      await B.lyricsImport({ text: t.text, name: t.name || `lyrics.${tag}.lrc`, lang: tag, source: t.source, checked: !!t.checked }); if (+t.shift_ms) ops.push({ op: 'offset', lang: tag, ms: +t.shift_ms }); }
    if (Array.isArray(L.wanted)) ops.push({ op: 'wanted', langs: L.wanted.filter(w => LANGTAG.test(w)) });
    if (L.main && L.main.lang && !(L.main && L.main.text)) ops.push({ op: 'main_lang', value: L.main.lang });
    if (ops.length) await B.lyricsEdit({ ops });
    if (L.main || Object.keys(L.tracks || {}).length) took.push('lyrics');
  }
  if (p.timeline && Array.isArray(p.timeline.cues)) { try { B.timeline({ cues: p.timeline.cues }); took.push('timeline'); } catch (e) { notes.push('timeline: ' + e.message); } }
  if (p.timeline && Array.isArray(p.timeline.texts)) { try { B.texts({ texts: p.timeline.texts }); if (!took.includes('timeline')) took.push('timeline'); } catch (e) { notes.push('texts: ' + e.message); } }
  if (p.subject && p.subject.base64) { await B.subject({ base64: p.subject.base64, name: p.subject.name || 'subject', type: p.subject.type }); took.push('subject'); }
  for (const k of Object.keys(p)) if (!['format', 'version', 'saved', 'about', 'song', 'settings', 'phrases', 'lyrics', 'subject', 'timeline'].includes(k)) left.push(k);
  if (!panelEl.hidden) panelSync(); if (!phStripEl.hidden) phStripBuild();
  return { applied: took, left, same_song: same, notes };
}
async function prjSave() { // Ctrl+S: the project as a file to keep next to the song
  if (!song) { note(() => [tr('pj_title'), tr('pj_nosong')]); return; }
  const p = await prjMake(), u = URL.createObjectURL(new Blob([JSON.stringify(p, null, 1)], { type: 'application/json' })), l = document.createElement('a');
  l.href = u; l.download = `${stripExt(song.name).replace(/[\\/:*?"<>|]+/g, '_')}.lyra.json`; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  note(() => [tr('pj_title'), tr('pj_saved').replace('{name}', l.download)]);
}
async function prjTake(p, au) { // a project file dropped: onto the open song, or kept until its song (dropped with it, or opened next) has loaded
  if (au.length || !song) { PRJQ = p; if (!au.length) note(() => [tr('pj_title'), tr('pj_wait').replace('{name}', (p.song && p.song.name) || '?')]); return; }
  prjShow(await prjApply(p).catch(e => ({ error: e.message })));
}
async function prjPending(s) { // setSong: a project waiting for this song (after its own lyrics and phrase edits have loaded)
  if (!PRJQ || !s || (PRJQ.song && PRJQ.song.name && PRJQ.song.name !== s.name)) return;
  const p = PRJQ; PRJQ = null;
  for (let i = 0; i < 40 && !(LYM.has(lyrKey(s)) && LYX.has(lyrxKey(s))); i++) await new Promise(r => setTimeout(r, 50)); // (lyrFor and lyrxLoad read the browser's store first)
  await s.phrP; if (song !== s) return;
  prjShow(await prjApply(p).catch(e => ({ error: e.message })));
}
function prjShow(r) { note(() => [tr('pj_title'), r.error || tr('pj_opened').replace('{list}', r.applied.join(', ') || '-') + (r.notes.length ? ' · ' + r.notes.join(' · ') : '')]); }
const PJT = { en: { pj_title: 'PROJECT', pj_saved: 'saved as {name}', pj_opened: 'opened: {list}', pj_wait: 'open {name} to apply it', pj_nosong: 'open a song first' },
  'zh-Hans': { pj_title: '工程', pj_saved: '已存为 {name}', pj_opened: '已打开：{list}', pj_wait: '打开 {name} 后套用', pj_nosong: '先打开一首歌' },
  'zh-Hant': { pj_title: '工程', pj_saved: '已存為 {name}', pj_opened: '已開啟：{list}', pj_wait: '開啟 {name} 後套用', pj_nosong: '先開啟一首歌' },
  ja: { pj_title: 'プロジェクト', pj_saved: '{name} に保存しました', pj_opened: '読み込み：{list}', pj_wait: '{name} を開くと適用されます', pj_nosong: '先に曲を開いてください' } };
for (const l in I18N) Object.assign(I18N[l], PJT.en, PJT[l] || {});
if (!WE) Object.assign(window.lyraBridge, {
  // the project of the open song (subject: false leaves the picture out), and one applied to it
  project: o => prjMake(o || {}),
  projectLoad: o => prjApply(typeof o.text === 'string' ? JSON.parse(o.text.replace(/^﻿/, '')) : o.project) });
