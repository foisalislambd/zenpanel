import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Package root (packages/create-zenpanel) - works from src/ and dist/. */
export function getPackageRoot(): string {
  return path.resolve(__dirname, "..");
}

export function getTemplatesDir(): string {
  return path.join(getPackageRoot(), "templates");
}

export type FrameworkId =
  | "nextjs"
  | "react"
  | "preact"
  | "solid"
  | "svelte"
  | "vue"
  | "html"
  | "astro"
  | "angular";

/** CLI may still accept legacy `vite` as an alias for `react`. */
export type FrameworkCliId = FrameworkId | "vite";

export type FrameworkOption = {
  id: FrameworkId;
  label: string;
  hint: string;
};

/**
 * Single source of truth for supported frameworks.
 * Prompts, --framework validation and error messages all derive from this.
 * (Remix is intentionally absent until a template actually exists, so the
 * prompt can never dead-end on an unavailable choice.)
 */
export const FRAMEWORKS: FrameworkOption[] = [
  { id: "nextjs", label: "Next.js", hint: "App Router + Tailwind" },
  { id: "react", label: "React", hint: "Vite + React Router + Tailwind" },
  { id: "preact", label: "Preact", hint: "Vite + Preact + Tailwind" },
  { id: "solid", label: "Solid", hint: "Vite + Solid Router + Tailwind" },
  { id: "svelte", label: "Svelte", hint: "Vite + Svelte 5 SPA" },
  { id: "vue", label: "Vue", hint: "Vite + Vue 3 SPA" },
  { id: "html", label: "HTML", hint: "Plain HTML + Tailwind v4 CLI (no Vite)" },
  { id: "astro", label: "Astro", hint: "Astro 7 + vanilla JS admin + Tailwind" },
  { id: "angular", label: "Angular", hint: "Angular 22 + Tailwind" },
];

export const FRAMEWORK_IDS: FrameworkId[] = FRAMEWORKS.map((f) => f.id);

export function frameworkList(): string {
  return FRAMEWORK_IDS.join(", ");
}

/** Map legacy / alias ids onto the template folder name. Case-insensitive. */
export function normalizeFrameworkId(id: string): FrameworkId | null {
  const normalized = id.trim().toLowerCase();
  if (normalized === "vite") return "react";
  if (normalized === "next") return "nextjs";
  return (FRAMEWORK_IDS as string[]).includes(normalized)
    ? (normalized as FrameworkId)
    : null;
}

/**
 * Fallback .gitignore written into scaffolded projects when the published
 * tarball contains neither `.gitignore` (npm strips it from tarballs) nor
 * `_gitignore` (the rename-on-scaffold convention).
 */
export const FALLBACK_GITIGNORE = `# dependencies
node_modules
.pnp
.pnp.*

# build output
dist
build
out
.next
.astro
.angular
coverage
*.tsbuildinfo

# env files (keep the example)
.env
.env.*
!.env.example

# misc
.DS_Store
*.pem
*.local

# debug
npm-debug.log*
yarn-debug.log*
yarn-error.log*
.pnpm-debug.log*

# zenpanel install backups
.zenpanel-backup/
`;
