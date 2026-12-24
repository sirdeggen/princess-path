# Princess Path: design for the rebuild

Lead designer and art director: written for one strong engineer who builds the whole game from this file with no further questions. Binding inputs: `sparkle-studio/docs/BIBLE.md` and the princess-path entry of `BRIEFS.md`. Everything below is decided; where an option existed, one was chosen.

**One-paragraph pitch.** Audrey is a small princess in the kingdom of Evenlight. At sunset five beacons must be lit so that everyone can find their way home, and the old lamplighter's knees are tired. She walks a road made of stone pieces on a faceted 3D diorama, and she makes the road by turning the pieces with her fingers and by turning the whole world until two roads that touch in the picture are joined. In each place she meets one child in trouble. Helping that child gives her a gift: a plank, a crank, a raft, a lift cage, a ladder. The gift is a real piece of the road that is missing from the next beacon, so the help she gives later opens her way. Every beacon she lights stays lit on a small model of the kingdom that she can visit at any time.

**How to use this file.** Sections 1 to 3 say what is kept, the story, and the rules. Section 4 is the data of 20 puzzles, checked by `node docs/design/verify.mjs` (it parses this very file). Sections 5 to 9 are builds, art, sound, saves, modules and tests. `docs/design/engine.mjs` is the **normative rules module**: port it to `src/games/princess-path/rules.js` unchanged in behaviour, and port `verify.mjs` into `test/`. `docs/design/author/` holds the throwaway tools that found the puzzles; the engineer does not need them.

**Verified while designing.** WebGL2 renders in both Playwright Chrome (`--use-angle=metal`) and Playwright WebKit (three r186, flat shading, shadow map, transparent mirrored clone, a ShaderMaterial water plane, a CanvasTexture face): no errors, about 7 ms per frame headless. Three r186 has **removed `PCFSoftShadowMap`** (it logs a console warning and falls back); use `PCFShadowMap` and `light.shadow.radius`. The gate screenshots the title 1.2 s after load, so the title must paint something good before WebGL is ready (section 6.4).

---

## 1. What stays, what goes, and why

Audit of the shipped build (50 hand levels, SVG table, beige palette, star picker): I played level 1, the picker, and level 50 in Chrome at 1024x768 and 768x1024.

What I saw: a flat cream board on a cream screen with a small floating card; the same peg-style doll in every level; stairs drawn as a plain square (unreadable); a star grid of numbered levels with greyed-out locked stars; a gift icon that unlocks "Surprise Island" (endless random islands); a trophy parade at the end of a world; no title, no story, no kingdom, no free play.

| Piece | Verdict | Why |
|---|---|---|
| `path.js` rules: turnable straight, corner, tee, stairs, lift (was elevator), bridge and lever, sliding piece (was cloud), twin links (ribbons), several walkers, BFS solver, hint map | **Keep, extend** | Sound, tested, and the right shape for the learning goals (planning, sequencing, quarter turns, switch, bridge, rotate). Extended in `engine.mjs` with the picture-join, multi-target levers, gift pieces and the hidden-behind-a-tower rule. |
| Control of error by glowing road (`reach`) | **Keep, make it the star** | The glow that stops at the break is the Montessori control of error: the material shows what is wrong. |
| Portals (magic mirrors) | **Go** | They teleport by magic. The picture-join replaces them and teaches "maps and viewpoint" truthfully. |
| 50 levels with star ratings, numbered star grid, locked stars (`is-locked`, `aria-disabled`) | **Go** | Locked-thing teasing and a score-like star count break the calm rules. Replaced by 20 designed puzzles inside a story; unsolved future puzzles are simply not shown. |
| Surprise Island generator (`gen.js`), gift unlock after level 14, `surpriseTries` idle work | **Go** | An endless random reward loop is "just one more". Free play replaces it and is open from the start. |
| Trophy/crown parade, "Yay!" panel, auto Next | **Go** | Replaced by one quiet resting scene per chapter with three equal choices. The old win panel praised the result with a shout; the new words praise the effect ("The bridge came down."). |
| `world.js`, `table.js`, `board.js`, `doll.js`, `gait.js`, `art.js`, `frame.js`, `sight.js`, `themes.js`, `spring.js`, `game.css` | **Go (rewrite)** | The SVG tabletop, the peg doll and the beige themes are exactly the look the studio is leaving. `three` is installed but only `Vector3` is imported (`frame.js`); the real 3D diorama is new work. |
| `matter-js`, `src/kit/physics.js`, `src/kit/wood.js` and their tests | **Go** | Only the old table used them. Remove the dependency. Keep `src/kit/touch.js` only if the new input module still imports `FINGER`; delete `src/kit/motion.js` if unused. |
| Fredoka (`public/fonts/fredoka-700.woff2`, `OFL.txt`, the `@font-face` and the `font-family: Fredoka` stack in `src/style.css`, the REQUIRED entry in `public/sw.js`) | **Go** | Replaced by Philosopher and Andika. A leftover `@font-face` for the deleted file would 404 and the gate fails on any 404, so grep `fredoka` in `src`, `test`, `public`, `index.html` and `scripts` must be empty at the end. |
| `src/style.css` (766 lines: the shared wooden-toy shell with the shelf palette, `.screen`, `.home-btn`, `.again`, `.jar-wrap` and other rules for games that are no longer here) | **Go (rewrite to about 40 lines)** | Keep only the reset: `box-sizing`, no selection or callout, `html, body { height: 100%; overflow: hidden; overscroll-behavior: none; touch-action: none; margin: 0 }`, `body { position: fixed; inset: 0 }`, the button reset, a `.sr-only` class. All look lives in `game.css` scoped under `.pp`. |
| `test/princess-path.test.js` (rules) | **Keep, port** | Port to `rules.js`. The assertion "the first fourteen islands keep their ids and layouts" and the "fifty handcrafted levels" test are **deleted** (the levels are replaced). Delete `princess-path-frame`, `-motion`, `-sight`, `-surprise` tests. Rewrite `princess-path-progress.test.js` for save v2. |
| `test/voice-speakers.test.js` | **Edit one line** | Add `'princess-path'` to `SPEAKING_GAMES` once the narrator entry exists (the test then checks the preset, speed and pitch of the new entry). |
| `src/voice/**`, `src/audio.js`, `src/sound.js`, `src/press.js`, `src/guards.js`, `src/gesture.js`, `src/pwa.js`, `vercel.json` | **Untouched** | Binding. The only voice edit allowed is the narrator entry (section 7). |
| Nudge after 20 s | **Change to 25 s, once or twice, then silent** | Bible: about 25 quiet seconds, never nags. |
| `window.__princess` (dev only) | **Go** | Replaced by `window.__sparkleTest`, present in the production build. |

**Montessori and calm audit of the new design** (every rule checked against a feature): self-chosen work (Continue, chapter map, free play from the start); one difficulty isolated per puzzle (the "new idea" column in section 4); concrete before abstract (a stone you can turn before a lever before a ribbon before a viewpoint); control of error in the material (the glow, the gap, the sagging nothing: no buzzer, no red, no lives, no lost progress, every action is reversible and Undo is always there); no timers, streaks, rewards, currencies, star ratings, scores, confetti storms, notifications; the next chapter never starts by itself; one soft pause offer after about three chapters; praise names the effect, never the child.

---

## 2. Story bible

### 2.1 World, people, virtue

**Evenlight** is a small kingdom on hills above a sea. Every evening five beacons are lit so that boats and walkers can find the way home. The old lamplighter, who has done it for forty years, has tired knees tonight. The Queen (Mommy, from `cast.js`) asks Audrey, who says yes.

**Courage and kindness, shown by what she does.**

- Kindness is a choice with a face. At every Crossing she meets a child in trouble and chooses **Help** or **Walk on**, two equal buttons with pictures. If she walks on, the child says "That is all right. I will be here." and the beacon island opens anyway, but with a plain gap where the child's gift belongs. The gap, drawn in the shape of the missing piece, is the visible and gentle consequence. Audrey says she will come back; a soft button with the child's face leads there. Mending is a good act: on return the child says "You came back. Thank you." Nothing is lost, nothing is scolded.
- The help is the gift. Hugh's plank, Mia's crank, Olivia's raft, Luke's lift cage and Bella's ladder are pieces of the later roads. In the last puzzle all five are needed: "Every road here was given by a friend."
- Courage is a deliberate step, never a reflex. In every help puzzle and every beacon puzzle, when the road is whole, Audrey does **not** walk by herself. A gold ring pulses at her feet and a large button appears: **Go first** (help puzzles) or **Go on** (beacon puzzles). The child taps it, and the princess chooses to go: she breathes in (chest rises, hands tighten on the lantern), says a short line, and steps. In help puzzles the shy child hangs back and follows after she has gone ("I am a little scared too. I will go."). Courage is going while a little scared; nobody lectures. In road puzzles the walk starts by itself (nothing frightening).
- Consequences are gentle and visible in the world: unhelped friends keep a small pennant on the kingdom model until mended; lit beacons stay lit; a friend who was helped appears waving at the start of the beacon road.

**Ember** is a firefly who lives in Audrey's lantern. It is the hint button's face and the flame's keeper. It never speaks in its own voice: its words are narrator lines. It wiggles after 25 quiet seconds.

**Cast** (names and hair from `src/cast.js`; skin `#F2D0B1`; everybody dressed fully, practically, for weather; see section 6.6):

| Id | Role in the story | Appears |
|---|---|---|
| `audrey` | The princess, the player's part. Golden blonde ponytail, about five or six. | Always |
| `mommy` | The Queen. Light brown long hair. Sends Audrey, waves from the castle window at the end. | Prologue, finale, kingdom |
| `daddy` | The Keeper of the Great Beacon at the summit. Blond, short hair. Two lines. | Chapter 5, finale |
| `hugh` | Harbour boy, auburn short hair, cap. Boat stuck on a sand bar. Gift: **plank** | Chapter 1 |
| `mia` | Terrace gardener, black long hair. Watering can fell. Gift: **crank** (a lever) | Chapter 2 |
| `olivia` | Reed-bed girl, pale blonde braid, yellow raincoat. Raft drifted off. Gift: **raft** | Chapter 3 |
| `luke` | Tower mechanic, dark brown swept hair, brass goggles. Turntable stuck. Gift: **lift cage** | Chapter 4 |
| `bella` | Peak weaver, chestnut long hair. Ribbon snapped. Gift: **ladder** (a stair) | Chapter 5 |

### 2.2 Chapters

Five chapters, four puzzles each (A and B roads, H help, K beacon), 20 puzzles. Each chapter has its own place, hour, weather and sky, and adds exactly one new idea. The order inside a chapter: A, B, Crossing (choose), H and K in the order she chooses (K shows its gap if H is not done), Beacon lit, Resting scene.

| Ch | Place | Hour and weather | Sun or moon | New idea | Helper and gift | Beacon |
|---|---|---|---|---|---|---|
| 1 | Coral Harbour: quay, boats, low houses, a striped lighthouse | 4 pm, calm sea, long shadows | Sun low right | Turn a stone; corners; two walkers; stairs | Hugh, plank | Harbour Light |
| 2 | Peach Terraces: stepped hill gardens, peach trees, waterwheel, pergolas | Golden hour, warm wind, drifting petals | Sun left, lower than the horizon line of the hills | Levers at a distance; the lift | Mia, crank | Terrace Light |
| 3 | The Water Garden: lily lake, reed beds, stone arcades, a heron | Sunset, still water mirrors the sky, mist bands, first fireflies | Sun half set behind the lake, centre | Ribbons (twin stones); the raft | Olivia, raft | Water Light |
| 4 | The Plum Tower: tall tower of plum stone, bridges, lanterns | Dusk, blue hour, lanterns wake, first stars | Crescent moon high right | **Turn the world**: roads that touch in the picture are joined; things hide behind towers | Luke, lift cage | Tower Light |
| 5 | Beacon Peak: snow ridge, the Great Beacon on the summit | Night, full moon, thin aurora, stars | Moon top centre | All ideas together | Bella, ladder | Great Beacon |

The hour moves from late afternoon to night across the game. That is the only "time pressure" and it is story, never a timer.

### 2.3 Flow

1. **Title** (Begin, or Continue and New game). 2. **Prologue** once (skippable). 3. Per chapter: **Card** (3 s, tap to skip, voice reads the title), puzzle A, puzzle B, **Crossing** (the child in trouble, two buttons: *Help [name]* and *Walk on*), then H and K in her order, **Beacon lighting** (long calm shot of the beacon catching, beam sweeping out, the kingdom model lighting a small window), **Resting scene** (section 5.2: the kingdom model zoomed on the chapter just lit; three equal buttons: *Stay and look*, *Next chapter*, *Free play*). 4. After the third chapter in one sitting, once, a soft offer: *Rest here* / *Keep going* (line `pause.1`). *Rest here* returns to the title screen (Continue is primary). 5. After chapter 5, the **finale** (lines `fin.1` to `fin.3`) and the resting scene "Evenlight glows" with three equal buttons *Stay and look*, *Free play*, *Visit a chapter* (opens the kingdom map to replay any puzzle).

Between puzzles inside a chapter there is no auto-advance: after the walk, a single large button **Next island** (icon: arrow on a stone) appears and the voice reads the "done" line. After B the button reads **Next** and opens the Crossing.

**Replaying and choice order.** Every solved puzzle can be replayed from the kingdom map (a puzzle replays with a fresh initial arrangement identical to the stored one; progress is not touched). H can be done before or after K; K is entered at any time. K without its gift shows the gap (see 3.7). When she returns and finishes H, the next button reads **Back to the beacon** and K opens ready.

### 2.4 Lines

Every spoken line is below as data (`docs/design/verify.mjs` checks speakers, 12 words at most, plain ASCII, no ellipsis, unique ids). Narration plays through the narrator voice (`F3`, section 7). Text is also shown in the narration bar (an `aria-live="polite"` region, 24 px or more, sections 6.3 and 6.8); the speaker icon repeats the line. `spoken:false` means text only. Lines whose id ends `.sub` are the card sub-titles.

**Staging notes per line group follow each heading. Wording is final.**

#### Prologue (plays once after Begin; every panel can be skipped with the Skip button)

Panel 1 is the Queen's tower room at golden hour: Mommy (the Queen) at a window, the five beacons far away on the hills as unlit dark towers. Panel 2 is a close two-shot, Mommy kneeling to Audrey. Panel 3 is Audrey's lantern being lit from the hearth, Ember (the firefly) waking inside it. Panel 4 is the castle gate and the first path.

```json story
[
  {"id": "pro.1", "who": "narrator", "text": "In the kingdom of Evenlight, five beacons guide everyone home."},
  {"id": "pro.2", "who": "mommy", "text": "The old lamplighter has tired knees tonight."},
  {"id": "pro.3", "who": "mommy", "text": "Will you light the beacons for him, Audrey?"},
  {"id": "pro.4", "who": "audrey", "text": "Yes. I will go first."},
  {"id": "pro.5", "who": "narrator", "text": "Audrey takes the lantern. The sun is low."},
  {"id": "pro.6", "who": "mommy", "text": "Carry the flame carefully. It knows the way."}
]
```

#### Chapter 1: Coral Harbour (four o'clock, calm sea)

Card: the quay seen low from the water, gulls, the unlit Harbour Light. Hugh sits at the end of the quay (crossing scene). In the help puzzle Hugh stands on his own pad; when the road is whole a gold ring pulses at Audrey's feet and the Go first button appears; tapping it makes Audrey walk first, and Hugh follows after she has reached the boat's pad.

```json story
[
  {"id": "ch1.card", "who": "narrator", "text": "Chapter one. Coral Harbour."},
  {"id": "ch1.sub", "who": "narrator", "text": "A quiet quay at four o'clock.", "spoken": false},
  {"id": "c1a.intro", "who": "narrator", "text": "Tap the road stone to turn it."},
  {"id": "c1a.intro2", "who": "narrator", "text": "Each tap is a quarter turn, to the right."},
  {"id": "c1a.done", "who": "narrator", "text": "The road is whole."},
  {"id": "c1b.intro", "who": "narrator", "text": "Two roads lead home. Turn the stones to make one."},
  {"id": "c1b.turn", "who": "narrator", "text": "Turning like a clock hand is called clockwise."},
  {"id": "c1b.done", "who": "narrator", "text": "Now the road reaches the harbour wall."},
  {"id": "x1.meet1", "who": "narrator", "text": "A boy sits at the end of the quay."},
  {"id": "x1.meet2", "who": "hugh", "text": "My boat is stuck on the sand bar."},
  {"id": "x1.meet3", "who": "hugh", "text": "Could you help me reach it?"},
  {"id": "x1.wait", "who": "hugh", "text": "That is all right. I will be here."},
  {"id": "c1h.intro", "who": "narrator", "text": "Two roads, one boat. Make them meet."},
  {"id": "c1h.go1", "who": "hugh", "text": "I am not sure it will hold."},
  {"id": "c1h.go2", "who": "audrey", "text": "I will go first."},
  {"id": "c1h.go3", "who": "hugh", "text": "Then I will follow."},
  {"id": "c1h.done1", "who": "narrator", "text": "The boat is free."},
  {"id": "c1h.done2", "who": "hugh", "text": "Thank you, Audrey. Take my best plank."},
  {"id": "c1h.done3", "who": "audrey", "text": "Thank you, Hugh."},
  {"id": "c1h.back", "who": "hugh", "text": "You came back. Thank you."},
  {"id": "c1k.intro", "who": "narrator", "text": "The lighthouse stands at the end of the quay."},
  {"id": "c1k.gap1", "who": "audrey", "text": "A plank is missing here."},
  {"id": "c1k.gap2", "who": "narrator", "text": "Hugh has a plank. He needs help first."},
  {"id": "c1k.go", "who": "audrey", "text": "It is high. I will go slowly."},
  {"id": "c1k.done1", "who": "narrator", "text": "The Harbour Light is lit."},
  {"id": "c1k.done2", "who": "narrator", "text": "Far out at sea, a boat turns for home."},
  {"id": "rest1", "who": "narrator", "text": "The harbour glows. What would you like to do?"}
]
```

#### Chapter 2: Peach Terraces (golden hour, a warm wind)

Card: stepped terraces with peach trees, a waterwheel, petals in the wind. Mia kneels beside a toppled watering can on the upper terrace; her can has fallen to the lower path (the goal pad in the help puzzle).

```json story
[
  {"id": "ch2.card", "who": "narrator", "text": "Chapter two. Peach Terraces."},
  {"id": "ch2.sub", "who": "narrator", "text": "The wind smells of blossom.", "spoken": false},
  {"id": "c2a.intro1", "who": "narrator", "text": "A heart-shaped lever stands by the bridge."},
  {"id": "c2a.intro2", "who": "narrator", "text": "Pull it and see what moves."},
  {"id": "c2a.done", "who": "narrator", "text": "The bridge came down."},
  {"id": "c2b.intro", "who": "narrator", "text": "Up the terrace by lift or by stairs. Choose one."},
  {"id": "c2b.done", "who": "narrator", "text": "From up here the sea is gold."},
  {"id": "x2.meet1", "who": "narrator", "text": "A girl kneels among the peach trees."},
  {"id": "x2.meet2", "who": "mia", "text": "My watering can fell to the lower path."},
  {"id": "x2.meet3", "who": "mia", "text": "I cannot get down. Can you help?"},
  {"id": "x2.wait", "who": "mia", "text": "That is all right. I will be here."},
  {"id": "c2h.intro", "who": "narrator", "text": "One lever can move two things at once."},
  {"id": "c2h.go1", "who": "mia", "text": "The path is steep."},
  {"id": "c2h.go2", "who": "audrey", "text": "I will go first."},
  {"id": "c2h.go3", "who": "mia", "text": "Then I will follow."},
  {"id": "c2h.done1", "who": "mia", "text": "There it is, safe and sound."},
  {"id": "c2h.done2", "who": "mia", "text": "Take my crank. It moves heavy things."},
  {"id": "c2h.done3", "who": "audrey", "text": "Thank you, Mia."},
  {"id": "c2h.back", "who": "mia", "text": "You came back. Thank you."},
  {"id": "c2k.intro", "who": "narrator", "text": "The beacon waits at the top of the terraces."},
  {"id": "c2k.gap1", "who": "audrey", "text": "The lever is missing here."},
  {"id": "c2k.gap2", "who": "narrator", "text": "Mia has a crank. She needs help first."},
  {"id": "c2k.go", "who": "audrey", "text": "The wind is strong. I will hold on."},
  {"id": "c2k.done", "who": "narrator", "text": "The Terrace Light is lit. Petals drift in its glow."},
  {"id": "rest2", "who": "narrator", "text": "The terraces glow. What would you like to do?"}
]
```

#### Chapter 3: The Water Garden (sunset, still water, first fireflies)

Card: a lily lake that mirrors a coral and plum sky, a heron, mist. Olivia stands on a reed bed with a fishing net; her raft is a drifting dot. In the help puzzle the raft belongs to the puzzle; at the end Olivia pushes her own raft to Audrey.

```json story
[
  {"id": "ch3.card", "who": "narrator", "text": "Chapter three. The Water Garden."},
  {"id": "ch3.sub", "who": "narrator", "text": "The water is as still as glass.", "spoken": false},
  {"id": "c3a.intro1", "who": "narrator", "text": "A ribbon ties two stones together."},
  {"id": "c3a.intro2", "who": "narrator", "text": "Turn one, and the other turns too."},
  {"id": "c3a.done", "who": "narrator", "text": "Tied together, they fit."},
  {"id": "c3b.intro1", "who": "narrator", "text": "A raft floats between the banks."},
  {"id": "c3b.intro2", "who": "narrator", "text": "Tap the raft to send it along."},
  {"id": "c3b.done", "who": "narrator", "text": "The raft carries her across."},
  {"id": "x3.meet1", "who": "narrator", "text": "A girl stands on a bed of reeds."},
  {"id": "x3.meet2", "who": "olivia", "text": "My raft drifted off. Now I am stranded."},
  {"id": "x3.meet3", "who": "narrator", "text": "Stranded means stuck, with no way across."},
  {"id": "x3.wait", "who": "olivia", "text": "That is all right. I will be here."},
  {"id": "c3h.intro", "who": "narrator", "text": "Both roads need the same raft."},
  {"id": "c3h.go1", "who": "olivia", "text": "The water looks deep."},
  {"id": "c3h.go2", "who": "audrey", "text": "I will go first."},
  {"id": "c3h.go3", "who": "olivia", "text": "Then I will follow."},
  {"id": "c3h.done1", "who": "olivia", "text": "Dry feet! Thank you, Audrey."},
  {"id": "c3h.done2", "who": "olivia", "text": "Take my raft. It floats true."},
  {"id": "c3h.done3", "who": "audrey", "text": "Thank you, Olivia."},
  {"id": "c3h.back", "who": "olivia", "text": "You came back. Thank you."},
  {"id": "c3k.intro", "who": "narrator", "text": "The still water shows the sky upside down."},
  {"id": "c3k.gap1", "who": "audrey", "text": "A raft is missing here."},
  {"id": "c3k.gap2", "who": "narrator", "text": "Olivia has a raft. She needs help first."},
  {"id": "c3k.go", "who": "audrey", "text": "The water is deep. I will walk carefully."},
  {"id": "c3k.done", "who": "narrator", "text": "The Water Light is lit. The whole lake glows."},
  {"id": "rest3", "who": "narrator", "text": "The lake glows. What would you like to do?"}
]
```

#### Chapter 4: The Plum Tower (dusk, lanterns waking, first stars)

Card: a tall tower of plum stone with lit windows and bridges, the moon rising. Luke stands beside a brass turntable wheel on a ledge, goggles pushed up on his forehead.

```json story
[
  {"id": "ch4.card", "who": "narrator", "text": "Chapter four. The Plum Tower."},
  {"id": "ch4.sub", "who": "narrator", "text": "Night is coming. The lanterns wake.", "spoken": false},
  {"id": "c4a.intro1", "who": "narrator", "text": "In this tower, roads that touch in the picture are joined."},
  {"id": "c4a.intro2", "who": "narrator", "text": "Turn the world to find where they touch."},
  {"id": "c4a.intro3", "who": "narrator", "text": "Where you look from is your viewpoint."},
  {"id": "c4a.done", "who": "narrator", "text": "Seen from here, the roads meet."},
  {"id": "c4b.intro", "who": "narrator", "text": "A gap can close from either side. Try both."},
  {"id": "c4b.done", "who": "narrator", "text": "The tower was nearer than it looked."},
  {"id": "x4.meet1", "who": "narrator", "text": "A boy squints at a stuck brass wheel."},
  {"id": "x4.meet2", "who": "luke", "text": "My turntable will not turn."},
  {"id": "x4.meet3", "who": "luke", "text": "Without it, nobody can see the tower's roads."},
  {"id": "x4.wait", "who": "luke", "text": "That is all right. I will be here."},
  {"id": "c4h.intro", "who": "narrator", "text": "Two roads cross the same gap. Look carefully."},
  {"id": "c4h.go1", "who": "luke", "text": "I am afraid to climb. Will you go first?"},
  {"id": "c4h.go2", "who": "audrey", "text": "I am a little scared too. I will go."},
  {"id": "c4h.go3", "who": "luke", "text": "Then I will follow."},
  {"id": "c4h.done1", "who": "luke", "text": "It turns! Take my lift cage."},
  {"id": "c4h.done2", "who": "luke", "text": "A lift cage rises on a rope."},
  {"id": "c4h.done3", "who": "audrey", "text": "Thank you, Luke."},
  {"id": "c4h.back", "who": "luke", "text": "You came back. Thank you."},
  {"id": "c4k.intro", "who": "narrator", "text": "Some things hide until you walk around them."},
  {"id": "c4k.gap1", "who": "audrey", "text": "The lift cage is missing."},
  {"id": "c4k.gap2", "who": "narrator", "text": "Luke has it. He needs help first."},
  {"id": "c4k.go", "who": "audrey", "text": "It is dark and high. I have my lantern."},
  {"id": "c4k.done", "who": "narrator", "text": "The Tower Light is lit. The first stars come out."},
  {"id": "rest4", "who": "narrator", "text": "The tower glows. What would you like to do?"}
]
```

#### Chapter 5: Beacon Peak (night, moon, a thin aurora)

Card: a snowy ridge under a full moon, the unlit Great Beacon on the summit, the four lit beacons small and far below. Daddy (the Keeper of the Great Beacon) waits beside the brazier at the very top; he is small in the picture until the last puzzle. Bella waits by a loom of silver thread in a cave mouth.

```json story
[
  {"id": "ch5.card", "who": "narrator", "text": "Chapter five. Beacon Peak."},
  {"id": "ch5.sub", "who": "narrator", "text": "The highest light of all.", "spoken": false},
  {"id": "c5a.intro", "who": "narrator", "text": "This stair is cut in two. Find where it joins."},
  {"id": "c5a.done", "who": "narrator", "text": "Up she climbs, step by step."},
  {"id": "c5b.intro", "who": "narrator", "text": "Three bridges, three levers. Each lever moves more than one."},
  {"id": "c5b.done", "who": "narrator", "text": "All three lanterns are lit."},
  {"id": "x5.meet1", "who": "narrator", "text": "A girl waits beside a loom of silver thread."},
  {"id": "x5.meet2", "who": "bella", "text": "My ribbon snapped on the stair."},
  {"id": "x5.meet3", "who": "bella", "text": "Can you help me reach the top?"},
  {"id": "x5.wait", "who": "bella", "text": "That is all right. I will be here."},
  {"id": "c5h.intro", "who": "narrator", "text": "Two climbers, one ribbon, one summit."},
  {"id": "c5h.go1", "who": "bella", "text": "I cannot look down."},
  {"id": "c5h.go2", "who": "audrey", "text": "I will go first. Look at the path."},
  {"id": "c5h.go3", "who": "bella", "text": "Then I will follow."},
  {"id": "c5h.done1", "who": "bella", "text": "I did it! Thank you, Audrey."},
  {"id": "c5h.done2", "who": "bella", "text": "Take my ladder. It reaches the highest light."},
  {"id": "c5h.done3", "who": "audrey", "text": "Thank you, Bella."},
  {"id": "c5h.back", "who": "bella", "text": "You came back. Thank you."},
  {"id": "c5k.intro", "who": "narrator", "text": "Every road here was given by a friend."},
  {"id": "c5k.gap1", "who": "audrey", "text": "A piece is missing. I must go back for it."},
  {"id": "c5k.gap2", "who": "narrator", "text": "Someone is waiting. Open the kingdom to find them."},
  {"id": "c5k.dad", "who": "daddy", "text": "Take your time. The light will wait."},
  {"id": "c5k.go", "who": "audrey", "text": "Friends built this road. I can walk it."},
  {"id": "c5k.done1", "who": "narrator", "text": "The Great Beacon is lit."},
  {"id": "c5k.done2", "who": "daddy", "text": "Look, Audrey. All five are shining."},
  {"id": "fin.1", "who": "narrator", "text": "Far away, a boat sees the light and turns for home."},
  {"id": "fin.2", "who": "mommy", "text": "The whole kingdom is full of light."},
  {"id": "fin.3", "who": "narrator", "text": "Hugh, Mia, Olivia, Luke and Bella each light a lamp."},
  {"id": "rest5", "who": "narrator", "text": "Evenlight glows. What would you like to do?"}
]
```

#### Shared lines (hints, pauses, menus)

These play in every chapter. Hint lines are spoken by the narrator voice as Ember's words; Ember never speaks in its own voice.

```json story
[
  {"id": "go.open", "who": "narrator", "text": "The road is open."},
  {"id": "hint.glow", "who": "narrator", "text": "Look where the glow stops."},
  {"id": "hint.piece", "who": "narrator", "text": "Try this piece."},
  {"id": "hint.lever", "who": "narrator", "text": "Try this lever."},
  {"id": "hint.raft", "who": "narrator", "text": "Try this raft."},
  {"id": "hint.world", "who": "narrator", "text": "Try turning the world."},
  {"id": "hint.hidden", "who": "narrator", "text": "Something hides behind the tower."},
  {"id": "hint.show", "who": "narrator", "text": "Watch. I will show you."},
  {"id": "pause.1", "who": "narrator", "text": "That was a long walk. Shall we rest?"},
  {"id": "newgame.ask", "who": "narrator", "text": "Start again? The lit beacons will go out."},
  {"id": "walkon", "who": "audrey", "text": "I will come back."},
  {"id": "kingdom.open", "who": "narrator", "text": "This is Evenlight. Every light you lit shines here."},
  {"id": "kingdom.waiting", "who": "narrator", "text": "A friend is still waiting here."},
  {"id": "free.open", "who": "narrator", "text": "This is the builder's table. Put stones where you like."},
  {"id": "free.walk", "who": "narrator", "text": "The road is whole. Let her walk it."},
  {"id": "free.saved", "who": "narrator", "text": "Saved to your shelf."}
]
```

---

## 3. Core interaction and rules

### 3.1 The stage

A fixed **true isometric** orthographic camera looks along the direction (1, 1, 1) at a diorama. Pieces sit on a grid: x east, z south, y up. Because the camera looks along (1, 1, 1), moving a tile by (+1, +1, +1) does not move it on screen. That single fact is the viewpoint rule (3.3). Turning the world is rotating the diorama group about the y axis in quarter turns while the camera and the sun stay fixed, so light and shadows slide across the stones as they turn.

- Camera: `new OrthographicCamera`, position `target + (30, 30, 30)`, `lookAt(target)`, near 1, far 120. World unit to screen pixels: `s = u / 0.8165` where `u` is the projected edge length in pixels (every cell edge and every vertical unit project to the same length `u`).
- `group.rotation.y = yaw * PI/2`, animated with a spring (stiffness 90, damping 14, about 0.7 s) between quarter turns. Yaw as the rules define it: `yaw 0` camera south-east, `1` south-west, `2` north-west, `3` north-east. **Turn left** makes the near corner of the diorama swing to the left (engine token `L`, yaw minus 1 modulo 4); **Turn right** swings it to the right (`R`, yaw plus 1).
- **Fit.** Puzzle footprint `w` by `d` cells, height `h` levels. Choose `u = min((W - 48) / ((w + d) * 0.866 + 0.8), (H - top - bottom) / ((w + d) * 0.5 + (h - 1) * 0.9 + 1.8))`, with `top = 96` and `bottom = 120` (landscape) or `190` (portrait, to leave room for the narration bar above the buttons). Centre the footprint's centre on the screen centre of the free area. The same `u` is used for all four yaws (the footprint diamond is yaw independent). `verify.mjs` asserts `u >= 50` px for every puzzle at 1024x768, 768x1024, 1366x1024 and 744x1133: the tile top is then at least 86 px wide, and tap proxies (3.4) make every target at least 64 px. **Phone (390x844)** is supported, not the design target: `verify.mjs` prints `u` there too (chapters 1 to 3: 36 to 80 px; chapters 4 and 5: 31 to 44 px; the Great Beacon 31 px). At that size the tap proxy rule is what makes it usable (the finger picks the nearest tappable piece within 36 px, so mis-taps are rare and Undo is always there). Phone rules: below 600 px wide the three-button rows (Resting, Crossing) become a column of 220 by 80 buttons, the narration bar may use three lines at 24 px, Turn left and Turn right sit in the bottom row beside Undo and Hint, and nothing else changes.
- **Audrey's size.** Audrey is 1.7 cell units tall (a toy-proportioned princess standing on slabs 0.3 thick). On the smallest boards (chapter 1, `u` about 120 px) she is 200 px, a quarter of the screen height in landscape. On the biggest (the last two puzzles, `u` about 52 px) she is 88 px, but the **walk camera** (3.6) zooms to 1.45 times and follows her, and the Crossing, Card, Resting and Title scenes always show her at 28 percent of the screen height or more. Measure and keep it.
- **First frame.** The camera starts 12 percent zoomed out and eases in over 0.9 s (reduced motion: no ease).

### 3.2 Pieces

All pieces are stone slabs 0.3 high on a 1 by 1 cell. Every piece shows its road as a **shape** (an inlaid channel with a lamp strip), so it never relies on colour. The channel openings are the engine's openings.

| Type (engine) | Looks like | Tappable | Behaviour |
|---|---|---|---|
| `pad` | Round faceted plinth, brass ring. Start pad has a lantern stand; goal pad has the beacon (or boat, can, summit) | no | Four openings. Walker start and goal. |
| `straight` | Slab with a straight channel | tap or drag turns | Two opposite openings. Two orientations are distinct. |
| `corner` | Slab with an elbow channel | turns | Two adjacent openings. Four orientations. |
| `tee` | Slab with a T channel | turns | Three openings. Four orientations. |
| `stairs` | Faceted flight of five steps, 1 level high, carved low end and high end | turns | Opening at the low end (same level) and one at the top (one level up). The cell above the stairs is reserved. |
| `bridge` | A leaf of stone hinged at one edge. Down: a span. Up: stands on edge like a gate | **no** (lever only) | A straight span when down. Up: blocks the view like a wall. |
| `lever` | A post with a heart-shaped brass handle | tap | Toggles itself and every target. Draws a thread of light to each target when pulled. |
| `lift` | A cage with a column. Base cell always road; the platform at `high` joins when up | **no** (lever only) | When up, the base cell and the top cell are connected vertically; both have four openings. |
| `raft` | A flat float on water with a short channel, moored in one of 2 or 3 slots marked by lily-pad rings | tap (next slot) or drag to a slot | The road piece is wherever the raft floats. |
| `block` | Scenery that stands in the way: house, tree, tower (towers are stacks of blocks) | no | Occupies a cell. Hides what is behind it (3.3). |
| `socket` | Where a gift belongs and is not held yet: empty stone mount with a dashed glowing outline of the gift | no | Nothing walks through it. |
| ribbon (a `link` group) | A silk ribbon looping between two stones (a gold line in screen space that swings as they turn) | | Tapping either stone turns both. |

### 3.3 Rules in words (the module is normative)

1. A piece has openings; two neighbouring cells on the same level connect when both open toward each other. Stairs connect a low end on their level with a flat piece one level up at the top end. A lift connects its base and top cells when up.
2. One tap turns a stone a quarter turn **clockwise** seen from above. A drag turns it either way (3.4). Each quarter is one action.
3. A lever flips itself and all its targets (bridges go up or down; lifts go up or down). A bridge has no tap of its own.
4. A raft moves to its next slot on a tap (or to a chosen slot by drag).
5. Ribbon: turning one stone of a group turns all of them one quarter.
6. Every walker needs a road from their start to their goal at the same moment. Walkers do not block each other.
7. **The picture-join.** Only in puzzles marked `joins:true` (chapters 4 and 5; the Plum Tower's magic). Two roads A and B are joined when, from the current view, B appears exactly where A's neighbour in the direction of A's opening would appear: `B = A + e + t * (viewAxis, 1)` where `e` is A's flat opening direction, `viewAxis` is the horizontal part of the direction to the camera, and `t` is a nonzero whole number with `|t| <= 2`. B must open back toward A (`-e`). Both seam cells (`A + e` and `B - e`) must be empty, and nothing solid may stand in front of A or B on the line toward the camera. The join works the same in both directions. Only flat openings join; stairs only join at their low end.
8. **Hidden behind a tower** (same puzzles): a piece cannot be tapped when something solid (a block, a standing bridge, a lift column, a stair) stands in front of it on the line toward the camera (within 4 cells). A tap there is just a tap on the tower: it wobbles. Turning the world shows the piece. (In chapters 1 to 3, `joins:false`, hiding is only a picture: a partly covered piece can still be tapped and the pick prefers a tappable piece over scenery; `verify.mjs` makes sure the starting view shows every tappable piece and that no piece is covered in more than two of the four views.)
9. **Gifts.** A beacon puzzle lists `needs`. A piece with `gift:"id"` exists only if that gift is held; otherwise a `socket` stands in its place. Solvability is asserted both ways: solvable with every gift, unsolvable if any one is missing.

Every action has an inverse (turn back, pull again, next slot until it cycles, turn the world the other way), so no arrangement is a dead end, nothing can be lost, and **Undo** (3.4) is always allowed. `verify.mjs` states the shortest solution length for each puzzle; actions that spend a counter-clockwise turn as one action (a drag) count 1, a tap counts 1 per quarter.

### 3.4 Gestures, targets, undo

One pointer controls everything; two fingers do nothing special. All of this runs on pointer events and the `bindPress` helper for buttons.

| Gesture | Starts on | Result |
|---|---|---|
| Tap | A turnable stone | Quarter turn clockwise: the stone lifts 0.12 cell, spins with a spring (stiffness 220, damping 16, a small overshoot) and settles with a stone click. |
| Drag around | A turnable stone, moved more than 12 px | The stone follows the finger's angle around its screen centre, snaps to the nearest quarter on release with a spring. Clockwise and counter-clockwise both work. One gesture is one undo step, however many quarters. |
| Tap | A lever | The handle throws, a bead of light travels along a thread to each target, the targets respond 0.35 s later. |
| Tap or drag | A raft | Tap: next slot. Drag along the water to a lily ring: that slot. Slow glide, 0.9 s, with a gentle rock. |
| Tap-tap | A tray stone (free play) then a free cell | Places it. (Drag from the tray also places.) |
| Drag | Empty background (sky, water, ground outside pieces) | Turns the world: the diorama follows the finger (a drag of 0.55 screen widths is a quarter turn), releases to the nearest quarter, and a quick flick always goes one quarter in its direction. Drag right turns the near corner to the right. |
| Press | **Turn left** or **Turn right** (84 px, icon plus word, bottom corners) | One quarter turn of the world. Same springs. Works from chapter 1. Bound with `bindPress(el, fn, { repeat: true })` so it can be pressed again every 100 ms. |
| Press | **Undo** (72 px) | Takes back the last gesture. Always enabled. Also `repeat: true`. |
| Press | **Hint** (84 px, Ember) | Next rung of the hint ladder (3.8). |

**Hit testing.** Each tappable piece has an invisible proxy: a box 1.3 cells wide and long and 1.4 cells high for levers (1.0 for others), plus a ground proxy of the full cell. Pick = nearest proxy hit by ray from the pointer; if none, the nearest tappable piece whose projected centre is within 36 px of the pointer (so every target is effectively 64 px or larger). If the nearest proxy hit is a `block`, nothing turns and the block wobbles (0.25 s) with a soft thud: that is the discovery cue for hidden things. If the pick is a piece the rules refuse (hidden, fixed), it gives a tiny shake and no sound of failure.

**The pick follows the rules, not the ray.** Raycasting only chooses *which* tappable piece the finger meant. A tap is accepted exactly when `rules.visible()` says the piece is visible, and it is refused when the nearest ray hit is a `block` whose cell stands on the piece's view line; a block that merely overlaps a corner of a piece never steals a tap from the visible part. Scenery obeys two art rules so the picture and the rules agree: **a block's mesh stays inside its cell** (a footprint of at most 0.9 by 0.9, exactly `n` cells tall for a tower of `n` blocks, plus at most a 0.6 roof on the top block), and **a lever is at most 0.9 tall**, so one block diagonally in front of it hides it completely. `verify.mjs` also checks that at the starting view and at the solved view no block covers any pad, any tile of the lit road, any tappable piece (except the one lever the puzzle hides on purpose) or the 1.7 high figure standing on them.

**Drag conflict, decided.** A pointer that goes down on a turnable stone or raft turns that stone or raft, never the world. A pointer that goes down on anything else turns the world. There is no free orbit, no zoom, no pan.

**Undo** keeps a list of gestures. Each gesture is a list of engine tokens (`["b","b"]`, `["lv"]`, `["L"]`). The list is saved with the puzzle (section 8), so Undo still works after a reload. There is no Restart button: undoing everything returns the first arrangement.

### 3.5 Feedback and control of error

- **The road glows.** From each walker's start, the lit road is the cells that walker can reach now. It glows warm gold with a lamp strip and slow flowing light (period 1.2 s, speed 0.8 cell per second), unreached roads are cool grey-plum. The glow stops at the break. At the break a soft gold ring (radius 0.35 cell, 1.6 s breathing pulse) sits at the open edge. This is the whole control of error: she sees exactly where the road is not whole. Colour is never the only cue: shape (channel), motion (flow), and the ring carry the same meaning.
- Audrey's face and pose show it too: while the road is not whole she stands in **thinking**: her head turns toward the break, one hand on her chin. When it becomes whole she turns to the camera in **glad** for a heartbeat and, in road puzzles, starts to walk.
- A join that is active shows a **seam**: both ends flare with a small gold chevron, a lens of light spans the screen gap, a small chime plays. Seams are visible only when active.
- Turning a stone gives a click and a tiny dust puff. A lever gives a bright clack and a bead of light along the thread. A lift hums, rises, thunks. A raft laps. No feedback ever sounds like a buzzer or looks red.
- Nothing is ever "wrong": a puzzle that is not yet solved is just waiting.

### 3.6 Phases of a puzzle

`play` (she turns things) then, the moment every walker has a road, `whole`:

- **Road puzzles (kind `road`):** line `go.open` ("The road is open."), 0.6 s of settling, then `walk` (automatic).
- **Help and beacon puzzles (kind `help`, `beacon`):** `whole` holds: the gold ring pulses under Audrey's feet, a 96 px **Go first** (help) or **Go on** (beacon) button appears (icon: a lantern; pressing it never fails to work). The road stays whole and she can still turn things (if the road breaks the button fades back; the ring dims). Tapping the button starts `walk`. While waiting, nothing times out and Ember does not nag.
- `walk`: input is locked except Home. Walkers walk their routes, the leader first. Speed 1.1 cells per second on the flat, a slower step up stairs, the lift rides, the join step (below) is instant under the same screen position. Camera zoom follows Audrey to 1.45 times over 0.8 s. Courage beat: in help and beacon puzzles she stops for 0.8 s at the highest point of her route, looks down, breathes (chest rises), then goes on; the narrator's `go` line plays there.
- The **join step**: because A's end and B's start are on the same screen position, the figure walks to the edge of A, then is moved in 3D to B's edge while the screen position does not change (depth test off for one frame, `renderOrder` raised), and walks on. No pop.
- Followers (the helped child, the friend) set off when the leader is on the goal pad.
- `arrive`: the goal reacts (beacon catches in beacon puzzles; the boat floats; the can is picked up). Audrey in **glad**. The `done` lines play. The save is written. A **Next island** button appears 1.5 s after she arrives, on a fixed timer, never automatically followed.

### 3.7 The gap (beacon puzzle without its gift)

When a beacon puzzle's gift is not held, its piece is a `socket`: a stone mount with a dashed outline of the missing piece glowing softly, the gift's small icon (plank, handle, raft, cage, ladder) bobbing above it, and a faint thread of light running off-screen toward the child. The puzzle still plays: she can turn everything else. The first time she looks at it (or taps the socket), Audrey says `cNk.gap1` and the narrator `cNk.gap2`; a button with the child's face and the words **Back to Hugh** appears. The button is made for the first friend whose gift is missing, however many are missing (on the finale it is whoever she walked on from). Pressing Hint on a gap puzzle with nothing left to turn says `cNk.gap2` and makes that button (or the Kingdom button) glow. This is a single gentle, repeatable path, not a locked door. If the child's help puzzle is already done the socket cannot occur.

### 3.8 Hint ladder, nudge

Hints use the same enumeration as `docs/design/author/space.mjs` (port it as `hints.js`: enumerate the arrangements of the current puzzle from its initial arrangement with all tokens, multi-source breadth-first from solved arrangements gives the distance to home for every arrangement; cap 150000, built a slice per frame while idle). The next token is any neighbour one step nearer.

1. **Look here.** First press: the ring at the break pulses brighter, Ember flies to it and glows; line `hint.glow` ("Look where the glow stops.").
2. **A partial step.** Second press (without any move in between): Ember circles the **piece** (or lever, raft) the next token touches, or the Turn button if the next token is a world turn, or, if the next token is a world turn that unhides a tower-hidden lever, it points at the tower (line `hint.hidden`). Lines `hint.piece`, `hint.lever`, `hint.raft`, `hint.world`.
3. **Show me.** Third and later presses: a ghost hand does the next token itself (the piece turns, the lever throws, the world turns), line `hint.show` the first time. Pressing again does the next one. Pressing again does the next one: after the ghost hand has moved for her the ladder stays on rung 3 (`ladder.hold`), so each further press shows the next hand. Any move of her own returns the ladder to rung 1. The map is built in slices of 5 ms from 150 ms after the board opens, so the first press never freezes the picture (rung 1 does not need it at all).

No count, no cost, no change to the save. After 25 quiet seconds on a puzzle Ember wiggles once (a small spiral, no sound); after another 25 s once more; then never again on that puzzle. Any touch resets the quiet timer.

---

## 4. The puzzles (20, data and solutions)

**Reading a puzzle.** Each puzzle below has a text map (north at the top, `x` to the right, one block per level `y`), then a ```` ```json puzzle ```` block. The JSON is the single source of truth: it is what `docs/design/verify.mjs` parses. Map glyphs: `O` pad, `#` block (scenery, solid), `Y` lever, `U`/`u` lift base and top, `~` raft where it floats now, `_` socket, `*` after a glyph means that piece is a gift (a socket until the gift is held), box characters are roads (`│ ─` straights, `└ ┌ ┐ ┘` corners by their two openings, `├ ┬ ┤ ┴` tees by their three), `▲ ▶ ▼ ◀` stairs by the direction they climb, `=` or `‖` a bridge that is down, `x` a bridge that is up.

**Fields.** `view` is the starting yaw (0 to 3). `joins` switches on the picture-join and the hidden-behind-a-tower rule. `needs` lists the gifts the beacon puzzle requires. Each piece: `type`, cell `x y z`, `rot` (quarter turns clockwise from the shape's rot 0: straight `N S`, corner `N E`, tee `N E S`, stairs low end `S` and climb toward `N`), `link` (ribbon group), `fixed`, `gift`, lever `targets` and `on`, bridge `down`, lift `high` and `up`, raft `slots` `[x,y,z]` and `at`. `solution` is a shortest list of actions: a piece id is one quarter turn clockwise (or a lever pull, or the raft's next slot), `id-` is one quarter counter-clockwise (or the raft's previous slot), `L` / `R` turn the world left / right.

**Difficulty, backed by numbers.** The rating is mine, and the table in `verify.mjs`' output shows what supports it. "Glow-following" is a simulated child who only ever makes moves that do not shorten any walker's lit road: if it can still finish, the puzzle is solved by "turn whatever stops the glow". Ratings of 1 to 4 are glow-followable. A rating of 5 or more needs at least one of: coupling the glow does not show (ribbons, a lever that moves two things, one lever for two walkers, a lever hidden behind a tower), the picture-join, or a gift-gated beacon. 7 and up have at least 8 actions or need the picture-join plus a second coupling; 9 and 10 combine three. All 20 are solved by the stored solution, and every stored solution is a shortest one (the script checks this by breadth-first search over every arrangement).

**More than one way.** Three puzzles have two truly different roads: **c1b** (the north road or the south road to the harbour wall), **c2b** (the lift or the stairs; a three-way stone chooses) and **c4b** (the same gap joins from two sides: turn the world one way and one road appears, the other way and a different road). Every puzzle also has several solved arrangements (a straight stone has two right answers; the half turn of the world gives the same picture from the far side) and the levers can be pulled in more than one order. **Discovery** is designed in, not explained: c3a (a ribbon moves its partner), c4a (turning the world joins two roads; the narrator names the rule once and then leaves it), c4k and c5b (a lever behind a tower: tap it and the tower wobbles, turn the world and it appears), c5k (the crank hides, the last seam exists only from one side).

**Fit.** Every puzzle fits at cell size 50 px or more at all four test viewports (printed by `verify.mjs`); the Great Beacon, the biggest, is 6 by 6 by 4.



#### c1a First Stone

Chapter 1, Coral Harbour, road puzzle, difficulty 1. **New idea:** Tap a stone and it turns a quarter. Nothing else yet.

Measured by `docs/design/verify.mjs`: shortest solution 1 actions, 4 arrangements, 2 of them solved, glow-following solves it, extent 3x1x1 cells.

```text
x 0..2 left to right, z 0..0 top (north) to bottom
y=0
O  │  O
```

```json puzzle
{
"id":"c1a","chapter":1,"kind":"road","title":"First Stone","diff":1,
"joins":false,"view":0,"needs":[],
"walkers":[{"who":"audrey","from":[0,0,0],"to":[2,0,0]}],
"solution":["a"],
"pieces":[
  {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
  {"id":"a","type":"straight","x":1,"y":0,"z":0,"rot":0},
  {"id":"g","type":"pad","x":2,"y":0,"z":0,"fixed":true,"rot":0}
]
}
```

#### c1b Two Ways Home

Chapter 1, Coral Harbour, road puzzle, difficulty 2. **New idea:** Two roads lead to the harbour wall; make either one. A corner has four ways, a straight stone has two.

Measured by `docs/design/verify.mjs`: shortest solution 4 actions, 4096 arrangements, 496 of them solved, glow-following solves it, extent 3x3x1 cells.

```text
x 0..2 left to right, z 0..2 top (north) to bottom
y=0
O  │  └
─  .  ─
┐  │  O
```

```json puzzle
{
"id":"c1b","chapter":1,"kind":"road","title":"Two Ways Home","diff":2,
"joins":false,"view":0,"needs":[],
"walkers":[{"who":"audrey","from":[0,0,0],"to":[2,0,2]}],
"solution":["a","b","b","c"],
"pieces":[
  {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
  {"id":"a","type":"straight","x":1,"y":0,"z":0,"rot":2},
  {"id":"b","type":"corner","x":2,"y":0,"z":0,"rot":0},
  {"id":"c","type":"straight","x":2,"y":0,"z":1,"rot":3},
  {"id":"e","type":"straight","x":0,"y":0,"z":1,"rot":1},
  {"id":"f","type":"corner","x":0,"y":0,"z":2,"rot":2},
  {"id":"h","type":"straight","x":1,"y":0,"z":2,"rot":2},
  {"id":"g","type":"pad","x":2,"y":0,"z":2,"fixed":true,"rot":0}
]
}
```

#### c1h Hugh's Boat

Chapter 1, Coral Harbour, help puzzle, difficulty 3. **New idea:** Two walkers, one boat. A three-way stone (tee) joins both roads.

Measured by `docs/design/verify.mjs`: shortest solution 3 actions, 64 arrangements, 4 of them solved, glow-following solves it, extent 5x2x1 cells.

```text
x 0..4 left to right, z 1..2 top (north) to bottom
y=0
.  .  O  .  .
O  │  ├  │  O
```

```json puzzle
{
"id":"c1h","chapter":1,"kind":"help","title":"Hugh's Boat","diff":3,
"joins":false,"view":0,"needs":[],
"walkers":[{"who":"audrey","from":[0,0,2],"to":[2,0,1]},{"who":"hugh","from":[4,0,2],"to":[2,0,1]}],
"solution":["p","m-","f"],
"pieces":[
  {"id":"s","type":"pad","x":0,"y":0,"z":2,"fixed":true,"rot":0},
  {"id":"p","type":"straight","x":1,"y":0,"z":2,"rot":0},
  {"id":"m","type":"tee","x":2,"y":0,"z":2,"rot":0},
  {"id":"f","type":"straight","x":3,"y":0,"z":2,"rot":0},
  {"id":"h","type":"pad","x":4,"y":0,"z":2,"fixed":true,"rot":0},
  {"id":"g","type":"pad","x":2,"y":0,"z":1,"fixed":true,"rot":0}
]
}
```

#### c1k The Harbour Light

Chapter 1, Coral Harbour, beacon puzzle, difficulty 4. **New idea:** Stairs climb only one way. The borrowed plank fills the gap in the quay.

Measured by `docs/design/verify.mjs`: shortest solution 5 actions, 256 arrangements, 4 of them solved, glow-following solves it, every gift is needed, extent 6x2x2 cells.

```text
x 0..5 left to right, z 0..1 top (north) to bottom
y=0
O  │  ▲  .  .  .
.  .  .  .  .  .

y=1
.  .  ▲  O  │* └
.  .  .  .  .  O
```

```json puzzle
{
"id":"c1k","chapter":1,"kind":"beacon","title":"The Harbour Light","diff":4,
"joins":false,"view":0,"needs":["hugh"],
"walkers":[{"who":"audrey","from":[0,0,0],"to":[5,1,1]}],
"solution":["a","st","plank","k","k"],
"pieces":[
  {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
  {"id":"a","type":"straight","x":1,"y":0,"z":0,"rot":0},
  {"id":"st","type":"stairs","x":2,"y":0,"z":0,"rot":0},
  {"id":"l","type":"pad","x":3,"y":1,"z":0,"fixed":true,"rot":0},
  {"id":"plank","type":"straight","x":4,"y":1,"z":0,"rot":0,"gift":"hugh"},
  {"id":"k","type":"corner","x":5,"y":1,"z":0,"rot":0},
  {"id":"g","type":"pad","x":5,"y":1,"z":1,"fixed":true,"rot":0}
]
}
```

#### c2a The Heart Lever

Chapter 2, Peach Terraces, road puzzle, difficulty 3. **New idea:** A lever works at a distance: pull it and the bridge comes down.

Measured by `docs/design/verify.mjs`: shortest solution 2 actions, 8 arrangements, 2 of them solved, glow-following solves it, extent 4x2x1 cells.

```text
x 0..3 left to right, z -1..0 top (north) to bottom
y=0
.  .  Y  .
O  │  x  O
```

```json puzzle
{
"id":"c2a","chapter":2,"kind":"road","title":"The Heart Lever","diff":3,
"joins":false,"view":0,"needs":[],
"walkers":[{"who":"audrey","from":[0,0,0],"to":[3,0,0]}],
"solution":["a","lv"],
"pieces":[
  {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
  {"id":"a","type":"straight","x":1,"y":0,"z":0,"rot":0},
  {"id":"br","type":"bridge","x":2,"y":0,"z":0,"rot":1,"down":false},
  {"id":"lv","type":"lever","x":2,"y":0,"z":-1,"targets":["br"],"on":false},
  {"id":"g","type":"pad","x":3,"y":0,"z":0,"fixed":true,"rot":0}
]
}
```

#### c2b Lift or Stairs

Chapter 2, Peach Terraces, road puzzle, difficulty 4. **New idea:** Two ways up the terrace: pull the lever to raise the lift, or climb the stairs. A three-way stone chooses.

Measured by `docs/design/verify.mjs`: shortest solution 4 actions, 512 arrangements, 60 of them solved, glow-following solves it, extent 5x3x2 cells.

```text
x 0..4 left to right, z 0..2 top (north) to bottom
y=0
Y  .  .  .  .
.  .  U  .  .
O  │  ├  ◀  .

y=1
.  .  .  .  .
.  .  u  │  O
.  .  .  ◀  O
```

```json puzzle
{
"id":"c2b","chapter":2,"kind":"road","title":"Lift or Stairs","diff":4,
"joins":false,"view":0,"needs":[],
"walkers":[{"who":"audrey","from":[0,0,2],"to":[4,1,1]}],
"solution":["a","j","st","st"],
"pieces":[
  {"id":"s","type":"pad","x":0,"y":0,"z":2,"fixed":true,"rot":0},
  {"id":"a","type":"straight","x":1,"y":0,"z":2,"rot":0},
  {"id":"j","type":"tee","x":2,"y":0,"z":2,"rot":0},
  {"id":"lf","type":"lift","x":2,"y":0,"z":1,"high":1,"up":false,"fixed":true,"rot":0},
  {"id":"lv","type":"lever","x":0,"y":0,"z":0,"targets":["lf"],"on":false},
  {"id":"q","type":"straight","x":3,"y":1,"z":1,"rot":0},
  {"id":"g","type":"pad","x":4,"y":1,"z":1,"fixed":true,"rot":0},
  {"id":"st","type":"stairs","x":3,"y":0,"z":2,"rot":3},
  {"id":"p","type":"pad","x":4,"y":1,"z":2,"fixed":true,"rot":0}
]
}
```

#### c2h Mia's Watering Can

Chapter 2, Peach Terraces, help puzzle, difficulty 5. **New idea:** One lever moves two things; a second lever puts one of them back. Order of pulls is the puzzle.

Measured by `docs/design/verify.mjs`: shortest solution 3 actions, 64 arrangements, 8 of them solved (a spare corner stone at the lower left turns freely and joins nothing), glow-following does NOT solve it, extent 6x4x2 cells.

```text
x 0..5 left to right, z -1..2 top (north) to bottom
y=0
.  Y  .  .  .  .
O  │  x  O  .  .
.  ┌  .  U  .  Y
.  .  .  .  .  .

y=1
.  .  .  .  .  .
.  .  .  .  .  .
.  .  .  u  .  .
.  .  .  O  .  .
```

```json puzzle
{
"id":"c2h","chapter":2,"kind":"help","title":"Mia's Watering Can","diff":5,
"joins":false,"view":0,"needs":[],
"walkers":[{"who":"audrey","from":[0,0,0],"to":[3,0,0]},{"who":"mia","from":[3,1,2],"to":[3,0,0]}],
"solution":["a","l1","l2"],
"pieces":[
  {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
  {"id":"a","type":"straight","x":1,"y":0,"z":0,"rot":2},
  {"id":"br","type":"bridge","x":2,"y":0,"z":0,"rot":1,"down":false},
  {"id":"g","type":"pad","x":3,"y":0,"z":0,"fixed":true,"rot":0},
  {"id":"lf","type":"lift","x":3,"y":0,"z":1,"high":1,"up":true,"fixed":true,"rot":0},
  {"id":"m","type":"pad","x":3,"y":1,"z":2,"fixed":true,"rot":0},
  {"id":"l1","type":"lever","x":1,"y":0,"z":-1,"targets":["br","lf"],"on":true},
  {"id":"l2","type":"lever","x":5,"y":0,"z":1,"targets":["lf"],"on":true},
  {"id":"d1","type":"corner","x":1,"y":0,"z":1,"rot":1}
]
}
```

#### c2k The Terrace Light

Chapter 2, Peach Terraces, beacon puzzle, difficulty 5. **New idea:** Mia's crank is the only lever for the bridge; the old lever still moves the lift.

Measured by `docs/design/verify.mjs`: shortest solution 5 actions, 64 arrangements, 2 of them solved, glow-following solves it, every gift is needed, extent 5x4x2 cells.

```text
x 0..4 left to right, z -1..2 top (north) to bottom
y=0
.  .  Y* .  .
O  │  x  O  .
.  .  .  U  .
.  Y  .  .  .

y=1
.  .  .  .  .
.  .  .  .  O
.  .  .  u  ┌
.  .  .  .  .
```

```json puzzle
{
"id":"c2k","chapter":2,"kind":"beacon","title":"The Terrace Light","diff":5,
"joins":false,"view":0,"needs":["mia"],
"walkers":[{"who":"audrey","from":[0,0,0],"to":[4,1,0]}],
"solution":["a","c","c","crank","l2"],
"pieces":[
  {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
  {"id":"a","type":"straight","x":1,"y":0,"z":0,"rot":0},
  {"id":"br","type":"bridge","x":2,"y":0,"z":0,"rot":1,"down":false},
  {"id":"mid","type":"pad","x":3,"y":0,"z":0,"fixed":true,"rot":0},
  {"id":"lf","type":"lift","x":3,"y":0,"z":1,"high":1,"up":true,"fixed":true,"rot":0},
  {"id":"c","type":"corner","x":4,"y":1,"z":1,"rot":1},
  {"id":"g","type":"pad","x":4,"y":1,"z":0,"fixed":true,"rot":0},
  {"id":"crank","type":"lever","x":2,"y":0,"z":-1,"targets":["br","lf"],"on":true,"gift":"mia"},
  {"id":"l2","type":"lever","x":1,"y":0,"z":2,"targets":["lf"],"on":true}
]
}
```

#### c3a Tied Together

Chapter 3, The Water Garden, road puzzle, difficulty 5. **New idea:** A ribbon ties two stones: turning one turns the other. Fix the first and the second is wrong.

Measured by `docs/design/verify.mjs`: shortest solution 3 actions, 64 arrangements, 8 of them solved (a spare corner stone in the middle of the garden turns freely and joins nothing), glow-following does NOT solve it, extent 3x3x1 cells.

```text
x 0..2 left to right, z 0..2 top (north) to bottom
y=0
O  ─  └
.  ┌  ─
#  .  O
```

```json puzzle
{
"id":"c3a","chapter":3,"kind":"road","title":"Tied Together","diff":5,
"joins":false,"view":0,"needs":[],
"walkers":[{"who":"audrey","from":[0,0,0],"to":[2,0,2]}],
"solution":["A","A","C"],
"pieces":[
  {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
  {"id":"A","type":"straight","x":1,"y":0,"z":0,"rot":3,"link":"rib"},
  {"id":"B","type":"corner","x":2,"y":0,"z":0,"rot":0,"link":"rib"},
  {"id":"C","type":"straight","x":2,"y":0,"z":1,"rot":1},
  {"id":"g","type":"pad","x":2,"y":0,"z":2,"fixed":true,"rot":0},
  {"id":"t1","type":"block","x":0,"y":0,"z":2,"kind":"house"},
  {"id":"d1","type":"corner","x":1,"y":0,"z":1,"rot":1}
]
}
```

#### c3b The Drifting Raft

Chapter 3, The Water Garden, road puzzle, difficulty 4. **New idea:** A raft glides along its water rail; tap it to send it to the next mooring.

Measured by `docs/design/verify.mjs`: shortest solution 3 actions, 48 arrangements, 4 of them solved, glow-following solves it, extent 5x3x1 cells.

```text
x 0..4 left to right, z 0..2 top (north) to bottom
y=0
O  │  .  │  O
.  .  .  .  .
.  .  ~  .  .
```

```json puzzle
{
"id":"c3b","chapter":3,"kind":"road","title":"The Drifting Raft","diff":4,
"joins":false,"view":0,"needs":[],
"walkers":[{"who":"audrey","from":[0,0,0],"to":[4,0,0]}],
"solution":["a","rf","b"],
"pieces":[
  {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
  {"id":"a","type":"straight","x":1,"y":0,"z":0,"rot":2},
  {"id":"rf","type":"raft","slots":[[2,0,0],[2,0,1],[2,0,2]],"shape":"straight","rot":1,"at":2,"x":2,"y":0,"z":0},
  {"id":"b","type":"straight","x":3,"y":0,"z":0,"rot":2},
  {"id":"g","type":"pad","x":4,"y":0,"z":0,"fixed":true,"rot":0}
]
}
```

#### c3h Olivia's Reeds

Chapter 3, The Water Garden, help puzzle, difficulty 6. **New idea:** Two walkers share one raft; a ribbon ties a corner on one road to the straight on the other.

Measured by `docs/design/verify.mjs`: shortest solution 4 actions, 192 arrangements, 1 of them solved, glow-following does NOT solve it, extent 5x3x1 cells.

```text
x 0..4 left to right, z 0..2 top (north) to bottom
y=0
O  ┌  ~  .  .
.  ┤  .  │  O
O  ┘  .  .  .
```

```json puzzle
{
"id":"c3h","chapter":3,"kind":"help","title":"Olivia's Reeds","diff":6,
"joins":false,"view":0,"needs":[],
"walkers":[{"who":"audrey","from":[0,0,0],"to":[4,0,1]},{"who":"olivia","from":[0,0,2],"to":[4,0,1]}],
"solution":["a","t","t","rf-"],
"pieces":[
  {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
  {"id":"a","type":"corner","x":1,"y":0,"z":0,"rot":1,"link":"rib"},
  {"id":"t","type":"tee","x":1,"y":0,"z":1,"rot":2},
  {"id":"b","type":"corner","x":1,"y":0,"z":2,"rot":3},
  {"id":"o","type":"pad","x":0,"y":0,"z":2,"fixed":true,"rot":0},
  {"id":"rf","type":"raft","slots":[[2,0,1],[2,0,0],[2,0,2]],"shape":"straight","rot":1,"at":1,"x":2,"y":0,"z":1},
  {"id":"c","type":"straight","x":3,"y":0,"z":1,"rot":0,"link":"rib"},
  {"id":"g","type":"pad","x":4,"y":0,"z":1,"fixed":true,"rot":0}
]
}
```

#### c3k The Water Light

Chapter 3, The Water Garden, beacon puzzle, difficulty 7. **New idea:** Olivia's raft carries the road across; two ribbons tie stones on both banks; stairs lead up to the light.

Measured by `docs/design/verify.mjs`: shortest solution 8 actions, 768 arrangements, 2 of them solved, glow-following does NOT solve it, every gift is needed, extent 6x4x2 cells.

```text
x 0..5 left to right, z 0..3 top (north) to bottom
y=0
.  .  .  .  .  .
.  .  ▼  ~* .  .
.  .  ─  .  .  .
.  .  ┐  .  ─  O

y=1
┘  ─  O  .  .  .
O  .  ▼  .  .  .
.  .  .  .  .  .
.  .  .  .  .  .
```

```json puzzle
{
"id":"c3k","chapter":3,"kind":"beacon","title":"The Water Light","diff":7,
"joins":false,"view":0,"needs":["olivia"],
"walkers":[{"who":"audrey","from":[5,0,3],"to":[0,1,1]}],
"solution":["a","a","rf","c","st","st","d","d"],
"pieces":[
  {"id":"s","type":"pad","x":5,"y":0,"z":3,"fixed":true,"rot":0},
  {"id":"a","type":"straight","x":4,"y":0,"z":3,"rot":1,"link":"rib"},
  {"id":"rf","type":"raft","slots":[[3,0,3],[3,0,2],[3,0,1]],"shape":"straight","rot":3,"at":2,"x":3,"y":0,"z":3,"gift":"olivia"},
  {"id":"b","type":"corner","x":2,"y":0,"z":3,"rot":2,"link":"rib"},
  {"id":"c","type":"straight","x":2,"y":0,"z":2,"rot":1},
  {"id":"st","type":"stairs","x":2,"y":0,"z":1,"rot":2},
  {"id":"l","type":"pad","x":2,"y":1,"z":0,"fixed":true,"rot":0},
  {"id":"d","type":"straight","x":1,"y":1,"z":0,"rot":1,"link":"r2"},
  {"id":"e","type":"corner","x":0,"y":1,"z":0,"rot":3,"link":"r2"},
  {"id":"g","type":"pad","x":0,"y":1,"z":1,"fixed":true,"rot":0}
]
}
```

#### c4a Turn and See

Chapter 4, The Plum Tower, road puzzle, difficulty 5. **New idea:** Turn the world: two roads that look joined in the picture ARE joined. Discovery, no hint needed.

Measured by `docs/design/verify.mjs`: shortest solution 1 actions, 64 arrangements, 4 of them solved, glow-following solves it, needs the picture-join: yes, extent 5x2x2 cells.

```text
x 0..4 left to right, z 0..1 top (north) to bottom
y=0
O  ─  .  .  .
.  .  .  .  .

y=1
.  .  .  .  .
.  .  .  ─  O
```

```json puzzle
{
"id":"c4a","chapter":4,"kind":"road","title":"Turn and See","diff":5,
"joins":true,"view":1,"needs":[],
"walkers":[{"who":"audrey","from":[0,0,0],"to":[4,1,1]}],
"solution":["L"],
"pieces":[
  {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
  {"id":"a","type":"straight","x":1,"y":0,"z":0,"rot":1},
  {"id":"b","type":"straight","x":3,"y":1,"z":1,"rot":1},
  {"id":"g","type":"pad","x":4,"y":1,"z":1,"fixed":true,"rot":0}
]
}
```

#### c4b Two Ways to Look

Chapter 4, The Plum Tower, road puzzle, difficulty 6. **New idea:** The same gap joins from two sides: turn the world one way and one road appears, the other way and a different road does. A ribbon ties two stones.

Measured by `docs/design/verify.mjs`: shortest solution 6 actions, 4096 arrangements, 64 of them solved, glow-following solves it, needs the picture-join: yes, extent 5x3x2 cells.

```text
x 0..4 left to right, z 0..2 top (north) to bottom
y=0
O  .  .  .  .
┐  ─  .  .  .
.  .  .  .  .

y=1
.  .  .  │  └
.  .  .  .  O
.  .  .  │  └
```

```json puzzle
{
"id":"c4b","chapter":4,"kind":"road","title":"Two Ways to Look","diff":6,
"joins":true,"view":2,"needs":[],
"walkers":[{"who":"audrey","from":[0,0,0],"to":[4,1,1]}],
"solution":["p","p","b0","c0-","L","L"],
"pieces":[
  {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
  {"id":"p","type":"corner","x":0,"y":0,"z":1,"rot":2,"link":"rib"},
  {"id":"a","type":"straight","x":1,"y":0,"z":1,"rot":3,"link":"rib"},
  {"id":"b0","type":"straight","x":3,"y":1,"z":2,"rot":2},
  {"id":"c0","type":"corner","x":4,"y":1,"z":2,"rot":0},
  {"id":"b3","type":"straight","x":3,"y":1,"z":0,"rot":2},
  {"id":"c3","type":"corner","x":4,"y":1,"z":0,"rot":0},
  {"id":"g","type":"pad","x":4,"y":1,"z":1,"fixed":true,"rot":0}
]
}
```

#### c4h Luke's Turntable

Chapter 4, The Plum Tower, help puzzle, difficulty 8. **New idea:** Two walkers cross two gaps at once, tied by one ribbon; one view makes both seams.

Measured by `docs/design/verify.mjs`: shortest solution 8 actions, 1024 arrangements, 4 of them solved, glow-following does NOT solve it, needs the picture-join: yes, extent 6x5x2 cells.

```text
x 0..5 left to right, z 0..4 top (north) to bottom
y=0
O  ─  .  .  .  .
.  .  .  .  .  .
O  │  .  .  .  .
.  .  .  .  .  .
#  .  .  .  .  #

y=1
.  .  .  .  .  .
.  .  .  ┴  O  .
.  .  .  ─  .  .
.  .  .  ┌  .  .
.  .  .  .  .  .
```

```json puzzle
{
"id":"c4h","chapter":4,"kind":"help","title":"Luke's Turntable","diff":8,
"joins":true,"view":2,"needs":[],
"walkers":[{"who":"audrey","from":[0,0,0],"to":[4,1,1]},{"who":"luke","from":[0,0,2],"to":[4,1,1]}],
"solution":["a","a","b","p1","p1","q","R","R"],
"pieces":[
  {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
  {"id":"a","type":"straight","x":1,"y":0,"z":0,"rot":3,"link":"rib"},
  {"id":"lk","type":"pad","x":0,"y":0,"z":2,"fixed":true,"rot":0},
  {"id":"b","type":"straight","x":1,"y":0,"z":2,"rot":0},
  {"id":"p1","type":"tee","x":3,"y":1,"z":1,"rot":3},
  {"id":"g","type":"pad","x":4,"y":1,"z":1,"fixed":true,"rot":0},
  {"id":"q","type":"straight","x":3,"y":1,"z":2,"rot":3},
  {"id":"p2","type":"corner","x":3,"y":1,"z":3,"rot":1,"link":"rib"},
  {"id":"t1","type":"block","x":5,"y":0,"z":4,"kind":"tower"},
  {"id":"t2","type":"block","x":0,"y":0,"z":4,"kind":"tower"}
]
}
```

#### c4k The Tower Light

Chapter 4, The Plum Tower, beacon puzzle, difficulty 8. **New idea:** The lever hides behind a tower. Turn the world to pull it, turn back to cross. Luke's lift cage is the way up.

Measured by `docs/design/verify.mjs`: shortest solution 6 actions, 512 arrangements, 4 of them solved, glow-following does NOT solve it, needs the picture-join: yes, every gift is needed, extent 6x6x4 cells.

```text
x 0..5 left to right, z 0..5 top (north) to bottom
y=0
.  .  .  .  .  .
O  ─  U* .  .  .
.  .  .  .  .  .
.  .  .  .  .  .
Y  .  .  .  .  .
.  #  .  .  .  .

y=1
.  .  .  .  .  .
.  .  u* .  .  .
.  .  .  .  .  .
.  .  .  .  .  .
.  .  .  .  .  .
.  #  .  .  .  .

y=2
.  .  .  .  .  .
.  .  .  .  .  ▼
.  .  .  .  │  ┌
.  .  .  .  .  .
.  .  .  .  .  .
.  .  .  .  .  .

y=3
.  .  .  .  .  O
.  .  .  .  .  ▼
.  .  .  .  .  .
.  .  .  .  .  .
.  .  .  .  .  .
.  .  .  .  .  .
```

```json puzzle
{
"id":"c4k","chapter":4,"kind":"beacon","title":"The Tower Light","diff":8,
"joins":true,"view":0,"needs":["luke"],
"walkers":[{"who":"audrey","from":[0,0,1],"to":[5,3,0]}],
"solution":["p","q","q","L","lv","R"],
"pieces":[
  {"id":"s","type":"pad","x":0,"y":0,"z":1,"fixed":true,"rot":0},
  {"id":"a","type":"straight","x":1,"y":0,"z":1,"rot":3},
  {"id":"lf","type":"lift","x":2,"y":0,"z":1,"high":1,"up":false,"fixed":true,"rot":0,"gift":"luke"},
  {"id":"p","type":"straight","x":4,"y":2,"z":2,"rot":2},
  {"id":"q","type":"corner","x":5,"y":2,"z":2,"rot":1,"link":"rib"},
  {"id":"st","type":"stairs","x":5,"y":2,"z":1,"rot":2,"link":"rib"},
  {"id":"top","type":"pad","x":5,"y":3,"z":0,"fixed":true,"rot":0},
  {"id":"lv","type":"lever","x":0,"y":0,"z":4,"targets":["lf"],"on":true},
  {"id":"w0","type":"block","x":1,"y":0,"z":5,"kind":"tower"},
  {"id":"w1","type":"block","x":1,"y":1,"z":5,"kind":"tower"}
]
}
```

#### c5a The Long Stair

Chapter 5, Beacon Peak, road puzzle, difficulty 8. **New idea:** A stair cut in two; a ribbon ties a straight to a stair across the gap.

Measured by `docs/design/verify.mjs`: shortest solution 8 actions, 256 arrangements, 1 of them solved, glow-following does NOT solve it, needs the picture-join: yes, extent 6x5x4 cells.

```text
x 0..5 left to right, z 0..4 top (north) to bottom
y=0
O  ─  └  .  .  .
.  .  ▲  .  .  .
.  .  .  .  .  .
.  .  .  .  .  .
#  .  .  .  .  .

y=1
.  .  .  .  .  .
.  .  ▲  .  .  .
.  .  O  .  .  .
.  .  .  .  .  .
#  .  .  .  .  .

y=2
.  .  .  .  .  .
.  .  .  .  .  .
.  .  .  .  .  .
.  .  .  .  ◀  .
.  .  .  .  .  .

y=3
.  .  .  .  .  .
.  .  .  .  .  .
.  .  .  .  .  .
.  .  .  .  ◀  O
.  .  .  .  .  .
```

```json puzzle
{
"id":"c5a","chapter":5,"kind":"road","title":"The Long Stair","diff":8,
"joins":true,"view":2,"needs":[],
"walkers":[{"who":"audrey","from":[0,0,0],"to":[5,3,3]}],
"solution":["a","a","b","b","st1","st1","R","R"],
"pieces":[
  {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
  {"id":"a","type":"straight","x":1,"y":0,"z":0,"rot":3,"link":"rib"},
  {"id":"b","type":"corner","x":2,"y":0,"z":0,"rot":0},
  {"id":"st1","type":"stairs","x":2,"y":0,"z":1,"rot":0},
  {"id":"l1","type":"pad","x":2,"y":1,"z":2,"fixed":true,"rot":0},
  {"id":"st2","type":"stairs","x":4,"y":2,"z":3,"rot":3,"link":"rib"},
  {"id":"g","type":"pad","x":5,"y":3,"z":3,"fixed":true,"rot":0},
  {"id":"t0","type":"block","x":0,"y":0,"z":4,"kind":"tower"},
  {"id":"t1","type":"block","x":0,"y":1,"z":4,"kind":"tower"}
]
}
```

#### c5b Three Lanterns

Chapter 5, Beacon Peak, road puzzle, difficulty 8. **New idea:** Three bridges, three levers, each lever moves two or three bridges. One lever hides behind a tower.

Measured by `docs/design/verify.mjs`: shortest solution 8 actions, 2048 arrangements, 8 of them solved, glow-following does NOT solve it, needs the picture-join: no, extent 6x6x2 cells.

```text
x 0..5 left to right, z 0..5 top (north) to bottom
y=0
O  ─  =  └  .  .
.  .  Y  x  Y  .
.  .  .  ┐  =  O
.  .  .  .  .  .
Y  .  .  .  .  .
.  #  .  .  .  .

y=1
.  .  .  .  .  .
.  .  .  .  .  .
.  .  .  .  .  .
.  .  .  .  .  .
.  .  .  .  .  .
.  #  .  .  .  .
```

```json puzzle
{
"id":"c5b","chapter":5,"kind":"road","title":"Three Lanterns","diff":8,
"joins":true,"view":0,"needs":[],
"walkers":[{"who":"audrey","from":[0,0,0],"to":[5,0,2]}],
"solution":["c","c","d","d","L1","L2","L","L3"],
"pieces":[
  {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
  {"id":"a","type":"straight","x":1,"y":0,"z":0,"rot":3},
  {"id":"b1","type":"bridge","x":2,"y":0,"z":0,"rot":1,"down":true},
  {"id":"c","type":"corner","x":3,"y":0,"z":0,"rot":0},
  {"id":"b2","type":"bridge","x":3,"y":0,"z":1,"rot":0,"down":false},
  {"id":"d","type":"corner","x":3,"y":0,"z":2,"rot":2},
  {"id":"b3","type":"bridge","x":4,"y":0,"z":2,"rot":1,"down":true},
  {"id":"g","type":"pad","x":5,"y":0,"z":2,"fixed":true,"rot":0},
  {"id":"L1","type":"lever","x":2,"y":0,"z":1,"targets":["b1","b2"],"on":true},
  {"id":"L2","type":"lever","x":4,"y":0,"z":1,"targets":["b2","b3"],"on":true},
  {"id":"L3","type":"lever","x":0,"y":0,"z":4,"targets":["b1","b2","b3"],"on":true},
  {"id":"w0","type":"block","x":1,"y":0,"z":5,"kind":"tower"},
  {"id":"w1","type":"block","x":1,"y":1,"z":5,"kind":"tower"}
]
}
```

#### c5h Bella's Ribbon

Chapter 5, Beacon Peak, help puzzle, difficulty 9. **New idea:** Two climbers meet at a three-way stone; a ribbon ties one corner on each road; one seam only shows from the right side.

Measured by `docs/design/verify.mjs`: shortest solution 12 actions, 16384 arrangements, 4 of them solved, glow-following does NOT solve it, needs the picture-join: yes, extent 6x5x2 cells.

```text
x 0..5 left to right, z 0..4 top (north) to bottom
y=0
O  └  .  .  .  .
.  ─  .  .  .  .
.  ┐  │  .  .  .
.  .  .  .  .  .
#  .  .  .  .  .

y=1
.  .  .  .  .  .
.  .  .  .  .  O
.  .  .  .  .  │
.  .  .  .  ┴  ┌
.  .  .  .  O  .
```

```json puzzle
{
"id":"c5h","chapter":5,"kind":"help","title":"Bella's Ribbon","diff":9,
"joins":true,"view":2,"needs":[],
"walkers":[{"who":"audrey","from":[0,0,0],"to":[4,1,4]},{"who":"bella","from":[5,1,1],"to":[4,1,4]}],
"solution":["a","a","b","c","c","d","m","m","f","f","R","R"],
"pieces":[
  {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
  {"id":"a","type":"corner","x":1,"y":0,"z":0,"rot":0,"link":"x"},
  {"id":"b","type":"straight","x":1,"y":0,"z":1,"rot":3},
  {"id":"c","type":"corner","x":1,"y":0,"z":2,"rot":2},
  {"id":"d","type":"straight","x":2,"y":0,"z":2,"rot":0},
  {"id":"m","type":"tee","x":4,"y":1,"z":3,"rot":3},
  {"id":"g","type":"pad","x":4,"y":1,"z":4,"fixed":true,"rot":0},
  {"id":"bl","type":"pad","x":5,"y":1,"z":1,"fixed":true,"rot":0},
  {"id":"e","type":"straight","x":5,"y":1,"z":2,"rot":2,"link":"x"},
  {"id":"f","type":"corner","x":5,"y":1,"z":3,"rot":1},
  {"id":"t1","type":"block","x":0,"y":0,"z":4,"kind":"tower"}
]
}
```

#### c5k The Great Beacon

Chapter 5, Beacon Peak, beacon puzzle, difficulty 10. **New idea:** Every gift is needed: plank, crank, raft, lift cage, ladder. Three ribbons tie stones along the road; the old lever must be pulled before the crank, the raft starts at the wrong mooring, and the last gap is a seam that exists only when the world is turned the right way round. It is as long as the longest puzzle of the game (twelve actions, two quarter turns of the world) and the only one where the order of two levers decides.

Measured by `docs/design/verify.mjs`: shortest solution 12 actions, 12288 arrangements, 1 of them solved, glow-following does NOT solve it, needs the picture-join: yes, every gift is needed, extent 6x6x4 cells.

```text
x 0..5 left to right, z 0..5 top (north) to bottom
y=0
.  .  .  ┐  U* Y
.  Y* .  x  .  .
.  .  ~* ─  .  .
┘  ─* .  ┌  .  .
│  .  .  .  .  .
O  .  .  .  .  .

y=1
.  .  .  .  u* .
.  .  .  .  .  .
.  .  .  .  .  .
.  .  .  .  .  .
.  .  .  .  .  .
.  .  .  .  .  .

y=2
.  .  .  .  .  .
.  .  .  .  ▶* .
.  .  .  .  .  .
.  .  .  .  .  .
.  .  .  .  .  .
.  .  .  .  .  .

y=3
.  .  .  .  .  .
.  .  .  O  ▶* .
.  .  .  .  .  .
.  .  .  .  .  .
.  .  .  .  .  .
.  .  .  .  .  .
```

```json puzzle
{
"id":"c5k","chapter":5,"kind":"beacon","title":"The Great Beacon","diff":10,
"joins":true,"view":2,"needs":["hugh","mia","olivia","luke","bella"],
"walkers":[{"who":"audrey","from":[0,0,5],"to":[3,3,1]}],
"solution":["v1","v1","plank","plank","rf-","q-","ld","ld","l2","crank","L","L"],
"pieces":[
  {"id":"s","type":"pad","x":0,"y":0,"z":5,"fixed":true,"rot":0},
  {"id":"v1","type":"straight","x":0,"y":0,"z":4,"rot":0,"link":"r3"},
  {"id":"v2","type":"corner","x":0,"y":0,"z":3,"rot":3,"link":"r3"},
  {"id":"plank","type":"straight","x":1,"y":0,"z":3,"rot":3,"gift":"hugh","link":"rib"},
  {"id":"rf","type":"raft","slots":[[2,0,3],[2,0,2],[2,0,4]],"shape":"straight","rot":1,"at":1,"x":2,"y":0,"z":3,"gift":"olivia"},
  {"id":"c1","type":"corner","x":3,"y":0,"z":3,"rot":1,"link":"rib"},
  {"id":"q","type":"straight","x":3,"y":0,"z":2,"rot":3,"link":"r2"},
  {"id":"br","type":"bridge","x":3,"y":0,"z":1,"rot":0,"down":false},
  {"id":"c3","type":"corner","x":3,"y":0,"z":0,"rot":2,"link":"r2"},
  {"id":"lf","type":"lift","x":4,"y":0,"z":0,"high":1,"up":true,"fixed":true,"rot":0,"gift":"luke"},
  {"id":"ld","type":"stairs","x":4,"y":2,"z":1,"rot":1,"gift":"bella"},
  {"id":"g","type":"pad","x":3,"y":3,"z":1,"fixed":true,"rot":0},
  {"id":"l2","type":"lever","x":5,"y":0,"z":0,"targets":["lf"],"on":false},
  {"id":"crank","type":"lever","x":1,"y":0,"z":1,"targets":["br","lf"],"on":false,"gift":"mia"}
]
}
```

---

## 5. What she builds, how it is kept, free play

### 5.1 The kingdom model ("Evenlight on the table")

One persistent 3D scene, `scene/kingdom.js`: a model of the whole kingdom on a round table in the Queen's map room, drawn in the same faceted style, lit by a window of golden-hour light and by whatever beacons are lit. It is both **what she builds** and the **Resting scene**.

- Layout (viewed at yaw 0): the castle on a hill at far left with a lit window (Mommy waves from it in the finale), the Coral Harbour bottom left, the Peach Terraces climbing the left-middle, the Water Garden in the middle right, the Plum Tower behind it, Beacon Peak at the back centre. A thin path of pale stones winds through all five, from the castle gate.
- Each place is a miniature (about 40 meshes each) built by the same functions as the puzzle set dressing (`scene/set.js` exports `miniature(chapter)`), at 0.35 scale.
- **Beacon lit:** its brazier burns, a point light (gold, intensity 3, distance 5) and a slow beam sweeps; the miniature's windows glow. Beacons she has not yet lit are dark towers with a cold coal in the bowl. Nothing teases the unlit ones: only the first unlit beacon along the path has a tiny trembling spark of Ember above it (the "next place") and only if she opens the model from a Continue; it is a gentle pointer, never a countdown.
- **Gifts placed:** when she helps, the gift appears in the model where it belongs: Hugh's plank bridging a quay gap, Mia's crank on a terrace post, Olivia's raft floating in the lake, Luke's lift cage on the tower, Bella's ladder up the peak. The helped child stands near it, drawn small, waving.
- **Waiting pennant:** a friend she met but has not yet helped has a small plum pennant on a stick and stands looking out (idle, no sad face), at their place. Tapping the child opens the Crossing for that chapter. A friend she has helped has a coral pennant flag instead. This is the only "to do" marker and it is soft.
- Boats appear on the model's sea as beacons are lit (one tiny boat per lit beacon, turning toward home).
- Visit: from the title (Kingdom button, shown once she has any progress), from the HUD (Kingdom button, 72 px, top right) and from every resting scene. Turning works the same as the puzzles (drag empty space, Turn buttons, quarter turns). Tap a place to select it (a ring and a label "Coral Harbour" in a plum chip): the chip offers **Visit** which lists that chapter's solved puzzles as small island pictures (replay) plus **Go here** to the next unsolved puzzle in that chapter if the chapter is open.
- The resting scene frames the model so the chapter just lit is at the screen centre, 1.6 times zoomed, with Audrey standing on the table's edge in the foreground at 28 percent of the screen height, a lantern in hand, in **glad**.

### 5.2 The resting scene


**What the room is (round 2).** The model stands on a cloth (linen in the chapter's stone colours, an embroidered border, a gold compass) on a walnut table, on a flagstone terrace of that chapter's own stone, lit by the chapter's sun with three standing lanterns in the foreground; the haze and sky behind are the chapter's. Audrey is smaller (21 percent of the height, 17 percent in portrait) and her pose is her own each chapter: waving to Hugh (1), kneeling by the terraces (2), standing quietly at the lake (3), thinking at the tower (4), tired and glad at the peak (5, pose `tired`: arms low, head a little down). The kingdom view uses the same room.
After each beacon: sky colour of the chapter, the beam sweeping, the model, Audrey. Narration `restN`. Three equal facet buttons (220 by 96, same colour, same size, evenly spaced; they must not be ranked by colour or position): **Stay and look** (an eye; turns the screen into the free kingdom view with the three buttons still present), **Next chapter** (a path with an arrow; goes to the next Card, never automatic), **Free play** (a stack of stones; opens the builder's table). The last chapter's resting scene replaces *Next chapter* with **Visit a chapter**.

### 5.3 Free play: the builder's table

Open from the first minute (title button **Free play**), saved, no goals, no scoring. The table is the Coral Harbour quay itself: a paved slab with the joints of its paving engraved, on the sea at four o'clock with bunting, boats and the lighthouse, not a dark room. The narration line leaves the bar a few seconds after it is said, so it never covers the stone tray.

- **Board:** a 6 by 6 floor with up to 3 levels (a faint grid plus a ghost cell under the finger). Stones are the real puzzle pieces and obey the real rules. A **start pad** (with Audrey standing on it) and a **beacon pad** are two special stones in the tray (one of each at most).
- **Tray** (the stone shelf): items appear only once learned, never shown locked: straight, corner, tee, pad, start, beacon (from the start); stairs (after c1k), bridge plus lever (after c2a), lift (after c2b), tie tool (after c3a; tap two stones in turn to tie them with a ribbon, or a lever and then a bridge or lift to tie its thread; tap the ribbon or thread to cut it), raft (after c3b; it is placed with a 3-cell water rail running north to south, and tapping the rail's end ring turns the rail east to west while the raft is still at home), tower block, house, tree (from the start); picture-joins are switched on in free play after c4a (a small toggle **Joins** with an eye icon). Landscape: tray down the left side in two columns of 84 px buttons; portrait: two rows at the bottom.
- **Placing:** drag a stone from the tray to a cell, or tap a tray stone and then a cell (tap-tap). Generous snap: the nearest free cell within 48 px. Tap a placed turnable stone to turn it (same gestures as in a puzzle); drag a placed stone to move it; drag it onto the **bin** (a basket icon at the tray's end) to remove it. **Undo** and **Redo** (72 px) are always available.
- **Floors:** two buttons **Up** and **Down** (72 px each, arrow icons) change the level being edited; stones on other levels draw at 35 percent opacity.
- **Walk:** when a road exists from the start pad to the beacon pad the glow shows it and a button **Let her walk** appears (96 px). She walks; the beacon lights; she says nothing. There is no goal beyond that.
- **Shelf:** the board autosaves into a slot. **Shelf** (a bookshelf icon, 72 px) opens the eight slots as small 3D thumbnails (rendered once at 160 by 120 into an offscreen canvas and cached in memory, not saved); tap one to open it, **New** to start another, and the bin on a slot (asks once, with a picture) to delete. Eight slots, oldest overwritten never: when all eight are full, **New** is replaced by the hint "Make room: take one off the shelf." and nothing is lost.
- Free play puzzles are checked by the same route finder as the game (`rules.js routes`). Free play never writes to puzzle progress.

### 5.4 The grown-ups note

A small corner button on the title: a key icon with the word **Grown-ups**, 132 by 64 px, bottom right (never top left: that corner is Home). It opens a cream arch-frame page (Home stays visible at the top left above the dimmed scene) (Andika 22 px, scrollless; two short columns in landscape, one in portrait) with a **Close** button (84 px):

- **What this teaches.** Planning ahead and sequencing; quarter turns, clockwise and counter-clockwise, left and right; reading a map and changing the point of view (two things that look joined in a picture); simple logic (a switch, a bridge, a lift, one switch that moves two things); helping others as part of getting somewhere.
- **A question to talk about.** "Which friend did you help first? What did their gift do later?"
- **One thing to do away from the screen.** "Build a small road of books and cushions, then look at it from three sides and from above. Which parts look joined from one place and not from another?"
- **Credits.** Game and art made for Audrey. Fonts: Philosopher and Andika (SIL Open Font Licence). Built with three.js. Voice credit: the line exported as `VOICE_CREDIT` from `src/sound.js` ("The voices are made by a computer (Supertonic 3).").

---

## 6. Art spec

### 6.1 The look

Impossible-geometry architecture models at sunset, in the spirit of the best diorama puzzle games, but drawn in this game's own way: **crisp faceted stone** in coral, peach, teal and plum; a **low sun that throws long soft shadows**; water that mirrors the sky; **fog bands** between layers; tiny flags and lanterns; and a fine **print grain** over everything, like a travel poster that has come alive. Every screen is a full-bleed illustration: sky, far silhouettes, mist, the lit diorama, a foreground wisp, a light source. No beige, no peg people, no cream rounded buttons, no emoji.

It must stay unmistakably different from its siblings: not ukiyo-e, not blueprint, not stained glass, not felt, not linocut, not cut paper. Its signature is **flat-shaded three-tone facets plus long coloured shadows plus layered fog**.

### 6.2 Palette (tokens)

Declare these as CSS custom properties on `.pp` and as numbers in `scene/tokens.js`.

| Ramp | Stops |
|---|---|
| Coral | `#FFE9E2` 50, `#FFB5A3` 200, `#FF7F6B` 400, `#F26B5B` 500, `#C8465A` 700 |
| Peach | `#FFF1E0` 100, `#FFDDBA` 200, `#FFC9A3` 300, `#F5A27A` 500 |
| Teal | `#8FDCD3` 200, `#2BB0A8` 400, `#1F8F90` 600, `#0E5E66` 800, `#083F4A` 900 |
| Plum | `#C9A6D9` 200, `#8E5AA8` 400, `#5A2A63` 600, `#3A1D4A` 800, `#2A1631` 900 (ink) |
| Gold | `#FFE9A8` 200, `#FFC857` 400, `#E8A93A` 600 |
| Neutrals | cream `#FFF4E6`, snow `#FFFBF3` |

Text: ink `#2A1631` on cream, peach and gold (about 15 to 1); cream `#FFF4E6` on plum `#3A1D4A` (about 13 to 1). Never gold text on cream.

**Light set per chapter** (one object each in `tokens.js`; the scene cross-fades them over 2 s when the chapter changes):

| | Ch1 Coral Harbour | Ch2 Peach Terraces | Ch3 Water Garden | Ch4 Plum Tower | Ch5 Beacon Peak |
|---|---|---|---|---|---|
| Sky top, mid, low | `#86C9D9` `#FFD9B5` `#FFB38F` | `#F7B88B` `#FFD39A` `#FFE7B8` | `#6B4E9B` `#F28C8C` `#FFC38F` | `#2A1A5A` `#A04F8C` `#FF9877` (a coral glow at the horizon) | `#0C1E3C` `#34306A` `#D27594` (navy to rose) |
| Sun or moon, colour, centre (x, y as fraction of the screen, landscape) | sun `#FFE9A8` (0.74, 0.34) r 0.07 | sun `#FFF0C0` (0.22, 0.38) r 0.07 | sun `#FF9A6B` half set (0.50, 0.58) r 0.09 | crescent `#FFF1C9` (0.80, 0.20) r 0.05 | full moon `#FFF4D6` (0.20, 0.17) r 0.06 |
| Sun light: colour, position (relative to the table centre), intensity | `#FFD49A`, (8, 5.2, -10), 2.6 | `#FFC98A`, (-7, 6, 9), 2.7 | `#FF9A6B`, (-2, 3.5, -12), 2.2 | `#FFB48C`, (8, 7, -6), 2.0 (a warm rim, not a cold one) | `#FFD9A0`, (6, 10, -8), 2.0 (gold from the beacon side) |
| Hemisphere sky, ground, intensity | `#FFE6D0` `#A45A6A` 2.0 | `#FFE9C8` `#9A5E5E` 2.0 | `#FFB0A0` `#5A2A63` 2.4 | `#C99AD0` `#7A3A5E` 1.9 | `#9FD0E0` `#6A3A66` 1.7 |
| Fog (bands and horizon) | `#FFD9BE` | `#FFE2B8` | `#F6B7B5` | `#C0698F` | `#7A5C94` |
| Water, shallow to deep | `#2BB0A8` to `#157F86` | (none: terraces) | `#3FB6B0` to `#0E5E66`, mirrors the sky | (none: cloud sea `#F0A39A` to `#8E4A8A`, with far windows glinting through the thin places) | (none: cloud sea `#9FB4D4` to `#4A3A7C`, far windows glinting) |
| Stone top, lit face, shade face (author colours) | `#FFC9A3` `#FFB192` `#C8465A` | `#FFD6AE` `#F5A27A` `#B8505F` | `#E9C6C9` `#C98CA3` `#6B3F8F` | `#E6C4DC` `#D9789A` `#4E2466` | `#EAF3F4` `#BFD2E6` `#5A4A82` |
| Accent roofs, flags | coral `#F26B5B`, teal flag | peach-coral `#F5A27A`, plum flag | teal `#1F8F90`, gold flag | plum `#8E5AA8`, coral flag | gold `#FFC857`, cream flag |
| Particles | gulls (7, small, high in the sky band, placed in screen terms), spray | petals (60) | fireflies (30), mist | lantern sparks (20), stars (90), a coral horizon glow | snow (80), stars (140), aurora (a 3D band and a soft CSS curtain), a rose horizon glow |

**Calibration** (spike result, same in Chrome and WebKit, three r186, flat shading, `MeshLambertMaterial`): with a base colour `#F08A6E`, hemisphere 2.2 and sun 2.6 the top face renders about `(252,127,87)`, the sun-facing side `(243,117,80)`, the shade side `(159,78,60)`. So top faces come out about 4 percent hotter than the author colour: author top colours 4 percent cooler than the targets above, and take the shade tint from the hemisphere ground colour (plum), never from black.

### 6.3 Fonts (exact)

- Display: **Philosopher**, package `@fontsource/philosopher` 5.3.1, files `philosopher-latin-700-normal.woff2` (titles, button words, chapter names) and `philosopher-latin-400-normal.woff2` (small captions in the grown-ups note). Licence `public/fonts/OFL-philosopher.txt`.
- Body: **Andika**, package `@fontsource/andika` 5.3.1, `andika-latin-400-normal.woff2` and `andika-latin-700-normal.woff2` (narration, dialogue, labels under 17 px, the grown-ups note). Licence `public/fonts/OFL-andika.txt`.
- Get them with `npm pack @fontsource/philosopher @fontsource/andika` in a temp folder (do not add dependencies); copy the four woff2 files to `public/fonts/` and the licences from each package's `LICENSE` (`fontsource-philosopher-5.3.1/package/LICENSE`). Delete `fredoka-700.woff2` and `OFL.txt`. In `public/sw.js` replace the `REQUIRED` entry `'/fonts/fredoka-700.woff2'` with the four new paths; every REQUIRED path must exist in `dist` after `npm run build`.
- Type scale: story and dialogue 26 px Andika 400 (24 px minimum on the smallest phone), line height 1.35; labels 17 px Philosopher 700 (never below 15 px); chapter title 56 px Philosopher 700, chapter sub-title 26 px Andika; title banner letters 120 px.
- **Canvas lettering must wait for fonts:** `await Promise.all([document.fonts.load('700 120px Philosopher'), document.fonts.load('400 26px Andika')])` before drawing the banner texture; draw it again if the viewport scale changes.

### 6.4 Rendering technique (recipes)

The page is five stacked layers inside `.pp`, bottom to top. This keeps first paint fast: layers 1, 2, 4 and 5 are CSS and SVG and are visible in the first frame while WebGL starts.

1. **Sky**: a `div` with `linear-gradient(to bottom, top 0%, mid 55%, low 100%)` of the chapter's sky stops. A second `div` with a `radial-gradient` halo (sun or moon colour, 0.35 alpha, radius 28 percent of the width). Night chapters add a `canvas` of stars (see particles; drawn once, twinkle by CSS opacity animation on three 30-star groups, 6 to 9 s each).
2. **Far silhouettes**: inline SVG, 3 polygon bands (`#hill1..3`) with straight facet edges (no curves), colours stepping from the fog colour at the back to 35 percent plum at the front, each 12 to 22 percent of the height; ch1 sea horizon and a far lighthouse; ch2 terraced hills; ch3 treeline and arcades; ch4 far towers and bridges; ch5 mountain ridges. A **mist band** `div` (linear-gradient transparent, fog colour 55 percent, transparent; height 14 percent) sits between each pair and drifts sideways 80 s linear, alternating.
3. **WebGL canvas** (alpha, transparent): the diorama.
4. **Front mist and light**: one fog band at the bottom (gradient, fog colour 40 percent), a radial vignette (transparent centre to plum `#2A1631` 40 percent at the corners), and a soft light shaft `div` (a rotated long gradient, `mix-blend-mode: screen`, 12 percent) from the sun position across the scene.
5. **Grain**: an SVG `feTurbulence` (baseFrequency 0.9, 2 octaves) as a 160 px repeating data-URI background, `mix-blend-mode: soft-light`, opacity 0.2; plus the UI.

**Renderer.** `new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })`; `setPixelRatio(Math.min(devicePixelRatio, 2))`; `outputColorSpace = SRGBColorSpace`; `toneMapping = NoToneMapping`; `shadowMap.enabled = true`, `shadowMap.type = PCFShadowMap` (r186 has no soft variant); sun `shadow.mapSize = 2048`, `shadow.radius = 3`, `shadow.bias = -0.0004`, `shadow.normalBias = 0.02`, shadow camera fitted to the board bounds plus 1 cell. Quality governor: measure the 95th-percentile frame time over 120 frames; if above 20 ms drop pixel ratio to 1.5, then 1.25, then turn shadows to a fixed 1024 map; never go back up in the same session. Render on demand: a frame loop runs only while something moves (spring, particle, glow flow, walk); an idle board renders at 15 Hz for the glow flow and particles unless reduced motion (then 0 Hz idle). `visibilitychange` hidden: stop. `webglcontextlost`: show the same Wake button the old game had and rebuild.

**First paint.** The HTML contains the title's sky, silhouettes, a CSS-drawn banner with the title text in the same font, the buttons, and an **inline SVG Audrey** (a flat-faceted version of the 3D figure: ponytail, circlet, teal tunic, plum cloak, lantern) in the same position and size as the 3D one, so the gate's screenshot at 1.2 s already has the heroine, and the swap to WebGL is a 0.4 s cross-fade. I did not measure time to the first WebGL frame (the spike's renderer, shadow map and 90 frames took 2.1 s in both browsers including the 60 Hz waits), so nothing depends on it. `index.html` inlines the critical CSS (sky gradient `#86C9D9` to `#FFB38F`). The `scene` chunk is a dynamic `import()` started on `DOMContentLoaded`; when the first WebGL frame is drawn the canvas fades in over 0.5 s above the CSS layers. At 1.2 s (the gate's title screenshot) the page must already look like the finished title.

**Stone.** `ExtrudeGeometry` of a 1 by 1 square, depth 0.3, bevel 0.025 (1 segment): crisp but not sharp. `MeshLambertMaterial({ flatShading: true, vertexColors: true })` with an AO gradient baked into vertex colours (bottom vertices times 0.82, the four corner vertices times 0.94). A 128 px greyscale value-noise `CanvasTexture` (`map`, values 0.93 to 1.0, repeat 3) gives grain. An `EdgesGeometry` `LineSegments` in cream at 22 percent opacity finishes the facets (crisp highlights, cheap).

**Road channel and glow** (one ribbon mesh per piece, built from the piece's openings: a 0.34 wide strip from the cell centre to each opening edge, uv.x = distance along the strip from the centre outward, uv.y across). `ShaderMaterial` uniforms `uGlow` (0 to 1, eased 0.35 s), `uTime`, `uCool` (`#7A6B8C`), `uWarm` (`#FFC857`), `uFlow` (`#FFE9A8`). Fragment: `float edge = smoothstep(0.5,0.38,abs(vUv.y-0.5)); float core = smoothstep(0.12,0.0,abs(vUv.y-0.5)); float wave = smoothstep(0.55,1.0, sin((vOut - uTime*0.8)*6.2831*0.8)*0.5+0.5); vec3 c = mix(uCool, uWarm, uGlow); c += uFlow * wave * uGlow * 0.55 * edge; c += vec3(1.0,0.9,0.6) * core * uGlow * 0.4; gl_FragColor = vec4(c, edge);` where `vOut` is the world distance from the walker's start along the road, supplied per cell by the glow pass (the BFS order from `rules.js`), so the flow runs away from Audrey.

**Light.** `HemisphereLight` and one `DirectionalLight` from the table. The group rotates, the light does not. Add point lights only for lit beacons (max 2 at a time, intensity 3 to 8, `distance 6`, `decay 2`) and lanterns in chapter 4 and 5 (max 6 `PointLight`s total on the iPad; beyond that emulate with additive glow sprites).

**Long shadows.** The sun elevation is 15 to 28 degrees so shadows are 2 to 3 times the height of the thing. Shadow colour comes from the hemisphere ground colour. Add a **contact shadow**: a soft `RadialGradient` canvas texture quad (plum 35 percent) 0.7 cell under each figure and each prop (cheap, always on).

**Water (chapters 1 and 3).** A 40 by 40 `PlaneGeometry` with a `ShaderMaterial`: base `mix(uShallow, uDeep, smoothstep(2.0, 11.0, distance(xz, centre)))`; sun glitter `stripe = smoothstep(0.93, 1.0, sin((xz.x*3.0 - xz.y*1.2)*3.0 + uTime*0.6 + sin(xz.y*2.0 + uTime)*0.6)*0.5+0.5)` masked by `exp(-pow((xz.x*0.8 + xz.y*0.3 - uSunLine)/2.5, 2.0))` so the glitter lies in a column below the sun; `gl_FragColor = vec4(base + stripe * uSunColor * 0.45, 0.82)`. **Reflection:** clone the whole diorama group, scale y by -1, place at the water level, materials cloned with `transparent: true, opacity: 0.30`; update the clone's transforms each frame the original moves (chapter 3 uses opacity 0.42 for a mirror-like lake). Waves: a ripple ring (RingGeometry fading) where the raft moves and where she steps near water.

**Cloud sea (chapters 4 and 5).** Three huge `PlaneGeometry` layers (alpha gradient canvas texture, fog colour) at y = -1.2, -2.0, -3.0 drifting 0.03 to 0.06 units per second, plus a deep plum gradient below; the island's rock tapers into it.

**Island plinth (round 3: the puzzle island, `set.js islet`, tiles from `fit.platformTiles`).** The board stands on an island that hugs the road: the columns the road, the pads and the friends touch, grown by half a cell, on a half-cell grid (a slab per merged run, a pale curb on every free side, three or four hanging rock cones, posts at the far corners). It replaces the octagon described next, which is still what the chapter cards and free play use: an extruded octagon of the footprint plus 0.7 cell margin, 0.5 thick (top: grass or stone, per chapter: ch1 coral sand `#F5C9A0`, ch2 terrace green `#4FA58A`, ch3 sage `#6FAF9A`, ch4 plum slate `#6B3F8F`, ch5 snow `#F3EDF7`), under it an inverted six-sided faceted rock cone (`ConeGeometry(radius, 2.4, 6)` flipped, `flatShading`, `#8A5C7A`) so each puzzle is a floating island.

**Goal props** (on the goal pad): c1a/c1b harbour wall post with a lamp; c1h Hugh's boat (hull box + sail triangle coral and cream, on a sand bar); c1k the Harbour Light (striped lighthouse tower); c2a/c2b a stone bench and a peach tree; c2h the watering can (teal, brass rose); c2k the Terrace Light (round stone tower, tiled roof); c3a/c3b a lily pavilion; c3h a net on a reed bed; c3k the Water Light (a white lantern tower on pillars); c4a/c4b a clock tower stub; c4h the turntable wheel (brass, 8 spokes); c4k the Tower Light (slender spire, plum); c5a/c5b a stone cairn with a lantern; c5h a loom with silver thread; c5k the Great Beacon (tall faceted tower, wide brazier, gold). Every `k` beacon, unlit: dark brazier with a cold coal; lit: flame (emissive icosahedron + 12 additive sprites flickering at 6 to 9 Hz), point light, slow beam (`CylinderGeometry` open-ended, vertical gradient texture, additive, rotating 0.15 rad/s) and a lens-flare sprite.

### 6.5 Atmosphere layers and particles

- Fog bands in the 3D scene: three planes of 30 by 6 units with a vertical-gradient alpha texture, fog colour, at y = -0.4, 0.9 and 2.4 behind the diorama, opacity 0.35, 0.25, 0.2, drifting 0.05 units per second; `depthWrite:false`.
- Particles are `THREE.Points` or small instanced sprites: gulls (4 silhouettes on 25 s loops, ch1), petals (60, sine drift, ch2), fireflies (30 additive points blinking at random 0.8 to 2 Hz, ch3), lantern sparks (20 rising, ch4), snow (80) and aurora (a 24 by 6 plane with a 3-band sine shader `#2BE0C4` to `#8E5AA8` at 0.25 alpha, ch5), stars (canvas, ch4 and ch5).
- All loops pause on `visibilitychange`; with `prefers-reduced-motion` particles are static and fog does not drift.

### 6.6 Characters

**Rig (every person).** Built from three.js primitives, flat shaded, hierarchy: `root` > `hips` > `torso` > `neck` > `head`; `shoulderL/R` > `arm` > `hand`; `hipL/R` > `leg` > `boot`; `ponytail` chain (3 segments) and `cloak` (a bent plane, 2 segments, springs). Unit is one puzzle cell.

| Part | Audrey (total height 1.7) |
|---|---|
| Boots | `#F26B5B` coral, 0.16 high, cream sole, rounded toe |
| Legs | plum leggings `#5A2A63`, capsules r 0.07, 0.42 long |
| Tunic | teal `#2BB0A8`, knee-length (reaches y 0.56), `CylinderGeometry(0.26, 0.36, 0.55, 8)`, cream hem stripe |
| Torso and sleeves | teal long sleeves down to the wrists, cream cuffs; capsule arms r 0.075, length 0.42 |
| Hands | skin mitten spheres r 0.085 (hold the lantern with both when she is brave) |
| Cloak | plum `#8E5AA8`, to the knees, gold clasp, sways with a spring |
| Head | `IcosahedronGeometry(0.3, 1)` scaled (1, 0.96, 0.95), skin `#F2D0B1`, short neck 0.06 |
| Hair | golden blonde `#E2BD5F` (from `cast.js`): cap `SphereGeometry(0.325, 12, 8, 0, 2PI, 0, 1.9)`, three small bang facets, **high ponytail**: three tapering spheres (r 0.11, 0.10, 0.08) on a spring chain with a coral ribbon `#F26B5B` |
| Circlet | gold ring (a `TorusGeometry` r 0.28, tube 0.018, with three tiny cones) on top of the hair |
| Face | decal below |

**Face decal.** A `CircleGeometry(0.27, 24)` slightly in front of the head with a `CanvasTexture` 256 by 256 (cached per character and state, drawn once): round eyes (white of the eye is not drawn; dark brown iris r 20 px with a white highlight 6 px at the upper right), small brows, **no lashes**, rounder cheeks with a soft blush `#F5A08F` at 45 percent, a small nose dot, and one mouth per state. States: `idle` (small smile), `glad` (open smile, brows up), `thinking` (small round mouth, one brow raised, eyes looking to the side), `brave` (mouth a straight short line, brows level, eyes wide), `talk` (two frames, open/closed), `blink` (a 120 ms overlay every 3 to 5 s). The head group turns toward the camera yaw up to 35 degrees away from the body, so she always seems to look at the player a little.

**Poses and motion.** `idle`: breathing (torso scale 1.012 at 0.25 Hz), lantern swing; `glad`: a small hop (0.15 high, 0.5 s), arms lift 40 degrees, hold 0.7 s; `thinking`: head turned toward the break by up to 35 degrees, tilt 8 degrees, right hand to the chin, Ember circles; `brave`: inhale 0.6 s (shoulders up 0.03, both hands tighten on the lantern), exhale 0.6 s; `walk`: leg swing +-28 degrees, arm swing +-20 degrees opposed, body bob 0.04 at 2 steps per second, ponytail lag, 1.1 cells per second, slower on stairs; `wave`: arm raise swing 1.5 Hz for the helped friends at the start of the beacon road; `sit`: not used.

**People table** (all fully covered: sleeves, long trousers or knee-or-longer skirts with leggings, proper boots; faces as above; skin `#F2D0B1`):

| Id | Height | Hair (cast.js) | Outfit | Prop |
|---|---|---|---|---|
| audrey | 1.7 | golden blonde `#E2BD5F`, high ponytail, coral ribbon | teal tunic, plum leggings, plum cloak, coral boots, gold circlet | brass lantern with Ember |
| hugh | 1.6 | auburn `#9C5230`, short, under a cream cap | blue-teal fisherman jersey `#1F8F90` with cream stripes, long sleeves; sand trousers; tall boots | rope coil |
| mia | 1.6 | black `#211B19`, long, one low braid | peach smock `#F5A27A` with long sleeves over a cream blouse; long teal skirt over leggings; boots | watering can; wide straw hat |
| olivia | 1.6 | pale blonde `#EDCF85`, one long braid | **yellow** raincoat `#FFC857` with a hood down, long sleeves; blue leggings `#3A5A7A`; teal rubber boots (so she never reads as Audrey's twin at the lake) | fishing net |
| luke | 1.6 | dark brown `#4A3224`, swept | cream shirt, long sleeves, plum waistcoat `#5A2A63`; long trousers; brass goggles pushed up; boots | spanner |
| bella | 1.6 | chestnut `#6E4128`, long, silver ribbon | lilac cloak `#C9A6D9` over a long plum dress with leggings; boots | spindle of silver thread |
| mommy | 2.2 | light brown `#A57C55`, long | plum gown `#5A2A63` with long sleeves, gold crown | none (seen at the castle window) |
| daddy | 2.2 | blond `#D2AE58`, short | keeper's long coat `#3A1D4A` with gold buttons; long trousers; boots | brass key ring |

**Ember** (the firefly): a gold icosahedron r 0.07 with two additive wing sprites, a trail of 6 fading points, hovering with a 0.3 Hz figure-eight; it sits in the lantern normally, flies out to the thing it points at when a hint is pressed, and wiggles (a 0.8 s spiral) when nudging.

### 6.7 Scenes: compositions

All scenes are laid out for **landscape 1024 by 768** and **portrait 768 by 1024**, and checked at 1366 by 1024, 744 by 1133 and 390 by 844. Safe-area insets (`env(safe-area-inset-*)`) are added to every margin. Sketches show placement, not detail. `S` is the sun or moon focal point (never covered), `A` Audrey, `B` buttons.

**Home** is part of the shell, not of a scene: a 72 px facet button at the top left, inset by the safe area, on **every** screen (title, prologue, card, puzzle, crossing, resting, kingdom, free play, confirm, grown-ups page, pause). It calls `onHome()` after a save flush. Nothing else ever sits in that corner.

**Title (landscape).** The living illustration: Coral Harbour in the foreground, the whole kingdom behind it up the hill, ending at the Great Beacon, sunset at golden hour.
```
+----------------------------------------------------------+
| [Home 72]          ~~ banner: PRINCESS PATH ~~       [bell][kingdom] |
|  top third: a silk banner strung between the Plum Tower   |
|  and the Beacon Peak, sagging in a catenary               |
|                                         S  (sun r 0.07)   |
|        Great Beacon . Plum Tower . terraces . lake        |
|   A  (230 px tall, 30%)  on the quay, facing right        |
|   /|  lantern + Ember        boats, gulls, long shadows    |
| [ Continue (260x96, primary) ]  [ New game ]  [ Free play ]  [key, bottom right] |
+----------------------------------------------------------+
```
The banner is a cloth mesh (plane 12 by 2.4 with 24 by 4 segments, vertex-shader sine wind) with a canvas texture: cream silk `#FFF4E6`, lettering "Princess Path" Philosopher 700 120 px in coral `#F26B5B` with a 4 px gold `#E8A93A` outline and a 2 px plum shadow offset; gold fringe at both ends. It spans 56 percent of the width at y = 8 to 22 percent and never overlaps the sun, the princess's face or the lantern. The lettering is part of the illustration, not a text box. Without a save: **Begin** (primary, 260 by 96) replaces Continue and New game; **Free play** (secondary) stays. With a save: Continue (primary, with a second line "Chapter 2, Peach Terraces" in Andika 17 px), **New game** (secondary, 180 by 84), **Free play** (secondary, 180 by 84), the kingdom button (72, top right), the sound button (64, top right), Grown-ups (132 by 64, bottom right), Home (72, top left).

**Title (portrait).** The banner hangs vertically from the Beacon Peak at the upper left as a long pennant (two lines "Princess" / "Path", 100 px each), the sun at the right (0.78, 0.30), Audrey bottom-left (260 px, 25 percent of the height), buttons in a column or a row of three at the bottom depending on width (Continue 300 by 96, two secondary 144 by 84 side by side).

**Prologue panels (4).** Full-bleed 3D scenes with one narration bar: (1) the tower room: arched window with the unlit beacons on the hills, Mommy at the window (28 percent of the height), (2) Mommy kneeling to Audrey, close two-shot, (3) the lantern lit from a hearth, Ember waking (the lantern fills the right third), (4) the castle gate, the path leading down. Tap anywhere advances; **Skip** (72 px, top right under the sound button) jumps to the first chapter card. A panel never advances by itself: after its voice lines end it waits for a tap.

**Chapter card.** The chapter's place at its hour, wide shot, Audrey at the left third at 28 percent of the screen height, the unlit (or newly visible) beacon far away at the right third. The chapter title lettered in the scene: ch1 painted on a boat's side (cream on coral planks), ch2 on a hanging wooden garden sign, ch3 on the water as a floating lantern-paper scroll, ch4 on a hanging brass plaque on the tower, ch5 in the snow as cut stone lettering with gold fill. Philosopher 700 56 px plus the Andika sub-title 26 px. Voice reads the title. **Skip** (72) is there from the start; a big **Start** (96) appears 1.2 s after the card shows (on a timer: it never waits for the voice) and a tap anywhere also starts.

**Puzzle (landscape).**
```
+----------------------------------------------------------+
| [Home 72]                                [Sound 64][Kingdom 72] |
|                                                          |
|        S                      sky + silhouettes + mist    |
|                 / \  floating island, 3D diorama,        |
|                /   \ pieces big, glow runs from A         |
|           A at the start pad, thinking while not whole     |
|                \   /  long shadows to the lower left       |
|                 \ /   fog bands, plinth rock below         |
|                                                          |
| [Turn left 84][Undo 72]  [ narration bar 640x88 ]  [Hint 84][Turn right 84] |
+----------------------------------------------------------+
```
Top bar: Home 72 at the top left (always there), Sound (64) and Kingdom (72) at the top right. Bottom: Turn left (84) and Undo (72) at the left, the narration bar centred (640 by 88: speaker button 64 at its left, text Andika 26 px, two lines max), Hint (84, Ember) and Turn right (84) at the right. Safe area: 96 px top, 120 px bottom. The Go first, Go on and Next island buttons (96 high, 220 wide) float above the narration bar's centre.

**Puzzle (portrait).** The same top bar. The island sits in the upper two thirds. Below it the narration bar spans the full width minus 32 px (736 by 96, up to three lines at 24 px on the smallest phone), under it one row of buttons: Turn left, Undo, (space), Hint, Turn right; Go and Next above the narration bar. Safe area: 96 top, 190 bottom.

**Per-chapter dressing of the puzzle scene** (what fills the area around the island so nothing is empty): ch1 sea to the horizon, two moored boats, a far lighthouse, jetty posts, gulls, the sun path glittering on the water; ch2 the island is a terrace step with three more terraces rising behind and below it (a stepped hill), peach trees, a waterwheel turning slowly on the left, petals; ch3 the island sits among lily pads with reeds, a distant arcade of arches reflected in the lake, a heron standing on one leg, mist rolling, fireflies; ch4 the island is a ledge of the Plum Tower, whose spire climbs behind it with lit windows and two bridges crossing far above, lanterns on chains, the moon, cloud sea below; ch5 a snow ridge with a rope railing, the Great Beacon dark on the peak behind, aurora, stars, the four lit beacons glimmering small in the valley.

**Crossing.** A wider shot with two small islands joined by a hint of a path: Audrey on the left pad at 28 percent height, the child on the right pad with the stuck thing beside them (boat on a sand bar, a toppled can, a drifted raft as a dot, a stuck wheel, a snapped ribbon), the chapter's beacon far on the hill. Narration bar under. Two equal buttons side by side (220 by 96 each, 24 px gap, centred): left **Help [Name]** (two hands icon, gold facet, the child's 64 px portrait disc), right **Walk on** (boot icon, plum facet). They are the same size and distance, neither is pre-focused.

**Resting scene / kingdom view.**
```
+----------------------------------------------------------+
| [Home]                                       [Sound][Kingdom?] |
|                S (the lit beacon's beam sweeping)          |
|        the model of Evenlight on a round table, this        |
|        chapter's region at the centre, 1.6x                |
|   A (28%, glad, on the table edge)    pennants, boats      |
|        [narration bar]                                    |
|   [ Stay and look ]   [ Next chapter ]   [ Free play ]      |
+----------------------------------------------------------+
```
Portrait: the same, the table centred in the upper two thirds, the three buttons in a row of three 220 by 96 across 768 px (if narrower, 144 wide each with a 17 px label).

**Free play.** A drafting table lit by golden window light: the 6 by 6 board in the middle (cell size fitted as in 3.1), the tray along the left (landscape) or bottom (portrait), Undo and Redo and Up and Down on the opposite side, Shelf and Home at the top; the narration bar has the single line `free.open` the first time and then stays hidden.

**Grown-ups.** Section 5.4: cream arch-frame page over a dimmed (plum 70 percent) blurred scene (`backdrop-filter: blur(6px)`), 36 px margins, Close button bottom centre.

**New game confirm.** A picture: the kingdom model with the beacons going dark one by one (0.6 s each), the voice asks `newgame.ask`, two equal buttons **Start again** and **Keep my game**; the second is the default focus. Nothing else on screen.

**Pause offer.** Once, at the third resting scene reached in one sitting: the narration bar says `pause.1` and, for that visit only, the three resting buttons are replaced by two equal ones, **Rest here** (a crescent moon; returns to the title) and **Keep going** (restores the usual three). It is never offered again in that sitting.


**More sketches (portrait first, then the scenes not drawn above).**

Title, portrait 768 by 1024:
```
+-------------------------+
| [Home]           [bell][kingdom] |
| pennant hung from       |
| the Beacon Peak:        |
|   PRINCESS              |        S (0.78, 0.30)
|     PATH                |
|   Plum Tower . lake . terraces (layered, fogged) |
|                         |
|  A (260 px, 25%) on the quay, lantern, looking right |
|  boats, gulls, long shadows        |
| [  Continue 300x96 ]    |
| [New game 144][Free play 144] |
+-------------------------+
```
Puzzle, portrait 768 by 1024:
```
+-------------------------+
| [Home]        [Sound][Kingdom] |
|            S            |
|      floating island (u about 77 px at 6x5) |
|      A on the start pad, glow runs to the break |
|      fog bands, plinth rock, sea or cloud sea |
|   [ Go first / Next island 220x96 ]   |
| [ narration bar 736x96, speaker 64 at left ] |
| [Turn left][Undo]   [Hint][Turn right] |
+-------------------------+
```
Chapter card (landscape and portrait): the place wide, the lettered title in the scene (boat side, garden sign, floating scroll, brass plaque, cut stone) at the upper third, Audrey at the left third (portrait: bottom left) at 28 percent of the height, the beacon far at the right third (portrait: upper right), narration bar below, **Start** (96) bottom centre once the line is read, **Skip** (72) top right.

Crossing, portrait: the two islands stacked diagonally (Audrey lower left, the child upper right, the stuck thing between), the beacon at the top right on its hill; the narration bar; the two equal buttons stacked in a column (220 by 96, 16 px gap) or side by side when the width allows 480 px.

Resting scene, portrait:
```
+-------------------------+
| [Home]        [Sound]   |
|        beam sweeps from the lit beacon (S) |
|   the model of Evenlight on its round table, |
|   this chapter's place at the centre, 1.6x |
|   A on the table edge (28%) in glad |
| [ narration bar ]       |
| [Stay and look] [Next chapter] [Free play]  (3 x 220x96, or 144 wide when narrow) |
+-------------------------+
```
Kingdom view: the same as the resting scene without the narration bar until a place is tapped; a plum chip names the place; **Visit** and **Go here** (220 by 84) appear under the chip; Home and Close (top).

Free play, landscape:
```
+----------------------------------------------------------+
| [Home]   [Shelf]                          [Sound]         |
| tray (2 cols x 84 px)     the 6x6 board on the drafting table |
| [pad ][start]             faint grid, ghost cell, glow road |
| [str ][corner]            A on her start pad, beacon pad    |
| [tee ][stairs]                                           |
| [bridge][lever]        [Undo][Redo][Up][Down]  [Let her walk 96] |
| [raft][lift][tie][bin]                                   |
| [tower][house][tree]       [Turn left]  [Turn right]       |
+----------------------------------------------------------+
```
Free play, portrait: the board in the upper two thirds, the tray in two rows of eight (64 px items) above the buttons row (Undo, Redo, Up, Down, Turn left, Turn right at 72 px), **Let her walk** above the tray.

Grown-ups and New game: see the text above (arch-frame page, and the darkening beacons).

### 6.8 Buttons and frames

- **Facet button** (every button): a chamfered rectangle (corner cut 14 px: `clip-path: polygon(14px 0, calc(100% - 14px) 0, 100% 14px, 100% calc(100% - 14px), calc(100% - 14px) 100%, 14px 100%, 0 calc(100% - 14px), 0 14px)`), filled with two facets split on the diagonal: `linear-gradient(160deg, var(--hi) 0 50%, var(--lo) 50% 100%)`, a 3 px inner highlight line (cream 55 percent) via a pseudo-element inset 4 px with the same clip-path, and a **long hard shadow** (a wrapper with `filter: drop-shadow(6px 8px 0 rgba(58,29,74,0.38))`, because clip-path would cut a shadow on the same element). Pressed: `translate(3px, 4px)`, shadow 3 px 4 px, a light sweep across the top facet (0.25 s). Focus ring: 3 px gold outline offset 3 px (keyboard and switch control).
- **Colours:** primary gold (`--hi #FFE08A`, `--lo #FFC857`, ink icon and word), secondary plum (`#8E5AA8` / `#5A2A63`, cream icon and word), home and danger-free destructive-looking things use coral (`#FF9A85` / `#F26B5B`, ink). No red anywhere.
- **Sizes:** corner buttons 72 (Home, Kingdom, Undo, Sound 64), main buttons 84 (Hint, Turn left, Turn right), big buttons 96 high and 220 wide (Go first, Go on, Next island, the three resting buttons, Help, Walk on, Continue 260). Icon 44 px over a 17 px Philosopher word in the square buttons; icon left, word right in the wide ones. Labels never touch the facet edge: at least 10 px clear on every side (the label-fit test measures it at every viewport).
- **Frames:** the narration bar is a plum-glass panel (`#2A1631` at 82 percent, `backdrop-filter: blur(6px)`, chamfer 14 px, 2 px gold `#E8A93A` top line, and a small keystone notch at the top centre); dialogue lines name the speaker in a coral chip at the bar's top left (Philosopher 17 px) with their 56 px portrait disc (the face texture, `idle`). The grown-ups page and the card use an **arch frame**: a tall rounded-top panel (cream `#FFF4E6`, a 6 px plum `#5A2A63` border, a gold keystone, corner rosettes drawn as 8-pointed stars). Chips (place names) are small plum facets with cream Philosopher 22 px.

### 6.9 Icons (code-drawn SVG, 48 by 48 viewBox, 3.5 px round strokes, two-tone fills, no emoji)

`home` (a small tower with an arched door), `hint` (Ember: a firefly with wings), `undo` (a curved arrow), `turnLeft` and `turnRight` (a quarter-circle arrow around a small cube), `kingdom` (a tiny castle on a hill), `sound` (a bell, with waves; `noVoice` the bell without a mouth; `silent` a bell with a slash), `speaker` (a horn), `go` (a lantern), `nextIsland` (a stone with an arrow), `help` (two hands carrying a small plank), `walkOn` (a boot), `stay` (an eye), `nextChapter` (a path with an arrow), `free` (stacked stones), `rest` (a crescent moon), `key` (grown-ups), `skip` (a double arrow), `bin` (a basket), `shelf` (a bookshelf), `up` and `down` (stair arrows), plus the piece icons for the tray (each a tiny faceted stone drawn from the 3D piece's top view).

### 6.10 Motion list

| What | Motion |
|---|---|
| Stone turn | lift 0.12, spin spring (stiffness 220, damping 16), settle, dust puff (6 particles, 0.4 s) |
| World turn | group rotation spring (stiffness 90, damping 14), light slides over the stones |
| Lever | handle swings 80 degrees in 0.25 s with a 10 percent overshoot; a bead of light runs the thread (0.35 s) |
| Bridge | pivots 90 degrees on its hinge, 0.6 s ease, settles with a small bounce |
| Lift | rises 0.8 s with a slight sway, thunk at the end |
| Raft | glides 0.9 s with a 3 degree rock |
| Glow | gold flow along lit channels, period 1.2 s |
| Walk | section 6.6 |
| Camera on walk | zoom 1.45 follows Audrey over 0.8 s; back out 0.8 s after arrival |
| Beacon lit | flame ignites (scale 0 to 1 in 0.5 s), beam sweeps, point light fades up 1.2 s, sky warms |
| Chapter change | sky cross-fade 2 s, fog and light sets interpolate |
| Banner | vertex-shader cloth wave, 0.25 Hz, amplitude 0.1 |
| Idle | fog drift, particles, Ember figure-eight |
| Buttons | press 0.12 s, appear: scale 0.9 to 1 and fade 0.25 s |
| Reduced motion | no springs overshoot (critically damped), no particles motion, no fog drift, no camera zoom, instant cross-fades of 0.2 s; walks still happen at normal speed |

### 6.11 Transitions

Scene to scene: an **iris through the lantern**: a circular `clip-path` reveal from Audrey's lantern position, 0.7 s ease-in-out, over a 0.2 s plum dip. Puzzle to puzzle in a chapter: the island floats off and the next floats in (camera pan 0.6 s with a cross-fade). Chapter change: the sky gradient and fog sets cross-fade over 2 s while the card is on screen.

### 6.12 Icon and favicon

- `public/favicon.svg` and `scripts/make-icons.mjs` (it currently paints the beige "wooden toy" palette; rewrite its colours and shapes): 1024 canvas, vertical gradient `#FFB38F` at the top to `#F26B5B` at 55 percent to `#5A2A63` at the bottom; a sun disc `#FFE9A8` r 150 at (700, 330) with a 60 px halo; two faceted teal hills (`#2BB0A8`, `#0E5E66`) rising from the bottom, drawn as polygons; a cream stone path winding up the hills as a polyline of 5 diamonds; at the top a faceted beacon tower (cream with a coral roof band) with a gold flame and three rays; Audrey is not in the icon (too small). Maskable version: the same art scaled to 80 percent inside the safe zone with the gradient filling the full square.
- `src/games/princess-path/meta.js` icon (a 160 by 150 hub tile): `viewBox="0 0 160 150"`; sky gradient (coral to plum), a sun circle (112, 40, r 14, `#FFE9A8`), two teal facet hills, a cream path of four diamonds, a beacon tower at (118, 62) with a gold flame; plus the small princess silhouette (teal tunic, golden ponytail) at (44, 96) 30 px tall. `meta.name` becomes `Princess Path`, `hue` `#F26B5B`, `tone` `plum`.
- `index.html`: `theme-color` `#F26B5B`; `html, body` background `#2A1631` plus the first-paint sky gradient; description "Princess Path: a sunset puzzle adventure. Turn the stones, turn the world, light the beacons." `public/manifest.webmanifest`: `background_color` `#2A1631`, `theme_color` `#F26B5B`, `short_name` `Princess Path`.
- README: replace with a short description, how to run, test and play the gate script, and a link to `docs/DESIGN.md`.

---

## 7. Sound spec

Everything is synthesised through `withMix(audio, (ctx, dest, time) => ...)` (never raw `AudioContext`); every graph is short, gated so taps cannot stack (per-name minimum gap 60 to 120 ms), and peaks are at or below 0.12. Master bus gain 0.6. Character: **music-box and wind chimes in D major pentatonic over soft air**, never harsh, never a buzzer.

- Pitch set: `PENTA = [D4 293.66, E4 329.63, F#4 369.99, A4 440, B4 493.88, D5 587.33, E5 659.25, F#5 739.99, A5 880, D6 1174.66]`.
- **Bell voice** (`bell(freq, time, dur, peak)`): a sine at `freq` plus a sine at `freq * 2.76` (peak 0.25 of the fundamental) with an exponential decay of `dur` (0.9 s for music-box notes, 2.4 s for beacon bells) and a 4 ms attack; the music-box version adds a triangle at `freq * 2` (peak 0.3).

| Sound | Recipe |
|---|---|
| Stone turn | noise burst 35 ms through a bandpass 1800 Hz Q 4 (peak 0.07) plus a triangle 180 to 120 Hz over 90 ms (peak 0.06); the music-box note `PENTA[rot]` (peak 0.03) so spinning plays a rising tune |
| Slide or raft | brown-ish noise through a lowpass 600 Hz, swell 0.9 s (peak 0.05), plus three random water-bubble sines 500 to 900 Hz, 40 ms |
| Lever | two clicks (noise 25 ms at 2200 Hz) 60 ms apart, a triangle thunk 110 Hz 120 ms, then a bead ping: sine 880 to 1320 Hz glide 0.25 s per target |
| Bridge | sawtooth 70 Hz through a lowpass 300 Hz with 6 Hz vibrato, 0.7 s, closing thunk (sine 90 Hz 120 ms) |
| Lift | two sines 110 and 165 Hz rising 40 cents over 0.8 s, thunk at the end |
| Glow grows | for each newly reached piece, one bell note ascending along the new route (max 5 per action), `PENTA` by distance, peak 0.04 |
| Seam join | two bells A4 then E5, 120 ms apart, with a detuned sine shimmer pair (+-6 cents), 0.6 s |
| Road whole | music-box arpeggio D4 F#4 A4 D5 (150 ms apart, peak 0.07) |
| Footsteps | soft tap per step: noise 20 ms lowpass 900 Hz plus sine 140 Hz, peak 0.03; stairs 20 percent higher |
| Brave breath | filtered noise rising 0.5 s then falling 0.6 s, bandpass 700 Hz, peak 0.02 |
| Gift received | three ascending bells F#5 A5 D6 (peak 0.08) |
| Beacon lit | slow pad: sines D3, A3, F#4, D5, attack 1.2 s, release 3 s (peak 0.05 each); bell D5 (2.4 s, peak 0.1); high pings at random 3 to 5 per second for 2 s; a far echo (delay 0.4 s, feedback 0.35, lowpass 3 kHz) |
| Ember hint | a tiny tink (sine 1568 Hz, 60 ms) and a glide 1200 to 1800 Hz, 150 ms, peak 0.04 |
| Button | soft tick: triangle 520 Hz, 40 ms, peak 0.04 |
| Tower wobble | sine 90 Hz thud 120 ms, peak 0.05 |
| Pennant or chip | none |

**Ambient beds** (looped nodes, fade 2 s on chapter change, each at most -26 dBFS, off with the Sound switch): ch1 sea wash (noise through a bandpass swept 400 to 900 Hz at 0.12 Hz) plus a gull call (two sine glides 1.1 to 1.7 kHz, every 9 to 18 s at random); ch2 breeze (noise lowpass 600 Hz with an LFO at 0.07 Hz) plus a wind chime (a random `PENTA` bell every 6 to 12 s); ch3 water drips and crickets (high-passed noise bursts at 4.8 kHz, 20 ms, every 0.4 to 1.5 s); ch4 a low drone (D2 and A2 sines, gain 0.03) plus a slow bell every 12 s; ch5 wind plus a faint pad (A3, E4, A4 detuned +-5 cents through a lowpass 900 Hz) and star twinkles (a 3 kHz ping every 5 to 9 s). **The Evenlight motif** (music box, 8 notes at 90 bpm: D5 A4 B4 F#4 E4 F#4 A4 D5) plays at the title (once per visit, after 2 s), at every chapter card and in the finale.

**Switch** (one button, three states, state saved, label shown): **Sound** (everything), **No voice** (effects, beds and music, no speech), **Silent** (nothing). The game is fully playable silent: every instruction is also text.

**Voice.** `createVoice({ audio, game: 'princess-path' })`; speaker ids from `src/cast.js` through `CAST_VOICES`: `audrey`, `mommy`, `daddy`, `hugh`, `mia`, `olivia`, `luke`, `bella`; the narrator is `narrator`. The only edit outside the game folder: add `'princess-path': { voice: 'F3', speed: 0.78, pitch: 1 }` to `NARRATORS` in `src/voice/speakers.js` (a narrator voice no cast member has; Mia, Olivia and Bella share `F5`: that is existing behaviour). Every line is spoken with the speaker id of the data. `voice.prepare` the lines of the next scene (at most 12) when a scene starts. Tapping the speaker button on the narration bar repeats the current line. No `respell` entries are needed except `Evenlight` -> `even light`.

---

## 8. Save schema and migration

Key: **`sparkle-games:princess-path`** (unchanged; it must appear as a literal in the game's source so the gate's broken-save test targets it). One JSON string, written after every meaningful action (a gesture, a puzzle done, a choice, a scene change), debounced 150 ms and flushed on `pagehide`. Reading and writing are wrapped in try/catch with an in-memory fallback, so the game plays when storage throws.

```json
{
  "v": 2,
  "story": { "prologue": true, "finale": false },
  "puzzles": { "c1a": 1, "c1b": 1 },
  "crossing": { "1": "help", "2": "walkon" },
  "resume": { "scene": "puzzle", "id": "c1b", "moves": [["a"], ["b", "b"]] },
  "settings": { "sound": "all" },
  "free": { "current": 0, "slots": [ { "name": "", "at": 0, "joins": false, "cells": [["pad",0,0,0,0], ["straight",1,0,0,1], ["corner",2,0,0,2,"rib"]] } ] }
}
```

- `puzzles`: the ids of solved puzzles, value always `1`. **Everything else is derived**: a gift is held when its help puzzle (`c1h` to `c5h`) is solved; a beacon is lit when its beacon puzzle (`c1k` to `c5k`) is solved; chapter n is open when `c(n-1)k` is solved (chapter 1 always); a place's pennant is purple when `crossing[n]` is set to anything and its `h` puzzle is not solved. Do not store derived data.
- `crossing`: `"help"` or `"walkon"`, per chapter, only for lines and pennants. Replaced when she chooses again.
- `resume`: where Continue goes: `{ "scene": "title"|"prologue"|"card"|"puzzle"|"crossing"|"rest"|"kingdom"|"free", "id": "<puzzle id>"?, "chapter": n?, "moves": [[tokens], ...]? }`. For a puzzle, `moves` is the undo list (each gesture is a list of engine tokens); reload restores that puzzle's arrangement by replaying `moves` from the stored initial arrangement and also restores Undo.
- `settings.sound`: `"all"`, `"novoice"` or `"silent"`.
- `free.slots`: up to 8, each `cells`: `[type, x, y, z, rot, extra?]`. Types: `pad` (`rot` 0 is Audrey's start, 1 the beacon), `straight`, `corner`, `tee`, `stairs`, `bridge`, `lift` (`extra` is the lift's top level), `raft` (`extra` is `"x"` or `"z"`, the direction of its 3-cell rail), `lever` (`extra` is the list of target cells `[[x,y,z],...]`, tied with the tie tool), `block` (`rot` picks house, tower or tree); any piece may carry a ribbon group name as the last item. `joins` is the toggle, `name` is always `""` (no typing), `at` is a counter, not a clock. `current` is the open slot index.

**Sanitising.** Parse, then rebuild a fresh object field by field with explicit type checks: `v` must equal 2; `story.*` booleans; `puzzles` only keys in the 20 known ids with value 1; `crossing` keys 1 to 5 with the two strings; `resume.scene` from the set, `id` known, `moves` an array (max 400) of arrays (max 12) of strings each matching `^[A-Za-z0-9]+-?$|^[LR]$` and replayed in a try (a move that fails to apply stops the replay there); `settings.sound` from the set; `free.slots` at most 8, each cell validated by the same rules as placement (inside 6 by 6 by 3, known type, no overlap), invalid cells dropped. **Anything unrecognised (`v` 99, `{"v":2,"chapter":"zz","done":7,"progress":null}`, truncated JSON, a number, null, an array) yields a fresh default save and never throws.** The gate writes exactly these.

**Migration from the shipped save** (no `v`): `{ "unlocked": number, "done": [ids 1..50] }` where old worlds are levels 1 to 14 (meadow), 15 to 26 (garden), 27 to 38 (lake), 39 to 50 (stars).

1. Count how many old worlds are fully done (every id of the world is in `done`): `k` from 0 to 4.
2. Mark every puzzle of chapters 1 to `k` solved (all four, so the gifts and beacons exist).
3. For chapter `k + 1` (if `k < 5`): if at least 6 of that old world's ids are done, also mark its `a` and `b` puzzles.
4. `story.prologue` false (she has not seen the story: Continue plays it once, skippable), `resume` the card of chapter `k + 1` (chapter 5 when `k` is 4: there is no step 3 then), `settings.sound` `"all"`, `free.slots` empty.
5. Write the v2 payload **only at the first real save**, so reading is idempotent and nothing is lost if she never plays.

Examples (tested): `{"unlocked":1,"done":[]}` -> new game; `{"unlocked":15,"done":[1..14]}` -> chapter 1 solved, resume chapter 2 card; `{"unlocked":50,"done":[1..49]}` -> chapters 1 to 3 solved plus c4a and c4b (11 done in the last old world, at least 6), resume chapter 4 card; `{"unlocked":50,"done":[1..50]}` (all four old worlds) -> chapters 1 to 4 solved, resume chapter 5 card; `{"done":"x"}` -> new game.

**New game** (confirmed once with the picture and the voice line `newgame.ask`) resets `story`, `puzzles`, `crossing`, `resume` and keeps `settings` and `free` (her own creations are not story progress; the confirm picture says nothing about them).

---

## 9. Modules, tests, `__sparkleTest`, `play.mjs`

### 9.1 Module plan (`src/games/princess-path/`)

| File | Contents |
|---|---|
| `game.js` | `mount(root, { audio, onHome })`: builds the layers, owns the scene router, the lifecycle and `destroy()` (cancels timers, voice, observers, WebGL, removes `__sparkleTest`) |
| `rules.js` | A port of `docs/design/engine.mjs` (pure) |
| `puzzles.js` | The 20 puzzles and the five chapters (data copied from this file; a test deep-compares it with the JSON blocks of `docs/DESIGN.md`) |
| `story.js` | All lines (id, who, text, spoken), chapter meta (place, hour, helper, gift, beacon), gift icons |
| `flow.js` | The scene state machine, pure: transitions for title, prologue, card, puzzle phases, crossing, rest, pause offer, kingdom, free, confirm |
| `progress.js` | Save v2: `defaultSave`, `sanitize`, `migrate`, `serialize`, derived `gifts`, `beacons`, `openChapter`, `pennants` |
| `history.js` | Undo list of gestures (tokens) with replay |
| `hints.js` | The enumeration, distances, `nextToken(state)`, the rung state machine |
| `free.js` | Free play model: placement rules, `routes`, slots |
| `input.js` | Pointer gestures: pick with proxies, drag-turn a stone, drag-turn the world, flick snapping |
| `scene/stage.js` | Renderer, camera fit, resize, loop on demand, quality governor, context loss |
| `scene/tokens.js` | Palette and the five light sets |
| `scene/build.js` | Piece meshes and their updaters (turn springs, glow uniforms, ribbon curves) |
| `scene/glow.js`, `scene/water.js`, `scene/sky.js`, `scene/atmosphere.js` | The shaders, water and reflection, CSS/SVG layers, fog and particles |
| `scene/figures.js`, `scene/faces.js` | The rig, poses, walk; canvas face textures |
| `scene/set.js` | Chapter set dressing, goal props, miniatures |
| `scene/kingdom.js`, `scene/title.js`, `scene/free.js` | The model, the title and the table |
| `ui/*.js` | `buttons.js` (facet button factory), `icons.js`, `hud.js`, `narration.js`, `cards.js`, `crossing.js`, `rest.js`, `free.js`, `grownups.js`, `confirm.js` |
| `sound/sfx.js`, `sound/ambience.js`, `sound/motif.js` | Section 7 |
| `meta.js`, `game.css` | Hub tile; all styles, scoped under `.pp` |
| `src/style.css` | Rewritten to the minimal reset (section 1); no fonts, no palette |

Delete: `board.js`, `table.js`, `doll.js`, `gait.js`, `gen.js`, `sight.js`, `frame.js`, `spring.js` (re-create a 10-line spring inside `scene/anim.js`), `world.js`, `themes.js`, `art.js`, `path.js` (replaced by `rules.js`), `levels.js` (replaced by `puzzles.js`), `table.js`, `pieces.js`, `soundscape.js` (replaced), the old `progress.js`; remove `matter-js` from `package.json`; delete `src/kit/physics.js`, `src/kit/wood.js` and their tests. Keep `three` as the only runtime dependency, imported by name (tree-shaken). Size budget: the `scene` chunk may be large (three); everything else together under 900 kB un-gzipped; total first-load JS before the scene chunk under 120 kB.

### 9.2 Tests (`npm test`, plain `node --test`)

- `rules.test.js`: port of the old rules tests; plus: ribbons, multi-target levers, gifts (each puzzle solvable with all, unsolvable without any one), rotation tokens `id-`, picture-joins (`B = A + e + t(viewAxis,1)`, both seams free, symmetric, only `joins:true`, `|t| <= 2`), hidden-behind-a-tower, `L`/`R` as yaw minus/plus one.
- `puzzles.test.js`: parses the `json puzzle` blocks of `docs/DESIGN.md`, deep-equals `puzzles.js`, replays every stored solution, asserts each is a shortest solution (BFS), gift necessity, the lint "nothing tappable is hidden in chapters 1 to 3", and the fit at the four viewports (cell size at least 50 px).
- `story.test.js`: parses the `json story` blocks, deep-equals `story.js`, checks at most 12 words (except `long`), plain ASCII, known speakers, and that every id the code references exists.
- `progress.test.js`: default, round trip, every example in section 8, the gate's junk strings, `v` 99, truncated JSON, storage that throws on get and set, derived data, `New game` keeping `free` and `settings`.
- `hints.test.js`: for a sample of arrangements in every puzzle the next token lowers the distance by one; the rung ladder resets after a move.
- `flow.test.js`: Continue from every resume kind; crossing with Help and with Walk on; gap shown when the gift is missing; Back to the child; mending lines; the pause offer once per sitting after chapter 3; no automatic next chapter ever.
- `free.test.js`: placement validity, floors, route between start and beacon, slot limits, sanitising.
- `fit.test.js` (pure): camera fit numbers for every puzzle, tap proxies at least 64 px, narration bar height fits three lines at 24 px at 390 by 844.
- `art.test.js` (pure): every palette token present, the contrast of ink on cream, peach, gold and of cream on plum above 7 to 1, every font file listed in `public/sw.js` REQUIRED exists in `public/fonts`.
- Delete `kit-*` tests that cover deleted modules, `princess-path-frame`, `-motion`, `-sight`, `-surprise`; keep the voice, audio and press tests untouched.

### 9.3 `window.__sparkleTest`

Present in the production build, created in `mount`, removed in `destroy`. It only reads. It never changes game state.

```js
window.__sparkleTest = {
  version: 2,
  saveKey: 'sparkle-games:princess-path',
  state() {
    return {
      screen,           // 'title' | 'prologue' | 'card' | 'puzzle' | 'crossing' | 'rest' | 'kingdom' | 'free' | 'grownups' | 'confirm' | 'pause'
      ready,            // true after the first WebGL frame (or after the fallback title is final)
      chapter,          // 1..5
      puzzle,           // 'c1a' ... or null
      phase,            // 'play' | 'whole' | 'walk' | 'done' | null
      yaw,              // 0..3
      solved,           // ['c1a', ...]
      hasSave,          // true when a v2 or legacy save exists
      pieces,           // [{ id, type, rot, on, down, up, at }] current arrangement
      solution,         // the stored solution tokens of this puzzle from its initial arrangement
      moves,            // the undo list (array of arrays of tokens)
      next,             // the next token of a shortest way home from NOW (from the hint map), or null
    };
  },
  screenOf(token),      // CSS px {x, y} to tap for a token: a piece's top-face centre, a lever handle, a raft, or the centre of the Turn button for 'L' / 'R'; null if not on screen
  button(label),        // CSS px {x, y, w, h} of the visible button whose aria-label starts with label, or null
  peek(),               // the parsed save (what is in storage right now)
};
```

### 9.4 `scripts/play.mjs` (the gate contract)

Export `async function play({ page, shot, reload, assert, tap, drag, viewport, browser })` and return `{ solved, continued, reset }`. It plays with real mouse events (`tap`, `drag` are `page.mouse`), reading coordinates from `__sparkleTest`, and finishes inside 90 seconds per cell. The gate gives each of its four cells about 3 minutes (six in total, parallel), so keep every wait event-driven (`page.waitForFunction` on `state()`), never a long sleep.

1. Wait for `state().ready`, then `shot('title')`. Press **Begin**: `const b = await page.evaluate(() => __sparkleTest.button('Begin')); await tap(b.x, b.y);`. Every `button()` and `screenOf()` result is the **centre** of the target in CSS pixels (`x`, `y`), with `w` and `h` for the box: tapping a top-left corner would land on a chamfer and miss. Press **Skip** on the prologue if it is there; on the chapter card press **Start**.
2. Puzzle c1a: for each token of `state().solution` call `act(token)`: tokens `L` / `R` tap the Turn left / Turn right buttons (`await tap(b.x, b.y)` with `b = __sparkleTest.button('Turn left')`); `id-` taps the piece three times (or drags a quarter turn); any other token taps `screenOf(token)`. Wait 450 ms between actions (Turn and Undo are bound with `repeat: true`, a 100 ms lock; every other button has the 350 ms lock of `bindPress`, so never press the same one twice inside that window). No control waits for speech, so none of these waits depends on the voice engine or on silent mode. Wait for `phase === 'done'` (the walk takes about 5 s), `shot('c1a done')`. Press **Next island**.
3. Puzzle c1b: apply the first two tokens only. `shot('c1b halfway')`. Remember the arrangement. `await reload()`. Assert the title shows **Continue**; press it; assert `state().puzzle === 'c1b'` and that `pieces` and `moves` equal what they were before the reload (the mid-puzzle proof). `solved` count so far is 1; apply the remaining tokens, wait for `done`: `solved` is 2. Return later `continued: true`.
4. New game: `await reload()`, press **New game**, assert `state().screen === 'confirm'`, press **Start again**, assert `peek().puzzles` is empty and the title shows **Begin**. `reset: true`.
5. Return `{ solved: 2, continued: true, reset: true }`. The gate then takes its own `end` screenshot.

The gate also writes `{"v":2,"chapter":"zz","done":7,"progress":null}` and `{"v":99,"x":[1,` into the key and expects the app to render with no `pageerror`, and runs again with `localStorage` throwing: both covered in section 8.

### 9.5 Gate facts for the engineer

- The gate fails on any `pageerror`, any `external request`, any HTTP status 400 or more, a scrolling page (`html, body { overflow: hidden; height: 100%; }` and `.pp { position: fixed; inset: 0 }`), a missing `scripts/play.mjs`, a service worker that does not activate (a missing REQUIRED path), an empty offline reload, and a missing `Cross-Origin-Embedder-Policy` header (unchanged `vercel.json`). It warns (not fails) on buttons under 60 px, so all ours are 64 px or more.
- It starts preview on a random port, uses `serviceWorkers: 'block'`, aborts `.onnx` and `.wasm` (the voice falls back to the system voice), and takes the title screenshot at 1.2 s: see 6.4 First paint.
- Its broken-save step finds the storage key by scanning `src/games/princess-path/**/*.js` for string literals matching `'sparkle-...'`, so the key must stay a plain literal (`'sparkle-games:princess-path'`) in a file under that folder. Any other `sparkle-` literal there receives the same junk (harmless).
- WebKit in Playwright renders WebGL2 (verified), so the scene runs in all four cells.
- **The gate is not wrong, but** three things are easy to trip over: the 6-minute total includes four parallel browsers, the offline check reloads with the real service worker, and `window.__sparkleTest` must exist in the production build, which is why section 9.3 says so.

### 9.6 Build order and commits

One commit per real, finished step (target 70 to 90): 1 `rules.js` port and tests; 2 `puzzles.js` and the DESIGN.md compare test; 3 `progress.js` v2, migration, tests; 4 fonts, tokens, CSS skeleton, `index.html`/manifest/theme; 5 stage and camera fit; 6 one piece type at a time (stone, pad, stairs, bridge and lever, lift, raft, ribbon, block), each with its screenshot; 7 glow shader and the break ring; 8 input (tap, drag-turn, world turn) and undo; 9 the walk and the join step; 10 Audrey (rig, face states one commit each), then the other seven characters, one each; 11 chapter set dressing, one chapter per commit with a 1024 and a 768 screenshot; 12 the narration bar, voices, story lines; 13 flow, the cards, the crossing, resting scene; 14 hints; 15 the kingdom model, pennants and gifts; 16 free play; 17 sound (one commit per family); 18 title, prologue, grown-ups, confirm, pause; 19 icons, favicon, hub tile, README; 20 `__sparkleTest`, `play.mjs`, gate; 21 polish rounds: at least four full look-and-improve rounds (screenshot every scene at 1024x768, 768x1024, 1366x1024, 744x1133 and 390x844, look hard with the image viewer, fix, repeat).

**Final checks before finishing** (the repeated defects list from the bible): label text against its button at every viewport; Audrey's size on the title and in play; Audrey the same blonde ponytail girl in every scene; the longest line of the game (`c4a.intro1`, 11 words; `x4.meet3`) in the narration bar at every viewport with no ellipsis; every child's clothes and face at full size in every pose; no emoji; nothing clipped.

---

## 10. Build notes: what changed while building (the engineer's record)

The design held. These are the places where building showed that the text was wrong or silent, and what the code does now. None of them touches the puzzle or story blocks above (`test/puzzles.test.js` and `test/story.test.js` compare them with the code).

1. **`id-` on a raft is `slots - 1` taps, not three.** Section 9.4 says a counter-clockwise token is three taps of the piece. For a raft the previous slot is `slots - 1` taps (two for the three-slot rafts of c3h). `scripts/play.mjs` reads `slots` from `__sparkleTest.state().pieces` (a read-only field added for this) and taps that many times. c3h is the only stored solution that uses `id-` on a raft.
2. **The tap proxies are bigger than their stones, so the nearest ray hit is not the stone she meant.** The ray hits a neighbour's 1.3 by 1.0 by 1.3 box first. The pick now takes the stone whose top face is nearest to the finger on the screen among all the proxy hits (and still lets a block steal the tap only when the rules say the stone is hidden behind it). Without this, a tap on stone `a` of c1b turned stone `c`.
3. **The ghost-tap window decides how fast a script may press.** `bindPress` swallows nothing, but `hushPointers(300)` makes a screen that just opened ignore new fingers for 300 ms. `play.mjs` therefore waits 460 ms after a button appears before it presses. It never waits on speech.
4. **The sea and the cloud sea end at a horizon.** An orthographic camera never sees a horizon, so a 60-unit water plane filled the whole screen and hid the sky, sun and silhouettes. Both shaders now fade to the fog colour and to nothing above a screen-space line (40 percent from the top in puzzles, 45 percent in wide scenes), so the CSS sky shows above it and the island floats over the water.
5. **`window.__sparkleTest.state().hasSave`** means story progress (a solved puzzle, a resume that is not the title, or the prologue seen), not the presence of the storage key. New game keeps `settings` and `free`, so the key still exists afterwards and the title must show Begin.
6. **The title is an SVG and CSS illustration, not a WebGL tableau.** Section 6.4 asks for an inline SVG Audrey so that the gate's screenshot at 1.2 s is final, and then a 3D title behind a cross-fade. The SVG title is the finished picture (banner, kingdom on its hills, quay, boats, bunting, Audrey), animated with CSS, so there is nothing to swap and no way for the 3D Audrey to differ from the one in the first frame. The 3D stage starts loading behind it and is used from the first card on. The portrait title hangs the name as a two-line pennant.
7. **Free play shelf thumbnails are painted on a 2D canvas** (a small isometric tile drawing of the cells), not rendered by WebGL into a render target. They are cheap, never fail with a lost context, and are not saved.
8. **The flow label after a beacon is "See the kingdom"** (section 2.3 left the label after the last puzzle of a chapter unnamed). It leads to the resting scene of that chapter.
9. **Gaps for any gift.** The gap screen offers **Back to <name>** for the first friend whose gift is missing: on c1k to c4k that is the chapter's own friend, on c5k it is whichever of the five she has not helped (usually Bella, who is always last). If nothing more can be turned, Hint says `cNk.gap2` and the button glows. The Kingdom button also pulses, and Daddy's `c5k.dad` follows after 9 s.
10. **Idle rendering.** Figures, the ember and the water no longer keep the stage at full frame rate: the loop renders at 15 Hz while nothing moves (and not at all with reduced motion), and at the screen's rate while a spring, a walk, a lift or a hint is in motion.
11. **Labels in square buttons.** 17 px labels do not fit a 72 px button with the required 10 px clear, so 72 and 64 px buttons use 15 px labels (the stated minimum) and 84 px buttons let a two-word label wrap onto two lines. "Three-way" in the free play tray is called "Fork".
12. **The stage loop must request its next frame first.** `requestAnimationFrame` was asked for at the end of the frame, so any updater that called `stage.invalidate()` (the walk camera does, every frame) woke a second loop; each frame then started another. Walks ran several times too fast. The next frame is requested at the top of `frame()`.
13. **Chapter scenes change through an iris** from Audrey's lantern (a 0.28 s close, the swap, a 0.48 s open; a plain 0.1 s plum dip with reduced motion). Taps on the old screen are ignored while it closes.
14. **Walks follow Audrey at 1.45 times** and ease back after she arrives (not with reduced motion). The leader stops 0.34 cell in front of the goal prop and a follower 0.34 behind it, so nobody stands inside the lighthouse.
15. **Speaker portraits are drawn with the person's own hair and hat** (colours from `src/cast.js`), so the narration bar, the Help button and the Back-to button show Hugh, Mia, Olivia, Luke, Bella, Mommy, Daddy and Audrey, not one bald face.

16. **Round 2: what the two critics found and what changed.** The Beacon Peak aurora shader did not compile (a `#include` must start its own line; `test/fit-art.test.js` now checks every shader string). The gulls were big flat triangles; they are now small and cross the sky band. A road puzzle whose World turn or Undo came in the 1.7 s window before the walk never walked; the timer is now re-armed (`play.mjs` turns the world at that moment and checks that the walk still happens, and listens for console errors). Tapping a friend's place in the kingdom threw because of an `insertBefore`; fixed. The start guard (`src/ready.js`, `whenStyled`, a ResizeObserver on the stage) is in. A turn of the device mid-walk returns the camera to the re-placed board.
17. **Night chapters keep a warm rim** (section 6.2): coral horizon glow and far windows at the Plum Tower, an aurora and a rose horizon at Beacon Peak, a gold key light, a plum sign with gold and cream lettering.
18. **Portrait cards and crossings.** The tableau scales to the width (never more than about 4.2 world units across), rides above the narration bar, and the sign is placed clear of the tower. Phones put both children above the bar.
19. **Faces and figures.** Children's heads are 10 percent larger, the eyes bigger, sleeves slimmer, hands mittens with a thumb, hair has a parting, a lighter facet and locks past the ears. Poses added: `tired`.
20. **Puzzles.** c5k is twelve actions (as long as c5h) with the old lever before the crank and the raft starting at the wrong mooring; c2h and c3a each gained a spare corner stone (64 arrangements, 8 solved: more to look at, the same shortest road; it is nominally harder to stumble on, not a different puzzle). c4a stays a single world turn on purpose: it is the first puzzle that teaches the turn.
21. **Small things.** The way on (Next, See the kingdom) moves to the bottom corner when the road is walked, the turning buttons are put away; first stones of a new idea (c1a, c2a, c3b, c4a) invite her without words after five quiet seconds; both crossing choices are plum; the kingdom chip is a plum panel with numbered Road buttons; plum chips carry the chapter's light at the rim; the sound button says Sound on, No voice, Sound off; the New game picture shows five beacons in their own colours that dim when Start again is pressed; the prologue room has floorboards, a map table with the five beacons, a book-shelf and hanging lamps; the title banner in portrait hangs like the landscape one.
22. **Not done in round 2.** The free-play palette is still one row of plum chips with the stone's glyph (no coloured 3D icons); the title Audrey is still the SVG figure (closer to the 3D one in eye size and colours, not a render of it); tall boards (c4k, c5a, c5k) still show Audrey at about 12 percent of the height because the whole tower must fit; the first commit of this round that touched free play carries no `Co-Authored-By` line (it may not be amended).

23. **Round 3 (second critics).** What changed, and what was not done.
    - *Fit.* `fit.viewFor(puzzle, W, H, yaw)` fits the road and its island (not a box round them), knows the starting viewpoint, and for puzzles that ask her to turn the world (`fit.turns`) keeps the island on screen at every quarter turn; the camera slides to the island's new centre on each turn (`puzzle.js recentre`). Bottom reserve in landscape is 132 px. Audrey stays near 10 to 20 percent of the height: a 20 percent minimum is not possible on the tall boards (c4k, c5a, c5k) nor in portrait, where the width is the limit.
    - *Title Audrey* is redrawn from the 3D girl (eyes, teal bell dress, ponytail and ribbon, circlet, lantern in her fingers), half the screen height in landscape; no cloak, no crown spikes, no half-split shading. She breathes, flags flutter, gulls cross (`prefers-reduced-motion` stops all three).
    - *Cards* have one picture each (`vista.js CARDS`): the quay path to a far lighthouse, the terraces climbing, lily pads, the foot of the tower, the snowy climb. Signs 3 and 4 are dark boards with light letters. In the cold chapters Audrey wears a scarf (tower) and mittens too (peak).
    - *Figures:* one continuous arm (the forearm used to float), the lantern hangs from a handle in her fingers and stays upright when she waves with the other hand, skin and face have a light floor, hat brims throw no shadow on the eyes, the Queen's belt was a black plate and her crown now sits on her hair.
    - *Rest, kingdom and prologue* float over a cloud sea (`water.cloudSeaFor`) instead of the tile floor; the model sits higher so the line does not cover it.
    - *Free play:* houses, towers and trees keep their own kind (`free.toPuzzle`), one Home and one Sound (there were two on top of each other), the Bin sits beside Undo in landscape, the line sits at the top on portrait and phone.
    - *Flow:* mending a friend from a gap returns to that beacon (`resume.back`); the puzzle writes its save when it opens; the screen reports `play` only once a tap is accepted (the shared tap guard ignores new fingers for 300 ms); the choices at a crossing appear after the first line; Stay and look puts the three choices aside behind a Choose pill; the walk rests the turn, Undo and Hint buttons.
    - *Hints:* Ember grows while it points and a gold ring breathes round the stone (rung 2 and the first-stone cues).
    - *Memory:* scenes dispose what they made (`kit.disposeTree`); `__sparkleTest.state().mem` reports `renderer.info`; twenty trips leave the counts flat.
    - *Not done:* Bella's face at puzzle scale is still small (the faces share one drawing); Olivia's closed eyes in a screenshot were a blink; the heap creep could not be measured beyond the three.js counts.

24. **Round 4: every window shape.** Controls and words belong to the WINDOW, only scenery belongs to the picture.
    - *Four layouts* by the window, not the device (`src/games/princess-path/shape.js`, `shapeOf`, set as `data-shape` on `.pp`): `land` (wide), `port` (tall), `phone` (600 px wide or less, tall) and `side` (a phone on its side: wider than tall and under 520 px high). The ten shapes of the check are 1024x768, 768x1024, 1180x820, 1440x900, 1920x1080, 2560x1080, 600x1400, 390x844, 844x390 and 667x375. A target is at least 60 px (56 px on `side`).
    - *Pure geometry, tested at all ten shapes* (`test/shape.test.js`, with and without a notch): `corners` (Home, Kingdom, Sound, Skip), `titleLayout`, `banner`, `freeLayout` (every control of free play, the pages of the tray, the table that is left for the board, "Let her walk"), `hudRects` (a puzzle screen) and `narrBox`. DOM code applies these rectangles inline (title, free play); the CSS for the rest mirrors the numbers in `hud()`, and `scripts/play.mjs` checks the real page (whole, big enough, not covered, clear of the words) at every shape, on the title, the card, a puzzle and its end, the new game question, a gap and free play.
    - *The name* hangs on two ropes from the top of the window (a banner of its own, `art.bannerOverlay`), no longer inside the landscape picture, which a wide window crops from the top. It keeps clear of Home, Kingdom and Sound (with a save at 1024x768 it hangs 67 px further left than before, because Kingdom used to lie over its right end); its right end is still tied to the beacon in the picture while the picture shows it.
    - *Phone on its side:* a rail of 64 px buttons on each side (Home and the bottom corner groups on the left; Kingdom, Sound, Skip and the bottom corner groups on the right, as columns), the picture and the narration bar between them (24 px text, 80 px minimum). Cards and crossings keep their tableau in the top 56 percent (`vista.js`), puzzle boards fit between the rails and above the bar (`fit.margins`: 12 top, 130 bottom, 94 each side; the tallest boards shrink to 22 px per unit instead of leaving the picture). Free play puts Home and Shelf and the stones (seven and a More button, then the rest: a page turns, nothing scrolls) in a block on the left, Sound, Undo, Redo, Up, Down, the turns, the Bin and Joins in a block on the right, and the table between. The grown-ups note and the shelf are two short pages with More and Back; the new game question is smaller.
    - *Words never cover a button:* the narration bar's height is shared as `--narr-h`; Go on, Next and the friend button sit above it whatever its height. A dialog hides the bar. The stones of free play show their names on a wide window; on a tall or narrow window and on a phone on its side they are pictures, with their names for the screen reader, as they were on a tall window before.
    - *Found and fixed on the way:* the Choose pill and the chip covered the turn buttons and the resting choices on a phone; with a notch the narration bar met the Hint button; the "Let her walk" button lay over the stones on a phone when all stones were known; the free play board is now fitted to the part of the window the buttons leave free.
    - *Turn left and Turn right* say Left and Right on a phone on its side (one line fits inside the frame; the name for the screen reader is unchanged). *Not done:* the pause offer ("Rest here", "Keep going") was not opened at every shape (it uses the same row as the three resting choices); a word that is cut inside a canvas (the 3D signs) is not measured.

### Not built, on purpose or for lack of time (so nobody looks for them)

- The water **reflection** of the diorama (a mirrored clone) in chapters 1 and 3. The lake is a faceted water plane with glitter and the island's pillars show through it.
- The **bead of light** that runs along a lever's thread (the thread brightens when the lever is on, and the target answers 0.35 s later).
- **Banner as cloth in 3D.** The title banner is the SVG banner of item 6; the chapter signs of the cards are lettered boards in 3D.
- **Petals, fireflies, sparks and snow** are simple points and small shapes, not the full set of the particle spec (no flocks, no mist rolling in the reeds). Gulls are seven small shapes and the aurora a band and a CSS curtain.
- **Gate scope.** `scripts/play.mjs` plays chapter 1's first two puzzles only; chapters 2 to 5, the crossing with both choices, the gap, the pause offer and the kingdom were played end to end with throwaway scripts in the studio's `qa/tmp/princess-path` (all 20 puzzles by real pointer input at 1024x768, chapters 1 to 3 in one continuous session, hints, free play placement, reduced motion), not by the committed script.
