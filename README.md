# Hongpeng Wei's portfolio

The source for [hongpenggg.github.io](https://hongpenggg.github.io): a single page built with React,
Vite, strict TypeScript, plain CSS and a WebGL2 pin board. The design and engineering plan is in
[docs/design.md](docs/design.md).

## Commands

Run `npm ci` once, then:

| Command             | What it does                            |
| ------------------- | --------------------------------------- |
| `npm run dev`       | Start the development server            |
| `npm run build`     | Build the site into `dist`              |
| `npm run preview`   | Serve the built site locally            |
| `npm run lint`      | Run ESLint                              |
| `npm run typecheck` | Check types                             |
| `npm test`          | Run the unit tests                      |
| `npm run test:e2e`  | Run the browser and accessibility tests |

## Adding a project

1. Put its screenshot in `.github/assets` and add it to `SCREENSHOTS` (or `PHONES`) in
   `scripts/images.py`.
2. Run `python3 scripts/images.py` (needs Pillow). It writes the WebP files and
   `src/assets/images.json`; commit both.
3. Add the id to `EmblemId` in `src/board/Pinboard.ts` and draw its emblem in `src/board/emblems.ts`.
4. Add the entry to `src/content/projects.ts`. The order there is the order on the page.

Files in `.github/assets` are linked from outside this site, so do not move or rename them.

## Deployment

Pull requests run the checks in `.github/workflows/ci.yml`. A push to `master` runs the same checks
and, if they pass, deploys `dist` to GitHub Pages.

© Hongpeng Wei. All rights reserved.
