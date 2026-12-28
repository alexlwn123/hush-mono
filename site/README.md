# Hush Mono playground

[The live site](https://hushmono.lwn.lol) uses React, TypeScript, Vite, and the
same font files as the download. Text entered in the playground stays in the browser.

Vercel Web Analytics counts page views and Vercel Speed Insights measures loading
and response times, on production deployments only. Both report the root URL without
query parameters or fragments. Speed Insights also names the page element behind a
slow measurement, such as `textarea`, but never its text. The site sends no custom
events. Local builds and deploy previews skip both.

Follow the [repository setup](../README.md#build-from-source) first. Run the following
commands from this directory with the Python environment active.

| Task                                   | Command                                                      |
| -------------------------------------- | ------------------------------------------------------------ |
| Run locally                            | `pnpm dev`                                                   |
| Rebuild fonts and package the download | `pnpm fonts`                                                 |
| Use already built fonts                | `pnpm fonts ../secret-mask/dist`                             |
| Refresh the social image and icons     | `pnpm images`                                                |
| Check the project                      | `pnpm check && pnpm typecheck && pnpm test && pnpm test:e2e` |
| Test a deployed site                   | `SITE_URL=https://hushmono.lwn.lol pnpm test:e2e`            |

## Deployments

Vercel builds each branch from GitHub. A pull request gets a preview link,
and merging into `main` updates the production site after a successful build.
Preview links require Vercel access. Fork previews can also require approval
from a team member.

The Vercel project uses `site/` as its root directory with access to files
outside it. Its [build script](scripts/vercel-build.sh) builds both weights
from `../secret-mask/`, packages the downloads, and builds the site into
`dist/`. The font files and ZIP are generated during the build.

## Implementation notes

The video and poster in `public/` come from `../secret-mask/video/out/`.
Replace them together when updating the demo.

Safari ignores `font-feature-settings: "ccmp" 0`. The switch also changes to
a second font family made from the same files. See [fonts.css](src/styles/fonts.css).
