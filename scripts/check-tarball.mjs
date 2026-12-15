#!/usr/bin/env node
/**
 * Assert the published create-zenpanel tarball is clean and complete:
 *  - must contain dist/index.js and every template's package.json
 *  - must not contain node_modules, template build output
 *    (dist/.next/.astro/.angular/coverage), .env files or .git
 *
 * Usage: node scripts/check-tarball.mjs
 */
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pkgDir = join(root, "packages", "create-zenpanel");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

const result = spawnSync(npm, ["pack", "--dry-run", "--json"], {
  cwd: pkgDir,
  encoding: "utf8",
  shell: false,
});
if (result.status !== 0) {
  console.error(result.stdout);
  console.error(result.stderr);
  console.error("npm pack --dry-run failed");
  process.exit(1);
}

const pack = JSON.parse(result.stdout)[0];
const files = pack.files.map((f) => f.path);
console.log(`Tarball: ${pack.filename} (${files.length} files)`);

let failures = 0;
function check(label, condition) {
  if (condition) console.log(`ok - ${label}`);
  else {
    failures += 1;
    console.error(`FAIL - ${label}`);
  }
}

check("contains dist/index.js", files.includes("dist/index.js"));
for (const framework of [
  "nextjs",
  "react",
  "preact",
  "solid",
  "svelte",
  "vue",
  "html",
  "astro",
  "angular",
]) {
  check(
    `contains templates/${framework}/package.json`,
    files.includes(`templates/${framework}/package.json`),
  );
}

const forbidden = files.filter((f) => {
  const parts = f.split("/");
  if (parts.includes("node_modules") || parts.includes(".git")) return true;
  if (parts.includes(".next") || parts.includes(".astro")) return true;
  if (parts.includes(".angular") || parts.includes("coverage")) return true;
  const base = parts[parts.length - 1];
  if (base === ".env" || (base.startsWith(".env.") && base !== ".env.example")) {
    return true;
  }
  if (base.endsWith(".tsbuildinfo") || base === ".DS_Store") return true;
  // Template build output (the CLI's own dist/ is required, see above).
  if (f.startsWith("templates/") && parts.includes("dist")) return true;
  return false;
});
check(
  `no forbidden files in tarball${forbidden.length ? `: ${forbidden.slice(0, 10).join(", ")}` : ""}`,
  forbidden.length === 0,
);

if (failures > 0) {
  console.error(`\n${failures} tarball check(s) failed.`);
  process.exit(1);
}
console.log("\nTarball checks passed.");
