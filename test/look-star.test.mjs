// The star look (75-look-star.js): look=star draws from the song's time alone (the same frame twice, a new one as the song moves), follows the theme
// (night sky, star chart), checks its settings, hands the subject to the middle of the astrolabe, and leaves the default and cute looks as they were.
// Same recording canvas as look.test.mjs (no browser, no pixels).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
const hash = value => createHash('sha256').update(value).digest('hex');
function compile(file) {
  const html = fs.readFileSync(new URL('../'+file, import.meta.url),'utf8');
  const source = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g), m => m[1]).join('\n');
  return new vm.Script(source,{filename:file});
}
const pulse = new Float32Array(48000 * 5);
for(let i=0;i<pulse.length;i++){
  const sec = i/48000, u = sec % .5;
  pulse[i]=.77*Math.exp(-u*35)*Math.sin(u*2*Math.PI*65)+.17*Math.sin(sec*2*Math.PI*340)*Math.exp(-(sec%.25)*14);
}
async function draw(script, query='', time, pre=''){
  let id=0, current=[], markers=[], tiles=[];
  const key = v => v && v.traceID !== undefined ? v.traceID : v;
  const log = (label,op,...args) => {
    for (const arg of args) if (typeof arg === 'number') assert.ok(Number.isFinite(arg), op);
    current.push([label,op,...args.map(key)]);
  };
  function named(tag){return {traceID:tag+'#'+(++id)};}
  const events={};
  function tag(name){
    const o={...named(name),hidden:true,style:{setProperty(){}},dataset:{},classList:{add(){},toggle(){},remove(){}},
      addEventListener(type,fn){events[name+'-'+type]=fn},setAttribute(){},getBoundingClientRect(){return {width:1000,height:56,left:0}},
      appendChild(){},replaceChildren(){},querySelectorAll(){return []}};
    Object.defineProperty(o,'innerHTML',{set(v){this.firstChild=v?{}:null;this.html=v},get(){return this.html}});
    return o;
  }
  function track(kind){
    const target=named(kind);
    return new Proxy(target,{get(o,k){return k in o?o[k]:(...args)=>{log(o.traceID,k,...args); return target;}}});
  }
  function surface(name){
    const cv=tag(name), label=cv.traceID;
    let target={canvas:cv,filter:'none',globalAlpha:1,globalCompositeOperation:'source-over'}, stack=[];
    const g=new Proxy(target,{
      set(obj,k,v){log(label,'set '+k,v); obj[k]=v; return true;},
      get(obj,k){
        if(k in obj) return obj[k];
        return (...args)=>{
          if(k==='putImageData'){
            const data=args[0].data;
            const digest=hash(data); tiles.push(digest); args[0]=digest;
          }
          log(label,k,...args);
          if(k==='save') stack.push({...obj});
          else if(k==='restore'){assert(stack.length>0);for(const prop of Object.keys(obj))delete obj[prop]; Object.assign(obj,stack.pop());}
          else if(k==='createImageData')return {width:args[0],height:args[1],data:new Uint8ClampedArray(args[0]*args[1]*4)};
          else if(k==='createPattern'||k.endsWith('Gradient'))return track(k);
          else if(k==='measureText')return {width:String(args[0]).length*10};
          else if(k==='getImageData')throw Error('readback requested');
        };
      }
    });
    cv.getContext=()=>g;
    cv.width=2560; cv.height=1440;
    return cv;
  }
  const els = new Map();
  const doc={...tag('document'),body:tag('body'),documentElement:tag('html'),
    createElement:n=>n==='canvas'?surface(n):tag(n),getElementById(n){
      if(!els.has(n))els.set(n,['c','seek','cropC'].includes(n)?surface(n):tag(n));return els.get(n);
    }};
  const world={document:doc,innerWidth:2560,innerHeight:1440,devicePixelRatio:1,events,console,URL,URLSearchParams,TextEncoder,TextDecoder,Blob,
    navigator:{language:'en'},location:{search:'?shot=1&hud=0&'+query+'&t=0.3',protocol:'file:'},
    matchMedia:()=>({matches:false}), localStorage:{getItem(){return null},setItem(){}},
    addEventListener(){}, setInterval(){}, setTimeout(){}, clearTimeout(){}, performance:{now:()=>0}, requestAnimationFrame(){throw Error('unexpected animation')},
    Path2D:class {constructor(){return track('path')}},DOMMatrix:class{constructor(){return track('matrix')}},
    Image:class {constructor(){throw Error('Unexpected image dependency')}} ,
    sound:{getChannelData:()=>pulse,sampleRate:48000,numberOfChannels:1,duration:pulse.length/48000},
    noteLayer:(layer,ctx)=>markers.push([layer,ctx.canvas.traceID,current.length])
  };
  world.window=world;
  const realm=vm.createContext(world), run=src=>vm.runInContext(src,realm);
  await script.runInContext(realm);
  assert.equal(doc.documentElement.dataset.ready, '1');
  if(pre) run(pre);
  current=[]; markers=[]; tiles=[];
  for(const name of ['paper','backdrop','waterfall','disc','dial','hardware','logo','bursts','typeLayer','lyrLayer','scopeView','drawGuides','hud']){
    run('((f)=>{'+name+'=function(...a){noteLayer("'+name+'",ctx);return f(...a)}})('+name+')');
  }

  if(time!==undefined){
    run('song=analyse(sound);xp={t:'+time+',clear:false,only:QONLY};render();');
  } else {
    run('render()');
    assert.equal(doc.documentElement.dataset.ready,'1');
  }
  const fxTrace=current.map((r,i)=>[i,...r]).filter(r=>r[2]==='set filter'||(r[2]==='set globalCompositeOperation' && r[3]==='source-atop'));
  const slices=current.filter(r=>r[1]==='drawImage'&&r.length===11&&r[3]===0&&r[5]===2560&&r[9]===2560&&r[4]===r[8]&&r[6]===r[10]).map(r=>[r[4],r[6],r[7]]);
  // (shaN: the same, with every canvas, gradient and path named by when it first appears in the frame, so pictures cached earlier by another look don't count)
  const names=new Map(), rename=v=>typeof v==='string'&&/#\d+$/.test(v)?(names.has(v)||names.set(v,v.replace(/#\d+$/,'@'+names.size)),names.get(v)):v;
  const shaN=hash(JSON.stringify(current.map(r=>r.map(rename))));
  const output={get trace(){return current},run,shaN,sha:hash(JSON.stringify(current)),n:current.length,layers:markers,fxTrace,slices,tiles,brk:run('BRK'),fx:run('opt.fx'),song:run('!!F')};

  assert(current.length>10);
  if(time!==undefined)assert.equal(output.song,true);
  return output;
}

const page = compile('lyra.html'), wall = compile('wallpaper/index.html');
test('the star look: the same frame twice, a new one as the song moves, night sky and star chart, each spectrum', async () => {
  const seen = new Set();
  for (const q of ['look=star', 'look=star&theme=light', 'look=star&sspec=horizon', 'look=star&sspec=off&smeteor=0&sstars=0', 'look=star&sturn=1', 'look=star&only=logo&bg=clear', 'look=star&waterfall=1&scope=1&theme=light']) {
    const a = await draw(page, q, 0.52), b = await draw(page, q, 0.52), c = await draw(page, q, 2.04);
    assert.equal(a.sha, b.sha, q); assert.notEqual(a.sha, c.sha, q); seen.add(a.sha);
    assert.ok(!a.layers.some(([l]) => ['backdrop', 'hardware', 'dial'].includes(l)), q); // (its own sky in place of the studio's)
  }
  assert.equal(seen.size, 7);
  const star = await draw(page, 'look=star', 0.52);
  assert.notEqual(star.sha, (await draw(page, '', 0.52)).sha); assert.notEqual(star.sha, (await draw(page, 'look=cute', 0.52)).sha);
  const idle = await draw(page, 'look=star'); assert.equal(idle.sha, (await draw(page, 'look=star')).sha);
  assert.equal(star.run('JSON.stringify([LOOK.on.name, T.bg, A.magenta])'), JSON.stringify(['night', '#060A1C', '#F0D49C']));
  const chart = await draw(page, 'look=star&theme=light', 0.52); assert.equal(chart.run('LOOK.on.name'), 'chart');
});
test('the default and cute looks draw as before with the star look in the player, and nothing is left behind after it', async () => {
  for (const q of ['', 'theme=light', 'ring=1&disc=behind']) {
    assert.equal((await draw(page, q, 0.52, 'render();')).sha, (await draw(page, q + '&look=star', 0.52, "render(); setOpt('look', 'default');")).sha, q);
    // (the cute look keeps pictures it drew once; after a star frame they are new canvases, so compare with each named by when it shows up)
    assert.equal((await draw(page, q + '&look=cute', 0.52, 'render(); render();')).shaN, (await draw(page, q + '&look=star', 0.52, "render(); setOpt('look', 'cute'); render();")).shaN, q);
  }
  const back = await draw(page, 'look=star', 0.52, "render(); setOpt('look', 'default'); render();");
  assert.equal(back.run('A.cyan'), '#12B6F0'); assert.doesNotMatch(back.run("lyrFont(46, 'ほし')"), /Garamond/);
  assert.equal((await draw(page, 'we=1')).sha, (await draw(page, 'we=1&look=star')).sha); // (not in the wallpaper)
  assert.equal((await draw(wall)).sha, (await draw(wall, 'look=star')).sha);
});
test('the star look\'s settings are ordinary settings: checked, described and set through the bridge', async () => {
  const { run } = await draw(page, 'look=STAR&sspec=nope&sstars=7&smeteor=-1&sturn=0.25&smove=9&sbounce=-3');
  assert.equal(run('opt.sbounce'), 0); assert.equal(run('PDEF.sbounce'), 0.6); assert.equal(run("I18N['zh-Hans'].l_sbounce"), '瀑布跳动');
  assert.deepEqual(JSON.parse(run('JSON.stringify([opt.look, opt.sspec, opt.sstars, opt.smeteor, opt.sturn, opt.smove])')), ['star', 'astrolabe', 1, 0, 0.25, 1]);
  assert.equal(run('PDEF.smove'), 0.6);
  const d = JSON.parse(run('JSON.stringify(lyraBridge.describe().options)'));
  assert.deepEqual(d.look.choices, ['default', 'cute', 'star', 'crystal']); assert.deepEqual(d.sspec.choices, ['astrolabe', 'horizon', 'off']);
  assert.match(run("lyrFont(46, 'ほし')"), /^500 46px "Cormorant Garamond"/);
  assert.deepEqual(JSON.parse(run("JSON.stringify(lyraBridge.set({ sspec: 'horizon', sturn: 1, smove: 0.3, sbounce: 0.8 }))")).set, { sspec: 'horizon', sturn: 1, smove: 0.3, sbounce: 0.8 });
  const lk = JSON.parse(run('let r; lyraBridge.look({}).then(x => r = x); null') || 'null'); void lk;
  await new Promise(r => setTimeout(r, 0));
  const r = JSON.parse(run('JSON.stringify(r)'));
  assert.equal(r.look, 'star'); assert.equal(r.palette, 'night'); assert.equal(r.spectrum, 'horizon'); assert.equal(r.settings.sturn, 1); assert.equal(r.settings.smove, 0.3); assert.equal(r.settings.sbounce, 0.8);
  assert.deepEqual(r.looks, ['default', 'cute', 'star', 'crystal']);
});
test('a subject in the star look goes in the middle of the astrolabe, not over the view', async () => {
  const pre = "subjUse(mk(400, 300), 'test', 'own');", none = 'mk(400, 300);';
  const a = await draw(page, 'look=star', 0.52, pre), b = await draw(page, 'look=star', 0.52, none);
  assert.notEqual(a.sha, b.sha);
  assert.equal(a.run('lookSubj()'), true);
  assert.equal((await draw(page, 'look=star&subj=off', 0.52, pre)).sha, (await draw(page, 'look=star&subj=off', 0.52, none)).sha);
});
test('Lyra\'s logos in the player (76-brand.js): 星琴 in the middle of the star look, 星星糖 in the cute look\'s badge when chosen (cbadge=candy), neither in the default look', async () => {
  const on = 'LOOK.cache = {};', off = 'LOOK.cache = {}; brandLyre = () => {}; brandCandy = () => {};'; // (the same frame with the logos left out)
  for (const q of ['look=star&slyre=plain', 'look=star&theme=light&slyre=plain', 'look=cute&cbadge=candy', 'look=cute&theme=dark&cbadge=candy']) // (slyre plain: the logo in the star look's middle)
    assert.notEqual((await draw(page, q, 0.52, on)).sha, (await draw(page, q, 0.52, off)).sha, q);
  for (const q of ['', 'theme=light', 'waterfall=1&scope=1', 'look=star&sspec=horizon', 'look=star', 'look=star&slyre=inlay', 'look=cute&cspec=bars', 'look=cute', 'look=cute&theme=dark']) // (the crescent by default; the star look's richer middle draws no logo)
    assert.equal((await draw(page, q, 0.52, on)).sha, (await draw(page, q, 0.52, off)).sha, q);
  const subj = "subjUse(mk(400, 300), 'test', 'own'); "; // (a subject of His own takes the logo's place)
  for (const q of ['look=star&slyre=plain', 'look=cute&cbadge=candy']) assert.equal((await draw(page, q, 0.52, subj + on)).sha, (await draw(page, q, 0.52, subj + off)).sha, q);
  const still = await draw(page, 'look=star', 0.52, on), again = await draw(page, 'look=star', 0.52, on); assert.equal(still.sha, again.sha);
});
test('a disc picture in the star look is a solid plate, in front of the sky and its faint stars, behind Lyra and the hills, never mixed with them', async () => {
  const pre = "userPic = { pic: mk(400, 400), name: 'test', blob: null, crop: null, kept: false };";
  for (const q of ['disc=behind', 'disc=behind&theme=light', 'disc=dial', 'disc=dial&theme=light', 'disc=behind&dstyle=label&dhole=1', 'disc=behind&waterfall=1&sspec=horizon']) {
    const a = await draw(page, 'look=star&' + q, 0.52, pre);
    assert.equal(a.sha, (await draw(page, 'look=star&' + q, 0.52, pre)).sha, q);
    const id = a.run('userPic.pic.traceID'), hills = a.run('LOOK.on.name') === 'chart' ? null : a.run('skHills(LOOK.on).traceID'), tr = a.trace.map((r, i) => [i, ...r]);
    const at = tr.filter(r => r[2] === 'drawImage' && r[3] === id).map(r => r[0]);
    assert.equal(at.length, 1, q); // (drawn once, by the look: not the default look's faint disc() as well)
    const alpha = tr.filter(r => r[0] < at[0] && r[2] === 'set globalAlpha').pop(); assert.ok(!alpha || alpha[3] === 1, q); // (solid)
    assert.ok(!tr.some(r => r[2] === 'set globalCompositeOperation' && r[3] !== 'source-over' && r[0] < at[0] && r[0] > at[0] - 40), q);
    const lyra = tr.filter(r => r[2] === 'stroke').map(r => r[0]); // (the constellation's lines and everything after: strokes after the plate)
    if (q.includes('behind')) {
      assert.ok(lyra.some(i => i > at[0]), q);
      if (hills) { const h = tr.filter(r => r[2] === 'drawImage' && r[3] === hills).map(r => r[0]); assert.ok(h.length > 0 && at[0] < Math.min(...h), q); } // (the hills in front of it)
    } else if (hills) { const h = tr.filter(r => r[2] === 'drawImage' && r[3] === hills).map(r => r[0]); assert.ok(Math.max(...h) < at[0], q); } // (dial: over the hills, in the astrolabe)
  }
  assert.notEqual((await draw(page, 'look=star&disc=behind', 0.52, pre)).sha, (await draw(page, 'look=star&disc=behind', 0.52, 'mk(400, 400);')).sha);
  // the default look's disc (its own, 35-disc.js) is solid too since 2026-12-20, under a veil of the paper
  const d = await draw(page, 'disc=behind', 0.52, pre), id = d.run('userPic.pic.traceID'), tr = d.trace.map((r, i) => [i, ...r]);
  const at = tr.find(r => r[2] === 'drawImage' && r[3] === id)[0], alpha = tr.filter(r => r[0] < at && r[2] === 'set globalAlpha').pop();
  assert.equal(alpha[3], 1);
});
test('meteors at the end of their flight never ask for a NaN colour (the test song at about 33.6 s did)', async () => {
  const a = await draw(page, 'look=star&smeteor=1', 0.52), n0 = a.trace.length;
  a.run('(() => { for (const e of song.hits) for (const d of [0, 2e-16, 4e-16, 1e-15, 3e-15, -2e-16]) { F.tt = e.t + 1.2 + d; skMeteors(); } })()');
  assert.ok(a.trace.length > n0); // (meteors were drawn)
  const bad = a.trace.slice(n0).filter(r => r.some(v => typeof v === 'string' && v.includes('NaN')));
  assert.deepEqual(bad, []);
});
test('the 3D layer in the cute and star looks: once behind the look\'s picture and once in front of it, in the look\'s own colours, and the export carries them', async () => {
  const pre = '__g3 = []; g3Layer = (f => function (pos) { __g3.push(pos); return f(pos); })(g3Layer);', own = v => JSON.parse(JSON.stringify(v));
  const hex = c => '#' + c.slice(0, 3).map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  for (const [look, theme, pal] of [['cute', '', 'night'], ['cute', 'theme=light', 'day'], ['star', '', 'night'], ['star', 'theme=light', 'chart']]) {
    for (const q of [`look=${look}&g3=on`, `look=${look}&g3=on&g3pos=front&ring=1&waterfall=1`, `look=${look}&g3=on&bg=clear`]) {
      const o = await draw(page, `${q}&${theme}`, 0.52, pre);
      assert.deepEqual(own(o.run('__g3')), ['back', 'front'], `${q} ${theme}`); // (each place once a frame; g3Layer draws only the one g3pos names)
    }
    const o = await draw(page, `look=${look}&g3=on&${theme}`, 0.52), P = o.run(`(${look === 'cute' ? 'CUTE' : 'STAR'}).${pal}.g3`);
    assert.equal(o.run('LOOK.on.name'), pal);
    const G = own(o.run('g3Pal()')); for (const k in own(P)) assert.deepEqual(G[k], own(P)[k], `${look} ${pal} ${k}`);
    const x = o.run("opt.g3stars = 1; opt.g3bars = 1; g3Form = () => 'bars'; g3Export(8, 45)"); // (the pillars, no longer offered: their code kept)
    assert.deepEqual(own(x.stars.palette), own(P.stars).map(c => c.toUpperCase()));
    assert.equal(x.pillars.colors[0], hex(own(o.run('g3BarCol(3.5 / 63)'))));
    assert.equal(x.pillars.colors[0], hex(own(o.run(`g3rgb('${P.bars[0]}')`)).map((v, i, a) => v + (own(o.run(`g3rgb('${P.bars[1]}')`))[i] - v) * (3.5 / 63 * (P.bars.length - 1) % 1)))); // (the lowest band: the palette's first colour, a little toward its second)
  }
  // the default look keeps its own: the theme's ink and the three accents, the pillars from violet to cyan
  const d = await draw(page, 'g3=on', 0.52, pre);
  assert.deepEqual(own(d.run('__g3')), ['back', 'front']);
  assert.deepEqual(own(d.run('g3Pal()')), own(d.run('({ bars: [A.violet, A.magenta, A.cyan], stars: [T.fg, T.fg, A.cyan, A.violet, A.magenta], strings: [T.fg, A.cyan, A.magenta], frame: A.violetL, glint: T.fg })')));
});
test('the settings a look does not use are greyed under it and only under it; the 3D settings never are', async () => {
  const o = await draw(page, '', 0.52), off = k => o.run(`document.getElementById('o_${k}').disabled === true`);
  const cute = own2(o.run('LKOFF.cute')), star = own2(o.run('LKOFF.star')), keys = own2(o.run('Object.keys(PDEF)'));
  for (const k of [...cute, ...star]) { assert.ok(keys.includes(k), k); assert.ok(!k.startsWith('g3'), k); }
  for (const k of ['bar', 'loud', 'ring']) { assert.ok(star.includes(k)); assert.ok(!cute.includes(k)); }
  for (const [look, list] of [['default', []], ['cute', cute], ['star', star], ['default', []]]) {
    o.run(`setOpt('look', '${look}')`);
    for (const k of new Set([...cute, ...star])) assert.equal(off(k), list.includes(k), `${look} ${k}`);
    for (const k of ['g3', 'g3pos', 'g3stars', 'g3bars', 'g3model', 'sens', 'waves', 'meters', 'waterfall', 'scope', 'disc']) assert.equal(off(k), false, `${look} ${k}`);
  }
  assert.equal(o.run("I18N['zh-Hans'].x_lkoff_star"), '标灰的几项星空外观用不到。');
});
function own2(v) { return JSON.parse(JSON.stringify(v)); }
test('the middle of the astrolabe moves with the beat: orbits, the alidade, ripples, pointers and the rose, none with smove 0', async () => {
  const ops = (o, op) => o.trace.filter(r => r[1] === op).length;
  for (const q of ['look=star', 'look=star&theme=light']) {
    for (const t of [0.02, 0.52, 1.3, 2.04, 4.9]) { // (every number the canvas gets is finite: the harness checks; the same frame twice)
      const a = await draw(page, q, t);
      assert.equal(a.sha, (await draw(page, q, t)).sha, q + ' ' + t);
      assert.equal(ops(a, 'ellipse'), 3, q + ' ' + t); // (the three orbits' paths)
      const z = await draw(page, q + '&smove=0', t);
      assert.equal(ops(z, 'ellipse'), 0, q + ' ' + t); assert.ok(z.n < a.n, q + ' ' + t); assert.notEqual(z.sha, a.sha, q + ' ' + t);
    }
  }
  const idle = await draw(page, 'look=star'); assert.equal(ops(idle, 'ellipse'), 3); // (no song: the idle clock, two beats a second)
  assert.equal(ops(await draw(page, 'look=star&sspec=horizon', 0.52), 'ellipse'), 0); // (the astrolabe's middle only)
  const a = await draw(page, 'look=star', 0.52), { run } = a;
  // the beat clock: beats from the first downbeat, rising with the song; each beat's step quick at its start (eased), whole on the beat
  const b1 = JSON.parse(run('JSON.stringify(skClock(0.52))')), b2 = JSON.parse(run('JSON.stringify(skClock(1.3))'));
  assert.equal(b1[1], 4); assert.ok(b2[0] > b1[0]);
  assert.ok(Math.abs(b2[0] - b1[0] - (1.3 - 0.52) * 2) < 0.2); // (the test pulse: 120 BPM)
  assert.equal(run('skStep(3)'), 3); assert.ok(run('skStep(3.25)') > 3.5); assert.ok(run('skStep(3.75)') < 4); assert.ok(run('skStep(3.99)') <= 4);
  // ripples: a ring for each kick of the last 0.9 s, out from the middle
  const k = JSON.parse(run('JSON.stringify(song.kicks.map(e => e.t))')), live = k.filter(x => x <= 0.52 && x > 0.52 - 0.9).length;
  assert.ok(live >= 1);
  const rings = o => o.trace.filter(r => r[1] === 'arc' && r[2] === 0 && r[3] === 0 && r[4] > 150 && r[4] < 250 && r[4] !== 200 && r[4] !== 248 && r[5] === 0 && Math.abs(r[6] - 2 * Math.PI) < 1e-9).length;
  assert.ok(rings(a) >= 1 && rings(a) <= live, `${rings(a)} of ${live}`); assert.equal(rings(await draw(page, 'look=star&smove=0', 0.52)), 0);
  // the logo's line lit with the constellation's
  const lit = await draw(page, 'look=star&slyre=plain', 0.52, "brandLyre = (f => function (g, p, o) { __lit = o.lit; return f(g, p, o); })(brandLyre);");
  const L = JSON.parse(lit.run('JSON.stringify(__lit)')); assert.equal(L[0], lit.run('skBeat()')); assert.ok(L[1] > 0 && L[1] <= 0.6);
  const L0 = await draw(page, 'look=star&slyre=plain&smove=0', 0.52, "brandLyre = (f => function (g, p, o) { __lit = o.lit; return f(g, p, o); })(brandLyre);");
  assert.equal(L0.run('__lit'), null);
  // with the dial disc: nothing over its picture (no orbits, alidade or rose), the pointers and the ripples outside it
  const pre = "userPic = { pic: mk(400, 400), name: 'test', blob: null, crop: null, kept: false };";
  const d = await draw(page, 'look=star&disc=dial', 0.52, pre), id = d.run('userPic.pic.traceID');
  assert.equal(ops(d, 'ellipse'), 0); assert.ok(d.trace.some(r => r[1] === 'drawImage' && r[2] === id));
  // the default and cute looks are as they were (the setting is the star look's own)
  for (const q of ['', 'look=cute']) assert.equal((await draw(page, q, 0.52)).sha, (await draw(page, q + '&smove=0', 0.52)).sha, q);
});

test('the star waterfall jumps on the kicks (sbounce): a quick rise and a slower fall, the far rows later; none with sbounce 0', async () => {
  const base = 'look=star&waterfall=1&smove=0', a = await draw(page, base, 0.52), { run } = a;
  const k = JSON.parse(run('JSON.stringify(song.kicks.map(e => [e.t, e.s]))')).find(([t]) => t > 0.3 && t < 4), [t0, s0] = k;
  const at = t => JSON.parse(run(`JSON.stringify(skBounce(${t}))`));
  assert.ok(at(t0 - 0.001)[0] < 0.05); // (before the kick: no jump from it; the swell may hold a hat or a snare)
  const peak = at(t0 + 0.06); assert.ok(peak[0] >= s0 * 0.99 && peak[1] >= peak[0], JSON.stringify(peak)); // (at 60 ms: the kick's strength)
  assert.ok(at(t0 + 0.02)[0] < peak[0] && at(t0 + 0.25)[0] < peak[0] * 0.5, 'rise and fall');
  for (const t of [t0 + 0.06, t0 + 0.3, 1.7, 2.04]) {
    const x = await draw(page, base, t); assert.equal(x.sha, (await draw(page, base, t)).sha, String(t)); // (from the song's time alone; every number finite)
    const z = await draw(page, base + '&sbounce=0', t), still = await draw(page, base, t, 'skBounce = () => [0, 0];');
    assert.equal(z.sha, still.sha, String(t)); // (sbounce 0: as with no bounce at all)
  }
  assert.notEqual((await draw(page, base, t0 + 0.06)).sha, (await draw(page, base + '&sbounce=0', t0 + 0.06)).sha);
  assert.notEqual((await draw(page, base + '&sbounce=1', t0 + 0.06)).sha, (await draw(page, base, t0 + 0.06)).sha);
  // the default and cute looks' waterfalls are their own
  for (const q of ['waterfall=1', 'look=cute&waterfall=1']) assert.equal((await draw(page, q, t0 + 0.06)).sha, (await draw(page, q + '&sbounce=0', t0 + 0.06)).sha, q);
});
test('the waterfalls fill the width: every row at least as wide as the view, fanning out a little near (wfHW)', async () => {
  const { run } = await draw(page, 'look=star&waterfall=1', 0.52);
  const half = run('(VX1 - VX0) / 2');
  for (const z of [0, 0.3, 0.7, 1]) { const hw = run(`wfHW(560 + 1000 * ${z}, ${z})`); assert.ok(hw >= half, String(z)); assert.ok(hw >= 560 + 1000 * z, String(z)); }
  assert.ok(run('wfHW(560, 1)') > run('wfHW(560, 0)')); // (near rows a little wider)
  assert.equal(run('wfHW(3000, 0.5)'), 3000); // (a row already wider than the view keeps its width)
});

test('the star look\'s middle emblem (slyre): light by default (Linn\'s pick), atlas and inlay, each from the song\'s time; plain is the logo; a subject still takes its place', async () => {
  const { run } = await draw(page, 'look=star&slyre=nope', 0.52);
  assert.equal(run('opt.slyre'), 'light'); assert.deepEqual(JSON.parse(run('JSON.stringify(PCHO.slyre)')), ['atlas', 'light', 'inlay', 'plain']);
  assert.equal(run("I18N['zh-Hans'].o_sl_atlas"), '古星图'); assert.equal(run("I18N['zh-Hant'].l_slyre"), '中間圖標');
  const seen = new Set();
  for (const k of ['atlas', 'light', 'inlay', 'plain']) for (const th of ['', '&theme=light']) for (const t of [0.02, 0.52, 2.04]) { // (0.02: before the first bar, no beat yet)
    const a = await draw(page, `look=star&slyre=${k}${th}`, t); assert.equal(a.sha, (await draw(page, `look=star&slyre=${k}${th}`, t)).sha, k + th + t);
    if (t === 0.52) seen.add(a.sha);
  }
  assert.equal(seen.size, 8); // (four kinds, night and chart: all different)
  const subj = "subjUse(mk(400, 300), 'test', 'own'); ";
  for (const k of ['atlas', 'light', 'inlay']) assert.equal((await draw(page, `look=star&slyre=${k}`, 0.52, subj)).shaN, (await draw(page, 'look=star&slyre=plain', 0.52, subj)).shaN, k); // (shaN: the same apart from the names of things drawn before)
  for (const k of ['atlas', 'light', 'inlay']) assert.equal((await draw(page, `look=star&slyre=${k}`, 0.52, 'brandLyre = () => { throw Error(\'logo\'); };')).song, true, k); // (the logo is not drawn)
  const r = JSON.parse(run('let r; lyraBridge.look({}).then(x => r = x); null') || 'null'); void r; await new Promise(f => setTimeout(f, 0));
  assert.equal(JSON.parse(run('JSON.stringify(r)')).settings.slyre, 'light');
  for (const q of ['', 'look=cute']) assert.equal((await draw(page, q, 0.52)).sha, (await draw(page, q + '&slyre=light', 0.52)).sha, q); // (the other looks as they were)
});
