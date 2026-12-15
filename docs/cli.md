# CLI reference

Package: [`create-zenpanel`](https://www.npmjs.com/package/create-zenpanel)

Same convention as Vite (`create-vite`) and Next (`create-next-app`): the npm package is named `create-zenpanel`, so users run `npm create zenpanel`.

**Requirements:** Node.js `^20.19.0 || >=22.12.0`.

## Usage

```bash
npm create zenpanel@latest [project-name] -- [options]
```

Equivalents:

```bash
npx create-zenpanel@latest [project-name] [options]
```

Interactive prompts fill in anything you omit. In a non-interactive shell
(CI, scripts) pass the project name and `--framework`, or `--yes` to accept
the defaults (`my-admin`, `nextjs`) and confirm file changes.

> **Note:** Pass CLI flags after `--` when using `npm create` (npm eats unknown flags otherwise).

## Options

| Flag | Description |
| --- | --- |
| `-f, --framework <name>` | `nextjs`, `react`, `preact`, `solid`, `svelte`, `vue`, `html`, `astro`, `angular` (case-insensitive; honoured in both create and install mode) |
| `--use-npm` / `--use-pnpm` / `--use-yarn` / `--use-bun` | Package manager (default: detected from the project's `packageManager` field, then its lockfile, then the invoking agent) |
| `--skip-install` | Skip installing dependencies (install mode still merges them into `package.json`) |
| `--force` | Install mode: overwrite existing files without prompting (they are still listed first and backed up to `.zenpanel-backup/<timestamp>/`). Create mode: allow a target outside the current directory |
| `-y, --yes` | Accept defaults and confirm file changes without prompting (scripts/CI) |
| `--install [directory]` | Install into an existing project — the current directory, or the given directory |

`vite` is accepted as an alias for `react`. Conflicting flags (for example
two `--use-*` package managers, or a positional directory that disagrees
with `--install <dir>`) are an error.

## Modes

### Create mode

Used when the target directory is new or empty. Copies a full framework
template (via a temp directory, renamed into place only on success) and
installs deps unless `--skip-install`. The project name must be a valid
lowercase npm package name. If dependency install fails, the CLI exits
non-zero and tells you how to finish manually.

### Install mode

Used when the current directory already has a `package.json`, when you pass
`--install`, or when you pass `--install <dir>`. Before changing anything,
the CLI lists every file it will create and every existing file it will
overwrite or patch — including layout/App patches, CSS merges,
`AGENTS.md`/`CLAUDE.md`, build-config merges (Vite/Astro/tsconfig) and
`package.json` — and asks for confirmation unless `--yes`/`--force` is
given. Overwritten files are backed up to `.zenpanel-backup/<timestamp>/`.

Dependencies are derived from the template's `package.json`: runtime deps go
to `dependencies`, tooling to `devDependencies`, at the template's version
ranges. Versions you already have are kept, never silently upgraded.

Install mode refuses, with an explanation and no changes, for SvelteKit,
Nuxt, Remix and Next.js pages-router projects, whose routing conventions
the templates do not match. If your `vite.config` / `astro.config` /
`tsconfig` cannot be merged safely, the CLI stops before changing anything
and prints the exact snippet to add yourself.

Customize branding after installing in `src/config/admin.config.ts`
(Angular: `src/app/core/admin.config.ts`, HTML: `src/js/config.js`,
Astro: `src/scripts/config.js`).

## Examples

```bash
npm create zenpanel@latest my-admin -- --framework react --use-pnpm
npm create zenpanel@latest my-admin -- --framework html --skip-install
cd existing-app && npx create-zenpanel@latest --install --framework nextjs
npx create-zenpanel@latest --install ./existing-app --framework react
npx create-zenpanel@latest --install ./existing-app --yes --skip-install
```

## Local development (monorepo)

From the ZenPanel repo root:

```bash
npm ci
npm run build
npm run typecheck
node packages/create-zenpanel/dist/index.js my-test-app --framework nextjs
node scripts/smoke-cli.mjs      # scaffold + install-mode smoke tests
node scripts/check-tarball.mjs  # published tarball hygiene
```
