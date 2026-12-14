# Stereo spectrum — Wallpaper Engine build

The wallpaper is the HTML player (`../logo-v6-live.html`) run in its Wallpaper Engine mode. One source: edit the player, then run
`node build.js` in this folder; it rewrites `index.html`, `project.json` using the built-in spectrum renderer.

## Files

| File | What it is |
|---|---|
| `index.html` | built: the player with `window.LINN_WE = 1` set before its script |
| `project.json` | built: web wallpaper description, 24 user properties, labels for 18 locales |
| `build.js` | the build step |

## Import

1. Use the generated files in a folder without any test recordings or images.
2. Open Wallpaper Engine's editor (the Wallpaper Editor), where the **Create Wallpaper** button is.
3. Drag `index.html` from this folder onto the **Create Wallpaper** button. WE copies the folder into
   `C:\Program Files (x86)\Steam\steamapps\common\wallpaper_engine\projects\myprojects\<new folder>`.
4. In the editor, check **Edit > Change Project Settings**: the properties (Theme, Tempo, Sensitivity ...) should be listed.
   If they are missing (WE wrote its own `project.json` over ours), use **Edit > Open in Explorer**, copy this folder's
   `project.json` over the one there, and reopen the project.
5. Save, close the editor, and apply the wallpaper from the **Installed** tab. Play some music: the spectrum pulses with the music.
   Without audio, the idle pattern follows the beat clock.
6. Settings are on the right of the Installed tab. Set **Tempo (BPM)** to the music's tempo for the beat clock;
   **Sensitivity** if it reacts too much or too little. The labels follow WE's own language (Settings > General > Language).

Rebuild after the player changes: `node build.js` here, then copy `index.html` (and `project.json` if the properties changed)
into the project folder under `myprojects` (Edit > Open in Explorer), or import again.

## Wallpaper Engine facts used (from the official docs, read 2026-12-05)

Project and import
- A web wallpaper is a folder with the main HTML file; importing = drag the HTML file onto **Create Wallpaper** in the editor.
  WE reads every file in the folder and its subfolders, copies them to `wallpaper_engine\projects\myprojects\` and creates a
  `project.json` there that lists the user properties. Bundle all files locally (no web loads); scale to any resolution and
  aspect, ultra-wide (21:9) included. — https://docs.wallpaperengine.io/en/web/first/gettingstarted.html
- `project.json` keys used here: `file`, `general.properties`, `general.localization`, `general.supportsaudioprocessing`,
  `title`, `type: "web"` (the localization page's sample shows them) — https://docs.wallpaperengine.io/en/web/customization/localization.html ;
  `preview`, `description` and the slider keys `min` / `max` / `fraction` / `precision` / `step` / `order` / `condition` as written
  in WE's own bundled projects (`wallpaper_engine\projects\defaultprojects\corsair_o_tron\project.json` is a `"type": "web"`
  project with `"supportsaudioprocessing": true`; `razer_bedroom` shows `fraction` / `precision` / `step`). The web docs do not
  give a full project.json schema; these keys come from those files.
- WE's browser is the Chromium Embedded Framework (CEF); debug through the **CEF devtools port** in WE's General settings, then
  `localhost:<port>` in Chrome. — https://docs.wallpaperengine.io/en/web/debug/debug.html
- Files picked by a file property are read with a `file:///` prefix (the page is local files). — https://docs.wallpaperengine.io/en/web/customization/properties.html

Audio
- `window.wallpaperRegisterAudioListener(callback)`, called once, not in `window.onload` (at the end of the body). The callback
  gets an array of **128** values about **30 times a second**: **0-63 left, 64-127 right**, each channel from bass (index 0 / 64)
  to treble (63 / 127); values are **generally 0.00-1.00**, rarely much more (clamp). — https://docs.wallpaperengine.io/en/web/audio/visualizer.html
- WE sends audio only when the project has `"supportsaudioprocessing": true` (the editor adds it when it sees the listener; it can
  be added by hand). — same page
- Not in the docs: the band frequencies, the exact scaling (it follows the system volume), and what arrives when nothing plays.
  The page assumes log-spaced bands like its own analysis (40 Hz - 16 kHz) and treats near-zero frames as silence.

User properties
- Types: color, slider, bool (checkbox), combo, textinput, file, directory. `window.wallpaperPropertyListener.applyUserProperties(properties)`
  fires once at load with **all** properties and then with **only the changed ones**; read `properties.<key>.value` (combo also `.text`);
  colour values are `"r g b"` in 0..1. Keys are English letters and digits only. Sliders have a default, min, max, and a Fraction option
  with Precision (default 2). The listener object must be set globally, outside any event. — https://docs.wallpaperengine.io/en/web/customization/properties.html ,
  https://docs.wallpaperengine.io/en/web/api/propertylistener.html
- Display conditions (`"condition": "key.value == true"`) hide a property. — https://docs.wallpaperengine.io/en/web/customization/displaycondition.html (not used)

Localisation
- Property labels and option labels become tokens starting with `ui_`; their texts go in `general.localization`, one block per
  language code. WE picks the block from the language in WE's General settings; the codes are those of the files in
  `wallpaper_engine\locale`. — https://docs.wallpaperengine.io/en/web/customization/localization.html
  The local install (WE 2.8.42) has `core_en-us.json`, `core_zh-chs.json`, `core_zh-cht.json`; the docs page lists 38 codes. Since
  2026-12-12 the labels are written for 18 of them (`LOC` in build.js): en-us, de-de, es-es, es-419, fr-fr, id-id, it-it, ja-jp, ko-kr,
  pl-pl, pt-br, pt-pt, ru-ru, th-th, tr-tr, vi-vn, zh-chs, zh-cht.
- The wallpaper's own script is not told WE's language (no documented field). The page's Language property defaults to
  Automatic (the browser's `navigator.language`); as every text drawn on the wallpaper is part of the artwork (English), it changes
  nothing visible in this build. It is there for parity with the player.

Performance
- `applyGeneralProperties(properties)` gives `properties.fps`, the user's FPS limit (WE Settings > Performance); the docs recommend
  honouring it in the requestAnimationFrame loop by skipping frames until 1/fps has passed. — https://docs.wallpaperengine.io/en/web/performance/fps.html
- `setPaused(isPaused)` exists, but WE freezes the process anyway. — https://docs.wallpaperengine.io/en/web/api/propertylistener.html (not used: time steps are clamped to 0.1 s)

The import contains no artwork or thumbnail. The spectrum is drawn at runtime.

## How the wallpaper behaves (what differs from the player)

- No song, no `?at=`, no drop / O / keys, no panel, nothing kept in the browser. URL params still override (tests only).
- Input: WE's 64 x 2 bands. The page's live module (`live` in the player's script) turns them into the same features a song gives:
  - **Auto level**: each band group (low ~40-150 Hz, mid ~300-2500 Hz, high ~5-16 kHz, all) runs against its own running 95th
    percentile, tracked (up ~11 dB/s, down ~0.6 dB/s), standing in for the song's whole-file percentile; the Sensitivity
    property (dB) is a gain on top. Off (property): fixed references from the test song's drop at full scale.
  - **Onsets**: the rise of the low group (kicks) and of high + 0.6 mid (snares / hats) over the two frames before, against a running
    reference, over a trailing floor, with 100 / 60 ms refractory times. They drive radial displacement, peak arcs and the spark bursts.
  - **Silence**: peak under 0.001 (-60 dB) or 45 dB under the reference for 1 s, or no frames for 1.5 s -> the idle loop (alternate bars of motion and rest at the Tempo property); two frames of sound bring it back.
  - **Meters**: each channel's band level against the reference (0 dB of the scale = 3 dB over it), peak held 1.5 s; the lamp reads
    **PEAK** (not CLIP) and the caption **BANDS · REL**: this is not an RMS or a sample peak.
  - **Side waveforms**: there is no waveform, so the curve is six band groups as tones (5-55 Hz across a 0.5 s window), each as loud as
    its group was when it left the outer edge; then the same clip and sample-and-hold towards the spectrum as the player.
  - **Beat clock**: Tempo property (default 120 BPM), free-running, nudged onto strong kicks when "Lock the beat clock to the kicks"
    is on (phase only: the tempo must be set right). The steps light from the live bands. No automatic tempo: a 30 Hz spectrum gave no
    estimate I could trust.
  - **Loudness**: hidden by default (Show the level readout). LUFS / true peak need samples; when shown, it reads
    M / S dB REL (band level over 0.4 / 3 s against the reference), AUTO dB (the auto level's gain), PEAK dB REL, BAL dB (L/R), BPM.
- Fit: the canvas is the screen (device pixels); the 2560 x 1440 composition is scaled to fit and centred, the backdrop grid fills the
  rest. Tested at 2560 x 1440, 3440 x 1440 (21:9), 3840 x 1080 (32:9), 1080 x 1920 (portrait).
- Load: per frame the live module allocates nothing (typed arrays and a fixed ring); the drawing code still makes small temporaries
  (as in the player). No `getImageData`. The FPS limit is honoured (test: limit 10 -> 10 renders/s).

## Offline checks

Run `node --test test/player.test.mjs` from the repository root. The tests record drawing commands and check that player effects stay off in wallpaper mode.

Only WE itself can confirm: the real scale and band layout of its audio values, what it sends in silence, that the import keeps this
`project.json`, the labels shown in its UI, the FPS value it passes, and performance on the GPU in CEF.
