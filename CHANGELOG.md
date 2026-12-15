# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.2.0] - 2026-12-15

### Fixed

- CLI install mode: per-file conflict list before overwriting, backups to
  `.zenpanel-backup/<timestamp>/`, dependencies derived from the template
  `package.json` (dev deps stay in `devDependencies`, existing versions are
  never silently upgraded), Vite/Astro/tsconfig config merging, package
  manager detection from lockfile / `packageManager` field, and clear
  refusal for SvelteKit, Nuxt, Remix and Next.js pages-router projects.
- CLI create mode: project-name validation for argument paths, temp-dir
  scaffolding with atomic rename, synthesized `.gitignore` when npm strips
  it from the tarball, lockfile kept consistent with the chosen package
  manager, and non-zero exit when dependency install fails.
- `--framework` is honoured in install mode, `--install <dir>` installs
  into that directory, framework ids are case-insensitive, and `--yes`
  enables non-interactive use.

### Added

- `create-zenpanel` CLI (`npx create-zenpanel@latest`)
- Framework selection: Next.js, React (Vite), Preact (Vite), Solid (Vite), Svelte 5 (Vite), Vue 3 (Vite), HTML, Astro 7, and Angular 22
- Astro template based on latest `create-astro` (`astro@^7`, Node `>=22.12`) with plain HTML/CSS/JS admin
- Angular 22 + Tailwind template based on latest Angular CLI scaffold (`@angular/*@^22`, `@tailwindcss/postcss`) with the same admin UI as Next.js
- Solid + Vite template based on latest Vite Solid scaffold (`solid-js@^1.9`, `vite@^8`, `vite-plugin-solid`)
- Svelte 5 + Vite template based on latest Vite Svelte scaffold (`svelte@^5`, `vite@^8`, `@sveltejs/vite-plugin-svelte`)
- Vue 3 + Vite template based on latest Vite Vue scaffold (`vue@^3.5`, `vite@^8`, `@vitejs/plugin-vue`)
- React template folder renamed from `vite` → `react` (CLI still accepts `--framework vite` as an alias)
- Preact + Vite template based on latest `create-preact` / Vite Preact scaffold (`preact@^11`, `vite@^8`)
- Install-into-existing mode when `package.json` is already present
- Monorepo layout under `packages/create-zenpanel` with framework templates

### Changed

- Repository restructured like a scaffold monorepo (CLI + templates); root is no longer a single Next.js app

## [0.1.0] - 2026-07-16

### Added

- Admin UI shell for Next.js (sidebar, dashboard, resource tables, login, dark mode)
- Preview dashboard data and in-memory demo auth
- Configurable branding and navigation via `admin.config.ts`
- Open source project scaffolding (license, contributing guide, security policy, GitHub templates, CI)
