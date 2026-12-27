# portfolio-v2

Plain HTML, CSS and JavaScript. Vite is the only dependency: it bundles, minifies and fingerprints.

```
pnpm install
pnpm run up       # build the local version and serve it on http://localhost:5331, detached
pnpm run down     # stop it
pnpm dev          # live reload on the same port (run `pnpm run down` first)
pnpm build        # production files in dist/
pnpm check        # browser checks against the running local version
```

Both heroes: http://localhost:5331/?hero=arm and http://localhost:5331/?hero=water

## Settings, in `site.config.js`

- `cluster`: `next` says the Kubernetes cluster is planned, `live` says it is running. Keep it equal to the status in `asymptotics/src/data/lab.ts`.
- `clusterText`: the sentence shown for each of those.
- `defaultHero`: `arm` or `water`, the hero shown without `?hero=`.
- `asymptotics`: where links to the other site go.
- `portfolio`: this site's address, used for the canonical link and the share image. Vercel deploys `main` there.
- `drafts`: include stories marked as drafts.
- `heroSwitcher`: show the bar for choosing a hero.

`local` is used by `pnpm run up` and `pnpm dev`, `production` by `pnpm build`.

## Stories

Edit `content/stories/*.md`. `status: draft` keeps a story out of `pnpm build`; change it to `published` to include it. With none published, the section and its menu link disappear.

## How it works

- `src/ascii.js` draws the pictures. A scene paints a tiny greyscale image, one pixel per character, and only characters that changed are redrawn. Off-screen pictures and hidden tabs stop, and a picture is not set up until it is within half a screen of view.
- A scene has `paint(pen, W, H, t, dt)`, or `post(cells, columns, rows, t, dt)` to set brightness directly, and `still`, the moment shown under reduced motion. They live in `src/scenes/`.
- `src/hero.js` runs both heroes and their controls. `src/intro.js` throws the ball that dots the first i.
- `src/handover.js` is the transition to and from asymptotics.tech. The other site uses the same 12px cells, colours and `?from=` values, so change both together.
- In `index.html`, `{{name}}` is filled in by `vite.config.js`, and `{{#name}}...{{/name}}` is a part that can be left out.
- `dist/` is production and `dist-local/` is what port 5331 serves. Both are generated, as is `stories/`.

`pnpm og` redraws the share image from the running local version. `pnpm run artifact` packs the site into one HTML file, `.run/artifact.html`.

`check` and `og` need Playwright: set `PW_DIR` to a folder that has it installed. `pnpm check --hero arm --only 5,10` runs a part, and `--production` expects the production links. Screenshots go to `.run/shots`.

## Fonts

Xanh Mono and Hanken Grotesk, both SIL Open Font License, licences in `src/fonts/`.
To save weight they hold only English letters, digits, common punctuation, × and ₹, and Hanken only weights 400 to 500. Any other character shows in a system font. To add some, subset the original fonts again with `pyftsubset`.
