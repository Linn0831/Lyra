// ---------- song tags (round 7): title, artist, album and the embedded cover, read in the page from the file's own bytes (nothing leaves it).
// ID3v2.2 / 2.3 / 2.4 (MP3, also inside WAV / AIFF), MP4 / M4A ilst (covr), FLAC (PICTURE, VORBIS_COMMENT), Ogg Vorbis / Opus
// (METADATA_BLOCK_PICTURE, COVERART). rd(offset, length) -> Uint8Array reads the file at random, so a big file is never read whole
// for its tags. Front cover (picture type 3) first, else the first picture ----------
async function tagsOf(rd, size) {
  const out = { title: '', artist: '', album: '', pic: null, picType: 99 };
  const u32 = (b, i) => (b[i] << 24 | b[i + 1] << 16 | b[i + 2] << 8 | b[i + 3]) >>> 0, u32l = (b, i) => (b[i] | b[i + 1] << 8 | b[i + 2] << 16 | b[i + 3] << 24) >>> 0;
  const ss = (b, i) => (b[i] & 127) << 21 | (b[i + 1] & 127) << 14 | (b[i + 2] & 127) << 7 | b[i + 3] & 127; // syncsafe
  const asc = (b, i, n) => String.fromCharCode(...b.subarray(i, i + n));
  const utf8 = new TextDecoder('utf-8'), lat1 = new TextDecoder('latin1');
  const pic = (data, type) => { if (!data || data.length < 16 || !imgMime(data)) return; const t = type === 3 ? 0 : type === 0 ? 2 : 1; if (t < out.picType) { out.pic = data; out.picType = t; } };
  const text = (k, v) => { v = String(v || '').replace(/\0+$/, '').split('\0')[0].trim(); if (v && !out[k]) out[k] = v; };
  async function id3(off) { // an ID3v2 tag at off
    const h = await rd(off, 10); if (h.length < 10 || asc(h, 0, 3) !== 'ID3') return 0;
    const ver = h[3], flags = h[5], len = ss(h, 6), total = 10 + len + (flags & 0x10 ? 10 : 0);
    if (ver < 2 || ver > 4 || len > 64 * 1048576) return total;
    let b = await rd(off + 10, len);
    const unsync = x => { const o = new Uint8Array(x.length); let n = 0; for (let i = 0; i < x.length; i++) { o[n++] = x[i]; if (x[i] === 0xff && x[i + 1] === 0) i++; } return o.subarray(0, n); };
    if (flags & 0x80 && ver < 4) b = unsync(b); // whole-tag unsynchronisation (2.4 marks it per frame)
    let i = 0;
    if (flags & 0x40 && ver > 2) i = ver === 3 ? 4 + u32(b, 0) : ss(b, 0); // extended header
    const dec = (enc, x) => { if (enc === 0) return lat1.decode(x); if (enc === 3) return utf8.decode(x);
      try { return new TextDecoder(enc === 2 ? 'utf-16be' : x[0] === 0xfe ? 'utf-16be' : 'utf-16le').decode(x[0] === 0xff || x[0] === 0xfe ? x.subarray(2) : x); } catch (e) { return ''; } };
    const zEnd = (x, j, enc) => { if (enc === 1 || enc === 2) { while (j + 1 < x.length && (x[j] || x[j + 1])) j += 2; return [j, j + 2]; } while (j < x.length && x[j]) j++; return [j, j + 1]; };
    const W = ver === 2 ? 6 : 10;
    while (i + W <= b.length) {
      const id = asc(b, i, ver === 2 ? 3 : 4); if (!/^[A-Z0-9]{3,4}$/.test(id)) break;
      let n = ver === 2 ? b[i + 3] << 16 | b[i + 4] << 8 | b[i + 5] : ver === 4 ? ss(b, i + 4) : u32(b, i + 4);
      const fl = ver === 2 ? 0 : b[i + 9]; let d = b.subarray(i + W, i + W + n); i += W + n; if (!n) continue;
      if (ver === 4) { if (fl & 0x01) d = d.subarray(4); if (fl & 0x02) d = unsync(d); } // data length indicator, frame unsync
      if (ver === 3 ? fl & 0xc0 : ver === 4 ? fl & 0x0c : 0) continue; // compressed or encrypted: skipped
      if (id === 'APIC' || id === 'PIC') {
        const enc = d[0]; let j = 1, type;
        if (id === 'PIC') { j = 4; } else { while (j < d.length && d[j]) j++; j++; }
        type = d[j]; const [, after] = zEnd(d, j + 1, enc); pic(d.subarray(after), type);
      } else if (/^(TIT2|TT2)$/.test(id)) text('title', dec(d[0], d.subarray(1)));
      else if (/^(TPE1|TP1)$/.test(id)) text('artist', dec(d[0], d.subarray(1)));
      else if (/^(TALB|TAL)$/.test(id)) text('album', dec(d[0], d.subarray(1)));
    }
    return total;
  }
  function vorbis(b, i) { // a Vorbis comment block (little-endian lengths) from i
    const vl = u32l(b, i); i += 4 + vl; const n = u32l(b, i); i += 4;
    for (let k = 0; k < n && i + 4 <= b.length; k++) {
      const l = u32l(b, i), s = b.subarray(i + 4, i + 4 + l); i += 4 + l;
      const e = s.indexOf(61); if (e < 0) continue; const key = asc(s, 0, e).toUpperCase(), val = s.subarray(e + 1);
      if (key === 'TITLE') text('title', utf8.decode(val)); else if (key === 'ARTIST') text('artist', utf8.decode(val)); else if (key === 'ALBUM') text('album', utf8.decode(val));
      else if (key === 'METADATA_BLOCK_PICTURE' || key === 'COVERART') {
        let raw; try { raw = Uint8Array.from(atob(lat1.decode(val).replace(/\s+/g, '')), c => c.charCodeAt(0)); } catch (e) { continue; }
        if (key === 'COVERART') pic(raw, 3); else flacPic(raw);
      }
    }
  }
  function flacPic(b) { // a FLAC PICTURE block body (big-endian)
    if (b.length < 32) return; let i = 0; const type = u32(b, i); i += 4; i += 4 + u32(b, i); i += 4 + u32(b, i); i += 16; const n = u32(b, i); i += 4;
    pic(b.subarray(i, i + n), type);
  }
  const h = await rd(0, 12); if (h.length < 4) return out;
  let at = 0;
  if (asc(h, 0, 3) === 'ID3') { at = await id3(0); } // MP3 (and an ID3 tag put before a FLAC stream)
  const h2 = at ? await rd(at, 12) : h;
  if (h2.length >= 4 && asc(h2, 0, 4) === 'fLaC') { // FLAC: the metadata blocks
    let i = at + 4;
    for (let k = 0; k < 64; k++) { const bh = await rd(i, 4); if (bh.length < 4) break; const type = bh[0] & 127, n = bh[1] << 16 | bh[2] << 8 | bh[3];
      if (type === 4) vorbis(await rd(i + 4, n), 0); else if (type === 6) flacPic(await rd(i + 4, n));
      i += 4 + n; if (bh[0] & 128) break; }
  } else if (h.length >= 12 && asc(h, 4, 4) === 'ftyp' || h.length >= 8 && ['moov', 'mdat', 'free', 'wide'].includes(asc(h, 4, 4))) { // MP4: moov > udta > meta > ilst
    const kids = async (s, e, fn) => { for (let i = s; i + 8 <= e;) { const bh = await rd(i, 16); if (bh.length < 8) break; let n = u32(bh, 0), hl = 8; const ty = asc(bh, 4, 4);
      if (n === 1) { n = u32(bh, 8) * 2 ** 32 + u32(bh, 12); hl = 16; } else if (n === 0) n = e - i; if (n < hl) break; if (await fn(ty, i + hl, i + n) === true) return; i += n; } };
    await kids(0, size, async (ty, s, e) => { if (ty !== 'moov') return; await kids(s, e, async (t2, s2, e2) => { if (t2 !== 'udta') return;
      await kids(s2, e2, async (t3, s3, e3) => { if (t3 !== 'meta') return; const v = await rd(s3, 4); const s4 = u32(v, 0) === 0 ? s3 + 4 : s3; // a full box (ISO) or not (QuickTime)
        await kids(s4, e3, async (t4, s5, e5) => { if (t4 !== 'ilst') return; await kids(s5, e5, async (it, s6, e6) => {
          if (!['covr', '©nam', '©ART', '©alb'].includes(it)) return;
          await kids(s6, e6, async (dt, s7, e7) => { if (dt !== 'data' || e7 - s7 < 8) return; const d = await rd(s7, e7 - s7), body = d.subarray(8);
            if (it === 'covr') pic(body, out.pic ? 1 : 3); else text(it === '©nam' ? 'title' : it === '©ART' ? 'artist' : 'album', utf8.decode(body)); }); }); }); }); }); return true; });
  } else if (asc(h, 0, 4) === 'OggS') { // Ogg: the second packet (the comment header), joined across pages
    let i = 0, pk = [], cur = [], got = 0;
    for (let p = 0; p < 400 && got < 2; p++) {
      const ph = await rd(i, 27); if (ph.length < 27 || asc(ph, 0, 4) !== 'OggS') break; const ns = ph[26], seg = await rd(i + 27, ns);
      let tot = 0; for (let k = 0; k < ns; k++) tot += seg[k]; const body = await rd(i + 27 + ns, tot);
      let j = 0; for (let k = 0; k < ns; k++) { if (got >= 1) cur.push(body.subarray(j, j + seg[k])); j += seg[k]; if (seg[k] < 255) { if (got >= 1) pk = cur; cur = []; got++; if (got >= 2) break; } }
      j += i + 27 + ns;
      i = j; if (cur.length > 200000) break;
    }
    if (pk.length) { let n = 0; for (const x of pk) n += x.length; const b = new Uint8Array(n); let k = 0; for (const x of pk) { b.set(x, k); k += x.length; }
      if (asc(b, 1, 6) === 'vorbis' && b[0] === 3) vorbis(b, 7); else if (asc(b, 0, 8) === 'OpusTags') vorbis(b, 8); }
  } else if (['RIFF', 'FORM'].includes(asc(h, 0, 4))) { // WAV / AIFF: an ID3 chunk (and WAV's LIST INFO)
    const le = asc(h, 0, 4) === 'RIFF', end = Math.min(size, 8 + (le ? u32l(h, 4) : u32(h, 4)));
    for (let i = 12, k = 0; i + 8 <= end && k < 200; k++) { const ch = await rd(i, 8); if (ch.length < 8) break; const id = asc(ch, 0, 4), n = le ? u32l(ch, 4) : u32(ch, 4);
      if (/^id3 $/i.test(id)) await (async () => { const b = await rd(i + 8, n); const sub = (o, l) => Promise.resolve(b.subarray(o, o + l)); const t = await tagsOf(sub, b.length);
        for (const k2 of ['title', 'artist', 'album']) text(k2, t[k2]); if (t.pic) pic(t.pic, 3); })();
      else if (le && id === 'LIST' && n < 65536) { const b = await rd(i + 8, n); if (asc(b, 0, 4) === 'INFO') for (let j = 4; j + 8 <= b.length;) { const sid = asc(b, j, 4), sn = u32l(b, j + 4), v = b.subarray(j + 8, j + 8 + sn);
        if (sid === 'INAM') text('title', utf8.decode(v)); else if (sid === 'IART') text('artist', utf8.decode(v)); else if (sid === 'IPRD') text('album', utf8.decode(v)); j += 8 + sn + (sn & 1); } }
      i += 8 + n + (n & 1); }
  }
  return out;
}
function imgMime(b) { // the picture's type from its first bytes (a tag's own MIME field is often wrong)
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return 'image/gif';
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
  if (b[0] === 0x42 && b[1] === 0x4d) return 'image/bmp';
  return '';
}
const fileReader = f => (o, n) => o >= f.size ? Promise.resolve(new Uint8Array(0)) : f.slice(o, Math.min(f.size, o + n)).arrayBuffer().then(a => new Uint8Array(a));
const bytesReader = u8 => (o, n) => Promise.resolve(u8.subarray(o, Math.min(u8.length, o + n)));

