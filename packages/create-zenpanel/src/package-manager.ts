import fs from "fs-extra";
import path from "node:path";

export type PackageManager = "npm" | "pnpm" | "yarn" | "bun";

export const LOCKFILES: Record<PackageManager, string[]> = {
  npm: ["package-lock.json"],
  pnpm: ["pnpm-lock.yaml"],
  yarn: ["yarn.lock"],
  bun: ["bun.lock", "bun.lockb"],
};

/** Package manager implied by the invoking agent (npm_config_user_agent). */
export function getPackageManagerFromUserAgent(): PackageManager {
  const ua = process.env.npm_config_user_agent ?? "";
  if (ua.startsWith("pnpm")) return "pnpm";
  if (ua.startsWith("yarn")) return "yarn";
  if (ua.startsWith("bun")) return "bun";
  return "npm";
}

export async function hasLockfile(
  dir: string,
  pm: PackageManager,
): Promise<boolean> {
  for (const lock of LOCKFILES[pm]) {
    if (await fs.pathExists(path.join(dir, lock))) return true;
  }
  return false;
}

/**
 * Detect the package manager for an existing project directory.
 * Order: `packageManager` field in package.json, then lockfile on disk,
 * then the invoking user agent as a last resort.
 */
export async function detectPackageManager(
  dir: string,
  pkg?: Record<string, unknown> | null,
): Promise<PackageManager> {
  const declared = pkg?.packageManager;
  if (typeof declared === "string") {
    const name = declared.split("@")[0]?.trim().toLowerCase();
    if (
      name === "npm" ||
      name === "pnpm" ||
      name === "yarn" ||
      name === "bun"
    ) {
      return name;
    }
  }
  for (const pm of ["pnpm", "yarn", "bun", "npm"] as PackageManager[]) {
    if (await hasLockfile(dir, pm)) return pm;
  }
  return getPackageManagerFromUserAgent();
}

export function getRunCommand(pm: PackageManager, script: string): string {
  switch (pm) {
    case "pnpm":
      return `pnpm ${script}`;
    case "yarn":
      return `yarn ${script}`;
    case "bun":
      return `bun run ${script}`;
    default:
      return `npm run ${script}`;
  }
}

export function getInstallCommand(pm: PackageManager): string {
  return `${pm} install`;
}
