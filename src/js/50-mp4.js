// ---------- MP4 writer (ISO BMFF, written for this page, MIT like the rest of the code): one H.264 track and one AAC or Opus track.
// Layout ftyp, mdat (64-bit size, patched at the end), moov; every sample is its own chunk (stsc 1/1), offsets in co64, so the file can
// be streamed to disk as it renders. The audio needs no edit list: the export feeds the encoder from in + its measured delay (see
// audioDelay), so the first decoded sample of real sound lands on the video's time of that sample in every player ----------
const bytesOf = x => x instanceof ArrayBuffer ? new Uint8Array(x.slice(0)) : new Uint8Array(x.buffer.slice(x.byteOffset, x.byteOffset + x.byteLength));
const mp4 = (() => {
  const te = new TextEncoder();
  const cat = parts => { let n = 0; for (const p of parts) n += p.length; const o = new Uint8Array(n); let k = 0; for (const p of parts) { o.set(p, k); k += p.length; } return o; };
  const U8 = (...a) => Uint8Array.from(a), U16 = v => U8(v >> 8 & 255, v & 255), U32 = v => U8(v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255);
  const U64 = v => cat([U32(Math.floor(v / 2 ** 32)), U32(v % 2 ** 32)]), str = s => te.encode(s);
  const box = (type, ...p) => { const b = cat(p); return cat([U32(b.length + 8), str(type), b]); };
  const full = (type, ver, flags, ...p) => box(type, U8(ver, flags >> 16 & 255, flags >> 8 & 255, flags & 255), ...p);
  const u32s = a => { const o = new Uint8Array(4 * a.length), d = new DataView(o.buffer); for (let i = 0; i < a.length; i++) d.setUint32(4 * i, a[i] >>> 0); return o; };
  const MATRIX = u32s([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000]);
  const desc = (tag, body) => cat([U8(tag, 0x80 | body.length >> 21 & 127, 0x80 | body.length >> 14 & 127, 0x80 | body.length >> 7 & 127, body.length & 127), body]);
  const COLR = { primaries: { bt709: 1, bt470bg: 5, smpte170m: 6, bt2020: 9, smpte432: 12 }, transfer: { bt709: 1, smpte170m: 6, 'iec61966-2-1': 13, linear: 8, pq: 16, hlg: 18 },
    matrix: { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6, 'bt2020-ncl': 9 } };
  function aacConfig(sr, ch) { // AAC-LC AudioSpecificConfig, when the encoder gave none
    const fi = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000].indexOf(sr);
    return U8(2 << 3 | fi >> 1, (fi & 1) << 7 | ch << 3);
  }
  function sampleEntry(tr) {
    if (tr.kind === 'video') {
      const c = tr.colorSpace, colr = c && c.primaries in COLR.primaries && c.transfer in COLR.transfer && c.matrix in COLR.matrix
        ? [box('colr', str('nclx'), U16(COLR.primaries[c.primaries]), U16(COLR.transfer[c.transfer]), U16(COLR.matrix[c.matrix]), U8(c.fullRange ? 0x80 : 0))] : [];
      return box('avc1', U8(0, 0, 0, 0, 0, 0), U16(1), U16(0), U16(0), u32s([0, 0, 0]), U16(tr.w), U16(tr.h), U32(0x480000), U32(0x480000), U32(0), U16(1),
        new Uint8Array(32), U16(0x18), U16(0xffff), box('avcC', tr.description), ...colr, box('pasp', U32(1), U32(1)));
    }
    const head = [U8(0, 0, 0, 0, 0, 0), U16(1), U32(0), U32(0), U16(tr.ch), U16(16), U16(0), U16(0), U32(tr.sr * 65536 >>> 0)];
    if (tr.codec === 'opus') { // dOps from the encoder's OpusHead (little-endian there, big-endian here); pre-skip 0: see the note above
      return box('Opus', ...head, box('dOps', U8(0, tr.ch), U16(0), U32(tr.sr), U16(0), U8(0)));
    }
    const asc = tr.description && tr.description.length ? tr.description : aacConfig(tr.sr, tr.ch);
    const dcd = desc(4, cat([U8(0x40, 0x15, 0, 0, 0), U32(tr.bitrate), U32(tr.bitrate), desc(5, asc)]));
    return box('mp4a', ...head, full('esds', 0, 0, desc(3, cat([U16(0), U8(0), dcd, desc(6, U8(2))]))));
  }
  function trak(tr, id, movDur) {
    const S = tr.samples, n = S.length, durMedia = S.reduce((a, s) => a + s.dur, 0), vid = tr.kind === 'video';
    const stts = []; for (const s of S) { const l = stts[stts.length - 1]; if (l && l[1] === s.dur) l[0]++; else stts.push([1, s.dur]); }
    const ctts = []; for (const s of S) { const l = ctts[ctts.length - 1]; if (l && l[1] === s.cto) l[0]++; else ctts.push([1, s.cto]); }
    const keys = []; S.forEach((s, i) => { if (s.key) keys.push(i + 1); });
    const offs = new Uint8Array(8 * n), od = new DataView(offs.buffer); S.forEach((s, i) => { od.setUint32(8 * i, Math.floor(s.pos / 2 ** 32)); od.setUint32(8 * i + 4, s.pos % 2 ** 32); });
    const stbl = box('stbl',
      full('stsd', 0, 0, U32(1), sampleEntry(tr)),
      full('stts', 0, 0, U32(stts.length), u32s(stts.flat())),
      ...(vid && keys.length < n ? [full('stss', 0, 0, U32(keys.length), u32s(keys))] : []),
      ...(ctts.length > 1 || ctts[0] && ctts[0][1] ? [full('ctts', 1, 0, U32(ctts.length), u32s(ctts.flat()))] : []),
      full('stsc', 0, 0, U32(1), u32s([1, 1, 1])),
      full('stsz', 0, 0, U32(0), U32(n), u32s(S.map(s => s.size))),
      full('co64', 0, 0, U32(n), offs));
    const edts = tr.shift ? [box('edts', full('elst', 0, 0, U32(1), U32(movDur), U32(tr.shift), U16(1), U16(0)))] : [];
    return box('trak',
      full('tkhd', 0, 3, U32(0), U32(0), U32(id), U32(0), U32(movDur), U32(0), U32(0), U16(0), U16(0), U16(vid ? 0 : 0x100), U16(0), MATRIX,
        U32(vid ? tr.w * 65536 >>> 0 : 0), U32(vid ? tr.h * 65536 >>> 0 : 0)),
      ...edts,
      box('mdia',
        full('mdhd', 0, 0, U32(0), U32(0), U32(tr.ts), U32(durMedia), U16(0x55c4), U16(0)),
        full('hdlr', 0, 0, U32(0), str(vid ? 'vide' : 'soun'), u32s([0, 0, 0]), str(vid ? 'Lyra video\0' : 'Lyra sound\0')),
        box('minf', vid ? full('vmhd', 0, 1, U16(0), U16(0), U16(0), U16(0)) : full('smhd', 0, 0, U16(0), U16(0)),
          box('dinf', full('dref', 0, 0, U32(1), full('url ', 0, 1))), stbl)));
  }
  // sink: { write(bytes) -> promise, patch(pos, bytes) -> promise } (in memory or a file on disk)
  function writer(sink) {
    let pos = 0, tracks = [], q = Promise.resolve(), err = null;
    const put = b => { const p0 = pos; pos += b.length; q = q.then(() => sink.write(b)).catch(e => { err = err || e; }); return p0; };
    const head = cat([box('ftyp', str('isom'), U32(512), str('isom'), str('iso2'), str('avc1'), str('mp41')), U32(1), str('mdat'), U64(0)]);
    put(head); const mdat0 = head.length - 16;
    return {
      track(t) { t.samples = []; tracks.push(t); return t; },
      sample(t, data, pts, dur, key) { // pts / dur in the track's timescale; data: Uint8Array
        t.samples.push({ pos: put(data), size: data.length, pts, dur, key, cto: 0 });
      },
      get error() { return err; }, get size() { return pos; }, drain: () => q,
      async finish() {
        for (const t of tracks) { // decode times: the presentation times in order, moved back by the most any frame shows early, so every
          // composition offset is >= 0 (B-frames); durations from them; the video's edit list then starts it at its first shown frame
          const S = t.samples; if (!S.length) continue;
          const sorted = S.map(s => s.pts).sort((a, b) => a - b);
          let lead = 0; S.forEach((s, i) => { lead = Math.max(lead, sorted[i] - s.pts); });
          S.forEach((s, i) => { s.dts = sorted[i] - sorted[0]; s.cto = s.pts - sorted[i] + lead; });
          S.forEach((s, i) => { if (i + 1 < S.length) s.dur = S[i + 1].dts - s.dts; });
          t.shift = t.kind === 'video' ? lead : 0;
        }
        const movDur = Math.round(1000 * Math.max(...tracks.map(t => t.samples.reduce((a, s) => a + s.dur, 0) / t.ts)));
        const moov = box('moov', full('mvhd', 0, 0, U32(0), U32(0), U32(1000), U32(movDur), U32(0x10000), U16(0x100), U16(0), U32(0), U32(0), MATRIX,
          new Uint8Array(24), U32(tracks.length + 1)), ...tracks.map((t, i) => trak(t, i + 1, movDur)));
        const mdatSize = pos - mdat0;
        put(moov); await q; if (err) throw err;
        await sink.patch(mdat0 + 8, U64(mdatSize));
        return pos;
      },
    };
  }
  return { writer };
})();

