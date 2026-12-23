# Install Lyra on your desktop

Lyra is a web page, and it can also be installed as an app on your computer: its own icon and window, no address bar or tabs, and it opens without a network. There is no installer to download; Chrome or Edge does it in a few clicks.

## Install

1. Open the [Lyra player](https://linn0831.github.io/Lyra/lyra.html) in Chrome or Edge.
2. Click the install icon at the right of the address bar (Edge calls it "App available"). If you don't see one: in Chrome, ⋮ at the top right > "Cast, save, and share" > "Install page as app…"; in Edge, … at the top right > "Apps", then the entry that installs this site. The wording differs a little between versions.
3. Click "Install" in the small window that opens.

Lyra then opens in a window of its own, and its icon is in the Start menu. To keep it on the taskbar, right-click its taskbar icon and pin it.

The title bar takes the colour of the look: the deep blue of the night sky in the star look, and a colour of its own in the cute, the default and the light ones.

## Double-click a song to open it in Lyra

Once installed, Lyra can open MP3, WAV, FLAC, OGG, Opus and M4A files:

1. Right-click a song > "Open with" > Lyra. To make a double-click use Lyra from then on, pick "Choose another app", click Lyra, then "Always".
2. The first time, you are asked whether Lyra may open files of this kind: click "Allow".

The song goes to the end of the playlist and starts playing. A song already in the list is played there, not added twice. With Lyra already open, the song goes to that window. While a video is being exported, the song only joins the list and the export goes on.

## Without a network, and updates

- **Without a network:** after you have opened it online once, Lyra opens offline with everything it does. Your songs were only ever handled on your computer.
- **Updates:** nothing to do. Every time you open it online you get the newest version; on a very slow network the kept copy opens first, and the next opening has the new one.

## Settings and playlists

The installed app shares its settings, presets and playlist with the Lyra web page in the same browser.

A `lyra.html` that you downloaded and open by double-clicking keeps its own. To move them over, export each look's settings file in the settings window and drop it onto the app; playlists can be exported and imported too. The downloaded `lyra.html` works as before; it just can't be installed.

## Uninstall

Open Lyra's window, click ⋮ (… in Edge) in the title bar and choose "Uninstall Lyra". Windows' Settings > Apps can remove it as well. The web page goes on working.

In other browsers Lyra stays a web page.

## For maintainers

- `lyra.webmanifest`: the name, icons, window and the files it opens. Its scope is the one page `lyra.html`; the project page, the effects preview and the guides are not touched.
- `sw.js`: the copy for when there is no network. Online it asks the site first and replaces the copy with the answer; the copy is used only offline, when the site answers with an error, or after 3 seconds without an answer. So there is no version number to raise. To take it away, replace `sw.js` with one that only unregisters itself:
  ```js
  self.addEventListener('install', () => self.skipWaiting());
  self.addEventListener('activate', e => e.waitUntil(caches.delete('lyra-player').then(() => self.registration.unregister())));
  ```
- `src/js/90-app.js`: the page's side. It looks for the two files above only when the page is opened from an https site; a downloaded file, the wallpaper, a frame in another page, the MCP server and OBS never do.
- `brand/app/`: the icons, drawn from the star-lyre SVG by `node brand/app-icons.mjs`.
- To try it without publishing: with Node.js installed, run `node tools/try-app.mjs` in the repository's folder and open the address it prints in Chrome or Edge. Stopping it with Ctrl+C is the same as having no network. An app installed this way is separate from the public page's; uninstall it when you are done.
- A fork on its own GitHub Pages can be installed the same way.

中文：`INSTALL.zh-CN.md`。
