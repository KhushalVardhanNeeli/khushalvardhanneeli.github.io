# Khushal Vardhan Neeli

I'm a mechanical engineering and mathematics student at BITS Pilani, Hyderabad. This is where I put my projects and internship work. One of them is a pathfinding assignment that turned into something you can play. Pick **Play the grid** in Featured and try getting across the board.

[Live portfolio](https://khushalvardhanneeli.github.io/)

## How it works

- **Vite and TypeScript** build the static site. The site itself is plain TypeScript, HTML and CSS.
- **GSAP**, **ScrollTrigger** and **SplitText** handle the section entrances and text reveals. **Lenis** handles smooth wheel scrolling, with GSAP's ticker keeping the two in sync.
- **Motion** handles the small stuff I wanted to feel a bit springy, like the letters around the pointer and the Work index interactions.
- **Canvas** draws the page-anchored dots and the quiet loops in About and Contact. The theme switch uses the browser's View Transitions API for the circular reveal and falls back to a short crossfade.

The motion is optional. The site respects reduced motion, and there's an Animations switch on the page if you want to turn it off yourself.

## The colors

| Section | Backdrop |
| --- | --- |
| Hero | Warm cream `#F6F4EC` in light mode, obsidian `#0A0A0A` in dark mode |
| About | Signal Orange `#FF4D00` |
| Experience | Ice blue `#C1D7ED` |
| Featured | Jade `#087440` in light mode, deeper jade `#065936` in dark mode |
| Work | Obsidian `#0A0A0A` in both modes |
| Contact | Cobalt `#3A5DAE` in light mode, deeper cobalt `#34539C` in dark mode |

I wanted the colors to change as you scroll without a seam between sections. One fixed backdrop blends between section colors in OKLCH. The text keeps its own color as you scroll. If two sections need different contrast, the backdrop blends between them in the space between their text. Orange shows up again on the Work filter and the current internship's route marker.

## Run it locally

```sh
cd Portfolio
pnpm install --frozen-lockfile
pnpm dev
```

Run `pnpm build` from `Portfolio/` to type-check the site and build `Portfolio/dist/`. GitHub Actions publishes that directory to GitHub Pages on pushes to `main`.

## Iteration log

`B` is where I'm trying the next round of changes. Each iteration gets a short entry here with what changed and what I checked.

- **Dec 9, 2026.** Started this branch from the deployed `3eda44d` baseline. Documented the stack, the palette, and the local setup. Checked the README against the source and Pages workflow.
- **Dec 9, 2026.** Made the scrollbar follow the top bar and gave the current number a black or white outline that tracks the backdrop. Added a small AI credit at the bottom of Contact. Tuned the dot fields, the Hazard Grid route, the Experience ledger, and the Contact frontier. Synced the hero scramble with the animation frame clock. Checked both themes at seven viewport sizes and sampled marker contrast across all five section transitions in both directions.
- **Dec 9, 2026.** Reduced the touch dot drift to about 30 frames per second. Checked the paint rate in Hero and Work in both themes and reran the pointer and Work filter regressions.
- **Dec 9, 2026.** Rebuilt the About entrance around the recorded Hazard Grid route. The cells arrive diagonally, the route draws behind the copy, and the portrait comes in with a stepped edge. Experience draws its lines and square nodes one internship at a time as the rows come into view. Checked both themes, the phone sequence, and both ways to turn motion off.
- **Dec 9, 2026.** Brightened the Featured green and changed the safe cells in Hazard Grid Pathfinding to `#50E635`. Checked the colors and playable board in both themes on phone and desktop.
- **Dec 9, 2026.** Rebuilt Featured with layered jade artwork. The project terrain rises and settles as you enter the section, and the three projects still have their own backgrounds. Checked the spring, project switcher, and game at seven viewport sizes in both themes, plus both ways to turn motion off.
- **Dec 10, 2026.** Fixed text briefly vanishing when scrolling between sections. Checked scrolls in both directions, quick reversals, and jumps in both themes on phone, landscape, and desktop.

## Game credits

[Play Lantern Leap](https://khushalvardhanneeli.github.io/endless-runner/) or read its [development notes](https://github.com/KhushalVardhanNeeli/endless-runner/blob/main/docs/PORTFOLIO.md). The Hazard Grid interaction draws on [our CS F407 team assignment](https://github.com/KhushalVardhanNeeli/hazard-grid-pathfinding#credits).
