# architect-client
Architect CLI Client 

## Development

Built with React, TypeScript and Vite. Requires Node `^20.19.0` or `>=22.12.0` and [pnpm](https://pnpm.io).

```sh
pnpm install
pnpm dev
```

| Script         | What it does                            |
| -------------- | --------------------------------------- |
| `pnpm dev`     | Start the dev server with hot reload    |
| `pnpm build`   | Type-check and build to `dist/`         |
| `pnpm lint`    | Lint with oxlint                        |
| `pnpm preview` | Serve the production build locally      |

## Design and motion

The page is the "Product — Architect CLI" board from the OSGuild Designs canvas. `src/styles/page.css` is the board's own CSS, and the diagrams are drawn from data in `src/art/`.

Motion sits on top and never changes the design at rest:

- `src/motion/scope.ts` runs a scene. When it ends or is cancelled, it puts back every style it touched.
- `src/motion/dotField.ts` animates Doto text dot by dot, then hands back to the real text.
- `src/motion/reveal.ts` has the pixel-grid reveal and the typing.
- Each section's scene sits next to it in `src/sections/`.

With "reduce motion" turned on, no scene runs and the page shows the finished design.
