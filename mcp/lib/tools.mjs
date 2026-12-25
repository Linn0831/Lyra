// The tools the server offers. Each tool checks its input, works through the player page (lib/player.mjs) and returns
// plain data, a short text, or pictures. Paths are checked against the allowed folders (lib/folders.mjs); nothing is deleted.
import fs from 'node:fs';
import path from 'node:path';
import { ToolError } from './mcp.mjs';
import { PAGE } from './player.mjs';
import { importCode } from './snippets.mjs';

import { LYR_EXT, SOURCES, isTag, langTag, lyricFiles, besideName, readStatus, writeStatus, opsFromStatus } from './lyrics.mjs';

export const SIZES = { 720: [1280, 720], 1080: [1920, 1080], 1440: [2560, 1440], 2160: [3840, 2160] };
// the frame of a size (its short side) in a shape: wide 16:9, tall 9:16 (phone videos), square 1:1
export const dims = (size, shape) => { const [w, h] = SIZES[size]; return shape === 'tall' ? [h, w] : shape === 'square' ? [h, h] : [w, h]; };
// a timeline cue (lyra_timeline)
const TLCUE = { type: 'object', properties: {
  at: { type: ['number', 'string', 'object'], description: 'Seconds (75.5), minutes:seconds ("1:15.5"), bar.beat.sixteenth ("17.1.1") or { bar: 17, beat: 1 }.' },
  set: { type: 'object', description: 'The settings this cue changes, e.g. { "particles": 0, "waterfall": 1, "shatter": 1.6 }.' },
  ramp_bars: { type: 'number', minimum: 0, maximum: 64, description: 'Glide the numbers in set over this many bars (0: change at the cue).' },
  label: { type: 'string', maxLength: 60 },
  transition: { type: 'string', enum: ['cut', 'fade', 'flash', 'wipe', 'iris', 'zoom', 'stars'], description: 'How the look changes at the cue: cut (default, at once), fade (cross-fade), flash (a light that fades, for a drop), wipe (a soft diagonal edge), iris (a circle opening from the middle), zoom (the old picture pushes towards the viewer and fades), stars (four-pointed stars open across the picture). With "reduce motion" on, every one is a fade.' },
  transition_bars: { type: 'number', minimum: 0.0625, maximum: 16, description: 'How long the transition takes, in bars (fractions too: 0.5). Default: fade, wipe, iris 1; flash, zoom 0.5; stars 2.' } }, required: ['at', 'set'], additionalProperties: false };
// a text on the picture (lyra_text)
const TXITEM = { type: 'object', properties: {
  at: { type: ['number', 'string', 'object'], description: 'Where it comes in: seconds (75.5), minutes:seconds ("1:15.5"), bar.beat.sixteenth ("17.1.1") or { bar: 17 }.' },
  text: { type: 'string', maxLength: 500, description: 'The words; up to 4 lines (\\n between them).' },
  bars: { type: 'number', minimum: 0.1, maximum: 64, description: 'How long it stays, in bars (default 4).' },
  seconds: { type: 'number', minimum: 0.1, maximum: 600, description: 'How long it stays, in seconds (instead of bars).' },
  place: { type: 'string', enum: ['lower', 'center', 'upper', 'top', 'bottom', 'left', 'right'], description: 'Where on the picture (default lower).' },
  size: { type: 'string', enum: ['S', 'M', 'L', 'XL'], description: 'Text size (default M).' },
  anim: { type: 'string', enum: ['fade', 'rise', 'type', 'scramble'], description: 'How it comes in: fade (default), rise, type (letter by letter) or scramble (letters settle out of noise).' },
  style: { type: 'string', enum: ['plain', 'wide', 'outline', 'glow'], description: 'plain (default), wide letter spacing, outline or glow.' },
  color: { type: 'string', description: 'fg (the theme\'s text colour, default), cyan, magenta, violet or #rrggbb.' } }, required: ['at', 'text'], additionalProperties: false };
const SHAPE = { type: 'string', enum: ['wide', 'tall', 'square'], description: 'wide (16:9, default), tall (9:16, for phone videos) or square (1:1). Tall and square show the middle of the picture, without the meters and readouts at the edges; in tall the cover disc (when it is in the corner) moves under it.' };
const SHAPE_TAG = { wide: '', tall: '_9x16', square: '_1x1' };

// what each setting does (the page gives the values; this gives the words)
export const HELP = {
  meter: 'time signature, such as 4/4, 3/4, 6/8 or 7/8', group: 'how the beats of a bar are grouped, such as 3+3 for 6/8 or 2+2+3 for 7/8',
  sub: 'steps per beat on the beat clock: 8, 16 or t (triplets)', bpm: 'tempo: auto (as detected) or a number from 40 to 300',
  offset: 'moves the first downbeat, in milliseconds', sens: 'sensitivity: how strongly the picture reacts (1 = as analysed, 2 = reacts to quieter sound)',
  shatter: 'how far the spectrum\'s pieces fly on a hit', travel: 'how far the pieces move outwards', frame: 'how strongly a kick tints the block frames',
  width: 'how wide the particles spread', idle: 'between hits, how many bars the spectrum stays broken and then whole (0: short bursts only)',
  meters: 'show the level meters', waves: 'show the waveforms', dbline: 'show the 0 dB dashes and label beside the waveforms (default look; off unless set)', bar: 'show the beat clock', loud: 'show the loudness readout', particles: 'show the particles',
  marks: 'show the corner marks (default look: the code strips at the top and the print marks at the foot; off unless set)', lang: 'language of the page\'s own text: auto (the browser\'s; English unless it is Chinese), en, zh-Hans or zh-Hant', waterfall: 'extra: spectrum waterfall', ring: 'extra: spectrum ring round the dial',
  scope: 'extra: vectorscope', disc: 'the record with the song\'s cover: corner (lower right), dial (inside the dial), behind (large, behind the spectrum) or off',
  dstyle: 'the record\'s look: picture (picture disc) or label (black vinyl with the cover as its label)', spin: 'the record\'s speed: auto, 33, 45, man (uses rpm) or 0',
  rpm: 'the record\'s speed when spin is man', dhole: 'show the record\'s spindle hole', dcap: 'show the song title beside the record', dsrc: 'the record\'s picture: cover (from the song) or image',
  lyr: 'show the lyrics (when the song has a lyrics file)', lshow: 'how many rows of lyrics show, 1 to 4 (the original, its reading, translations: see lorder)', lscale: 'the size of the lyrics rows under the first, 30 to 100 (% of it)', lorder: 'the order of the lyrics rows: language tags and main, sub (the file\'s own lines at the same time), reading (romaji, kana, pinyin tracks), comma-separated; empty: original, reading, translations', lpos: 'lyrics position: low (under the spectrum) or top', lsize: 'lyrics size: s, m or l',
  xfade: 'playlist crossfade in seconds (no effect here)', xfunit: 'playlist crossfade length in s (seconds, xfade) or bar (bars, xfbars) (no effect here)',
  xfbars: 'playlist crossfade length in bars of the ending song, 1 to 32, when xfunit is bar (no effect here)', xfdip: 'how many dB each song may dip at most during the crossfade, 0 to 60 (60: a full fade) (no effect here)', subj: 'the subject (the picture set with lyra_subject): on or off', subjsize: 'the subject\'s width on the 2560 px view, 200 to 2400', subjy: 'the subject\'s centre above (-) or below (+) the middle, -400 to 400 px', subjtint: 'the subject\'s colour: fg (one colour, the theme\'s ink) or own (its own colours)', subjpulse: 'how far the kick and the phrases push the subject, 0 to 1 (a drop pushes most)', g3: 'the 3D layer (WebGL2): on or off; stars, the spectrum (tilted rings, or strings on a lyre in the star look: g3form), and a glTF model set with lyra_3d', g3pos: 'where the 3D layer is drawn: back (behind the backdrop\'s lines) or front (over them, under the spectrum)', g3stars: 'stars in the 3D layer, 1 or 0', g3bars: 'the spectrum in the 3D layer, 1 or 0 (its shape: g3form)', g3form: 'the shape of the 3D layer\'s spectrum: auto or rings (five tilted rings turning round the middle, brighter with their bands; every look\'s own), or strings (seven strings on a lyre, ringing with their bands; the star look only, the rings elsewhere)', g3model: 'the model set with lyra_3d in the 3D layer, 1 or 0', g3dome: 'star look, 3D layer: the celestial grid (the pole up and to the left, the ecliptic in gold), 1 or 0', g3planet: 'star look, 3D layer: ringed planets near and far, 1 or 0', g3galaxy: 'star look, 3D layer: spiral galaxies near and far, 1 or 0', g3floor: 'default look, 3D layer: a grid floor under the rings, a ring of light out over it on each kick, 1 or 0', g3solids: 'default look, 3D layer: wireframe solids turning at depth, growing with their bands, 1 or 0', g3streaks: 'default look, 3D layer: streaks of light flying past, longer when loud, 1 or 0', g3candy: 'cute look, 3D layer: candy stars tumbling, hopping on the kick, 1 or 0', g3cplanet: 'cute look, 3D layer: striped candy planets, bobbing on the beat, 1 or 0', g3ribbon: 'cute look, 3D layer: ribbons near and far, across and aslant, waving with the mids, 1 or 0', g3yaw: 'the 3D camera\'s turn round the middle, -360 to 360 degrees', g3pitch: 'the 3D camera\'s height angle, -80 (from below) to 80 (from above) degrees', g3dist: 'the 3D camera\'s distance from the point it looks at, 2 to 60 units (the model is fitted to about 2.4 units round)', g3fov: 'the 3D camera\'s lens: the vertical field of view, 15 (long) to 110 (wide) degrees', g3h: 'the height of the point the 3D camera looks at, -10 to 10 units (the floor is 0)', g3spin: 'how far the 3D camera turns each bar, -45 to 45 degrees (0: still; follows the tempo)', g3push: 'how far the kick and each section\'s start push the 3D camera in, 0 to 2', g3amt: 'how strongly the 3D layer shows, 0 to 1', g3msize: 'the model\'s size, 0.1 to 10 times its fitted size', hist: 'play history (no effect here)', fx: 'picture effects (static, invert, blur, scan, glitch), such as blur@back:0.4;glitch:0.5; scope back is the background, logo the spectrum, all both (see pattern)',
  theme: 'dark (default) or light; the crystal look has day and night in one sky and takes no notice of it (it is kept for the other looks)',
  look: 'the whole look: default, cute (a pastel sky: day with the light theme, night with the dark one; its key visual is set with lyra_look), star (Lyra\'s own: the constellation Lyra on a night sky that turns slowly, an astrolabe spectrum and meteors on the hits; with the light theme a star chart) or crystal (a flight, always forward, along a crystal road that is the song: a dark valley, and open land at dawn in the loud sections)',
  kvfit: 'cute look: the key visual fills the view (full) or sits in a rounded card (card)', cspec: 'cute look: the spectrum: auto (a ring with no picture set, bars with one), ring, bars, both (the ring and the bars together) or off',
  cbadge: 'cute look: what the badge in the middle of the ring holds when no subject is set: moon (a crescent, the default) or candy (Lyra\'s cute logo, 星星糖); either one rocks beat by beat and hops on the kick',
  csparkle: 'cute look: how many stars twinkle and burst on the hits (0 to 1)', cbubble: 'cute look: how many bubbles rise (0 to 1; 0: none)', cinst: 'cute look: clouds shaped as instruments (quaver, clef, drum, lyre, keyboard, trumpet, bell, headphones) drifting across with the other clouds, far to near; 0 | 1, on by default', cnotes: 'cute look: candy notes rising out of the sea of clouds on some of the snare and hat hits, bigger for bigger hits; 0 | 1, on by default', kvmove: 'cute look: how far the key visual moves with the beat and the sections (0 to 1)',
  tspace: 'crystal look: the land the road runs through: auto (the loud sections are open land at dawn, the rest a valley of crystals at night), valley or open (all the way)', tspeed: 'crystal look: how fast the camera flies along the road (0.5 to 1.6; 1: 24 units a second)', tcrystal: 'crystal look: how tall the crystals beside the road, the spectrum, are (0 to 1.5; 0: none)',
  tquality: 'crystal look: lines of the 3D picture: auto (1080, fewer when frames come late) or 540, 720, 900, 1080, 1440; an export always draws every line', tstat: 'crystal look: on shows the frame rate and the picture size in a corner', tfall: 'crystal look: the waterfall on the road, a row of bars struck on each step of the beat grid that runs ahead of the camera into the distance: on (the default) or off',
  sspec: 'star look: the spectrum: astrolabe (hairlines round the middle inside a graduated ring), horizon (light rising from the horizon) or off', sstars: 'star look: how many stars (0 to 1)',
  smeteor: 'star look: how many meteors fly on the hits (0 to 1; 0: none)', sturn: 'star look: how fast the sky turns (0 to 1)',
  slyre: 'star look: how the constellation in the middle of the astrolabe is drawn with no subject: atlas (an old star atlas: the lyre figure in gold, seven strings, Greek letters), light (lines of light, a nebula, diffraction spikes), inlay (engraved strokes with a gold inlay, gem stars) or plain (Lyra\'s logo)',
  sbounce: 'star look: how much the waterfall jumps on the kicks, the near rows first and the far ones a moment later, the stars swelling with it (0 to 1; 0: none)',
  smove: 'star look: how much moves in the middle of the astrolabe with the beat: three stars on orbits, the alidade sweeping, a ring out on each kick, pointers stepping on the beat, a faint compass rose (0 to 1; 0: none)',
};

const r2 = v => Math.round(v * 100) / 100;
// the stars' 2400 points are for scripts, not for reading: an assistant gets their count (they stay in the saved file)
const slimMeta = m => m && m.layer3d && m.layer3d.stars && Array.isArray(m.layer3d.stars.points)
  ? { ...m, layer3d: { ...m.layer3d, stars: { ...m.layer3d.stars, points: `${m.layer3d.stars.points.length} points [x, y, z, palette index, seed]: in the saved file (save), or lyraBridge.data() in the page` } } } : m;

export function seconds(v, what = 'time') { // 12.5, "12.5", "1:05", "1:02:03.5"
  if (v === undefined || v === null || v === '') return undefined;
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  const p = String(v).trim().split(':').map(Number);
  if (!p.length || p.length > 3 || p.some(x => !Number.isFinite(x))) throw new ToolError(`${what} should be seconds (75.5) or minutes:seconds (1:15.5), not ${JSON.stringify(v)}.`);
  return p.reduce((a, x) => a * 60 + x, 0);
}
const clock = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const b64 = url => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
const frameName = (pattern, k) => pattern.replace(/#+/, m => String(k).padStart(m.length, '0'));
const stem = name => name.replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]+/g, '_').replace(/[. ]+$/, '') || 'song';

function range(a, dur) {
  let from = seconds(a.from, 'from'), to = seconds(a.to, 'to');
  from = Math.min(dur, Math.max(0, from || 0)); to = to === undefined ? dur : Math.min(dur, Math.max(0, to));
  if (to - from < 0.05) throw new ToolError(`The range ${r2(from)} s to ${r2(to)} s is empty (the song is ${r2(dur)} s long).`);
  return { from, to };
}

export function makeTools({ player, folders, repo, log = () => {} }) {
  const exportsDir = () => path.join(folders.first, 'lyra-exports');
  let opened = null; // the song opened last (its lyrics files and lyrics.json sit beside it)
  const lyrIn = (file, extra = {}) => { // a lyrics file into the page: its bytes, so any encoding the page reads works
    const buf = fs.readFileSync(file); if (buf.length > 2e6) throw new ToolError(`${path.basename(file)} is too large for a lyrics file.`);
    return player.bridge('return B.lyricsImport(a);', { base64: buf.toString('base64'), name: path.basename(file), ...extra });
  };
  const lyrSave = ly => { if (!opened) return null; try { return writeStatus(lyricFiles(opened).status, ly); } catch (e) { log(`lyrics.json not written: ${e.message}`); return null; } };
  let job = null; // the export running or last finished: { kind, state, done, total, message, out, error, result, t0, t1, stop, promise }

  const jobView = () => {
    if (!job) return { state: 'none', note: 'No export has been started since the server started.' };
    const el = ((job.t1 || Date.now()) - job.t0) / 1000, v = { kind: job.kind, state: job.state, output: job.out, elapsed_s: Math.round(el) };
    if (job.total) { v.frames_done = job.done; v.frames_total = job.total; v.percent = Math.floor(100 * job.done / job.total);
      if (job.state === 'running' && job.done > 2) v.left_s = Math.round(el / job.done * (job.total - job.done)); }
    if (job.message) v.progress = job.message;
    if (job.error) v.error = job.error;
    if (job.result) v.result = job.result;
    return v;
  };
  const busy = what => { if (job && job.state === 'running') throw new ToolError(`An export is running (${jobView().percent ?? '?'}% done), so ${what} has to wait. Check it with lyra_export_status, or cancel it there with cancel: true.`); };
  // a job: runs on after the tool returns; the tool waits up to `wait` seconds for it, sending progress while it waits
  async function startJob(kind, out, work, wait, progress) {
    busy('another export');
    const j = job = { kind, state: 'running', done: 0, total: 0, message: '', out, t0: Date.now(), stop: false };
    j.promise = (async () => {
      try { j.result = await work(j); j.state = j.stop ? 'cancelled' : 'done'; }
      catch (e) { j.state = j.stop ? 'cancelled' : 'failed'; if (!j.stop) { j.error = String(e && e.message || e); if (!(e instanceof ToolError)) log(`[lyra] ${kind} failed: ${e && e.stack || e}`); } }
      finally { j.t1 = Date.now(); }
    })();
    const until = Date.now() + Math.max(0, Math.min(55, wait)) * 1000;
    while (j.state === 'running' && Date.now() < until) {
      await Promise.race([j.promise, sleep(1000)]);
      if (j.total) progress(j.done, j.total, j.message || `${j.done} / ${j.total} frames`);
    }
    const v = jobView();
    if (v.state === 'running') v.next = 'The export goes on by itself. Call lyra_export_status in a while to see how far it is (it does not need to be watched).';
    return v;
  }

  const tools = [
    {
      name: 'lyra_files', title: 'List songs',
      description: 'Lists the songs (audio files) in the folders this server may use, newest first, and the folders themselves. Use it to find the path of a song before lyra_open. A song with a lyrics file of the same name next to it (.lrc, .srt, .ass) has lyrics (lyrics); files named like "My Song.ja-Latn.lrc" are its language tracks (lyric_languages); and where an assistant noted which languages the song should have (in "My Song.lyrics.json"), wanted and missing list them.',
      inputSchema: { type: 'object', properties: {
        folder: { type: 'string', description: 'Only look in this folder (inside an allowed folder). Default: all allowed folders.' },
        max: { type: 'integer', minimum: 1, maximum: 1000, description: 'At most this many songs (default 100).' } }, additionalProperties: false },
      annotations: { readOnlyHint: true, openWorldHint: false },
      async run(a) {
        const r = folders.songs(a.folder, a.max || 100);
        for (const s of r.songs) {
          const f = lyricFiles(s.path), st = readStatus(f.status), langs = Object.keys(f.langs);
          if (f.main) s.lyrics = f.main; if (langs.length) s.lyric_languages = langs;
          if (st && st.wanted && st.wanted.length) { const have = new Set([...langs, st.main && st.main.lang].filter(Boolean).map(x => x.toLowerCase())); s.wanted = st.wanted; s.missing = st.wanted.filter(w => !have.has(String(w).toLowerCase())); }
        }
        return { allowed_folders: folders.describe(), exports_go_to: exportsDir(), total_songs: r.total, songs: r.songs };
      },
    },
    {
      name: 'lyra_open', title: 'Open a song',
      description: 'Opens a song in the Lyra visualizer and analyses it (tempo, beats, bars, kicks, levels). Takes from a few seconds to a minute. Every other tool works on the song opened last. Its lyrics come with it: the file of the same name next to it (.lrc, .srt or .ass), its language tracks ("My Song.zh-Hans.lrc", "My Song.ja-Latn.srt" ...) and what "My Song.lyrics.json" notes about them (lyra_lyrics shows them).',
      inputSchema: { type: 'object', properties: {
        song: { type: 'string', description: 'Path of the audio file (mp3, wav, flac, ogg, m4a ...), inside an allowed folder. A relative path starts in the first allowed folder.' },
        lyrics: { type: 'string', description: 'Path of a lyrics file for it (.lrc, .srt or .ass; optional: by default the one of the same name next to the song).' } }, required: ['song'], additionalProperties: false },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      async run(a, { signal }) {
        busy('opening a song');
        const song = folders.song(a.song);
        const lf = lyricFiles(song), main = a.lyrics ? folders.file(a.lyrics, LYR_EXT, 'lyrics file') : lf.main, lrc = main && /\.lrc$/i.test(main) ? main : null;
        const st = await player.open(song, lrc, { signal }); opened = song;
        const r = { opened: song, lyrics: main || null, song: st.song };
        try { // the other lyrics files: a main .srt / .ass, the language tracks, then what lyrics.json noted
          if (main && !lrc) await lyrIn(main, { lang: 'main' });
          for (const [lang, f] of Object.entries(lf.langs)) await lyrIn(f, { lang });
          let ly = await player.bridge('return B.lyrics(a);', {}); const sf = readStatus(lf.status);
          if (sf) { const ops = opsFromStatus(sf, ly); if (ops.length) ly = await player.bridge('return B.lyricsEdit(a);', { ops }); }
          if (ly.tracks.length) r.lyric_languages = ly.tracks.map(t => t.lang);
          if (ly.missing.length) r.missing_languages = ly.missing;
        } catch (e) { r.lyrics_note = `The song is open, but its lyrics files were not all read: ${e.message}`; }
        r.next = 'lyra_song describes its structure; lyra_lyrics shows the lyrics and the languages; lyra_still shows a picture at a moment; lyra_video makes an MP4; lyra_export makes a PNG sequence with data for Blender, After Effects or Resolve.';
        return r;
      },
    },
    {
      name: 'lyra_song', title: 'Describe the song',
      description: 'Describes the open song\'s structure, from the analysis: tempo, meter, where the first downbeat is, every bar with its start time, energy (0 to 1) and number of strong kicks, sections of similar energy, and the bars where the energy rises sharply (drops, choruses). Use it to plan where things should happen. The figures are estimates.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      annotations: { readOnlyHint: true, openWorldHint: false },
      async run() {
        const st = await player.needSong(), s = st.song;
        const d = await player.bridge('return B.data(a);', { fps: 10, bands: 8, from: 0, to: s.duration });
        return summarise(d, s);
      },
    },
    {
      name: 'lyra_phrases', title: 'Read the phrases and sections',
      description: 'The open song\'s phrase file (format lyra-phrases): its sections (intro, build, drop, break, main, outro, with names such as "Drop 2"), its phrases (usually 8 bars), and every boundary with its time in seconds and as bar.beat.sixteenth, its kind (section or phrase), its confidence (0 to 1, for detected ones) and where it came from (auto = detected, manual = set by hand in the player, mcp = set by an AI with lyra_phrase_edit, cue = from DAW markers). Also the tempo, meter, bar length and downbeat. Check the low-confidence boundaries first when calibrating. With at: where that moment sits (section, phrase, bar in the phrase).',
      inputSchema: { type: 'object', properties: { at: { type: ['number', 'string'], description: 'A time: seconds (75.5), minutes:seconds ("1:15.5") or a place on the beat clock as bar.beat.sixteenth ("17.1.1" = the downbeat of bar 17; bar 1 is the bar of the first downbeat).' } }, additionalProperties: false },
      annotations: { readOnlyHint: true, openWorldHint: false },
      async run(a) {
        await player.needSong();
        if (a.at !== undefined) return player.bridge('return B.at(a);', { t: a.at });
        return player.bridge('return B.phrases();');
      },
    },
    {
      name: 'lyra_phrase_edit', title: 'Calibrate the phrases',
      description: 'Corrects the open song\'s phrases and sections, like the phrase strip in the player (key M). Give a list of operations, applied in order; boundaries you set or change are kept when the song is detected again, and deleted ones stay deleted. Name a boundary by id (from lyra_phrases) or by at (a time; the nearest boundary within a bar). Times snap to the nearest bar line unless snap is "beat", "step" (a sixteenth) or "none". Operations: {op:"add", t, kind:"section"|"phrase", role?, label?, snap?}; {op:"move", id|at, t, snap?}; {op:"delete", id|at}; {op:"set", id|at, kind?, role?, label?}; {op:"downbeat", t} (a bar starts on the beat nearest t; t:"auto" undoes); {op:"phrase_bars", bars: 2|4|8|16|"auto"}; {op:"redetect"}; {op:"reset"} (drops every edit). Roles: intro, build, drop, break, main, outro. Returns the phrase file after the edits.',
      inputSchema: { type: 'object', properties: { ops: { type: 'array', minItems: 1, maxItems: 200, items: { type: 'object', properties: {
        op: { type: 'string', enum: ['add', 'move', 'delete', 'set', 'downbeat', 'phrase_bars', 'redetect', 'reset'] },
        id: { type: 'string' }, at: { type: ['number', 'string'] }, t: { type: ['number', 'string'], description: 'A time: seconds (75.5), minutes:seconds ("1:15.5") or a place on the beat clock as bar.beat.sixteenth ("17.1.1" = the downbeat of bar 17; bar 1 is the bar of the first downbeat).' },
        kind: { type: 'string', enum: ['section', 'phrase'] }, role: { type: 'string', enum: ['intro', 'build', 'drop', 'break', 'main', 'outro'] }, label: { type: 'string', maxLength: 60 },
        snap: { type: 'string', enum: ['bar', 'beat', 'step', 'none'] }, bars: { type: ['integer', 'string'] } }, required: ['op'], additionalProperties: false } } }, required: ['ops'], additionalProperties: false },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      async run(a) { await player.needSong(); return player.bridge('return B.phraseEdit(a);', { ops: a.ops }); },
    },
    {
      name: 'lyra_phrase_import', title: 'Import phrases or DAW markers',
      description: 'Brings boundaries into the open song from a file: a phrase file exported from Lyra (.phrases.json, format lyra-phrases: its boundaries set by hand, by MCP or from markers are kept) or a cue-midi script from a DAW (.mid with markers named INTRO, BUILD, DROP, BREAK, OUTRO or any other name, or its .json form; each marker becomes a section from "cue"). Returns the phrase file.',
      inputSchema: { type: 'object', properties: { file: { type: 'string', description: 'Path of the .json, .mid or .midi file, inside an allowed folder.' } }, required: ['file'], additionalProperties: false },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      async run(a) {
        await player.needSong();
        const f = folders.file(a.file, ['.json', '.mid', '.midi'], 'phrase or cue file'), buf = fs.readFileSync(f);
        return player.bridge('return B.phraseImport(a);', /\.json$/i.test(f) ? { text: buf.toString('utf8'), name: path.basename(f) } : { base64: buf.toString('base64'), name: path.basename(f) });
      },
    },
    {
      name: 'lyra_lyrics', title: 'Read the lyrics',
      description: 'The open song\'s lyrics: the main file (its name, language, offset, line count, where it came from, checked or not), its language tracks (the same for each, with its shift), which languages the song should have (wanted) and which of them are missing, and how they show (lshow rows, lorder order, lscale size of the rows under the first, lsize). With lines: every line with its time in seconds and as bar.beat.sixteenth, its text, the language tracks\' text under it, and the rows that show. Lyra never fetches lyrics from the web; the resource lyra://docs/lyrics (bridge/LYRICS.md) says how to add the missing ones and time them.',
      inputSchema: { type: 'object', properties: { lines: { type: 'boolean', description: 'true: also every line (for checking timing or translating).' } }, additionalProperties: false },
      annotations: { readOnlyHint: true, openWorldHint: false },
      async run(a) { await player.needSong(); return player.bridge('return B.lyrics(a);', { lines: !!a.lines }); },
    },
    {
      name: 'lyra_lyrics_import', title: 'Add lyrics or a language',
      description: 'Adds lyrics to the open song, as its main lyrics (lang "main") or as a language track (lang: a tag such as ja, zh-Hans, en, ko, or ja-Latn for romaji, ja-Hrkt for kana): from a file (.lrc, .srt, .ass) or from text in .lrc form ("[01:02.50]a line", one per line). Lyrics you have only as words, without times: give them as text with draft: true, and the player\'s lyrics-timing tab (K) opens with them, where the person presses Enter as each line starts and applies (lyra_lyrics then shows the times). Say where it came from with source: user (the user\'s own file), transcribed (speech to text, or typed from the audio) or translated (an AI translation). A line goes under the main line nearest in time. Text is also saved beside the song as "My Song.<lang>.lrc" (save: false to skip; overwrite: true to replace a file of that name), and the song\'s "My Song.lyrics.json" records the language and source, so lyra_open brings it back. Never fetch lyrics from the web for this: use the user\'s files, or transcribe or translate yourself, and keep a translation of someone else\'s song for the user\'s own viewing unless its author agreed.',
      inputSchema: { type: 'object', properties: {
        file: { type: 'string', description: 'Path of the lyrics file (.lrc, .srt, .ass), inside an allowed folder.' },
        text: { type: 'string', maxLength: 400000, description: 'The lyrics in .lrc form, instead of a file.' },
        lang: { type: 'string', description: 'main, or a language tag (ja, zh-Hans, en, ja-Latn ...). Default for a file: the tag in its name ("Song.en.srt" -> en), else main.' },
        source: { type: 'string', enum: SOURCES }, checked: { type: 'boolean', description: 'true: a person has checked it.' },
        main_lang: { type: 'string', description: 'The main lyrics\' language (a tag), so missing languages are reckoned right.' },
        save: { type: 'boolean', description: 'With text: save it beside the song (default true).' }, overwrite: { type: 'boolean' },
        draft: { type: 'boolean', description: 'With text: lyrics without times (one lyric line per line; "m:ss<Tab>words" or .lrc lines may carry times already) wait in the player\'s lyrics-timing tab (K) for the person to tap the times while the song plays; nothing is saved until they apply it.' } }, additionalProperties: false },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      async run(a) {
        await player.needSong();
        if (!a.file === (a.text === undefined)) throw new ToolError('Give file or text (one of them).');
        const lang = a.lang === undefined ? undefined : a.lang === 'main' || a.lang === '' ? 'main' : langTag(a.lang);
        if (lang && lang !== 'main' && !isTag(lang)) throw new ToolError(`Not a language tag: ${a.lang} (like ja, zh-Hans, en, ko, ja-Latn).`);
        if (a.draft) { // (for a person to time: nothing saved, no source recorded yet)
          if (a.text === undefined) throw new ToolError('draft takes text (the lyric lines), not a file.');
          return await player.bridge('return B.lyricsDraft(a);', { text: a.text, lang: lang === 'main' || !lang ? '' : lang });
        }
        const extra = { ...(lang ? { lang } : {}), ...(a.source ? { source: a.source } : {}), checked: !!a.checked, ...(a.main_lang ? { main_lang: langTag(a.main_lang) } : {}) };
        let ly, saved = null;
        if (a.file) ly = await lyrIn(folders.file(a.file, LYR_EXT, 'lyrics file'), extra);
        else { // (where it will be saved is checked first, so a refusal leaves the player as it was)
          if (a.save !== false && opened) saved = folders.out(besideName(opened, lang === 'main' || !lang ? '' : lang), '.lrc', !!a.overwrite, 'lyrics file');
          ly = await player.bridge('return B.lyricsImport(a);', { text: a.text, name: `lyrics.${lang && lang !== 'main' ? lang + '.' : ''}lrc`, ...extra });
          if (saved) fs.writeFileSync(saved, a.text.replace(/\r?\n/g, '\n').trimEnd() + '\n');
        }
        const status = lyrSave(ly);
        return { ...ly, ...(saved ? { saved } : {}), ...(status ? { status_file: status } : {}) };
      },
    },
    {
      name: 'lyra_lyrics_edit', title: 'Calibrate the lyrics',
      description: 'Corrects the open song\'s lyrics and notes about them. Operations, applied in order (lang: a track\'s tag; left out or "main": the main lyrics): {op:"shift", lang?, by: seconds | beats | bars} moves every line later (+) or earlier (-); {op:"offset", lang?, ms} sets the shift outright; {op:"set", lang?, i, text?, t?} changes line i (from lyra_lyrics with lines; t in seconds, "m:ss" or bar.beat.sixteenth); {op:"source", lang?, value: user|transcribed|translated}; {op:"checked", lang?, value}; {op:"main_lang", value}; {op:"wanted", langs: [tags]} (the languages the song should have); {op:"remove", lang}; {op:"export", lang?, format: lrc|srt|ass} writes the file to the exports folder (beside: true writes it next to the song instead, as "My Song.<lang>.<format>"). Shifts, sources, checks and wanted languages are kept in "My Song.lyrics.json"; text changed with set lives in this session until it is exported.',
      inputSchema: { type: 'object', properties: { ops: { type: 'array', minItems: 1, maxItems: 500, items: { type: 'object', properties: {
        op: { type: 'string', enum: ['shift', 'offset', 'set', 'source', 'checked', 'main_lang', 'wanted', 'remove', 'export'] },
        lang: { type: 'string' }, by: { type: 'number' }, beats: { type: 'number' }, bars: { type: 'number' }, ms: { type: 'number' },
        i: { type: 'integer', minimum: 0 }, text: { type: 'string', maxLength: 2000 }, t: { type: ['number', 'string'] },
        value: { type: ['string', 'boolean'] }, langs: { type: 'array', items: { type: 'string' }, maxItems: 40 },
        format: { type: 'string', enum: ['lrc', 'srt', 'ass'] } }, required: ['op'], additionalProperties: false } },
        beside: { type: 'boolean', description: 'Exports go next to the song instead of the exports folder.' }, overwrite: { type: 'boolean' } }, required: ['ops'], additionalProperties: false },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      async run(a) {
        await player.needSong();
        const ops = a.ops.map(o => o.lang && o.lang !== 'main' ? { ...o, lang: langTag(o.lang) } : o);
        for (const o of ops) if (o.lang && o.lang !== 'main' && !isTag(o.lang)) throw new ToolError(`Not a language tag: ${o.lang}.`);
        const { files, ...ly } = await player.bridge('return B.lyricsEdit(a);', { ops });
        const written = [];
        for (const [k, text] of Object.entries(files || {})) {
          const [lang, fmt] = [k.slice(0, k.lastIndexOf('.')), k.slice(k.lastIndexOf('.') + 1)], tag = lang === 'main' ? '' : lang;
          const target = a.beside && opened ? besideName(opened, tag, '.' + fmt) : path.join(exportsDir(), path.basename(besideName(opened || 'lyrics.x', tag, '.' + fmt)));
          const f = folders.out(target, '.' + fmt, !!a.overwrite, 'lyrics file'); fs.writeFileSync(f, text); written.push(f);
        }
        const status = lyrSave(ly);
        return { ...ly, ...(written.length ? { written } : {}), ...(status ? { status_file: status } : {}) };
      },
    },
    {
      name: 'lyra_timeline', title: 'Read or set the timeline cues',
      description: 'The open song\'s timeline: cues that change the look at a place in the song, laid over the settings for every frame drawn (playing, lyra_still, lyra_video, lyra_export, lyra_xfd); the settings themselves stay as they are, and the last cue before a time holds until the next. A cue is { at, set, ramp_bars, label, transition, transition_bars }: at is a place on the beat clock ("17.1.1" or { bar: 17 }, bar 1 = the bar of the first downbeat, so the cue follows the tempo and offset when they are set again), minutes:seconds or seconds; set is the settings it changes (only the look: the show switches such as particles, waterfall, ring, scope, lyr; the numbers shatter, travel, frame, subjsize, subjy, subjpulse, lshow, lscale; the choices lpos, lsize, disc, dstyle, subj, subjtint; fx); ramp_bars glides the numbers from the value before over that many bars. transition (fade, flash, wipe, iris, zoom, stars) changes the whole look with a transition over transition_bars bars instead of a cut, for a drop or a new section. With no arguments it reads them; cues replaces them all, add appends, remove takes them out by index, clear removes them all. Answers each cue with its time in seconds and as bar.beat.sixteenth. Kept per song in the browser and in the project file (lyra_project_save).',
      inputSchema: { type: 'object', properties: {
        cues: { type: 'array', maxItems: 200, items: TLCUE, description: 'Replace all cues with these.' },
        add: { type: 'array', maxItems: 200, items: TLCUE, description: 'Append these cues.' },
        remove: { type: 'array', items: { type: 'integer', minimum: 0 }, description: 'Indexes (as answered) of cues to take out.' },
        clear: { type: 'boolean', description: 'true: remove every cue.' } },
        additionalProperties: false },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      async run(a) { await player.needSong(); return player.bridge('return B.timeline(a);', a); },
    },
    {
      name: 'lyra_text', title: 'Read or set the texts on the picture',
      description: 'The open song\'s text layer: words shown on the picture at a place in the song, for a title, a credit, a section name or a line between the lyrics. Drawn into every frame (playing, lyra_still, lyra_video, lyra_export, lyra_xfd), inside the part of the picture the shape shows (wide, tall or square), with the effects over them. A text is { at, text, bars | seconds, place, size, anim, style, color }: at is a place on the beat clock ("17.1.1" or { bar: 17 }; it follows the tempo and offset when they are set again), minutes:seconds or seconds; it stays bars (default 4) or seconds, comes in by anim and fades out at its end. With no arguments it reads them; texts replaces them all, add appends, remove takes them out by index, clear removes them all. Answers each text with its start and end in seconds and its bar.beat.sixteenth, and the choices for each option. Kept per song in the browser and in the project file (lyra_project_save, as timeline.texts); people edit the same texts as lines in the player\'s timeline window (key K).',
      inputSchema: { type: 'object', properties: {
        texts: { type: 'array', maxItems: 200, items: TXITEM, description: 'Replace all texts with these.' },
        add: { type: 'array', maxItems: 200, items: TXITEM, description: 'Append these texts.' },
        remove: { type: 'array', items: { type: 'integer', minimum: 0 }, description: 'Indexes (as answered) of texts to take out.' },
        clear: { type: 'boolean', description: 'true: remove every text.' } },
        additionalProperties: false },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      async run(a) { await player.needSong(); return player.bridge('return B.texts(a);', a); },
    },
    {
      name: 'lyra_scene', title: 'Save or use a scene',
      description: 'A scene is a look and a timeline to use on any song (format lyra-scene): the look (the settings, without the song\'s tempo, meter, offset or the language), the timeline cues (lyra_timeline) and the texts (lyra_text). Give cues and texts an at by section role so the scene fits other songs: "drop" (every drop), "drop#2" (the second), "build#1-1" (a bar before the first build), "outro+2"; the roles are the sections\' roles from lyra_phrases (detected, or set with lyra_phrase_edit). Bars ("17.1.1") fit songs of a like shape; seconds fit only the song it was made on. save writes the scene as set now to a .json file (default: next to the song, "<name>.lyra-scene.json"); open reads one and uses it on the open song; scene uses one given inline. parts chooses what to use (look, cues, texts; default all): each part used replaces what the song had. A cue or text that does not fit the song (past its end) is left out and named in left. People save and use scenes from the player\'s timeline window (K) or by dropping the file on it.',
      inputSchema: { type: 'object', properties: {
        save: { type: 'boolean', description: 'true: save the scene as set now.' },
        name: { type: 'string', maxLength: 40, description: 'The scene\'s name (saving; default: the song\'s name).' },
        to: { type: 'string', description: 'Where to save it (a path ending in .json, inside an allowed folder).' }, overwrite: { type: 'boolean' },
        open: { type: 'string', description: 'Path of a .json scene file to use on the open song, inside an allowed folder.' },
        scene: { type: 'object', description: 'A scene to use, given inline: { format: "lyra-scene", version: 1, name, look, cues, texts }.' },
        parts: { type: 'array', items: { type: 'string', enum: ['look', 'cues', 'texts'] }, description: 'What to use (default all).' } },
        additionalProperties: false },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      async run(a) {
        const n = !!a.save + !!a.open + !!a.scene;
        if (n !== 1) throw new ToolError('Give one of save, open or scene.');
        const st = await player.needSong();
        if (a.save) {
          const sc = await player.bridge('return B.scene(a);', { name: a.name || '' });
          const to = a.to || path.join(opened ? path.dirname(opened) : exportsDir(), sc.name.replace(/[\\/:*?"<>|]+/g, '_') + '.lyra-scene.json');
          const f = folders.out(to, '.json', !!a.overwrite, 'scene file');
          fs.writeFileSync(f, JSON.stringify(sc, null, 1) + '\n');
          return { saved: f, name: sc.name, look: Object.keys(sc.look).length, cues: sc.cues.length, texts: sc.texts.length, song: st.song.file };
        }
        let sc = a.scene;
        if (a.open) { const f = folders.file(a.open, ['.json'], 'scene file');
          try { sc = JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { throw new ToolError(`${path.basename(f)} is not JSON: ${e.message}`); } }
        if (!sc || sc.format !== 'lyra-scene') throw new ToolError('Not a Lyra scene (format lyra-scene).');
        return player.bridge('return B.scene(a);', { use: sc, parts: a.parts });
      },
    },
    {
      name: 'lyra_preset', title: 'Save or use a look preset',
      description: 'A preset is a copy of one look\'s own settings (format lyra-preset; the look comes with it), without what every look shares (the song\'s tempo, meter and offset, sensitivity, the lyrics\' rows, the crossfade, the language), so it fits any song. Each look also has a settings file as text (.toml, format lyra-look: one setting a line with a note on what it takes; the repository\'s looks/ holds the three looks\' defaults to copy): save with a to that ends in .toml writes the look as set now that way, open reads one back onto its look. In such a file a line left out means the default; a line that is wrong is named with its number and that setting keeps its value. reset: true puts the look on screen (or reset: "cute") back to its defaults; undo: true takes back the last preset, file or reset. It is the same file people write from the settings window (P, "my presets", export) and read there, or by dropping it onto the player. save writes the look as set now under a name (default: lyra-exports/presets/<name>.lyra-preset.json); open reads a preset file and puts it on the player; preset puts one given inline on it ({ format: "lyra-preset", version: 1, name, settings }, or a bare { setting: value }); list shows the preset files in a folder (default: lyra-exports/presets and the open song\'s folder). Unknown settings are left out and values out of range made valid; used names the settings that were set. A scene (lyra_scene) is a look with timeline cues and texts; a preset is the look alone.',
      inputSchema: { type: 'object', properties: {
        save: { type: 'string', maxLength: 40, description: 'Save the look as set now under this name.' },
        to: { type: 'string', description: 'Where to save it (a path ending in .json, or in .toml for the look\'s settings file, inside an allowed folder).' }, overwrite: { type: 'boolean' },
        open: { type: 'string', description: 'Path of a preset file (.json) or a look\'s settings file (.toml) to put on the player, inside an allowed folder.' },
        preset: { type: 'object', description: 'A preset to put on the player, given inline.' },
        reset: { type: ['boolean', 'string'], description: 'true: the look on screen back to its defaults; or the look\'s name.' }, undo: { type: 'boolean', description: 'true: take back the last preset, settings file or reset.' },
        list: { type: 'boolean', description: 'true: list the preset files.' },
        folder: { type: 'string', description: 'With list: the folder to look in (inside an allowed folder).' } },
        additionalProperties: false },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      async run(a) {
        const n = (a.save !== undefined) + !!a.open + !!a.preset + !!a.list + !!a.reset + !!a.undo;
        if (n !== 1) throw new ToolError('Give one of save, open, preset or list (or reset, or undo).');
        const look = r => ({ look: r.look, changed_from_default: r.changed });
        if (a.reset || a.undo) { const r = await player.bridge('return B.lookFile(a);', a.undo ? { undo: true } : { reset: true, ...(typeof a.reset === 'string' ? { look: a.reset } : {}) }); return { did: r.did || 'nothing to undo', ...look(r) }; }
        if (a.open && /\.toml$/i.test(a.open)) { const f = folders.file(a.open, ['.toml'], 'settings file'), r = await player.bridge('return B.lookFile(a);', { text: fs.readFileSync(f, 'utf8') });
          if (!r.did) throw new ToolError(`${path.basename(f)} was not used: ${r.errors.map(e => (e.line ? `line ${e.line}: ` : '') + e.problem).join(' ')}`);
          return { read: path.basename(f), settings: r.read, ...look(r), ...(r.errors.length ? { wrong_lines: r.errors } : {}), ...(r.notes.length ? { notes: r.notes } : {}) }; }
        if (a.save !== undefined && /\.toml$/i.test(a.to || '')) { const f = folders.out(a.to, '.toml', !!a.overwrite, 'settings file'), r = await player.bridge('return B.lookFile(a);', { name: a.save });
          fs.writeFileSync(f, r.text); return { saved: f, ...look(r) }; }
        const fileName = nm => nm.replace(/[\\/:*?"<>|]+/g, '_') + '.lyra-preset.json';
        if (a.list) {
          const dirs = a.folder ? [folders.resolve(a.folder, 'folder')] : [path.join(exportsDir(), 'presets'), ...(opened ? [path.dirname(opened)] : [])];
          const presets = [], bad = [];
          for (const d of [...new Set(dirs)]) {
            let es; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { continue; }
            for (const e of es) {
              if (!e.isFile() || !/\.json$/i.test(e.name)) continue;
              const f = path.join(d, e.name); let o;
              try { o = JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); } catch (x) { if (/\.lyra-preset\.json$/i.test(e.name)) bad.push({ file: f, why: 'not JSON' }); continue; }
              if (!o || o.format !== 'lyra-preset') { if (/\.lyra-preset\.json$/i.test(e.name)) bad.push({ file: f, why: 'not format lyra-preset' }); continue; }
              const st = o.settings && typeof o.settings === 'object' && !Array.isArray(o.settings) ? o.settings : {};
              presets.push({ file: f, name: typeof o.name === 'string' ? o.name : e.name.replace(/(\.lyra-preset)?\.json$/i, ''), settings: Object.keys(st).length });
              if (presets.length >= 200) break;
            }
          }
          return { looked_in: [...new Set(dirs)], presets, ...(bad.length ? { not_read: bad } : {}) };
        }
        if (a.save !== undefined) {
          const r = await player.bridge('return B.presets({ save: a.name });', { name: a.save });
          const pr = r.preset, to = a.to || path.join(exportsDir(), 'presets', fileName(pr.name));
          const f = folders.out(to, '.json', !!a.overwrite, 'preset file');
          fs.writeFileSync(f, JSON.stringify(pr, null, 1) + '\n');
          return { saved: f, name: pr.name, settings: Object.keys(pr.settings).length, left_out: r.skipped };
        }
        let o = a.preset, from = 'preset';
        if (a.open) { const f = folders.file(a.open, ['.json'], 'preset file'); from = path.basename(f).replace(/(\.lyra-preset)?\.json$/i, '');
          try { o = JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { throw new ToolError(`${path.basename(f)} is not JSON: ${e.message}`); } }
        if (!o || typeof o !== 'object' || Array.isArray(o) || (o.format && o.format !== 'lyra-preset')) throw new ToolError(`Not a Lyra preset (format lyra-preset)${o && o.format ? `: this is ${o.format}${o.format === 'lyra-scene' ? ', use lyra_scene' : o.format === 'lyra-project' ? ', use lyra_project_open' : ''}` : ''}.`);
        const r = await player.bridge('return B.presets({ read: a.o, name: a.name, use: true });', { o, name: from });
        const asked = Object.keys(o.format ? o.settings || {} : o), left = asked.filter(k => !r.used.includes(k));
        return { name: r.did, used: r.used, ...(left.length ? { left_out: left, why: 'not a setting of that look (another look\'s, or one every look shares, such as the song\'s clock), or not a setting at all; see lyra_describe' } : {}) };
      },
    },
    {
      name: 'lyra_project_save', title: 'Save the project',
      description: 'Saves the open song\'s project as one JSON file (format lyra-project, versioned): which song it is for (name, size, length, tempo; the audio is not in it), every setting, the phrases and sections set by hand, by MCP or from markers, the lyrics with all language tracks and their notes, the subject picture set with lyra_subject (subject: false leaves it out), the timeline cues (lyra_timeline) and the texts (lyra_text). The player saves the same file with Ctrl+S and opens it when it is dropped onto it. Default: next to the song as "My Song.lyra.json".',
      inputSchema: { type: 'object', properties: { to: { type: 'string', description: 'Where to save it (a path ending in .json, inside an allowed folder). Default: next to the song.' },
        subject: { type: 'boolean', description: 'false: leave the subject picture out.' }, overwrite: { type: 'boolean' } }, additionalProperties: false },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      async run(a) {
        const st = await player.needSong();
        const to = a.to || (opened ? path.join(path.dirname(opened), stem(path.basename(opened)) + '.lyra.json') : path.join(exportsDir(), stem(st.song.file) + '.lyra.json'));
        const f = folders.out(to, '.json', !!a.overwrite, 'project file');
        const p = await player.bridge('return B.project(a);', { subject: a.subject !== false });
        fs.writeFileSync(f, JSON.stringify(p, null, 1) + '\n');
        return { saved: f, song: p.song, settings: Object.keys(p.settings).length, boundaries: (p.phrases.boundaries || []).length, lyrics: { main: !!p.lyrics.main, tracks: Object.keys(p.lyrics.tracks) }, subject: p.subject ? p.subject.name : null, cues: p.timeline && Array.isArray(p.timeline.cues) ? p.timeline.cues.length : 0, texts: p.timeline && Array.isArray(p.timeline.texts) ? p.timeline.texts.length : 0 };
      },
    },
    {
      name: 'lyra_project_open', title: 'Open a project',
      description: 'Opens a project file saved by lyra_project_save or the player (format lyra-project) and applies it to the song: settings, phrases, lyrics and their languages, subject, timeline cues and texts. If its song is not the open one and a file of that name is next to the project, that song is opened first. Says what it applied, what it left (parts from a newer Lyra) and whether the song looks like the one it was saved with.',
      inputSchema: { type: 'object', properties: { file: { type: 'string', description: 'Path of the .json project file, inside an allowed folder.' } }, required: ['file'], additionalProperties: false },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      async run(a, ctx) {
        const f = folders.file(a.file, ['.json'], 'project file'); let p;
        try { p = JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { throw new ToolError(`${path.basename(f)} is not JSON: ${e.message}`); }
        if (!p || p.format !== 'lyra-project') throw new ToolError(`${path.basename(f)} is not a Lyra project file (format lyra-project).`);
        const st = await player.status(), want = p.song && p.song.name, beside = want && path.join(path.dirname(f), path.basename(want));
        let openedNow = null;
        if (want && (!st.song || st.song.file !== path.basename(want)) && fs.existsSync(beside)) { await tools.find(t => t.name === 'lyra_open').run({ song: beside }, ctx); openedNow = beside; }
        await player.needSong();
        const r = await player.bridge('return B.projectLoad(a);', { project: p });
        return { ...r, ...(openedNow ? { opened: openedNow } : {}), project: f };
      },
    },
    {
      name: 'lyra_subject', title: 'Set the subject (logo)',
      description: 'Puts a picture in the middle of the view as the subject (a logo: PNG, WebP, JPEG or SVG; a transparent background works best), drawn with the logo layer: it follows the theme\'s colour or keeps its own (setting subjtint), and the kick and the phrases push it (subjpulse; a drop pushes most). Its size and height are the settings subjsize and subjy (lyra_set). Give file to set it, clear to go back to the page\'s own subject, or nothing to read what is shown.',
      inputSchema: { type: 'object', properties: { file: { type: 'string', description: 'Path of the picture, inside an allowed folder.' }, clear: { type: 'boolean', description: 'true: remove the picture set here.' } }, additionalProperties: false },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      async run(a) {
        if (a.file && a.clear) throw new ToolError('Give file or clear, not both.');
        if (!a.file) return player.bridge('return B.subject(a);', { clear: !!a.clear });
        const f = folders.file(a.file, ['.png', '.webp', '.jpg', '.jpeg', '.svg'], 'picture'), ext = path.extname(f).toLowerCase().slice(1);
        const type = { png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml' }[ext];
        return player.bridge('return B.subject(a);', { base64: fs.readFileSync(f).toString('base64'), name: path.basename(f), type });
      },
    },
    {
      name: 'lyra_3d', title: 'Set the 3D model, read the 3D camera',
      description: 'The 3D layer (WebGL2; turn it on with lyra_set g3=on): stars, the spectrum (tilted rings, or strings in the star look), more in the background (three things a look: g3dome, g3planet, g3galaxy; g3floor, g3solids, g3streaks; g3candy, g3cplanet, g3ribbon), and a model. Give model to set the model (glTF 2.0: a .glb, or a .gltf with its data inside; meshes of triangles with their base colour, colour texture and glow; its own node animations play with the song, skeletons (skins) included, without morph targets; no compressed meshes), fitted to the middle and standing on the floor (size: setting g3msize). clear removes it. at (seconds) reads where the camera is at that time of the open song. Always answers whether the layer is on, whether this browser draws it (and why not), the model (name, triangles, meshes, pictures, its skins if any, its animations by number and which one plays at that time) and the camera (eye, the point it looks at, lens, turn, height angle, distance). The camera is moved with the settings g3yaw, g3pitch, g3dist, g3fov, g3h, g3spin and g3push (lyra_set), and over the song with lyra_timeline cues (numbers glide over ramp_bars). The model\'s animation: g3anim loop (at its own speed), bars (one loop over g3abars bars) or off (still), g3clip the animation\'s number.',
      inputSchema: { type: 'object', properties: { model: { type: 'string', description: 'Path of a .glb or .gltf file, inside an allowed folder.' }, clear: { type: 'boolean', description: 'true: remove the model.' },
        at: { type: 'number', description: 'Read the camera at this time of the open song, in seconds.' } }, additionalProperties: false },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      async run(a) {
        if (a.model && a.clear) throw new ToolError('Give model or clear, not both.');
        const arg = { clear_model: !!a.clear, ...(a.at !== undefined ? { at: a.at } : {}) };
        if (a.model) { const f = folders.file(a.model, ['.glb', '.gltf'], 'model'); arg.model = { base64: fs.readFileSync(f).toString('base64'), name: path.basename(f) }; }
        return player.bridge('return B.g3(a);', arg);
      },
    },
    {
      name: 'lyra_look', title: 'Set the look and its key visual',
      description: 'Switches the whole look of the visualizer (look: default, or cute: a soft pastel sky with clouds, bubbles, stars, a candy-coloured spectrum and rounded lyrics; light theme = day sky, dark theme = night sky) and sets the cute look\'s key visual: an illustration of the user\'s own (PNG, JPEG or WebP) that fills the view or sits in a card (setting kvfit) and moves gently with the beat and the sections. With no picture the look draws its own sky. look star is Lyra\'s own: the constellation Lyra on a turning night sky (light theme: a star chart); its settings are sspec, sstars, smeteor and sturn. look crystal is a flight along a crystal road that is the song itself, always forward, through a dark valley in the quiet parts and out into the open at dawn in the loud ones, day and night in one sky (no light version); its settings are tspace, tspeed, tcrystal, tfall, tquality and tstat. The picture is kept in the page\'s browser profile. Each look has settings of its own, which come in with it. The look\'s other settings (kvfit, cspec, csparkle, cbubble, kvmove) are changed with lyra_set. Returns the look, the key visual and those settings.',
      inputSchema: { type: 'object', properties: { look: { type: 'string', enum: ['default', 'cute', 'star', 'crystal'], description: 'The look to switch to (default: unchanged).' },
        file: { type: 'string', description: 'Path of the key visual (PNG, JPEG or WebP), inside an allowed folder.' }, clear: { type: 'boolean', description: 'true: remove the key visual set here.' } }, additionalProperties: false },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      async run(a) {
        if (a.file && a.clear) throw new ToolError('Give file or clear, not both.');
        const o = { clear: !!a.clear }; if (a.look !== undefined) o.look = a.look;
        if (a.file) {
          const f = folders.file(a.file, ['.png', '.webp', '.jpg', '.jpeg'], 'picture'), ext = path.extname(f).toLowerCase().slice(1);
          Object.assign(o, { base64: fs.readFileSync(f).toString('base64'), name: path.basename(f), type: { png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg' }[ext] });
        }
        return player.bridge('return B.look(a);', o);
      },
    },
    {
      name: 'lyra_describe', title: 'List the settings',
      description: 'Lists every setting of the visualizer (look, tempo and meter, reactions, record disc, lyrics, effects) with its current value, default, what it takes and what it does, plus the layers, backgrounds, video sizes and data channels. Change settings with lyra_set.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      annotations: { readOnlyHint: true, openWorldHint: false },
      async run() {
        const d = await player.bridge('return B.describe();');
        for (const k in d.options) if (HELP[k]) d.options[k] = { about: HELP[k], ...d.options[k] };
        d.options.theme = { about: HELP.theme, value: d.theme, choices: d.themes };
        delete d.theme; delete d.themes;
        d.note = 'Settings last until the server stops. They apply to stills, videos and exports. Each look keeps its own values, except the settings shared by every look (kept says which): switch the look first, then set.';
        return d;
      },
    },
    {
      name: 'lyra_set', title: 'Change settings',
      description: 'Changes settings of the visualizer by name, for example {"settings": {"theme": "light", "sens": 1.5, "disc": "behind", "fx": "blur@back:0.4"}}. Names and allowed values: lyra_describe. Each look keeps its own settings (disc, 3D, spectrum ...), and the value goes to the look on screen; with look among the settings, that look is switched to first. A value out of range is brought into range; the result shows what each setting became and the names that were not taken.',
      inputSchema: { type: 'object', properties: { settings: { type: 'object', description: 'Setting names and their new values.', additionalProperties: { type: ['string', 'number', 'boolean'] } } }, required: ['settings'], additionalProperties: false },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      async run(a) {
        busy('changing settings');
        if (!a.settings || typeof a.settings !== 'object' || Array.isArray(a.settings)) throw new ToolError('settings should be an object of names and values.');
        const o = {}; for (const [k, v] of Object.entries(a.settings)) o[k] = typeof v === 'boolean' ? (v ? 1 : 0) : v;
        const r = await player.bridge('return B.set(a);', o);
        if (r.skipped.length) r.note = `Not settings of this visualizer (see lyra_describe): ${r.skipped.join(', ')}`;
        return r;
      },
    },
    {
      name: 'lyra_still', title: 'Picture at a moment',
      description: 'Draws the visualizer at a moment of the open song and shows it to you, so you can see what the current settings look like. Can also save it as a PNG.',
      inputSchema: { type: 'object', properties: {
        time: { type: ['number', 'string'], description: 'Seconds from the start (75.5) or minutes:seconds ("1:15.5").' },
        layers: { type: 'string', enum: ['all', 'logo', 'around'], description: 'all (default), logo (the spectrum in the middle only) or around (everything but it).' },
        background: { type: 'string', enum: ['solid', 'clear'], description: 'solid (default) or clear (transparent; shown to you on black).' },
        shape: SHAPE,
        save: { type: 'string', description: 'Also save it as this .png file (inside an allowed folder).' },
        width: { type: 'integer', minimum: 160, maximum: 3840, description: 'Width of the saved PNG in pixels (the height follows the shape; default 1920 wide, 1080 tall or square, 2160 at most for those).' },
        overwrite: { type: 'boolean', description: 'Replace the file if it exists (default false).' } }, required: ['time'], additionalProperties: false },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      async run(a) {
        busy('a picture');
        const s = (await player.needSong()).song, t = Math.min(s.duration, Math.max(0, seconds(a.time) ?? 0));
        const shape = a.shape || 'wide', o = { t, layers: a.layers || 'all', background: a.background || 'solid', shape };
        const out = a.save ? folders.out(a.save, '.png', a.overwrite, 'picture file') : null;
        const jpg = await player.bridge('return B.still(a);', { ...o, width: shape === 'wide' ? 960 : 540, type: 'jpeg' });
        if (out) fs.writeFileSync(out, b64(await player.bridge('return B.still(a);', { ...o, width: a.width || (shape === 'wide' ? 1920 : 1080), type: 'png' })));
        return { text: { time: r2(t), at: clock(t), shape, saved: out }, images: [{ data: jpg.slice(jpg.indexOf(',') + 1), mimeType: 'image/jpeg' }] };
      },
    },
    {
      name: 'lyra_data', title: 'Per-frame data',
      description: 'The numbers behind the picture for a range of the open song, one value per frame: beat and bar counters and phases, kick and hat hits, energy, bass and mid levels, a "break" signal, left and right levels, loudness and the spectrum bands; plus the times of beats, bars, kicks and hats. This is what drives animations in other programs (format: resource lyra://docs/data-format). Saved to a .json file when save is given; shown directly only for short ranges.',
      inputSchema: { type: 'object', properties: {
        from: { type: ['number', 'string'], description: 'Start (seconds or m:ss). Default: 0.' }, to: { type: ['number', 'string'], description: 'End. Default: the end of the song.' },
        fps: { type: 'number', minimum: 1, maximum: 240, description: 'Frames per second (default 30).' },
        bands: { type: 'integer', enum: [8, 16, 32, 64], description: 'Spectrum bands (default 16).' },
        camera: { type: 'boolean', description: 'Add the 3D camera, frame by frame (cam_x … cam_fov, and meta.camera with how to turn it into Blender\'s or After Effects\' axes), so a 3D scene there can follow the same moves. Default: only when the 3D layer is on (lyra_3d, setting g3).' },
        save: { type: 'string', description: 'Save it as this .json file (inside an allowed folder).' },
        overwrite: { type: 'boolean', description: 'Replace the file if it exists (default false).' } }, additionalProperties: false },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      async run(a) {
        const s = (await player.needSong()).song, { from, to } = range(a, s.duration), fps = a.fps || 30, bands = a.bands || 16, cm = a.camera === undefined ? {} : { camera: a.camera };
        if (a.save) {
          const out = folders.out(a.save, '.json', a.overwrite, 'data file');
          fs.writeFileSync(out, await player.bridge('return B.json(B.data(a));', { fps, from, to, bands, ...cm }));
          const info = await player.bridge('const d = B.data(a); return { meta: d.meta, events: { beats: d.events.beats.length, bars: d.events.bars.length, kicks: d.events.kicks.length, hats: d.events.hats.length } };', { fps, from, to, bands, ...cm });
          return { saved: out, ...info, meta: slimMeta(info.meta) };
        }
        const n = Math.round((to - from) * fps);
        if (n > 600) {
          const d = await player.bridge('const d = B.data(a); return { meta: d.meta, events: d.events };', { fps, from, to, bands, ...cm });
          return { ...d, meta: slimMeta(d.meta), note: `${n} frames are too many to show here: pass save to write them to a file, or ask for a shorter range or a lower fps (600 frames at most).` };
        }
        const d = await player.bridge('return B.data(a);', { fps, from, to, bands, ...cm }); return { ...d, meta: slimMeta(d.meta) };
      },
    },
    {
      name: 'lyra_video', title: 'Make an MP4 video',
      description: 'Makes an MP4 video (H.264 with the song\'s sound) of the open song or a part of it, with the current settings, as the player\'s own video export does. It runs on by itself: this waits up to `wait` seconds and then reports progress; check later with lyra_export_status. Videos are kept in memory until written, so very long 4K videos are refused.',
      inputSchema: { type: 'object', properties: {
        file: { type: 'string', description: 'The .mp4 file to write (inside an allowed folder). Default: <song>_<size>p<fps>.mp4 in the lyra-exports folder of the first allowed folder.' },
        from: { type: ['number', 'string'], description: 'Start (seconds or m:ss). Default: 0.' }, to: { type: ['number', 'string'], description: 'End. Default: the end of the song.' },
        size: { type: 'integer', enum: [1080, 1440, 2160], description: 'The picture\'s short side: 1080 (default; 1920x1080 wide, 1080x1920 tall), 1440 or 2160 (4K).' },
        shape: SHAPE,
        fps: { type: 'integer', enum: [30, 60], description: 'Frames per second (default 60).' },
        quality: { type: 'integer', minimum: 0, maximum: 3, description: '0 (smallest file) to 3 (best); default 1.' },
        lyrics: { type: 'boolean', description: 'Draw the lyrics if the song has them (default true).' },
        overwrite: { type: 'boolean', description: 'Replace the file if it exists (default false).' },
        wait: { type: 'number', minimum: 0, maximum: 55, description: 'Seconds to wait before answering (default 20).' } }, additionalProperties: false },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      async run(a, { progress }) {
        busy('a video');
        const s = (await player.needSong()).song, { from, to } = range(a, s.duration), size = a.size || 1080, fps = a.fps || 60, shape = a.shape || 'wide';
        const out = folders.out(a.file || path.join(exportsDir(), `${stem(s.file)}_${size}p${fps}${SHAPE_TAG[shape]}.mp4`), '.mp4', a.overwrite, 'video file');
        return startJob('video', out, async j => {
          const watch = setInterval(() => player.status().then(st => { if (st.video_message) j.message = st.video_message; const m = /(\d+)\s*\/\s*(\d+)/.exec(st.video_message || ''); if (m) { j.done = +m[1]; j.total = +m[2]; } }).catch(() => {}), 1000);
          let r; try { r = await player.bridge('return await B.video(a);', { size, shape, fps, from, to, quality: a.quality ?? 1, lyrics: a.lyrics === false ? 'off' : 'on' }); } finally { clearInterval(watch); }
          j.message = 'writing the file'; j.done = j.total = r.frames;
          const fd = fs.openSync(out, 'w');
          try { for (let p = 0; p < r.bytes; p += 8 << 20) fs.writeSync(fd, Buffer.from(await player.bridge('return await B.videoPart(a.p, a.n);', { p, n: 8 << 20 }), 'base64')); }
          finally { fs.closeSync(fd); }
          j.message = '';
          return { file: out, size: dims(size, shape).join('x'), mb: r2(r.bytes / 1048576), frames: r.frames, video: r.codec, audio: r.audio || 'none', seconds_taken: Math.round(r.seconds) };
        }, a.wait ?? 20, progress);
      },
    },
    {
      name: 'lyra_xfd', title: 'Make an XFD (cross-fade medley)',
      description: 'Makes an XFD, the cross-fade demo that previews an album or a set, as one MP4: a part of each song in turn, each fading into the next over a few bars, the picture following each song (its tempo, cover, title and lyrics) and switching halfway through each fade. Each song is opened first, as lyra_open does (it joins the player\'s playlist; its lyrics come with it). A part without from and to is the song\'s loudest stretch of `bars` bars, usually its hook; with only from (or at, a bar such as 17) it runs `bars` bars from there. People make the same XFD in the player\'s export panel (E). It runs on by itself like lyra_video: this waits up to `wait` seconds and then reports progress; check later with lyra_export_status.',
      inputSchema: { type: 'object', properties: {
        songs: { type: 'array', minItems: 2, maxItems: 16, description: 'The parts in order (a song may come more than once).', items: { type: 'object', properties: {
          song: { type: 'string', description: 'Path of the song file, inside an allowed folder.' },
          from: { type: ['number', 'string'], description: 'Start of the part in the song (seconds or m:ss). Default: the loudest stretch.' },
          at: { type: ['integer', 'string'], description: 'Instead of from: where the part starts on the song\'s beat clock, a bar (17: its downbeat) or bar.beat.sixteenth ("17.1.1"); m:ss works too. The part lasts bars bars from there.' },
          to: { type: ['number', 'string'], description: 'End of the part in the song.' },
          bars: { type: 'integer', minimum: 1, maximum: 64, description: 'Length in bars when from or to is not given (default 8).' } }, required: ['song'], additionalProperties: false } },
        fade_bars: { type: 'number', minimum: 0, maximum: 16, description: 'Bars each part fades into the next over (default 2; never more than a third of a part). 0: a cut.' },
        file: { type: 'string', description: 'The .mp4 file to write (inside an allowed folder). Default: <first song>_XFD_<size>p<fps>.mp4 in the lyra-exports folder of the first allowed folder.' },
        size: { type: 'integer', enum: [1080, 1440, 2160], description: 'The picture\'s short side: 1080 (default), 1440 or 2160 (4K).' },
        shape: SHAPE,
        fps: { type: 'integer', enum: [30, 60], description: 'Frames per second (default 60).' },
        quality: { type: 'integer', minimum: 0, maximum: 3, description: '0 (smallest file) to 3 (best); default 1.' },
        lyrics: { type: 'boolean', description: 'Draw the lyrics of the songs that have them (default true).' },
        overwrite: { type: 'boolean', description: 'Replace the file if it exists (default false).' },
        wait: { type: 'number', minimum: 0, maximum: 55, description: 'Seconds to wait before answering (default 20).' } }, required: ['songs'], additionalProperties: false },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      async run(a, ctx) {
        busy('an XFD');
        const list = Array.isArray(a.songs) ? a.songs : [];
        if (list.length < 2) throw new ToolError('An XFD needs two parts or more.');
        if (list.length > 16) throw new ToolError('An XFD takes 16 parts at most.');
        const files = list.map(x => folders.song(x.song));
        const size = a.size || 1080, fps = a.fps || 60, shape = a.shape || 'wide';
        const out = folders.out(a.file || path.join(exportsDir(), `${stem(path.basename(files[0]))}_XFD_${size}p${fps}${SHAPE_TAG[shape]}.mp4`), '.mp4', a.overwrite, 'video file');
        const open = tools.find(t => t.name === 'lyra_open');
        for (const f of [...new Set(files)].reverse()) await open.run({ song: f }, ctx); // (each joins the playlist; the first part's song is the one open at the end)
        const parts = list.map((x, k) => ({ name: path.basename(files[k]), ...(x.from !== undefined ? { from: seconds(x.from) } : x.at !== undefined ? { at: String(x.at) } : {}), ...(x.to !== undefined ? { to: seconds(x.to) } : {}), ...(x.bars ? { bars: x.bars } : {}) }));
        return startJob('video', out, async j => {
          const watch = setInterval(() => player.status().then(st => { if (st.video_message) j.message = st.video_message; const m = /(\d+)\s*\/\s*(\d+)/.exec(st.video_message || ''); if (m) { j.done = +m[1]; j.total = +m[2]; } }).catch(() => {}), 1000);
          let r; try { r = await player.bridge('return await B.xfd(a);', { parts, fade_bars: a.fade_bars ?? 2, size, shape, fps, quality: a.quality ?? 1, lyrics: a.lyrics === false ? 'off' : 'on' }); } finally { clearInterval(watch); }
          j.message = 'writing the file'; j.done = j.total = r.frames;
          const fd = fs.openSync(out, 'w');
          try { for (let p = 0; p < r.bytes; p += 8 << 20) fs.writeSync(fd, Buffer.from(await player.bridge('return await B.videoPart(a.p, a.n);', { p, n: 8 << 20 }), 'base64')); }
          finally { fs.closeSync(fd); }
          j.message = '';
          return { file: out, size: dims(size, shape).join('x'), seconds_long: r.duration, parts: r.parts, mb: r2(r.bytes / 1048576), frames: r.frames, video: r.codec, audio: r.audio || 'none', seconds_taken: Math.round(r.seconds) };
        }, a.wait ?? 20, ctx.progress);
      },
    },
    {
      name: 'lyra_export', title: 'Export frames and data',
      description: 'Exports a folder for After Effects, Blender, DaVinci Resolve or any video editor: numbered PNG frames (transparent background by default), the per-frame data (.json), a small info file and the sound (.wav). Bring it into a program with lyra_import_code. It runs on by itself: this waits up to `wait` seconds and then reports progress; check later with lyra_export_status.',
      inputSchema: { type: 'object', properties: {
        folder: { type: 'string', description: 'Folder to write into (inside an allowed folder; made if missing). Default: a new folder named after the song in the lyra-exports folder of the first allowed folder.' },
        from: { type: ['number', 'string'], description: 'Start (seconds or m:ss). Default: 0.' }, to: { type: ['number', 'string'], description: 'End. Default: the end of the song.' },
        size: { type: 'integer', enum: [720, 1080, 1440, 2160], description: 'The picture\'s short side: 720, 1080 (default), 1440 or 2160 (4K).' },
        shape: SHAPE,
        fps: { type: 'number', minimum: 1, maximum: 120, description: 'Frames per second (default 30).' },
        layers: { type: 'string', enum: ['all', 'logo', 'around'], description: 'all (default), logo (the spectrum in the middle only) or around (everything but it).' },
        background: { type: 'string', enum: ['clear', 'solid'], description: 'clear (transparent, default) or solid.' },
        bands: { type: 'integer', enum: [8, 16, 32, 64], description: 'Spectrum bands in the data (default 16).' },
        camera: { type: 'boolean', description: 'Add the 3D camera, frame by frame (cam_x … cam_fov, and meta.camera with how to turn it into Blender\'s or After Effects\' axes), so a 3D scene there can follow the same moves. Default: only when the 3D layer is on (lyra_3d, setting g3).' },
        words: { type: 'string', enum: ['in', 'apart'], description: 'in (default): the lyrics and the text layer are drawn into the frames. apart: they are left out of the frames, and the After Effects and Blender scripts set them as text of their own (editable, in the font chosen there) where the page draws them; the data always lists them (events.lyrics, events.texts, meta.words).' },
        overwrite: { type: 'boolean', description: 'Write into a folder that already has files (files of the same names are replaced). Default false.' },
        wait: { type: 'number', minimum: 0, maximum: 55, description: 'Seconds to wait before answering (default 20).' } }, additionalProperties: false },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      async run(a, { progress }) {
        busy('an export');
        const st = await player.needSong(), s = st.song, { from, to } = range(a, s.duration), fps = a.fps || 30, shape = a.shape || 'wide', [w, h] = dims(a.size || 1080, shape);
        const layers = a.layers || 'all', background = a.background || 'clear';
        const words = a.words === 'apart' ? 'apart' : 'in', pk = await player.bridge('return B.pack(a);', { fps, from, to, w, h, only: layers, clear: background === 'clear', bands: a.bands || 16, shape, words, ...(a.camera === undefined ? {} : { camera: a.camera }) });
        const dir = folders.outDir(a.folder || path.join(exportsDir(), pk.folder + SHAPE_TAG[shape]), a.overwrite);
        return startJob('frames', dir, async j => {
          j.total = pk.frames;
          fs.writeFileSync(path.join(dir, pk.names.data), pk.data); fs.writeFileSync(path.join(dir, pk.names.info), pk.info);
          j.message = 'writing the sound'; await player.audio(from, to, path.join(dir, pk.names.audio), s.sample_rate); j.message = '';
          await player.bridge('return B.begin(a);', { width: w, shape, layers, background, words });
          try {
            for (let k = 0; k < pk.frames && !j.stop; k++) {
              fs.writeFileSync(path.join(dir, frameName(pk.names.frames, k + 1)), b64(await player.bridge('return B.next(a.t);', { t: from + k / fps })));
              j.done = k + 1;
            }
          } finally { await player.bridge('B.end();').catch(() => {}); }
          return { folder: dir, frames: j.done, size: `${w}x${h}`, fps, files: pk.names, next: 'lyra_import_code gives the code that brings this folder into Blender, After Effects or DaVinci Resolve.' };
        }, a.wait ?? 20, progress);
      },
    },
    {
      name: 'lyra_export_status', title: 'Export progress',
      description: 'Shows how far the running export (lyra_video or lyra_export) is, or how the last one ended. With cancel: true it stops it (the files written so far stay).',
      inputSchema: { type: 'object', properties: { cancel: { type: 'boolean', description: 'Stop the running export.' }, wait: { type: 'number', minimum: 0, maximum: 55, description: 'Wait up to this many seconds for it to finish before answering (default 0).' } }, additionalProperties: false },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      async run(a, { progress }) {
        if (a.cancel && job && job.state === 'running') { job.stop = true; if (job.kind === 'video') await player.bridge('B.stop();').catch(() => {}); await Promise.race([job.promise, sleep(10000)]); }
        const until = Date.now() + Math.max(0, Math.min(55, a.wait || 0)) * 1000;
        while (job && job.state === 'running' && Date.now() < until) { await Promise.race([job.promise, sleep(1000)]); if (job.total) progress(job.done, job.total, job.message); }
        return jobView();
      },
    },
    {
      name: 'lyra_import_code', title: 'Code to import an export',
      description: 'Gives the code that brings a folder made by lyra_export into Blender, After Effects or DaVinci Resolve, to run with that program\'s own MCP server (its tool that runs Python or ExtendScript). Uses the tested scripts in the repository\'s bridge folder.',
      inputSchema: { type: 'object', properties: {
        app: { type: 'string', enum: ['blender', 'after_effects', 'resolve'] },
        export_folder: { type: 'string', description: 'The folder lyra_export wrote.' } }, required: ['app', 'export_folder'], additionalProperties: false },
      annotations: { readOnlyHint: true, openWorldHint: false },
      async run(a) {
        const dir = folders.resolve(a.export_folder, 'export folder');
        if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) throw new ToolError(`There is no folder at ${dir}.`);
        const info = fs.readdirSync(dir).find(n => n.endsWith('-info.json'));
        if (!info) throw new ToolError(`${dir} does not look like an export (no *-info.json in it). Make one with lyra_export.`);
        let meta = null; try { meta = JSON.parse(fs.readFileSync(path.join(dir, info), 'utf8')).meta; } catch (e) { /* shown without it */ }
        const r = importCode(repo, a.app, dir);
        if (meta) r.export = { title: meta.title, fps: meta.fps, frames: meta.frames, size: meta.files ? `${meta.files.width}x${meta.files.height}` : undefined };
        return r;
      },
    },
    {
      name: 'lyra_obs_source', title: 'OBS live source',
      description: 'Gives the settings for an OBS Browser source that plays a song live in the visualizer (transparent background by default), to send through an OBS MCP server\'s create-input tool (obs-websocket CreateInput) or to type into OBS by hand. The page comes from this server, so the source works while this server is running.',
      inputSchema: { type: 'object', properties: {
        song: { type: 'string', description: 'Path of the audio file (inside an allowed folder).' }, lyrics: { type: 'string', description: 'Path of an .lrc file for it (optional; one of the same name is found by itself).' },
        layers: { type: 'string', enum: ['all', 'logo', 'around'] }, background: { type: 'string', enum: ['clear', 'solid'], description: 'clear (default) or solid.' },
        settings: { type: 'object', description: 'Settings for the page, as in lyra_set (for example {"theme": "light", "sens": 1.5}).', additionalProperties: { type: ['string', 'number', 'boolean'] } },
        scene: { type: 'string', description: 'The OBS scene to add it to.' }, name: { type: 'string', description: 'The source\'s name (default "Lyra visualizer").' } }, required: ['song'], additionalProperties: false },
      annotations: { readOnlyHint: true, openWorldHint: false },
      async run(a) {
        const song = folders.song(a.song);
        let lrc = a.lyrics ? folders.file(a.lyrics, ['.lrc'], 'lyrics file') : null;
        if (!lrc) { const c = song.replace(/\.[^.]+$/, '.lrc'); if (fs.existsSync(c)) lrc = c; }
        await player.web_();
        const media = p => { const r = folders.rootOf(p); return `/media/${r.index}/${r.parts.map(encodeURIComponent).join('/')}`; };
        const q = new URLSearchParams({ src: media(song), play: '1', hud: '0' });
        if ((a.background || 'clear') === 'clear') q.set('bg', 'clear');
        if (a.layers && a.layers !== 'all') q.set('only', a.layers);
        if (lrc) q.set('lrc', media(lrc));
        for (const [k, v] of Object.entries(a.settings || {})) { if (!/^[a-z]+$/.test(k)) throw new ToolError(`${k} is not a setting name.`); q.set(k, typeof v === 'boolean' ? (v ? '1' : '0') : String(v)); }
        const url = `${player.origin}/${PAGE}?${q}`, port = +new URL(url).port;
        return { request: 'CreateInput', sceneName: a.scene || '<your scene>', inputName: a.name || 'Lyra visualizer', inputKind: 'browser_source',
          inputSettings: { url, width: 1920, height: 1080, fps_custom: true, fps: 60, reroute_audio: true, shutdown: false, restart_when_active: true }, sceneItemEnabled: true,
          notes: [`The page is served by this MCP server on port ${port}: the source shows nothing while the AI app (and with it this server) is closed.`,
            player.port && port === player.port ? 'The port stays the same next time.' : `The port can change when the server restarts; set LYRA_PORT in the server's config to keep it (see mcp/README.md).`,
            'reroute_audio sends the song\'s sound to OBS instead of the speakers. restart_when_active starts the song again whenever the source is shown.'] };
      },
    },
  ];

  const docs = (file, name, title, description) => ({ uri: `lyra://docs/${name}`, name, title, description, mimeType: 'text/markdown',
    read: () => fs.readFileSync(path.join(repo, 'bridge', file), 'utf8') });
  const resources = [
    docs('FOR-AI.md', 'for-ai', 'Using an export in Blender, After Effects, Resolve and OBS', 'For AI assistants: the steps and code for each program, with the other programs\' MCP servers.'),
    docs('DATA-FORMAT.md', 'data-format', 'The data format', 'What each channel and event in the per-frame data means.'),
    docs('LYRICS.md', 'lyrics', 'Lyrics in several languages', 'For AI assistants: where lyrics files go, adding the missing languages (never from the web), timing them by beats and bars.'),
  ];
  return { tools, resources, job: () => job, stopJob: () => { if (job && job.state === 'running') job.stop = true; } };
}

// lyra_song: the bars and sections from the data at 10 frames a second
export function summarise(d, s) {
  const ch = d.channels, fps = d.meta.fps, n = ch.energy.length, bars = d.events.bars, kicks = d.events.kicks;
  const rows = bars.map((t0, i) => {
    const t1 = i + 1 < bars.length ? bars[i + 1] : s.duration, a = Math.max(0, Math.round(t0 * fps)), b = Math.min(n, Math.max(a + 1, Math.round(t1 * fps)));
    let e = 0; for (let k = a; k < b; k++) e += ch.energy[k]; e /= Math.max(1, b - a);
    return { bar: i + 1, start: r2(t0), energy: r2(Math.min(1, e)), kicks: kicks.filter(([t, v]) => t >= t0 && t < t1 && v >= 0.5).length };
  });
  const level = e => e < 0.35 ? 'quiet' : e < 0.68 ? 'medium' : 'full';
  const sections = [];
  for (const r of rows) { const l = level(r.energy), last = sections[sections.length - 1];
    if (last && last.level === l) { last.to_bar = r.bar; } else sections.push({ level: l, from_bar: r.bar, to_bar: r.bar, start: r.start }); }
  for (let i = 1; i < sections.length; i++) { const x = sections[i]; if (x.to_bar - x.from_bar < 1 && i + 1 < sections.length) { sections[i - 1].to_bar = x.to_bar; sections.splice(i, 1); i--; } } // (a single odd bar joins the section before)
  for (let i = 1; i < sections.length; i++) if (sections[i].level === sections[i - 1].level) { sections[i - 1].to_bar = sections[i].to_bar; sections.splice(i, 1); i--; }
  for (const x of sections) { const rs = rows.slice(x.from_bar - 1, x.to_bar); x.energy = r2(rs.reduce((v, r) => v + r.energy, 0) / rs.length); }
  const rises = [];
  for (let i = 2; i < rows.length; i++) { const before = (rows[i - 1].energy + rows[i - 2].energy) / 2; if (rows[i].energy - before >= 0.22) rises.push({ bar: rows[i].bar, time: rows[i].start, at: clock(rows[i].start), energy_before: r2(before), energy: rows[i].energy }); }
  return { title: s.title, artist: s.artist, duration_s: s.duration, length: clock(s.duration), bpm: s.bpm, bpm_detected: s.bpm_auto, meter: s.meter, first_downbeat_s: s.first_downbeat, bar_count: rows.length,
    sections, rises, loudest_bars: [...rows].sort((x, y) => y.energy - x.energy).slice(0, 5).map(r => r.bar),
    bars_columns: ['bar', 'start_s', 'energy', 'strong_kicks'], bars: rows.map(r => [r.bar, r.start, r.energy, r.kicks]),
    note: 'Estimates from the analysis. Times are seconds from the start of the song. If the tempo or the bars look wrong, set bpm, meter or offset with lyra_set and ask again.' };
}
