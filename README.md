# Princess Path

A sunset puzzle adventure for an iPad (a home-screen web app, also fine in any current browser). Audrey is a small
princess in the kingdom of Evenlight. Five beacons must be lit before night, and she makes her way to each one by turning
stones on a floating, faceted island, and by turning the whole world until two roads that touch in the picture are
joined. In every place she meets a child in trouble. Helping gives her a gift, and the gift is a piece of the road that is
missing at the next beacon. Every beacon she lights stays lit on a model of the kingdom that she can visit any time.

Twenty puzzles in five chapters, a story told in a few spoken lines, a hint button that helps without a price, a builder's
table for free play with eight saved creations, and a note for grown-ups on the title screen. There is no score, no timer,
no streak and no loss: a road that is not whole is just waiting.

## Play

Open the app on an iPad and choose *Add to Home Screen* for full-screen offline play, or launch it from
[Sparkle Games](https://sparkle-games.vercel.app). The Home button goes back to the launcher.

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # plain node --test: rules, puzzles, story, saves, hints, flow, free play, art tokens, voice
npm run build      # vite build, then stamps the service worker
npm run icons      # redraws public/icons and the apple touch icon (no dependencies)
```

`docs/DESIGN.md` is the design: story, rules, the 20 puzzles (a test keeps `puzzles.js` and `lines.js` equal to its
blocks), art, sound, save format and modules. `docs/design/verify.mjs` checks the document itself and
`docs/design/engine.mjs` is the rules module that `src/games/princess-path/rules.js` ports.

### The play script and the gate

`scripts/play.mjs` plays the first two puzzles with real pointer input, proves that Continue restores a half-solved
puzzle after a reload and that New game starts again. It reads positions from `window.__sparkleTest`, a read-only hook
that is present in the production build.

```bash
npm run build
node ../sparkle-studio/qa/gate.mjs princess-path            # Chrome and WebKit, landscape and portrait
node ../sparkle-studio/qa/gate.mjs princess-path --quick    # one Chrome cell
```

## Layout

| Path | What |
|---|---|
| `src/games/princess-path/rules.js` | pieces, turning, levers, lifts, rafts, ribbons, gifts, the picture-join, the solver |
| `src/games/princess-path/puzzles.js`, `lines.js`, `story.js` | the 20 puzzles, every spoken line, the five chapters |
| `src/games/princess-path/progress.js`, `flow.js`, `history.js`, `hints.js`, `free.js` | save v2 and migration, what happens next, undo, hints, the builder's model |
| `src/games/princess-path/scene/` | three.js: stage, stones, glow, water, figures, kingdom table, set dressing, sky layers |
| `src/games/princess-path/ui/` | facet buttons, icons, narration bar, title, free play |
| `src/games/princess-path/sound/` | synthesised sound through `withMix` |

Fonts are Philosopher and Andika (SIL Open Font Licence, copies in `public/fonts`). Everything is drawn in code; nothing is
loaded from another origin.
