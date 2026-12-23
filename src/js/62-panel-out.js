// ---------- the settings window taken out into a small window of its own (Linn 2026-12-23: "我们也可以做成A那种设置吗,拖出去这样不挡视野"). It is
// docked at the foot until its "pop out" button is pressed; then the same elements (their handlers and what is typed in them too) move into another
// window, the picture takes the whole page again, and closing the small window puts them back at the foot. Chrome, Edge (116) and Firefox (151) have a
// window for this that stays on top of the others (Document Picture-in-Picture; also for a page opened from the disk, file://); elsewhere it is a plain
// pop-up. The page cannot say where either one goes, only how large it is. The keys and dropped files work in it as in the page.
// How it looks: #panel.out in src/panel.css, the categories down the left ----------
const PWO = { w: null, wait: false, bye: false, at: null, poll: 0 }; // w: the small window while it is up; at: marks the place in the page the settings go back to; bye: the page itself is closing
const pwAt = () => { const u = navigator.userActivation; return PWO.w && !PWO.w.closed && (!u || !u.isActive) ? PWO.w : window; }; // the window the click was in, for the file chooser (Chrome counts a click in the small one for both)
function pwScroll() { // moved elements lose where they were scrolled to: remember it, and put it back
  const at = ['.pwmain', '.pwed', '.pwnav', '.pwln', '#pw_t'].map(s => { const e = panelEl.querySelector(s); return e ? [s, e.scrollTop, e.scrollLeft] : null; }).filter(Boolean);
  return () => { for (const [s, y, x] of at) { const e = panelEl.querySelector(s); if (e) { e.scrollTop = y; e.scrollLeft = x; } } };
}
function pwRoom() { // the picture (and the bars over it) make room for the window while it is docked: page.html, html.docked
  const h = panelEl.hidden || PWO.w ? 0 : panelEl.offsetHeight, d = document.documentElement; d.style.setProperty('--dock', h + 'px'); d.classList.toggle('docked', h > 0);
}
function pwToggle() { // P, or the word at the foot: the settings come up the way they were last used, and go away
  if (PWO.w) pwBack(true);
  else if (!panelEl.hidden) panelEl.hidden = true;
  else if (PW.out && !document.fullscreenElement) pwOut();
  else { panelEl.hidden = false; panelSync(); }
}
async function pwOut() {
  if (WE || PWO.w || PWO.wait) return;
  PWO.wait = true; PWO.bye = false; let w = null; const width = PW.ow || 980, height = PW.oh || 660;
  try {
    if (window.documentPictureInPicture) w = await window.documentPictureInPicture.requestWindow({ width, height });
    else { w = window.open('', 'lyra-settings', `popup=yes,width=${width},height=${height}`); if (w) { w.document.open(); w.document.write('<!DOCTYPE html><html><head><title>Lyra</title></head><body></body></html>'); w.document.close(); } }
  } catch (_) { w = null; } // (not allowed: inside a frame, a blocked pop-up)
  PWO.wait = false;
  if (!w) { PW.out = false; pwKeep(); panelEl.hidden = false; panelSync(); pwSay(tr('pw_nout')); return; }
  const d = w.document, back = pwScroll(); for (const s of document.querySelectorAll('style')) d.head.append(d.importNode(s, true)); // (the page's styles, the window's faces among them)
  PWO.w = w; PW.out = true; pwKeep();
  PWO.at = document.createComment(' the settings window, while it is out '); panelEl.before(PWO.at); panelEl.hidden = false; d.body.append(panelEl); pwRoom(); panelSync(); back();
  w.addEventListener('keydown', onKey); w.addEventListener('dragover', e => e.preventDefault()); w.addEventListener('drop', onDrop);
  w.addEventListener('pagehide', () => { if (PWO.w === w) pwBack(); }); PWO.poll = setInterval(() => { if (w.closed && PWO.w === w) pwBack(); }, 800); // (closed by its own button)
  if (PWS.kb) pw$('pw_pop').focus();
}
function pwBack(hide = false) { // back to the foot of the page (hide: and out of sight), the small window closed
  const w = PWO.w; if (!w) return; PWO.w = null; clearInterval(PWO.poll);
  try { if (w.innerWidth > 240 && w.innerHeight > 160) { PW.ow = w.innerWidth; PW.oh = w.innerHeight; } } catch (_) { /* gone already */ }
  if (!hide && !PWO.bye) PW.out = false; pwKeep();
  const back = pwScroll(); panelEl.hidden = hide; PWO.at.replaceWith(panelEl); PWO.at = null; pwSkin(); if (!hide) { panelSync(); back(); } pwRoom();
  try { window.focus(); w.close(); } catch (_) { /* gone already */ }
  if (!hide && PWS.kb) pw$('pw_pop').focus();
}
if (!WE) addEventListener('pagehide', () => { PWO.bye = true; if (PWO.w) PWO.w.close(); }); // (the page closes or reloads: a pop-up would stay behind, empty)
