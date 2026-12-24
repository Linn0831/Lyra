// Every action of a page in one table: a button for the finger or the mouse, and its keys for the keyboard, from the same line. It knows nothing of the
// page it is on, so it can be taken elsewhere as it is (with buttons.css).
//   const acts = new Actions([{ id: 'play', keys: [' '], icon: () => '<path .../>', name: () => 'Play', run: () => {...}, on: () => playing }, ...]);
//   acts.bar(element, ['play', 'full']);   // puts those buttons in the element
//   acts.listen(window);                   // and listens to the keys of all of them
//   acts.sync();                           // after anything changed: icons, names, pressed and greyed states
// icon: the inside of a 24x24 svg. label: () => 'Play', words beside it (buttons.css hides them where there is little room). on: a toggle's state. off: greyed when true. hide: not shown when true (its keys rest too). repeat: a held key repeats.
class Actions {
  constructor(list) { this.list = list; this.els = []; }
  get(id) { return this.list.find(a => a.id === id); }
  run(id) { const a = this.get(id); if (!a || (a.off && a.off()) || (a.hide && a.hide())) return false; a.run(); this.sync(); return true; }
  bar(el, ids) {
    for (const id of ids) { const b = document.createElement('button'); b.type = 'button'; b.className = 'act'; b.dataset.act = id; b.addEventListener('click', () => this.run(id)); el.append(b); this.els.push([b, this.get(id)]); }
    this.sync(); return this;
  }
  keyName(k) { return { ' ': '␣', ArrowLeft: '←', ArrowRight: '→' }[k] || k.toUpperCase(); }
  sync() {
    for (const [b, a] of this.els) {
      const name = a.name(), look = `<svg viewBox="0 0 24 24" aria-hidden="true">${a.icon()}</svg>${a.label ? `<span>${a.label()}</span>` : ''}`;
      if (b.dataset.look !== look) { b.dataset.look = look; b.innerHTML = look; }
      b.setAttribute('aria-label', name); b.title = a.keys && a.keys.length ? `${name} (${this.keyName(a.keys[0])})` : name; b.disabled = !!(a.off && a.off()); b.hidden = !!(a.hide && a.hide());
      if (a.on) b.setAttribute('aria-pressed', String(!!a.on()));
    }
  }
  key(e) { // a key pressed: runs its action and says whether it was one of these keys
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return false; const el = e.target, k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (el && el.matches && (el.matches('input[type=text], input[type=number], textarea') || (el.matches('button, a, input, select') && (k === ' ' || k === 'Enter')) || (el.matches('input[type=range], select') && k.startsWith('Arrow')))) return false; // those keep their own keys
    const a = this.list.find(q => q.keys && q.keys.includes(k)); if (!a) return false; if (e.repeat && !a.repeat) return true; if (this.run(a.id)) e.preventDefault(); return true;
  }
  listen(target) { target.addEventListener('keydown', e => { this.key(e); }); }
}
