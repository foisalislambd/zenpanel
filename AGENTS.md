# ZenPanel monorepo

- CLI: `packages/create-zenpanel` (signpost stub: `packages/zenpanel`)
- Templates: `packages/create-zenpanel/templates/{nextjs,react,preact,solid,svelte,vue,html,astro,angular}`
- Node: `^20.19.0 || >=22.12.0`

When editing the Next.js template, read `node_modules/next/dist/docs/` inside that template after install - this Next.js version may differ from training data.

## CLI conventions

- `FRAMEWORKS` in `packages/create-zenpanel/src/constants.ts` is the single
  source of truth for supported frameworks (prompts, validation, errors).
  Do not list a framework there until its template exists.
- Install mode must plan every mutation (copies, patches, CSS, agent files,
  build config, `package.json`) before touching disk, list creates and
  overwrites, get consent (`--yes`/`--force` or prompt), and back up
  overwritten files to `.zenpanel-backup/<timestamp>/`.
- Install-mode dependencies are derived from the template's `package.json`
  at runtime; never hardcode dependency lists in the CLI, and never
  silently upgrade a version the host project already has.
- npm strips `.gitignore` from published tarballs: templates may ship
  `_gitignore` (renamed on scaffold) and the CLI synthesizes a fallback.
- After changing CLI source, rebuild and commit `dist`
  (`npm run build`); CI checks dist freshness, CLI smoke tests
  (`node scripts/smoke-cli.mjs`) and tarball hygiene
  (`node scripts/check-tarball.mjs`).
