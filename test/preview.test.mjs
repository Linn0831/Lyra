// Exercise the local preview without a browser or drawing resources.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const html = read('preview.html');
function start() {
  const node = () => ({ attrs: {}, append() {}, setAttribute(k,v) { this.attrs[k] = v; } });
  const elements = new Map([...html.matchAll(/ id="(\w+)"/g)].map(m => [m[1], node()]));
  const rows = [];
  const document = {
    getElementById: id => elements.get(id),
    documentElement: { classList: { toggle() {} } },
    createElement() {
      const fields = new Map();
      const row = { querySelector(key) {
        if (!fields.has(key)) fields.set(key, { checked: false, value: +row.innerHTML.match(/step="1" value="(\d+)"/)[1] });
        return fields.get(key);
      } };
      rows.push(row);
      return row;
    }
  };
  const location = { href: new URL('../preview.html', import.meta.url).href };
  vm.runInNewContext(html.split('<script>')[1].split('</script>')[0], { URL, document, location, clearTimeout, setTimeout });
  return { ui: Object.fromEntries(elements), rows };
}
test('five effects, three scopes, a stable A/B still and a clean player link', () => {
  const { ui, rows } = start();
  const query = frame => new URL(frame.src).searchParams;
  assert.equal(query(ui.base).get('fx'), '');
  assert.equal(query(ui.base).get('shot'), '1');
  assert.equal(query(ui.base).get('preview'), '1');
  assert.ok(existsSync(new URL(ui.base.src)));
  assert.equal(rows.length, 5);
  for (const [index, name] of ['static','invert','blur','scan','glitch'].entries()) {
    const row = rows[index], toggle = row.querySelector('input[type=checkbox]'), scope = row.querySelector('select');
    toggle.checked = true; toggle.onchange();
    for (const key of ['all','back','logo']) {
      scope.value = key; scope.onchange();
      assert.ok(query(ui.result).get('fx').includes(name+'@'+key+':'));
      assert.equal(query(ui.result).get('t'),query(ui.base).get('t'));
    }
  }
  assert.equal(query(ui.result).get('fx').split(';').length, 5);
  ui.before.onclick();
  assert.equal(ui.result.hidden, true);
  ui.after.onclick();
  assert.equal(ui.result.hidden, false);
  ui.light.onclick();
  assert.equal(query(ui.result).get('theme'),'light');
  ui.motion.onclick();
  assert.equal(query(ui.base).get('anim'),'1');
  assert.equal(query(ui.base).get('preview'),'1');
  const open = new URL(ui.open.href).searchParams;
  assert.equal(open.get('fx'),query(ui.base).get('fx'));
  for (const k of ['shot','hud','t','anim']) assert.equal(open.has(k),false);
  ui.reset.onclick();
  assert.equal(new URL(ui.open.href).searchParams.get('fx'),'');
  assert.equal(ui.after.disabled,true);
});
test('the bundled scene and wallpaper have no embedded or linked art', () => {
  for (const file of ['lyra.html','wallpaper/index.html','preview.html']) {
    const source=read(file);
    assert.doesNotMatch(source, /data:image|<image?\s|<img\s|\.src\s*=\s*['"][^'"]*\.(png|jpe?g|webp|svg)|url\(['"]?[^)]*\.(png|jpe?g|svg|webp)/i);
  }
  assert.doesNotMatch(read('lyra.html'), /DB\.(?:get|set|del)\('image'/);
  assert.ok(!JSON.parse(read('wallpaper/project.json')).preview);
});
