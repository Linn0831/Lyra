# The settings window and each look's settings file

Press P (or the "P settings" in the hints at the foot) for the settings window. It is docked at the foot and the picture moves up to make room, so you see
what a setting does as you change it. Its lettering, colours, corners and lines are those of the look on screen, light or dark.

## The window

- **The top line**: the look (standard, cute, star), light or dark, the search, pop out, fold, close.
- **The second line, the look's settings file**: which copy is in use and how many settings are not at their defaults; undo, save a copy, export, import, edit as text, defaults.
- **Fold** puts these two on one line, for a larger picture. The window remembers whether it is folded, the category and its height. Drag its top edge for the height; double-click for the usual one.
- **The categories**: the look's own first; after the line, marked "every look", the three that stay the same whatever the look (beat and tempo, lyrics file, language).
- **A dot** before a setting: it is not at its default; press the dot to put it back. Each category has the same for all of its settings.
- **The search** looks through every category, and says when a setting is in another look.

## In a small window of its own

"Pop out" takes the settings out of the page into a small window: the picture has the whole page again, and the small window stays on top of the others, so you can put it
beside the picture or on a second screen. Its categories go down the left ("fold" under them leaves only their icons). Its "dock" button, or closing it, puts the settings
back at the foot. P puts them away altogether, and brings them up the way they were last used.

- Chrome and Edge (116 or later) and Firefox (151 or later) have such a window; it works for a `lyra.html` opened from the disk too. Other desktop browsers get a plain
  pop-up, which can go behind the page; where that is blocked, the settings stay at the foot and say so. On a phone there is no button.
- The page may ask for a size but not for a place: the browser decides where the window opens, and Chrome opens it again where you left it.
- It is the same settings window: the keys (Space plays too), files dropped on it and the look's art work there. It closes with the page.

## Keys

`/` searches, the left and right arrows go through the categories (up and down too in the small window), Tab goes from setting to setting, the arrows move a slider, Esc clears the search or closes
the docked window. A setting changed from the keyboard keeps the focus; one changed with the mouse lets go of it, so Space still plays.

## What is shared and what is not

16 settings are one for all: the language; the meter, its grouping and steps, the tempo and offset; the sensitivity; whether lyrics show, how many rows and in which
order; the look itself; the crossfade's four; the play history. The other 73 go with the picture and each look keeps its own: turn the disc off in the cute look and
the star look still has it.

The first time, every look starts from the settings you had, so nothing changes; presets kept in the browser and `.lyra-preset.json` files work as before.

They are kept in this browser (`lyra.looks`). A URL param (`?look=cute&disc=off`) goes over the kept setting for that visit, unless you change that setting. What the
timeline sets for a moment is never written into a look's settings.

## Presets

A preset is a copy of a look's settings file kept under a name. Choosing one puts its settings into its look (and switches to it). It holds none of the shared settings;
an older preset that holds the sensitivity or the lyrics' rows still sets them.

## The settings file

"Edit as text" opens the file itself; "export" saves it as `.toml`. One setting a line, `#` starts a note:

```toml
format = "lyra-look"
look = "cute"
name = "Summer"            # optional: with a name it is kept as a preset too

[sky]
csparkle = 0.8             # stars, 0 to 1
cnotes = false             # rising notes

[disc]
disc = "off"               # where: corner, dial, behind, off
```

- `true` or `false` for a switch, plain numbers, words in quotes. A heading such as `[sky]` is only for the reader.
- A line left out means the default, so a few lines are enough.
- A wrong line is named with its number and what it should be; that setting keeps the value it had and the other lines count. When no line can be used, nothing changes.
- "Undo" brings back what was there before; press it again to go forth.

The three looks' defaults are in [`looks/`](../looks/README.md): copy one and change a few lines. Dropping a `.toml` onto the player works too.

## Scripts and AI assistants

- MCP: `lyra_preset`; `save` with a `to` that ends in `.toml` writes a settings file, `open` reads a `.toml` or a `.json`; `reset`, `undo`. In `lyra_describe`, `kept` says whether a setting is shared or which looks have it.
- In the page: `lyraBridge.lookFile()` gives the text, `lookFile({ text })` puts one on and returns the wrong lines, `{ reset: true }`, `{ undo: true }`.
- Several settings at once (`lyraBridge.set`, a project, a scene, a preset): the look goes first, the rest onto it. A setting only another look has is kept with that look.

## Changing how the window looks

- Each look has a block of variables in `src/panel.css` (colours, faces, corners); a new look needs one more. `test/look-config.test.mjs` checks that every colour pair reads well.
- Which setting is in which category: `LCAT` in `src/js/85-look-config.js`, for the window and the file alike.
- The round and the serif face are inside the page: sources and licences in [`src/fonts/README.md`](../src/fonts/README.md).
