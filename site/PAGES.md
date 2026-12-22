<picture>
  <source media="(prefers-color-scheme: dark)" srcset="site/public/mark-dark.svg">
  <img src="site/public/mark.svg" width="56" alt="">
</picture>

# Physics Companion · Website 0.1.1

[Overview](https://ryth67.github.io/Physics-Companion/) · [Playground](https://ryth67.github.io/Physics-Companion/playground.html) · [Documentation](https://ryth67.github.io/Physics-Companion/docs.html)

This branch contains only the public website, its build checks and deployment workflow. The experiments run in your browser without an account or API key. The Tutor dialogue is scripted. The application remains a release candidate.

## Build

Use Node 22.16.0. From site run `npm ci`, `npm run build`, then `npm test`. Use `npm run preview` to inspect the build locally. On Windows with Edge, `npm run test:browser` exercises all pages. The application backend is not required.

## Deploy

Review new assets and their redistribution rights before pushing to codex/site. The Pages workflow builds the website in a clean runner, checks the physics and static file allowlist and publishes only site/dist. Keep this branch independent of application history. Revert a change with a new commit on the same branch to roll back.

[MIT and third-party notices](https://ryth67.github.io/Physics-Companion/licenses.txt)

## Atomic Lab

The project lives at ./atomic-lab/index.html relative to playground.html. Vite copies the complete folder from public. Keep the three videos, PDF and both ZIP files together. After building, run node scripts/atomic.mjs with Edge. In the combined workspace, regenerate the report with node tests/report.mjs and assemble the complete project with python package-local.py from atomic-lab. Sync delivery/Playground/atomic-lab into site/public/atomic-lab before building Pages.
