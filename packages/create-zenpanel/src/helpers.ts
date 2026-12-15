import fs from "fs-extra";
import path from "node:path";
import spawn from "cross-spawn";
import type { FrameworkId } from "./constants";
import type { PackageManager } from "./package-manager";

const WINDOWS_RESERVED = new Set([
  "con",
  "prn",
  "aux",
  "nul",
  "com1",
  "com2",
  "com3",
  "com4",
  "com5",
  "com6",
  "com7",
  "com8",
  "com9",
  "lpt1",
  "lpt2",
  "lpt3",
  "lpt4",
  "lpt5",
  "lpt6",
  "lpt7",
  "lpt8",
  "lpt9",
]);

/**
 * Validate a project/package name (the basename that becomes the npm
 * package name). Returns an error message, or null when valid.
 */
export function projectNameError(name: string): string | null {
  if (!name || name !== name.trim()) {
    return "Project name must not be empty or have leading/trailing spaces.";
  }
  if (name.length > 214) return "Project name is too long (max 214 characters).";
  if (name !== name.toLowerCase()) {
    return `Project name "${name}" must be lowercase (npm package names are lowercase). Try "${name.toLowerCase()}".`;
  }
  if (/^[._]/.test(name)) {
    return `Project name "${name}" must not start with "." or "_".`;
  }
  if (!/^[a-z0-9][a-z0-9-._~]*$/.test(name)) {
    return `Invalid project name "${name}". Use lowercase letters, numbers, "-", "." or "_" (e.g. "my-admin").`;
  }
  const stem = name.split(".")[0] ?? name;
  if (WINDOWS_RESERVED.has(stem)) {
    return `"${name}" is a reserved name on Windows and cannot be used as a folder name.`;
  }
  if (name === "node_modules" || name === "favicon.ico") {
    return `"${name}" cannot be used as a project name.`;
  }
  return null;
}

export function isValidProjectName(name: string): boolean {
  return projectNameError(name) === null;
}

export async function pathExists(target: string): Promise<boolean> {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

export async function isDirectoryEmpty(dir: string): Promise<boolean> {
  if (!(await pathExists(dir))) return true;
  const entries = await fs.readdir(dir);
  return entries.filter((e) => e !== ".git" && e !== ".DS_Store").length === 0;
}

/**
 * Read package.json in `dir`. Returns null only when the file is absent;
 * a present-but-unparseable file throws a clear error so callers do not
 * silently treat a broken project as "no project".
 */
export async function readPackageJson(
  dir: string,
): Promise<Record<string, unknown> | null> {
  const pkgPath = path.join(dir, "package.json");
  if (!(await pathExists(pkgPath))) return null;
  try {
    return await fs.readJson(pkgPath);
  } catch (error) {
    throw new Error(
      `Could not parse ${pkgPath}: ${error instanceof Error ? error.message : String(error)}. Fix the JSON and try again.`,
    );
  }
}

/** Like readPackageJson, but never throws (for best-effort cwd sniffing). */
export async function tryReadPackageJson(
  dir: string,
): Promise<Record<string, unknown> | null> {
  try {
    return await readPackageJson(dir);
  } catch {
    return null;
  }
}

export function packageDeps(
  pkg: Record<string, unknown>,
): Record<string, string> {
  return {
    ...((pkg.dependencies as Record<string, string> | undefined) ?? {}),
    ...((pkg.devDependencies as Record<string, string> | undefined) ?? {}),
  };
}

export type DetectedFramework = FrameworkId | "unknown";
export type UnsupportedFramework = "sveltekit" | "nuxt" | "remix";

/**
 * Meta-frameworks whose routing/file conventions the plain Vite templates
 * do not match. Installing into them would produce a broken app, so the
 * CLI refuses with a clear message instead of misdetecting them as the
 * underlying framework (SvelteKit→svelte, Nuxt→vue, Remix→react).
 */
export function detectUnsupportedFramework(
  pkg: Record<string, unknown>,
): UnsupportedFramework | null {
  const deps = packageDeps(pkg);
  if (deps["@sveltejs/kit"]) return "sveltekit";
  if (deps.nuxt || deps["nuxt3"]) return "nuxt";
  if (Object.keys(deps).some((d) => d.startsWith("@remix-run/"))) {
    return "remix";
  }
  return null;
}

export function detectFrameworkFromPackage(
  pkg: Record<string, unknown>,
): DetectedFramework {
  const deps = packageDeps(pkg);

  if (deps.next) return "nextjs";
  if (deps.astro) return "astro";
  if (deps["@angular/core"] || deps["@angular/cli"]) return "angular";
  if (deps.preact || deps["@preact/preset-vite"]) return "preact";
  if (deps["solid-js"] || deps["vite-plugin-solid"]) return "solid";
  if (deps.svelte || deps["@sveltejs/vite-plugin-svelte"]) return "svelte";
  if (deps.vue || deps["@vitejs/plugin-vue"]) return "vue";
  if (deps["@vitejs/plugin-react"] || (deps.vite && deps.react)) return "react";
  return "unknown";
}

export function installDependencies(
  cwd: string,
  packageManager: PackageManager,
  packages?: string[],
  options: { dev?: boolean } = {},
): Promise<void> {
  return new Promise((resolve, reject) => {
    const args =
      packages && packages.length > 0
        ? getAddArgs(packageManager, packages, options.dev ?? false)
        : ["install"];

    const child = spawn(packageManager, args, {
      cwd,
      stdio: "inherit",
      env: { ...process.env, ADBLOCK: "1", DISABLE_OPENCOLLECTIVE: "1" },
      shell: process.platform === "win32",
    });

    child.on("error", (error) => {
      reject(
        new Error(
          `Could not run ${packageManager}: ${error.message}. Is ${packageManager} installed and on your PATH?`,
        ),
      );
    });

    child.on("close", (code) => {
      if (code !== 0) {
        reject(
          new Error(
            `${packageManager} ${args.join(" ")} failed with exit code ${code}`,
          ),
        );
        return;
      }
      resolve();
    });
  });
}

function getAddArgs(
  pm: PackageManager,
  packages: string[],
  dev: boolean,
): string[] {
  switch (pm) {
    case "yarn":
      return dev ? ["add", "-D", ...packages] : ["add", ...packages];
    case "pnpm":
      return dev ? ["add", "-D", ...packages] : ["add", ...packages];
    case "bun":
      return dev ? ["add", "-d", ...packages] : ["add", ...packages];
    default:
      return dev
        ? ["install", "-D", ...packages]
        : ["install", ...packages];
  }
}

/**
 * Rename the scaffolded package and keep package-lock.json consistent
 * (root name + packages[""].name) so `npm ci` does not complain.
 */
export async function updatePackageName(
  projectDir: string,
  name: string,
): Promise<void> {
  const pkgPath = path.join(projectDir, "package.json");
  const pkg = await fs.readJson(pkgPath);
  pkg.name = name;
  await fs.writeJson(pkgPath, pkg, { spaces: 2 });

  const lockPath = path.join(projectDir, "package-lock.json");
  if (await pathExists(lockPath)) {
    try {
      const lock = await fs.readJson(lockPath);
      lock.name = name;
      if (lock.packages && typeof lock.packages === "object") {
        const rootEntry = (lock.packages as Record<string, unknown>)[""];
        if (rootEntry && typeof rootEntry === "object") {
          (rootEntry as Record<string, unknown>).name = name;
        }
      }
      await fs.writeJson(lockPath, lock, { spaces: 2 });
    } catch {
      // A malformed template lockfile should not fail scaffolding;
      // the package manager will regenerate it on install.
    }
  }
}

/** Quote a path for safe pasting into a shell `cd` command. */
export function shellQuote(value: string): string {
  if (/^[A-Za-z0-9_@%+=:,./-]+$/.test(value)) return value;
  if (process.platform === "win32") {
    return `"${value.replace(/"/g, '\\"')}"`;
  }
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

export function isInteractive(): boolean {
  return Boolean(process.stdin.isTTY && process.stdout.isTTY);
}
