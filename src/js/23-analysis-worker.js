// ---------- the whole-song analysis in a Web Worker (Linn 2026-12-16: "whole-song analysis in a Web Worker") ----------
// The analysis (20-analysis.js, analyseCoreG) takes a few seconds of a song's samples; on the page it froze the view while a
// song loaded, or ran in slices between frames for the playlist's next song. Here it runs on another thread: the page sends a copy
// of the samples, the worker sends the numbers back (moved, not copied), and the page adds what hangs on the settings
// (analyseFrom). Same functions, same numbers: the worker's script is the page's own functions, written out with String(fn).
// Where a worker can't start (no Worker, a page opened in a way the browser won't run one from, ?noworker), or it fails, the
// analysis runs on the page as before. One worker per song, ended when its song is done or no longer wanted (cancelled).
const ANA_FNS = () => [biquad, follow, peaks, tempo, track, foldScan, fitGrid, fftOf, bandsOf, loudness, analyseCoreG, anaMoved];
function anaWorkerSrc() { // the worker's script: the constants, the analysis' functions, a message handler
  return `// Lyra: the whole-song analysis (built by the page from its own functions)
const TAU = ${TAU}, HOP = ${HOP}, CLIPLVL = ${CLIPLVL}, BRATE = ${BRATE}, NBAND = ${NBAND};
const pct = ${pct};
const runG = ${runG};
${ANA_FNS().map(String).join('\n')}
self.onmessage = e => {
  const { id, chL, chR, sr, dur } = e.data;
  let r; try { r = runG(analyseCoreG(chL, chR || chL, sr, dur)); } catch (err) { self.postMessage({ id, err: String(err && err.stack || err) }); return; }
  self.postMessage({ id, r }, anaMoved(r));
};
`;
}
function anaMoved(o, out = new Set()) { // the typed arrays' buffers in a result (each once): moved to the page, not copied
  if (ArrayBuffer.isView(o)) out.add(o.buffer);
  else if (o && typeof o === 'object') for (const k in o) anaMoved(o[k], out);
  return Array.from(out);
}
const ANA = { url: null, bad: '', n: 0, via: '' }; // bad: why the worker is off for this page (then the page analyses); via: the last song's
function anaWorker() { // a new worker, or null (no worker here)
  if (ANA.bad) return null;
  try {
    if (WE) throw new Error('the wallpaper reads live sound');
    if (q.has('noworker')) throw new Error('?noworker');
    if (typeof Worker !== 'function') throw new Error('no Worker in this browser');
    if (!ANA.url) ANA.url = URL.createObjectURL(new Blob([anaWorkerSrc()], { type: 'text/javascript' }));
    return new Worker(ANA.url);
  } catch (err) { ANA.bad = String(err && err.message || err); return null; }
}
// a song's analysis off the page: the song (as analyse() gives it, with s.via = 'worker'), null once cancelled(), or what
// inPage() gives (the page's own analysis, s.via = 'page') when no worker can do it
async function analyseOff(buf, cancelled = () => false, inPage = () => analyse(buf)) {
  const w = anaWorker();
  if (w) {
    let r = null, stop = null;
    try {
      const L = buf.getChannelData(0).slice(), R = buf.numberOfChannels > 1 ? buf.getChannelData(1).slice() : null, id = ++ANA.n;
      r = await new Promise((ok, no) => {
        let done = false; const end = f => x => { if (!done) { done = true; f(x); } };
        const yes = end(ok), fail = end(no);
        w.onmessage = e => { const d = e.data || {}; if (d.id !== id) return; if (d.err) fail(new Error(d.err)); else yes(d.r); };
        w.onerror = e => { if (e && e.preventDefault) e.preventDefault(); ANA.bad = 'the worker would not start'; fail(new Error(ANA.bad)); };
        w.onmessageerror = () => fail(new Error('the worker\'s answer could not be read'));
        stop = () => yes(null);
        const poll = () => { if (done) return; if (cancelled()) stop(); else setTimeout(poll, 200); }; setTimeout(poll, 200);
        w.postMessage({ id, chL: L, chR: R, sr: buf.sampleRate, dur: buf.duration }, R ? [L.buffer, R.buffer] : [L.buffer]);
      });
    } catch (err) { r = undefined; if (q.has('trace')) console.log(`analysis worker: ${err && err.message || err}; analysing on the page`); }
    try { w.terminate(); } catch (e) {}
    if (r === null || cancelled()) return null;
    if (r) { const s = analyseFrom(buf, r); ANA.via = s.via = 'worker'; return s; }
  }
  const s = await inPage(); if (s) ANA.via = s.via = 'page';
  return s;
}
