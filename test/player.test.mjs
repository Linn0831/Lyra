// Execute the full inline scripts with drawing-command recorders. No browser or pixel comparison.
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
const currentPlayer = compile('lyra.html'), wallpaper = compile('wallpaper/index.html');
const combo = 'static@all:0.24;invert@logo:1;blur@back:0.4';
const pulse = new Float32Array(48000 * 5);
for(let i=0;i<pulse.length;i++){
  const sec = i/48000, u = sec % .5;
  pulse[i]=.77*Math.exp(-u*35)*Math.sin(u*2*Math.PI*65)+.17*Math.sin(sec*2*Math.PI*340)*Math.exp(-(sec%.25)*14);
}
async function draw(script, query='', time){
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
  const output={sha:hash(JSON.stringify(current)),n:current.length,layers:markers,fxTrace,slices,tiles,brk:run('BRK'),fx:run('opt.fx'),song:run('!!F')};

  assert(current.length>10);
  if(time!==undefined)assert.equal(output.song,true);
  return output;
}
test('self-contained scene, guides and spectrum draw with no image resources', async () => {
  for (const opt of ['','theme=light','guides=1','idle=0&t=0.045','only=logo&bg=clear','only=around','we=1','ring=1&waterfall=1&scope=1']) {
    const frame=await draw(currentPlayer,opt);
    assert.equal(frame.layers.some(([layer])=>layer==='logo'),opt!=='only=around');
    assert.equal(frame.sha,(await draw(currentPlayer,opt+'&fx=')).sha);
  }
  const we=await draw(wallpaper);
  assert.equal(we.sha,(await draw(wallpaper,'fx='+combo)).sha);
  assert.equal(we.sha,(await draw(currentPlayer,'we=1')).sha);
});
test('five effects work on each scope, in light and dark themes', async () => {
  for (const theme of ['dark','light']) {
    const q='theme='+theme, normal=await draw(currentPlayer,q);
    for (const name of ['blur','static','invert','scan','glitch']) {
      const variants=new Set([normal.sha]);
      for (const scope of ['all','back','logo']) {
        const query=q+'&fx='+name+'@'+scope;
        const output=await draw(currentPlayer,query);
        assert.equal(output.sha,(await draw(currentPlayer,query)).sha,query);
        if(name!=='glitch')assert.ok(output.fxTrace.length,query);
        variants.add(output.sha);
      }
      assert.equal(variants.size,4,name);
    }
  }
});
test('scanlines and glitch follow the song: the same frame twice, new slices on a new kick', async () => {
  const query='fx=scan@all:0.5;glitch@back:0.6', a=await draw(currentPlayer,query,.52);
  assert.equal(a.sha,(await draw(currentPlayer,query,.52)).sha);
  assert.notEqual(a.sha,(await draw(currentPlayer,query,1.02)).sha);
  const glitch='fx=glitch@all:0.6', g1=await draw(currentPlayer,glitch,.6), g2=await draw(currentPlayer,glitch,.7), g3=await draw(currentPlayer,glitch,1.1);
  assert.ok(g1.slices.length>=2);
  assert.deepEqual(g1.slices,g2.slices);
  assert.notDeepEqual(g1.slices,g3.slices);
});
test('a generated song drives all effects in composition order', async () => {
  for (const [t,theme] of [[.52,'dark'],[2.04,'light']]) {
    const query='theme='+theme+'&fx='+combo, a=await draw(currentPlayer,query,t), b=await draw(currentPlayer,query,t);
    assert.equal(a.sha,b.sha);
    const at=name=>a.layers.find(([layer])=>layer===name)[2];
    const filter=kind=>a.fxTrace.find(row=>row[2]==='set filter' && row[3].startsWith(kind))[0];
    assert.ok(at('hardware')<filter('blur') && filter('blur')<at('logo'));
    assert.ok(at('bursts')<filter('invert') && filter('invert')<at('typeLayer'));
    assert.ok(a.layers.find(x=>x[0]==='logo')[1]!==a.layers.find(x=>x[0]==='hardware')[1]);
    const noise=a.fxTrace.find(row=>row[2]==='set globalCompositeOperation' && row[3]==='source-atop');
    assert.ok(noise && at('typeLayer')<noise[0] && noise[0]<at('hud'));
  }
});
