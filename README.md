# [Khushal Vardhan Neeli](https://khushalvardhanneeli.github.io/)

I study mechanical engineering and mathematics at BITS Pilani, Hyderabad. My portfolio brings together coursework, internships and two playable games. Try [Bug Hop](https://khushalvardhanneeli.github.io/bug-hop/) or find a route across Hazard Grid in Games.

## Run locally

Use Node.js 24 and pnpm 11.25.0. From the repository root, run

```sh
cd Portfolio
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL Vite prints. Run `pnpm build` in the same directory to type-check the TypeScript and build the static site in `dist/`. GitHub Actions publishes that directory to Pages on pushes to `main`.

## Repository structure

| Path | Contents |
| --- | --- |
| `Portfolio/index.html` | Page markup and search metadata |
| `Portfolio/src/` | TypeScript, CSS, project data and the Hazard Grid game |
| `Portfolio/assets/` | Fonts and résumé |
| `Portfolio/public/` | Static media, verification files and redirects |
| `Portfolio/tools/` | Browser and link checks |
| `Portfolio/docs/` | [Changelog](Portfolio/docs/CHANGELOG.md), [measurements](Portfolio/docs/IMPROVEMENT_LOG.md) and [search notes](Portfolio/docs/SEARCH.md) |
| `.github/workflows/` | Pages deployment and follow-up checks |

Bug Hop runs from its own repository. The portfolio loads its game frame only when you press Play.
