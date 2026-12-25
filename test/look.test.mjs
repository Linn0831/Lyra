// The looks (74-look.js): the default look draws exactly as before, the cute look draws from the song's time alone (the same frame twice),
// follows the theme, and hands back the accents when it is switched off. Same recording canvas as player.test.mjs (no browser, no pixels).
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
  const output={run,trace:current,sha:hash(JSON.stringify(current)),n:current.length,layers:markers,fxTrace,slices,tiles,brk:run('BRK'),fx:run('opt.fx'),song:run('!!F')};

  assert(current.length>10);
  if(time!==undefined)assert.equal(output.song,true);
  return output;
}

const page = compile('lyra.html'), wall = compile('wallpaper/index.html');
test('the default look is the player as it was: look=default changes nothing, and nothing is left behind after the cute look', async () => {
  for (const q of ['', 'theme=light', 'only=logo&bg=clear', 'ring=1&disc=behind', 'ring=1&waterfall=1&scope=1']) {
    const plain = await draw(page, q, 0.52);
    assert.equal(plain.sha, (await draw(page, q + '&look=default', 0.52)).sha, q);
    // (switched back after a cute frame: the same picture; the waterfall and the vectorscope keep a trail of past frames, so they sit this out)
    if (!q.includes('scope')) assert.equal((await draw(page, q, 0.52, 'render();')).sha, (await draw(page, q + '&look=cute', 0.52, "render(); setOpt('look', 'default');")).sha, q);
  }
  assert.equal((await draw(page, 'we=1')).sha, (await draw(page, 'we=1&look=cute')).sha); // (not in the wallpaper)
  assert.equal((await draw(wall)).sha, (await draw(wall, 'look=cute')).sha);
});
test('the default look\'s 0 dB dashes and label are off unless dbline=1 (Linn 2026-12-20: "0db这块其实不太好看,暂时可以选择去掉")', async () => {
  const zero = d => d.trace.filter(e => e[1] === 'fillText' && e[2] === '0 dB').length;
  assert.equal(zero(await draw(page, '', 0.52)), 0);
  assert.equal(zero(await draw(page, 'dbline=1', 0.52)), 2); // (one each side)
  assert.equal(zero(await draw(page, 'dbline=1&waves=0', 0.52)), 0);
  assert.equal(zero(await draw(wall)), 0);
});
test('the cute look: the same frame twice, a new one as the song moves, day and night, ring and bars', async () => {
  const seen = new Set();
  for (const q of ['look=cute', 'look=cute&theme=light', 'look=cute&cspec=bars', 'look=cute&kvfit=card&cbubble=0&csparkle=0', 'look=cute&only=logo&bg=clear', 'look=cute&only=around']) {
    const a = await draw(page, q, 0.52), b = await draw(page, q, 0.52), c = await draw(page, q, 2.04);
    assert.equal(a.sha, b.sha, q); assert.notEqual(a.sha, c.sha, q); seen.add(a.sha);
    assert.ok(!a.layers.some(([l]) => ['backdrop', 'hardware', 'dial'].includes(l)), q); // (its own background in place of the studio's)
  }
  assert.equal(seen.size, 6);
  assert.notEqual((await draw(page, 'look=cute', 0.52)).sha, (await draw(page, '', 0.52)).sha);
  const idle = await draw(page, 'look=cute'); assert.equal(idle.sha, (await draw(page, 'look=cute')).sha);
});
test('the look\'s settings are ordinary settings: checked, described and set through the bridge', async () => {
  const { run } = await draw(page, 'look=CUTE&kvfit=card&cspec=nope&csparkle=7&kvmove=-1');
  assert.deepEqual(JSON.parse(run('JSON.stringify([opt.look, opt.kvfit, opt.cspec, opt.csparkle, opt.kvmove, opt.cbubble])')), ['cute', 'card', 'auto', 1, 0, 0.6]);
  const d = JSON.parse(run('JSON.stringify(lyraBridge.describe().options)'));
  assert.deepEqual(d.look.choices, ['default', 'cute', 'star', 'crystal']); assert.equal(d.look.value, 'cute'); assert.equal(d.look.default, 'default');
  const face = run("lyrFont(46, 'ほし')"); assert.match(face, /^700 46px "M PLUS Rounded 1c"/);
  assert.deepEqual(JSON.parse(run("JSON.stringify(lyraBridge.set({ look: 'default', cbubble: 0 }))")).set, { look: 'default', cbubble: 0 });
  run('render()'); assert.doesNotMatch(run("lyrFont(46, 'ほし')"), /Rounded/);
  assert.equal(run('A.cyan'), '#12B6F0'); // (the accents back as they were)
});
test('a subject in the cute look goes in the moon badge (in place of the crescent), not over the view', async () => {
  const pre = "subjUse(mk(400, 300), 'test', 'own');", none = 'mk(400, 300);'; // (the same canvases made either way, so the traces line up)
  const a = await draw(page, 'look=cute', 0.52, pre), b = await draw(page, 'look=cute', 0.52, none);
  assert.notEqual(a.sha, b.sha);
  assert.equal(a.run('lookSubj()'), true);
  assert.equal(a.run("const n = ctx.save; let k = 0; ctx.save = () => { k++; }; subject(); ctx.save = n; k"), 0); // (subject() hands over to the look)
  assert.notEqual((await draw(page, '', 0.52, pre)).sha, (await draw(page, '', 0.52, none)).sha); // (the default look still draws it as before)
  assert.equal((await draw(page, 'look=cute&subj=off', 0.52, pre)).sha, (await draw(page, 'look=cute&subj=off', 0.52, none)).sha);
});
test('the cute look\'s badge holds the crescent (星星糖 when cbadge=candy) and moves with the music: it rocks beat by beat and hops on the kick; still with reduced motion', async () => {
  const pose = (a, kind) => { // the moves just before the badge's picture is drawn: translate (the hop), rotate (the rocking), scale (the stretch)
    const id = a.run(`lkBadgeArt(LOOK.on, '${kind}').traceID`), i = a.trace.findIndex(r => r[1] === 'drawImage' && r[2] === id);
    assert.ok(i > 3, kind); assert.deepEqual(a.trace.slice(i - 3, i).map(r => r[1]), ['translate', 'rotate', 'scale']);
    return JSON.stringify(a.trace.slice(i - 3, i).map(r => r.slice(2)));
  };
  for (const [q, kind] of [['look=cute', 'moon'], ['look=cute&theme=light', 'moon'], ['look=cute&cbadge=candy', 'candy'], ['look=cute&theme=light&cbadge=candy', 'candy']]) {
    const seen = new Set();
    for (const t of [0.52, 0.81, 1.13, 1.37, 2.05, 2.6]) { const a = await draw(page, q, t); seen.add(pose(a, kind)); assert.equal(a.sha, (await draw(page, q, t)).sha, q); }
    assert.ok(seen.size >= 5, q + ': ' + seen.size);
    const still = new Set(); for (const t of [0.52, 1.13, 2.6]) still.add(pose(await draw(page, q, t, 'RMQ.matches = true;'), kind));
    assert.equal(still.size, 1, q); assert.deepEqual(JSON.parse([...still][0]).map(v => v.map(Math.abs)), [[0, 0], [0], [1, 1]]);
  }
  const moon = await draw(page, 'look=cute', 0.52), other = moon.run("lkBadgeArt(LOOK.on, 'candy').traceID");
  assert.ok(!moon.trace.some(r => r[1] === 'drawImage' && r[2] === other)); // (星星糖 only when chosen)
  assert.equal(moon.run("lyraBridge.describe().options.cbadge.value"), 'moon');
  assert.equal((await draw(page, 'look=cute&cbadge=nope', 0.52)).run('opt.cbadge'), 'moon');
});
test('the audio parts in the cute look follow the default look\'s switches, drawn in the look\'s own way', async () => {
  const base = (await draw(page, 'look=cute', 0.52)).sha, seen = new Set([base]);
  for (const q of ['waterfall=1', 'ring=1', 'ring=1&cspec=bars', 'scope=1', 'meters=0', 'waves=0', 'loud=0', 'bar=0']) {
    const a = await draw(page, 'look=cute&' + q, 0.52);
    assert.equal(a.sha, (await draw(page, 'look=cute&' + q, 0.52)).sha, q); seen.add(a.sha);
    assert.ok(!a.layers.some(([l]) => ['backdrop', 'waterfall', 'hardware', 'dial'].includes(l)), q); // (not the default look's own)
  }
  assert.equal(seen.size, 9);
  const idle = await draw(page, 'look=cute&waterfall=1&ring=1&scope=1'); assert.equal(idle.sha, (await draw(page, 'look=cute&waterfall=1&ring=1&scope=1')).sha);
});
test('with the 3D layer on, every layer hides what is behind it: the 3D layer between the sky and its sea of clouds (cute), the cute waterfall solid down to the foot, the default ring on its own ground', async () => {
  const mark = "g3Layer = pos => { ctx.fillRect(-7, -7, 1, pos === 'back' ? 1 : 2); };"; // (the 3D layer as a marker in the trace: no WebGL here)
  const at = (a, f) => a.trace.findIndex(f), marker = n => r => r[1] === 'fillRect' && r[2] === -7 && r[5] === n;
  for (const theme of ['light', 'dark']) {
    for (const pos of ['back', 'front']) {
      const a = await draw(page, `look=cute&theme=${theme}&waterfall=1&g3=on&g3pos=${pos}`, 3, mark), sea = a.run("lkScene(LOOK.on, 'sea').traceID"), sky = a.run('lkScene(LOOK.on).traceID');
      const iSky = at(a, r => r[1] === 'drawImage' && r[2] === sky), iSea = at(a, r => r[1] === 'drawImage' && r[2] === sea), iBack = at(a, marker(1)), iFront = at(a, marker(2));
      assert.ok(iSky >= 0 && iSea > iSky && iBack > iSky && iBack < iSea, theme); // (in front of the sky, behind the sea of clouds)
      assert.ok(iFront > iSea, theme);
      const foot = a.trace.filter(r => r[1] === 'lineTo' && r[3] === a.run('VY1') + 80); assert.ok(foot.length >= 2 * 12, theme + foot.length); // (each row down to the foot, both corners: 2.4 s of rows)
    }
    for (const g3 of ['off', 'on']) { // (dbline=1: the 0 dB label marks the waveforms, where that setting exists)
      const d = await draw(page, `theme=${theme}&waterfall=1&ring=1&g3=${g3}&dbline=1`, 3, mark), ground = d.trace.filter(r => r[1] === 'arc' && r[4] === 276 + 74 + 22);
      assert.equal(ground.length > 0, g3 === 'on', theme + g3); // (the ring's ground only with the 3D layer on)
      assert.equal(d.trace.filter(r => r[1] === 'lineTo' && r[3] === d.run('VY1') + 90).length, 0, theme); // (the default waterfall: lines on the 3D floor since 2026-12-22, no ground down to the foot)
      if (g3 === 'on') { const iFront = at(d, marker(2)), waves = at(d, r => r[1] === 'fillText' && r[2] === '0 dB'); assert.ok(iFront >= 0 && iFront < waves, theme); } // (the 3D layer's front behind the waveforms)
    }
  }
});
test('the beat clock has no panel and sits at the foot of the view, clear of the lyrics (Linn 2026-12-20: "4 透明挪到底下")', async () => {
  for (const theme of ['light', 'dark']) {
    const d = await draw(page, `theme=${theme}&waterfall=1`, 3), VY1 = d.run('VY1'), y = d.run('beatBarY()'), bg = d.run('T.bg');
    assert.equal(y, Math.max(VY1 - 100, d.run('lyrBlock().barY')), theme);
    const steps = d.trace.filter(r => r[1] === 'strokeRect' && r[3] === y + 1); assert.ok(steps.length >= 8, theme + steps.length); // (the steps' outlines, on that row)
    let fill = null; assert.ok(!d.trace.some(r => { if (r[1] === 'set fillStyle') fill = r[2]; return r[1] === 'fillRect' && fill === bg && r[3] === y - 34 && r[5] === 108; }), theme); // (no panel under them)
  }
});
test('a disc picture in the cute look is a solid print between the far clouds and the near ones, never mixed with them', async () => {
  const pre = "userPic = { pic: mk(400, 400), name: 'test', blob: null, crop: null, kept: false };";
  for (const q of ['disc=behind', 'disc=behind&theme=light', 'disc=dial', 'disc=dial&theme=light', 'disc=behind&waterfall=1']) {
    const a = await draw(page, 'look=cute&' + q, 0.52, pre);
    assert.equal(a.sha, (await draw(page, 'look=cute&' + q, 0.52, pre)).sha, q);
    const id = a.run('userPic.pic.traceID'), clouds = JSON.parse(a.run('JSON.stringify(lkClouds(LOOK.on).map(c => c.traceID))')), badges = JSON.parse(a.run('JSON.stringify([lkBadge(LOOK.on), lkBadge(LOOK.on, true)].map(c => c.traceID))'));
    const rows = a.trace.map((r, i) => [i, ...r]).filter(r => r[2] === 'drawImage');
    const at = rows.filter(r => r[3] === id).map(r => r[0]), far = rows.filter(r => clouds.includes(r[3]) && r[5] < 700).map(r => r[0]), near = rows.filter(r => clouds.includes(r[3]) && r[5] >= 700).map(r => r[0]);
    assert.equal(at.length, 1, q); assert.ok(near.length > 0, q);
    if (q.includes('behind')) { assert.ok(far.length > 0 && Math.max(...far) < at[0], q); assert.ok(at[0] < Math.min(...near), q); } // (in front of the sky and the far clouds, behind the near clouds)
    else assert.ok(Math.max(...near, ...far) < at[0], q);
    assert.equal(rows.some(r => badges.includes(r[3])), q.includes('behind'), q); // (dial: in the badge's place)
  }
  assert.notEqual((await draw(page, 'look=cute&disc=behind', 0.52, pre)).sha, (await draw(page, 'look=cute&disc=behind', 0.52, 'mk(400, 400);')).sha);
});
test('music in the cute look\'s clouds (Linn 2026-12-21, 2026-12-22): instrument clouds drifting behind the sea of clouds, rising notes in front of it, each with its own switch (no band of toys)', async () => {
  const mark = ['lnInstruments', 'lnRise'].map((f, i) => `{ const o = ${f}; ${f} = (...a) => { ctx.fillRect(-9, -9, 1, ${i + 1}); return o(...a); }; }`).join(' ');
  const at = (a, n) => a.trace.findIndex(r => r[1] === 'fillRect' && r[2] === -9 && r[5] === n);
  for (const theme of ['light', 'dark']) {
    const a = await draw(page, `look=cute&theme=${theme}`, 3, mark), sky = a.run('lkScene(LOOK.on).traceID'), sea = a.run("lkScene(LOOK.on, 'sea').traceID");
    const iSky = a.trace.findIndex(r => r[1] === 'drawImage' && r[2] === sky), iSea = a.trace.findIndex(r => r[1] === 'drawImage' && r[2] === sea);
    assert.ok(iSky >= 0 && at(a, 1) > iSky && at(a, 1) < iSea, theme); // (the instrument clouds: in front of the sky, behind the sea of clouds)
    assert.ok(at(a, 2) > iSea, theme); // (the notes: in front of the sea of clouds)
    assert.deepEqual(JSON.parse(a.run('JSON.stringify([opt.cinst, opt.cnotes, opt.cband])')), [1, 1, null]); // (both on by default; no band)
    const off = await draw(page, `look=cute&theme=${theme}&cinst=0&cnotes=0`, 3, mark);
    assert.deepEqual([1, 2].map(n => at(off, n)), [-1, -1], theme); assert.notEqual(off.sha, (await draw(page, `look=cute&theme=${theme}`, 3)).sha);
    for (const [k, n] of [['cinst', 1], ['cnotes', 2]]) { const one = await draw(page, `look=cute&theme=${theme}&${k}=0`, 3, mark); assert.equal(at(one, n), -1, k); }
  }
  const d = await draw(page, '', 3, mark); assert.deepEqual([1, 2].map(n => at(d, n)), [-1, -1]); // (not in the default look)
  const { run } = await draw(page, 'look=cute&cinst=false&cnotes=0');
  assert.deepEqual(JSON.parse(run('JSON.stringify([opt.cinst, opt.cnotes])')), [0, 0]);
  assert.deepEqual(JSON.parse(run("JSON.stringify(lyraBridge.set({ cnotes: 1 }))")).set, { cnotes: 1 });
});
test('the cute look\'s spectrum can show the ring and the bars together (Linn 2026-12-22: "频谱的柱状环形,如果同时显示,可以吗")', async () => {
  const caps = a => a.trace.filter(r => r[1] === 'lineTo' && Math.hypot(r[2], r[3]) > 230 && Math.hypot(r[2], r[3]) < 460).length; // (the ring's capsules, drawn round the middle)
  const bars = a => a.trace.filter(r => r[1] === 'roundRect' && r[4] === 20).length; // (the bars: 20 wide)
  const ring = await draw(page, 'look=cute&cspec=ring', 3), bar = await draw(page, 'look=cute&cspec=bars', 3), both = await draw(page, 'look=cute&cspec=both', 3);
  assert.ok(caps(ring) >= 64 && bars(ring) === 0); assert.ok(bars(bar) >= 64 && caps(bar) < caps(ring));
  assert.equal(caps(both), caps(ring)); assert.equal(bars(both), bars(bar));
  assert.equal(both.run('opt.cspec'), 'both'); assert.equal(both.run('lkRing()'), true);
  assert.deepEqual(JSON.parse(both.run('JSON.stringify(lyraBridge.describe().options.cspec.choices)')), ['auto', 'ring', 'bars', 'both', 'off']);
});
test('the waterfalls fade into what is behind them towards the horizon, the near rows solid (Linn 2026-12-22: "瀑布,应该做一个向远方就淡出")', async () => {
  for (const q of ['look=cute&waterfall=1', 'waterfall=1', 'waterfall=1&theme=light']) {
    const a = await draw(page, q, 3);
    const stops = a.trace.filter(r => r[1] === 'addColorStop' && /^rgba\(0,0,0,/.test(r[3])).map(r => [r[2], r[3]]);
    assert.deepEqual(stops.slice(0, 5), [[0, 'rgba(0,0,0,0)'], [0.3, 'rgba(0,0,0,0.1)'], [0.6, 'rgba(0,0,0,0.45)'], [0.85, 'rgba(0,0,0,0.85)'], [1, 'rgba(0,0,0,1)']], q); // (the mask: clear at the horizon, solid 200 below it)
    assert.ok(a.trace.some(r => r[1] === 'drawImage' && r[2] === a.run("fxBuffer('wf', cv.width, cv.height).canvas.traceID")), q); // (the rows' layer put on the view)
  }
});
test('each instrument cloud is filled with its puffs, day and night (not only its small marks)', async () => {
  const a = await draw(page, 'look=cute', 3), kinds = JSON.parse(a.run('JSON.stringify(Object.keys(LN_KINDS))'));
  assert.ok(kinds.length >= 8);
  for (const pal of ['day', 'night']) for (const k of kinds) {
    a.run(`delete LOOK.cache['ln-${k}-${pal}']`); // (made afresh here, so its drawing is in the trace: the page's first frame may have made it before)
    const id = a.run(`lnCloudPic(CUTE.${pal}, '${k}').traceID`), cloud = a.run(`CUTE.${pal}.cloud`), rows = a.trace.filter(r => r[0] === id);
    const i = rows.findIndex(r => r[1] === 'set fillStyle' && r[2] === cloud); assert.ok(i >= 0, pal + k); // (the white puffs: set, traced, filled)
    const j = rows.findIndex((r, n) => n > i && r[1] === 'fill'), arcs = rows.slice(i, j).filter(r => r[1] === 'arc').length;
    assert.ok(j > i && arcs >= 10, `${pal} ${k}: ${arcs} puffs before the fill`);
    const sh = rows.slice(0, i).filter(r => r[1] === 'fill').length; assert.ok(sh >= 1, pal + k + ' shade'); // (and their shade under them)
  }
});
test('the default waterfall lies on the 3D layer\'s floor, in its camera\'s view, with nothing over the dial (Linn 2026-12-22: "1好点")', async () => {
  for (const q of ['waterfall=1&g3=on', 'waterfall=1&g3=on&theme=light', 'waterfall=1', 'waterfall=1&g3=on&g3pitch=30&g3fov=60']) {
    const d = await draw(page, q, 3), fl = JSON.parse(d.run('(() => { const f = wfFloor(); return JSON.stringify({ far: f.y(f.far), near: f.y(f.near), mid: f.y(Math.sqrt(f.near * f.far)) }); })()'));
    assert.ok(fl.far < fl.mid && fl.mid < fl.near, q); // (farther on the floor: higher on screen)
    const cam = JSON.parse(d.run('JSON.stringify(g3Cam(F.tt))')), p = cam.pitch * Math.PI / 180, vh = d.run('VY1 - VY0'), cy = d.run('(VY0 + VY1) / 2');
    const horizon = cy - (vh / 2) / Math.tan(cam.fovy / 2) * Math.tan(p); assert.ok(fl.far > horizon && fl.far - horizon < 320, `${q}: ${fl.far} ${horizon}`); // (the far rows a little below the floor's own horizon, where its grid fades out)
    const clip = d.trace.find(r => r[1] === 'clip' && r[3] === 'evenodd'); assert.ok(clip, q); // (the dial cut out of the rows)
    assert.ok(d.trace.filter(r => r[1] === 'arc' && r[2] === 1280 && r[3] === 720 && r[4] === 430).length >= 1, q);
  }
  const c = await draw(page, 'waterfall=1&g3=on&disc=behind', 3, "userPic = { pic: mk(800, 800), name: 'test', blob: null, crop: null, kept: false };");
  assert.ok(c.trace.some(r => r[1] === 'arc' && r[2] === 1280 && r[3] === 720 && r[4] === c.run('DISC.behind.r') + 12)); // (a large cover behind: the rows keep off it)
});
