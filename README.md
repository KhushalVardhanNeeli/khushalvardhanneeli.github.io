# Khushal Vardhan Neeli

[Visit my portfolio](https://khushalvardhanneeli.github.io/)

My portfolio brings together my projects and internship work. In Games, you can play Bug Hop or try crossing the board from our [Hazard Grid team project](https://github.com/KhushalVardhanNeeli/Hazard_Grid_Pathfinding#credits).

## How the games fit together

This repository serves the site at `/`. The source lives in [Portfolio](Portfolio), and GitHub Pages publishes the Vite build from `Portfolio/dist/`. Hazard Grid runs inside the site.

[Bug Hop](https://github.com/KhushalVardhanNeeli/bug-hop) has its own repository and publishes to [/bug-hop/](https://khushalvardhanneeli.github.io/bug-hop/) on the same domain. Choosing Play loads [/bug-hop/?embed=1](https://khushalvardhanneeli.github.io/bug-hop/?embed=1) in a dialog. Closing it removes the frame. **Open full game** opens the standalone page in a new tab.

The game URL lives in [projects.ts](Portfolio/src/projects.ts). [project-index.ts](Portfolio/src/project-index.ts) opens the frame and handles Escape. The [old game address](https://khushalvardhanneeli.github.io/endless-runner/) redirects to Bug Hop.

## Run locally

```sh
cd Portfolio
pnpm install --frozen-lockfile
pnpm dev
```

Run `pnpm build` from `Portfolio/` to type-check and build the site. The frontend uses TypeScript, GSAP, Lenis, Motion and Canvas. The [font licenses](Portfolio/assets) are included with the assets.
