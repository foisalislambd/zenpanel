import { Command } from "commander";
import path from "node:path";
import pc from "picocolors";
import { createApp } from "./create-app";
import { pathExists, readPackageJson } from "./helpers";
import { installIntoExisting } from "./install";
import { frameworkList, normalizeFrameworkId } from "./constants";
import type { PackageManager } from "./package-manager";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const pkg = require("../package.json") as { version: string; name: string };

async function main() {
  const program = new Command()
    .name("create-zenpanel")
    .description(
      "Create a ZenPanel admin app, or install the admin panel into an existing project.",
    )
    .version(pkg.version)
    .argument(
      "[project-directory]",
      "Project name / directory (omit to install into the current project when package.json exists)",
    )
    .option(
      "-f, --framework <framework>",
      `Framework template: ${frameworkList()} (vite → react alias, case-insensitive)`,
    )
    .option("--use-npm", "Use npm")
    .option("--use-pnpm", "Use pnpm")
    .option("--use-yarn", "Use yarn")
    .option("--use-bun", "Use bun")
    .option("--skip-install", "Skip installing dependencies")
    .option(
      "--force",
      "Overwrite existing admin files when installing (still lists them and backs them up); " +
        "in create mode, allow a target outside the current directory",
    )
    .option(
      "-y, --yes",
      "Accept defaults and confirm file changes without prompting (for scripts/CI)",
    )
    .option(
      "--install [directory]",
      "Install into an existing project (default: current directory, or the given directory)",
    )
    .action(async (projectDirectory: string | undefined, opts) => {
      const packageManager = resolvePackageManager(opts);
      const rawFramework = opts.framework as string | undefined;
      const framework = rawFramework
        ? normalizeFrameworkId(rawFramework)
        : undefined;

      if (rawFramework && !framework) {
        throw new Error(
          `Unsupported framework "${rawFramework}". Available: ${frameworkList()} (vite is an alias for react).`,
        );
      }

      const cwd = process.cwd();
      const installOpt = opts.install as boolean | string | undefined;

      // --install [dir]: explicit install mode. A positional directory and
      // an --install directory that disagree is a user error, not a guess.
      if (installOpt !== undefined && installOpt !== false) {
        const installDir =
          typeof installOpt === "string" ? installOpt : projectDirectory;
        if (
          typeof installOpt === "string" &&
          projectDirectory &&
          path.resolve(projectDirectory) !== path.resolve(installOpt)
        ) {
          throw new Error(
            `Conflicting directories: positional "${projectDirectory}" and --install "${installOpt}". Pass only one.`,
          );
        }
        await installIntoExisting({
          targetDir: installDir ? path.resolve(cwd, installDir) : cwd,
          framework: framework ?? undefined,
          packageManager,
          skipInstall: Boolean(opts.skipInstall),
          force: Boolean(opts.force),
          yes: Boolean(opts.yes),
        });
        return;
      }

      // No project directory: install into cwd when it is a project,
      // otherwise create (prompts / --yes defaults).
      if (!projectDirectory) {
        if (await pathExists(path.join(cwd, "package.json"))) {
          // Throws a clear error if package.json is unparseable.
          await readPackageJson(cwd);
          await installIntoExisting({
            targetDir: cwd,
            framework: framework ?? undefined,
            packageManager,
            skipInstall: Boolean(opts.skipInstall),
            force: Boolean(opts.force),
            yes: Boolean(opts.yes),
          });
          return;
        }
        await createApp({
          framework: framework ?? undefined,
          packageManager,
          skipInstall: Boolean(opts.skipInstall),
          force: Boolean(opts.force),
          yes: Boolean(opts.yes),
        });
        return;
      }

      // "." (or the cwd itself) with a package.json means install mode.
      if (path.resolve(cwd, projectDirectory) === cwd) {
        if (await pathExists(path.join(cwd, "package.json"))) {
          await readPackageJson(cwd);
          await installIntoExisting({
            targetDir: cwd,
            framework: framework ?? undefined,
            packageManager,
            skipInstall: Boolean(opts.skipInstall),
            force: Boolean(opts.force),
            yes: Boolean(opts.yes),
          });
          return;
        }
        throw new Error(
          "Cannot create a project in the current directory because it is not empty / has no package.json to install into. " +
            "Pass a new project name, e.g. `create-zenpanel my-admin`.",
        );
      }

      // Named create: deliberately do not read cwd's package.json, so a
      // broken one cannot break scaffolding a fresh project.
      await createApp({
        projectName: projectDirectory,
        framework: framework ?? undefined,
        packageManager,
        skipInstall: Boolean(opts.skipInstall),
        force: Boolean(opts.force),
        yes: Boolean(opts.yes),
      });
    });

  await program.parseAsync(process.argv);
}

function resolvePackageManager(opts: {
  useNpm?: boolean;
  usePnpm?: boolean;
  useYarn?: boolean;
  useBun?: boolean;
}): PackageManager | undefined {
  const chosen: PackageManager[] = [];
  if (opts.useNpm) chosen.push("npm");
  if (opts.usePnpm) chosen.push("pnpm");
  if (opts.useYarn) chosen.push("yarn");
  if (opts.useBun) chosen.push("bun");
  if (chosen.length > 1) {
    throw new Error(
      `Conflicting package manager flags: ${chosen.map((pm) => `--use-${pm}`).join(", ")}. Pass only one.`,
    );
  }
  return chosen[0];
}

main().catch((error) => {
  console.error(
    pc.red(error instanceof Error ? error.message : String(error)),
  );
  process.exit(1);
});
