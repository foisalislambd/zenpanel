import * as p from "@clack/prompts";
import fs from "fs-extra";
import path from "node:path";
import pc from "picocolors";
import { writeZenpanelAgentFiles } from "./agent-files";
import {
  FALLBACK_GITIGNORE,
  FRAMEWORKS,
  frameworkList,
  getTemplatesDir,
  normalizeFrameworkId,
  type FrameworkId,
} from "./constants";
import {
  installDependencies,
  isDirectoryEmpty,
  isInteractive,
  pathExists,
  projectNameError,
  shellQuote,
  tryReadPackageJson,
  updatePackageName,
} from "./helpers";
import {
  detectPackageManager,
  getInstallCommand,
  getRunCommand,
  type PackageManager,
} from "./package-manager";

export type CreateAppOptions = {
  projectName?: string;
  framework?: FrameworkId | "vite";
  packageManager?: PackageManager;
  skipInstall?: boolean;
  force?: boolean;
  yes?: boolean;
};

/** Files/dirs that must never be copied out of a template into a scaffold. */
export function isDeniedScaffoldPath(src: string): boolean {
  const base = path.basename(src);
  if (
    base === "node_modules" ||
    base === ".git" ||
    base === "dist" ||
    base === ".next" ||
    base === ".astro" ||
    base === ".angular" ||
    base === "coverage" ||
    base === ".DS_Store" ||
    base === ".zenpanel-backup"
  ) {
    return true;
  }
  if (base === ".env" || (base.startsWith(".env.") && base !== ".env.example")) {
    return true;
  }
  if (base.endsWith(".tsbuildinfo")) return true;
  return false;
}

export async function createApp(options: CreateAppOptions = {}): Promise<void> {
  const cwd = process.cwd();
  const interactive = isInteractive();

  p.intro(pc.bgCyan(pc.black(" create-zenpanel ")));

  let projectName = options.projectName;

  if (!projectName) {
    if (!interactive) {
      if (!options.yes) {
        throw new Error(
          "No project name given and stdin is not a TTY, so prompts are unavailable. " +
            "Pass a name and framework, e.g. `create-zenpanel my-admin --framework react`, " +
            "or pass --yes to use the defaults (my-admin, nextjs).",
        );
      }
      projectName = "my-admin";
    } else {
      const result = await p.text({
        message: "What is your project named?",
        placeholder: "my-admin",
        defaultValue: "my-admin",
        validate(value) {
          const name = (value ?? "").trim() || "my-admin";
          return projectNameError(path.basename(name)) ?? undefined;
        },
      });

      if (p.isCancel(result)) {
        p.cancel("Cancelled.");
        process.exit(130);
      }

      projectName = (result as string).trim() || "my-admin";
    }
  }

  // Validate the name that becomes the package name, for argument paths too
  // (not just the interactive prompt).
  const packageName = path.basename(path.resolve(cwd, projectName));
  const nameError = projectNameError(packageName);
  if (nameError) {
    throw new Error(
      `${nameError} (from "${projectName}"). No files were created.`,
    );
  }

  const targetDir = path.resolve(cwd, projectName);
  const relativeToCwd = path.relative(cwd, targetDir);
  const outsideCwd =
    relativeToCwd.startsWith("..") || path.isAbsolute(relativeToCwd);
  if (outsideCwd && !options.force) {
    if (!interactive) {
      throw new Error(
        `Target ${targetDir} is outside the current directory. Re-run with --force if that is really where you want the project.`,
      );
    }
    const confirmed = await p.confirm({
      message: `Create the project outside the current directory, at ${targetDir}?`,
      initialValue: false,
    });
    if (p.isCancel(confirmed) || !confirmed) {
      p.cancel("Cancelled.");
      process.exit(130);
    }
  }

  if (await pathExists(targetDir)) {
    const stat = await fs.stat(targetDir);
    if (!stat.isDirectory()) {
      throw new Error(
        `${targetDir} already exists and is not a directory. Choose another name.`,
      );
    }
    if (!(await isDirectoryEmpty(targetDir))) {
      throw new Error(
        `Target directory ${pc.cyan(packageName)} is not empty, so create mode will not touch it` +
          (options.force
            ? " (even with --force, to avoid deleting your files)."
            : ".") +
          " Choose another name, remove the folder, or use install mode " +
          `(\`create-zenpanel --install ${shellQuote(projectName)}\`) to add ZenPanel to the existing project.`,
      );
    }
  }

  let framework: FrameworkId | undefined = options.framework
    ? (normalizeFrameworkId(options.framework) ?? undefined)
    : undefined;

  if (!framework) {
    if (!interactive) {
      if (!options.yes) {
        throw new Error(
          `No framework given and stdin is not a TTY. Pass --framework <${frameworkList()}> or --yes for the nextjs default.`,
        );
      }
      framework = "nextjs";
    } else {
      const result = await p.select({
        message: "Which framework would you like to use?",
        options: FRAMEWORKS.map((f) => ({
          value: f.id,
          label: f.label,
          hint: f.hint,
        })),
      });

      if (p.isCancel(result)) {
        p.cancel("Cancelled.");
        process.exit(130);
      }

      framework = result as FrameworkId;
    }
  }

  const templateDir = path.join(getTemplatesDir(), framework);
  if (!(await pathExists(templateDir))) {
    throw new Error(
      `Template not found: ${framework}. This create-zenpanel install looks incomplete; try reinstalling it.`,
    );
  }

  // Package manager: explicit flag, else cwd lockfile/packageManager field,
  // else the invoking agent. A broken cwd package.json must not break a
  // named create, so this sniff is best-effort only.
  const packageManager =
    options.packageManager ??
    (await detectPackageManager(cwd, await tryReadPackageJson(cwd)));

  const spinner = p.spinner();
  spinner.start(`Creating ${pc.cyan(packageName)} (${framework})…`);

  // Scaffold into a temp sibling, then rename into place, so a failure
  // never leaves a half-copied project at the target path.
  const parentDir = path.dirname(targetDir);
  await fs.ensureDir(parentDir);
  const tempDir = path.join(
    parentDir,
    `.zenpanel-tmp-${packageName}-${process.pid}-${Date.now()}`,
  );

  try {
    await fs.copy(templateDir, tempDir, {
      filter: (src) => !isDeniedScaffoldPath(src),
    });

    // .gitignore: npm strips it from published tarballs, so templates may
    // ship `_gitignore` instead; synthesize a sane default if neither
    // survived packaging.
    const gitignoreDest = path.join(tempDir, ".gitignore");
    const underscoreGitignore = path.join(tempDir, "_gitignore");
    if (await pathExists(underscoreGitignore)) {
      if (!(await pathExists(gitignoreDest))) {
        await fs.move(underscoreGitignore, gitignoreDest);
      } else {
        await fs.remove(underscoreGitignore);
      }
    } else if (!(await pathExists(gitignoreDest))) {
      await fs.writeFile(gitignoreDest, FALLBACK_GITIGNORE, "utf8");
    }

    await updatePackageName(tempDir, packageName);

    // Only keep a lockfile that matches the chosen package manager.
    const templateLock = path.join(tempDir, "package-lock.json");
    let removedLockfile = false;
    if (packageManager !== "npm" && (await pathExists(templateLock))) {
      await fs.remove(templateLock);
      removedLockfile = true;
    }

    await writeZenpanelAgentFiles(tempDir, framework);

    if (await pathExists(targetDir)) {
      // Verified empty above (only .git/.DS_Store may be present).
      const gitDir = path.join(targetDir, ".git");
      const hadGit = await pathExists(gitDir);
      if (hadGit) {
        await fs.move(gitDir, path.join(tempDir, ".git"));
      }
      await fs.remove(targetDir);
    }
    await fs.move(tempDir, targetDir);
    spinner.stop(`Project ${pc.cyan(packageName)} created.`);
    if (removedLockfile) {
      p.log.info(
        `Removed the template's package-lock.json because you are using ${packageManager}; ` +
          `${getInstallCommand(packageManager)} will generate the right lockfile.`,
      );
    }
  } catch (error) {
    spinner.stop("Failed to create project.");
    await fs.remove(tempDir).catch(() => undefined);
    throw error;
  }

  if (!options.skipInstall) {
    const installSpinner = p.spinner();
    installSpinner.start(`Installing dependencies with ${packageManager}…`);
    try {
      await installDependencies(targetDir, packageManager);
      installSpinner.stop("Dependencies installed.");
    } catch (error) {
      installSpinner.stop("Dependency install failed.");
      // Files are in place, but this is not a success: exit non-zero and
      // do not print "Done!".
      throw new Error(
        `${error instanceof Error ? error.message : String(error)}\n` +
          `The project files were created at ${targetDir}, but dependencies are not installed. ` +
          `Fix the error above, then run: cd ${shellQuote(relativeToCwd || ".")} && ${getInstallCommand(packageManager)}`,
      );
    }
  }

  const relative = relativeToCwd || ".";
  const cd =
    relative === "." ? "" : `  cd ${shellQuote(relative)}\n`;
  const installStep = options.skipInstall
    ? `  ${getInstallCommand(packageManager)}\n`
    : "";

  const loginUrl =
    framework === "astro"
      ? "http://localhost:4321/admin/login"
      : framework === "angular"
        ? "http://localhost:4200/admin/login"
        : framework === "nextjs"
          ? "http://localhost:3000/admin/login"
          : "http://localhost:5173/admin/login";

  p.note(
    `${cd}${installStep}  ${getRunCommand(packageManager, "dev")}\n\n  Admin login: ${pc.cyan(loginUrl)}\n  Preview credentials: ${pc.cyan("admin / admin")}`,
    "Next steps",
  );

  p.outro(pc.green("Done! Happy building with ZenPanel."));
}
