# How the star look was made

中文：[星空版是怎么做出来的](MAKING-LOOK-STAR.zh-CN.md)

Lyra is a web page that draws along with a song: drop a song in, and the picture moves with it. The star look is one of the examples it comes with.

It suits a night sky and not much else. For another song or another theme, you would redraw most of it.

So this isn't a recipe for copying the stars. It is a record of how the look was made: how a name turned into a picture, what was drawn first, what should move and what shouldn't, and what was tried and then changed. The last part is about making your own.

![The star look today: the constellation Lyra in the middle, an astrolabe round it, then rings, planets and a grid on the sky, with rows of stars along the bottom](making-look-star/finished.jpg)

*The star look today. The rings and planets (the 3D layer) and the rows of stars along the bottom (the waterfall) are off by default. Both are on in this picture.*

Five things to keep in mind. Everything below is an example of one of them:

1. Choose a theme first, and take everything in the picture from it.
2. Get the still picture right, then let a few things in it move with the music.
3. For everything that moves, be able to say which sound moves it, and let it rest before it moves again.
4. Change one thing a round, and compare before and after at the same moment of the song.
5. When you aren't sure, draw a few versions and choose. Don't draw just one.

If you only want to know what the switches do, see [The star look](LOOK-STAR.md).

## 1. The idea: start from the name

Lyra is a constellation, the Lyre. Before anything was drawn, a few words were set for the look: cool, elegant, dignified, solemn, mysterious. When motion was added later and the emblem was redrawn, they were measured against the same words.

The main things in the picture all come from the constellation or the night sky, and each has something of its own to follow:

| In the theme | In the picture | Follows |
| --- | --- | --- |
| Lyra's six stars and the lines between them | a constellation in the sky, with the stars where they really are | the beat: one line lights up each time |
| It is a lyre, an instrument | three strings across the constellation | the lows, the mids and the highs, one string each |
| Vega, its brightest star | a gold star with four points | the kick (the low, thumping drum) |
| An astrolabe, the disc people once used to measure the stars | a ring of fine lines round the middle, which is the spectrum | the sound, cut into bands from low to high, one line for each |
| The Lyrid meteor shower | meteors flying out from Vega's side of the sky | sharp hits, such as the snare and the hi-hat |
| The sky turns | all the stars turn slowly together | time only, never the drums |
| Old star charts | the light theme | the same sounds as the night sky, drawn in another way |

To plan a picture of your own, work through a table like this from left to right. List what you can see in the theme, then decide what each thing becomes, and hand out the sounds last.

The colours come from the theme too: deep blue, ice white and old gold. The first draft of the project's demo page still used the player's original cyan and magenta, and it looked too much like another work. The redesign moved it to the star look's colours.

## 2. The steps: build it still, then make it move

### Step 1: stack it from back to front

The first version was written in one go, and no pictures were kept along the way. The set below was made afterwards, by taking that version apart and drawing it again one layer at a time.

![The first version taken apart into six layers, added one by one from left to right and top to bottom](making-look-star/layers.jpg)

*Left to right, top to bottom. Each picture has one more layer than the one before.*

1. **Sky:** four colours blending from top to bottom, nearly black above and towards violet below.
2. **Milky Way:** 170 very faint patches of light along a slanting line, 70 dark ones for dust, and four nebulae. It is drawn once, kept as an image and turned as a whole, so it isn't drawn again on every frame.
3. **Stars:** up to 4,200 across the whole sky, a third of them crowded into the Milky Way. Only some are in view at any one time. As in a real night sky, most are dim and a few are bright.
4. **Lyra:** six stars at their real coordinates, the lines between them, and three strings across the body of the lyre.
5. **Hills:** two dark ranges with a faint glow behind them.
6. **Sound:** the astrolabe spectrum, the waveforms and level meters at the sides, the title and the beat, and Vega in the middle.

The order decides what covers what. The back is drawn first and the front last.

Each layer is a separate piece of code and can be taken out by itself. That is how the set above was made.

### Step 2: the light theme isn't the dark one inverted

![The night sky on the left and the star chart on the right, at the same moment](making-look-star/night-and-chart.jpg)

*The same moment: the night sky on the left, the star chart on the right.*

The light theme became something else: a star chart drawn on paper. What glowed is now ink, the sky has gained a grid, and the hills and their glow are gone.

Strengths need setting separately too. A nebula added to the emblem later looked right at night but heavy on paper, so the light version was toned down by about half.

### Step 3: put the most work into the middle

The middle changed more than anything else, in four rounds:

![The middle over four rounds](making-look-star/middle-four-rounds.jpg)

*Left to right. All four are at the same moment of the song.*

1. **First version:** Vega and nothing else.
2. **Day two:** Lyra's own logo, a lyre made from the constellation.
3. **Day three:** the comment after a first viewing was that too little moved in the middle. So it got small stars on orbits, a ruler that steps round on each beat and a ripple on the kick, and the logo's lines began to light up with the beat.
4. **Day six:** everything round it was drawn in fine lines, while the logo had lines of one thickness and solid dots, and looked thin on detail. Three new versions were drawn, and "starlight" was chosen.

These are the three from round four, each as night sky and as star chart:

![Three ways to draw the emblem: star atlas, starlight and gold inlay](making-look-star/emblem-three-ways.jpg)

*Star atlas on the left, starlight in the middle, gold inlay on the right. Night sky above, star chart below.*

When they were done, we recommended the star atlas, because you can tell at a glance that it is a lyre. Once the pictures had been looked at, starlight was the one chosen. If only the recommended one had been drawn, that choice would never have come up. The other two are still in the settings.

### Step 4: make the motion land on the beat

The turning added in round three isn't steady. The middle has to go with the music, and it also has to be quiet between beats.

So every beat goes the same way: a quick step as the beat lands, then slower and slower until it has almost stopped before the next one.

![Four moments within one beat](making-look-star/one-beat.jpg)

*Four moments within one beat: as it lands, about 0.1 seconds later, 0.25 seconds later, and just before the next. Watch the ruler across the middle. It moves a lot between the first two pictures and hardly at all between the last two.*

At 120 beats a minute, a beat lasts half a second. Almost half of the step is done in the first 0.1 seconds and almost nine tenths by 0.25 seconds. The rest of the beat is a pause.

![Without the added motion on the left, with it on the right](making-look-star/middle-motion.webp)

*Before on the left, after on the right, looping over one bar.*

In code it is a single line. `b` is the beat we are on, with a fraction:

```js
const step = b => { const i = Math.floor(b); return i + 1 - (1 - (b - i)) ** 3; };
```

### Step 5: the waterfall in front

The waterfall draws the last two seconds or so of sound as rows of stars, moving back towards the hills. It was changed twice.

**First it learned to jump.** It used to follow only how loud the sound was, and that didn't catch the eye. Now the rows jump on each kick and settle again: up in 0.06 seconds, then slowly down. The near rows go first and the farthest up to 0.3 seconds later, so it looks like a wave running into the distance.

![Without the jump above, with it below](making-look-star/waterfall-jump.webp)

*Without the jump above, with it below.*

**Then it filled the picture.** The far rows used to be narrow, with nothing on either side. Now every row is at least as wide as the picture.

![Before it filled the picture above, after below](making-look-star/waterfall-width.jpg)

*Before above, after below. Look at the left and right edges.*

### Step 6: 3D comes last

The 3D layer was added only when the flat picture was finished, and it is off by default. It uses the same deep blue, ice white and old gold. With it off, the picture is exactly what it was before.

It sits between the sky and the stars, so you will see stars on top of the planets. That comes from the order of the layers. The planets aren't transparent.

It took several tries to decide what to put in it. They are in the next part.

## 3. The choices

### What moves and what doesn't

| Thing | Follows | How it moves |
| --- | --- | --- |
| Vega | the kick | grows and brightens for a moment |
| The emblem in the middle | the kick | grows a little as a whole, 5% at most |
| The thin ripple round the middle | the kick | one ring spreads out and is gone in 0.9 seconds; gold on a bar's first beat |
| The waterfall | the kick | row after row jumps; the snare and hi-hat only make the stars swell |
| The lines of the constellation and the emblem | every beat | one lights up, seven taking turns |
| The ruler across the middle | every beat | takes one step, half a turn a bar |
| Six small stars on the dotted ring | every beat | move on one notch |
| Three small stars on orbits | the beat | go round once in 2, 4 and 8 bars; their brightness follows the highs, mids and lows |
| The spark on the emblem's strings of light | every beat | slides down one string, five taking turns |
| The strings | one band of the sound each | sway from side to side |
| The nebula in the lyre's body | the lows | brightens a little and fades again |
| The compass rose behind the emblem | the overall level | very faint, turns slowly, a little larger when the song is loud |
| The astrolabe's fine lines | one band each | grow longer and brighter |
| Meteors | snare and hi-hat hits | one flies out; the louder the hit, the more likely |
| The sky and the Milky Way | time only | turn slowly, less than 14 degrees a minute by default |
| A small share of the stars | the highs | twinkle |
| The hills, the title, the astrolabe's place | nothing | stay still |

Looking back at this table, the things that follow the drums are glows, thin lines and small stars. They have no weight to begin with. Big, heavy things don't follow the drums: the sky only turns slowly, and the hills stay where they are.

There are two exceptions, both small. With the 3D layer on, the camera moves in a little on the kick by default, 6% at most, and again when a new section starts. Set `push` to 0 if you don't want that. And a cover shown as a large record grows with the kick, by 2% at most.

### How it goes wrong

Later we made a separate music video with a 3D scene, and got this wrong. On every kick the whole room and the clouds near it sank, on every snare the camera shook, and more than ten things in the room were jumping as well.

The result seemed to shake all the time. The kicks came so close together that nothing was back in place before the next one hit. **When nothing is ever still, you can't see that anything is on the beat.** A pair of shoes even jumped left, right, left, right, as if someone invisible were marching on the spot. It looked odd.

What we took from it:

- Write a table like the one above before you start. If it isn't in the table, it doesn't move.
- Keep the room, the floor, the furniture and the camera steady.
- Give each drum just one or two things, and pick ones that are light, springy or make a sound themselves. For the rest, a glow or a slow swell is enough.
- After a move, let it come back and rest for a moment. Where the kicks are dense, follow only the strong beats, or use a glow instead.
- Stills and a preview at ten frames a second don't show the shaking. Export the busiest 5 to 8 seconds first, at 60 frames a second and with sound, just to check whether it is comfortable to watch.

By these rules, the kick does a little too much in the star look: Vega, the emblem, the ripple and the waterfall all follow it. Our judgement is that the moves are small, and all glow and thin lines, so it doesn't come across as shaking. In something new, you could give it less to do.

### Tried, then changed

**The 3D spectrum was drawn four times.**

![Four kinds of 3D spectrum: bars, the first strings, the rings and the second strings](making-look-star/3d-shapes.jpg)

*Bars at the top left, the first strings at the top right, the rings at the bottom left, the second strings at the bottom right.*

1. **A ring of bars:** it already existed, so we used it as it was. The verdict on seeing it was that it didn't look good and was a bit strange.
2. **Strings:** seven strings right across the picture, meant as one large lyre. Still strange.
3. **Rings:** five tilted rings turning slowly round the middle, like an old armillary sphere. This one stayed and became the default.
4. **Strings, second version:** seven strings of light falling from one bright star and fanning out. The star stands for Vega and is drawn separately in the 3D layer. It was kept as an option.

From the second one on, each was sketched first, and the code was written once a sketch had been chosen.

**The back was empty.** The planets and galaxies all stood on the side the camera starts out facing. By default the 3D camera turns 3 degrees a bar, and when it reached the back they had all gone, with only the rings left. Now they stand in a circle round the middle, some near, some far, some high, some low, and you can see some of them whichever way the camera looks.

![The camera turned to the back, before on the left and after on the right](making-look-star/3d-other-side.jpg)

*The camera turned to the back, before on the left and after on the right. Only the 3D layer turns with the camera. The hills, the constellation and the emblem are flat and don't turn.*

**The see-through cover.** A song's cover can be shown as a large record in the middle of the picture. At first it was very transparent, at only 20% strength, and the Milky Way and the hills showed through it in one blur.

![A see-through cover on the left, a solid one on the right](making-look-star/disc.jpg)

*Before on the left, after on the right. The hills are in front of the record and the Milky Way is behind it, and now you can tell at a glance.*

It was made solid, with a dark veil over the cover (a pale one on the star chart) so that the spectrum stays easy to read. Two days later another look ran into the same problem, and this became a rule: a layer either covers what is behind it or is covered by what is in front of it. Don't stack half-transparent layers.

## 4. Make it yours

### What to make for yourself

- The theme, and the few words you measure everything by.
- The lead: what shape it is, and why it can stand for this song.
- The colours, one set for dark and one for light.
- Everything that comes from the theme. Stars, astrolabes and meteors belong to the night sky. On another song they are only stickers.

### What you can take with you

- The table: what is in the theme, what it becomes, what it follows.
- Stacking from back to front, with every layer removable on its own.
- The one line of code that is quick on the beat and slow in between.
- Working out all motion from the song's time and nothing else. The same second then looks the same however many times it is drawn, and an exported video matches what you saw while it played.
- A strength from 0 to 1 for each new move, where 0 is the same as never having added it. You can always step back, and it makes comparing easy.
- Before-and-after pictures: the same song, the same second, one of each.

### An example

Say the song is about the last train late at night. This table only shows how to think about it. It hasn't actually been made:

| In the theme | In the picture | Follows |
| --- | --- | --- |
| The empty carriage | the whole picture | nothing, it stays still |
| Street lamps passing outside | lights sliding by one after another | the beat, one lamp each |
| Hanging straps | a row of small rings | the kick: a slight swing, then still |
| Raindrops on the window | the spectrum | one band of the sound for each drop |
| Arriving at the station | the doors open and everything outside lights up | nothing but the start of the chorus, once |

The carriage is heavy, so it stays still. The straps are light and swing anyway, so they get the kick. The biggest change is saved for a single moment.

### Working with an AI

Use one that can write code and read files on your computer. Ask in four rounds, and look at the result before you go on to the next. Put your own words in the square brackets.

Round one, ideas only:

```text
The song file is [file name]. I want to end up with [a web page or a video, landscape or portrait].
My song is [style, tempo, mood], and its theme is [one sentence]. The feel I want: [three to five words].
Don't write any code yet. Make a table: what can be seen in the theme, what each thing becomes in the picture, which sound it follows, and what stays still.
Give me three very different directions, each with one still sketch, and let me choose.
If you look at other people's work, learn how it is made. Don't copy the picture.
```

Round two, a picture that doesn't move:

```text
In the direction I chose, make a still picture first, stacked layer by layer from back to front.
Make each layer a separate function that can be switched off on its own. Each layer either covers what is behind it or is covered by what is in front of it. Don't stack half-transparent layers.
Give the dark and the light version their own colours, and set their strengths separately.
```

Round three, motion:

```text
First find the times of every beat, kick, snare and section change in the song, and save them.
Then add motion from the table. Anything that isn't in the table stays still. Big or heavy things and the camera don't follow the drums.
Give each drum just one or two things. After each move, they come back and rest for a moment.
Work out all motion from the song's time only, so that the same second looks the same every time it is drawn.
Give every move a strength from 0 to 1. At 0, the picture must be exactly as it was before the move was added.
```

Round four, checking:

```text
Take a picture at a quiet moment, at the loudest moment and at a section change, and show me before and after side by side.
Then export the busiest 5 to 8 seconds as a video, at 60 frames a second and with sound. I want to see whether it shakes all the time.
Wherever you aren't sure, draw two or three versions and let me choose.
```

### Adding a look to Lyra itself

For people who write code, and for their AI:

- The star look is in `src/js/75-look-star.js`, and the emblem in the middle is in `src/js/76-star-emblem.js`. The first file adds `star` to the list of looks, then wraps the functions `lookOn`, `lookBack`, `lookFront`, `lookBursts` and `lookType`. Start a new file the same way and the other looks won't be affected.
- When you have changed something, run `node tools/build.mjs` to build `lyra.html`. For tests, see `test/look-star.test.mjs`.
- To let an AI use Lyra directly to analyse songs, take screenshots and make videos, see [mcp/README.md](../mcp/README.md).
- You don't have to build it inside Lyra. Lyra can export the beats, the drum hits and the spectrum for every frame, for use in Blender or After Effects. See [bridge/README.md](../bridge/README.md).

## The code behind each step

To see exactly what a step changed, open its commit:

| Date | What changed | Commits |
| --- | --- | --- |
| 2026-12-17 | First version: night sky, star chart, Lyra, astrolabe, meteors, waterfall | [ae31450](https://github.com/Linn0831/Lyra/commit/ae31450) |
| 2026-12-18 | The logo in the middle; a solid cover; the 3D layer connected | [efc0744](https://github.com/Linn0831/Lyra/commit/efc0744), [50352ef](https://github.com/Linn0831/Lyra/commit/50352ef), [5b6e78c](https://github.com/Linn0831/Lyra/commit/5b6e78c) |
| 2026-12-19 | Motion in the middle; strings and rings in place of the 3D bars | [7152fa3](https://github.com/Linn0831/Lyra/commit/7152fa3), [cf87844](https://github.com/Linn0831/Lyra/commit/cf87844) |
| 2026-12-20 | The waterfall jumps; rings by default; a sky grid, planets and galaxies in the 3D background; new strings | [bacbe8b](https://github.com/Linn0831/Lyra/commit/bacbe8b), [6d17df5](https://github.com/Linn0831/Lyra/commit/6d17df5), [fcb094a](https://github.com/Linn0831/Lyra/commit/fcb094a) |
| 2026-12-21 | The waterfall fills the picture; the 3D background goes all the way round | [4ff8fa2](https://github.com/Linn0831/Lyra/commit/4ff8fa2), [7a987b9](https://github.com/Linn0831/Lyra/commit/7a987b9) |
| 2026-12-22 | Three versions of the emblem, starlight chosen | [76e14d4](https://github.com/Linn0831/Lyra/commit/76e14d4), [2cb8079](https://github.com/Linn0831/Lyra/commit/2cb8079) |

Every picture here was taken again with the player as it was at that step, playing the demo song that comes with the repository, *Vega* (made in code by `demo/song.js`). The cover is a test image drawn in code.
