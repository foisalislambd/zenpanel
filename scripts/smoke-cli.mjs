#!/usr/bin/env node
/**
 * CLI smoke tests (no network, no dependency installs):
 *  1. Scaffold the react template with --skip-install; assert .gitignore,
 *     package name and package-lock name were rewritten.
 *  2. Install mode into a minimal Vite+React fixture with --force
 *     --skip-install; assert deps were merged into the right sections,
 *     vite.config gained the Tailwind plugin + "@" alias, and a backup
 *     of overwritten files exists.
 *  3. Invalid project names and unsupported frameworks are rejected.
 *
 * Usage: node scripts/smoke-cli.mjs   (expects the CLI to be built)
 */
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const cli = join(root, "packages", "create-zenpanel", "dist", "index.js");

let failures = 0;
function check(label, condition) {
  if (condition) {
    console.log(`ok - ${label}`);
  } else {
    failures += 1;
    console.error(`FAIL - ${label}`);
  }
}

function runCli(args, cwd) {
  return spawnSync(process.execPath, [cli, ...args], {
    cwd,
    encoding: "utf8",
    env: { ...process.env, CI: "1" },
  });
}

if (!existsSync(cli)) {
  console.error(`CLI not built: ${cli} (run npm run build first)`);
  process.exit(1);
}

const work = mkdtempSync(join(tmpdir(), "zenpanel-smoke-"));

/* 1. scaffold */
const scaffold = runCli(
  ["smoke-app", "--framework", "React", "--skip-install"],
  work,
);
check("scaffold exits 0 (case-insensitive --framework)", scaffold.status === 0);
const appDir = join(work, "smoke-app");
check("scaffold created .gitignore", existsSync(join(appDir, ".gitignore")));
const appPkg = JSON.parse(readFileSync(join(appDir, "package.json"), "utf8"));
check("scaffold package name rewritten", appPkg.name === "smoke-app");
const lockPath = join(appDir, "package-lock.json");
if (existsSync(lockPath)) {
  const lock = JSON.parse(readFileSync(lockPath, "utf8"));
  check("scaffold lockfile name rewritten", lock.name === "smoke-app");
  check(
    "scaffold lockfile root package name rewritten",
    lock.packages?.[""]?.name === "smoke-app",
  );
} else {
  check("scaffold lockfile present for npm", false);
}
check(
  "scaffold has no node_modules",
  !existsSync(join(appDir, "node_modules")),
);

/* 2. install mode */
const fixture = join(work, "fixture");
mkdirSync(join(fixture, "src"), { recursive: true });
writeFileSync(
  join(fixture, "package.json"),
  `${JSON.stringify(
    {
      name: "fixture",
      private: true,
      version: "0.0.0",
      type: "module",
      packageManager: "pnpm@9.0.0",
      scripts: { dev: "vite", build: "vite build" },
      dependencies: { react: "^19.0.0", "react-dom": "^19.0.0" },
      devDependencies: { vite: "^8.0.0", "@vitejs/plugin-react": "^6.0.0" },
    },
    null,
    2,
  )}\n`,
);
writeFileSync(
  join(fixture, "vite.config.ts"),
  [
    'import react from "@vitejs/plugin-react";',
    'import { defineConfig } from "vite";',
    "",
    "export default defineConfig({",
    "  plugins: [react()],",
    "});",
    "",
  ].join("\n"),
);
writeFileSync(
  join(fixture, "tsconfig.json"),
  `${JSON.stringify({ compilerOptions: { strict: true } }, null, 2)}\n`,
);
writeFileSync(join(fixture, "src", "index.css"), "body { margin: 0; }\n");
writeFileSync(
  join(fixture, "src", "App.tsx"),
  "export default function App() {\n  return (\n    <div>\n      hello\n    </div>\n  );\n}\n",
);

const install = runCli(
  ["--install", fixture, "--framework", "react", "--force", "--skip-install"],
  work,
);
if (install.status !== 0) {
  console.error(install.stdout);
  console.error(install.stderr);
}
check("install mode exits 0 (--install <dir> honored)", install.status === 0);
const fixturePkg = JSON.parse(
  readFileSync(join(fixture, "package.json"), "utf8"),
);
check(
  "install merged runtime dep clsx",
  Boolean(fixturePkg.dependencies?.clsx),
);
check(
  "install merged react-router-dom",
  Boolean(fixturePkg.dependencies?.["react-router-dom"]),
);
check(
  "install put @tailwindcss/vite in devDependencies",
  Boolean(fixturePkg.devDependencies?.["@tailwindcss/vite"]) &&
    !fixturePkg.dependencies?.["@tailwindcss/vite"],
);
check(
  "install kept existing react range (no silent upgrade)",
  fixturePkg.dependencies?.react === "^19.0.0",
);
const viteConfig = readFileSync(join(fixture, "vite.config.ts"), "utf8");
check("vite config gained tailwindcss plugin", viteConfig.includes("tailwindcss()"));
check("vite config gained @ alias", viteConfig.includes('"@"'));
const tsconfig = JSON.parse(readFileSync(join(fixture, "tsconfig.json"), "utf8"));
check(
  "tsconfig gained @/* path alias",
  Boolean(tsconfig.compilerOptions?.paths?.["@/*"]),
);
check(
  "install copied admin pages",
  existsSync(join(fixture, "src", "pages", "admin")),
);
check(
  "install created backup of overwritten files",
  existsSync(join(fixture, ".zenpanel-backup")),
);

/* 3. rejections */
const badName = runCli(["Bad Name!", "--framework", "react", "--skip-install"], work);
check("invalid project name rejected", badName.status !== 0);
const reserved = runCli(["con", "--framework", "react", "--skip-install"], work);
check("windows reserved name rejected", reserved.status !== 0);
const badFramework = runCli(
  ["ok-app", "--framework", "remix", "--skip-install"],
  work,
);
check("unsupported framework rejected", badFramework.status !== 0);
const conflictingPm = runCli(
  ["ok-app", "--framework", "react", "--use-npm", "--use-pnpm"],
  work,
);
check("conflicting package manager flags rejected", conflictingPm.status !== 0);

if (failures > 0) {
  console.error(`\n${failures} smoke check(s) failed. Work dir: ${work}`);
  process.exit(1);
}
console.log(`\nAll CLI smoke checks passed. Work dir: ${work}`);
