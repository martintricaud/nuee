# Nuée

Nuée draws a flock of birds that follow Reynolds' three rules. Each bird steers away from the birds within 25 pixels, towards the mean heading of the birds within 50 pixels, and towards the centre of the birds within 50 pixels. Each bird leaves a black trail on a canvas that is never cleared. The width of the trail is drawn at random from 1 to 10 pixels when the bird is born.

Nuée is deployed at https://martintricaud.github.io/nuee/.

Nuée is the TypeScript rewrite of Sepia, a 2016 project whose last p5.js and paper.js version, of 2023, is in the first commit of this repository. The flock now runs on [`@thi.ng/boids`](https://github.com/thi-ng/umbrella/tree/develop/packages/boids).

## Use

A click on the canvas adds a bird there. A bird that leaves the canvas dies. The panel beside the canvas sets the weights of separation, alignment and cohesion, and the maximum speed in pixels per second.

## Development

```sh
pnpm install
pnpm dev     # development server
pnpm check   # types, with svelte-check and tsc
pnpm test    # unit tests, with Vitest
pnpm build   # production build in dist/
```

The flock is built in `src/lib/birds.ts`, and drawn in `src/App.svelte`.

## Deployment

GitHub Pages serves the `gh-pages` branch, which holds only the files of `dist/`. The build runs locally, as for rover:

```sh
pnpm build
git worktree add <folder> gh-pages
cp -R dist/. <folder>/
git -C <folder> add -A && git -C <folder> commit -m "Deploy nuée <commit>"
git -C <folder> push origin gh-pages
git worktree remove <folder>
```
