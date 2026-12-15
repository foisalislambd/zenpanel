import * as p from "@clack/prompts";
import fs from "fs-extra";
import path from "node:path";
import pc from "picocolors";
import { planZenpanelAgentFiles } from "./agent-files";
import {
  FRAMEWORKS,
  frameworkList,
  getTemplatesDir,
  type FrameworkId,
} from "./constants";
import { isDeniedScaffoldPath } from "./create-app";
import {
  detectFrameworkFromPackage,
  detectUnsupportedFramework,
  installDependencies,
  isInteractive,
  packageDeps,
  pathExists,
  readPackageJson,
} from "./helpers";
import {
  detectPackageManager,
  getInstallCommand,
  getRunCommand,
  type PackageManager,
} from "./package-manager";

export type InstallOptions = {
  packageManager?: PackageManager;
  skipInstall?: boolean;
  force?: boolean;
  yes?: boolean;
  framework?: FrameworkId;
  /** Directory to install into (defaults to cwd). */
  targetDir?: string;
};

const NEXT_RELATIVE_PATHS = [
  "app/admin",
  "components/admin",
  "components/theme",
  "config/admin.config.ts",
  "context",
  "hooks",
  "lib/admin-api",
  "lib/admin-data",
  "lib/admin-nav.ts",
  "lib/admin-ui.ts",
  "lib/cn.ts",
  "lib/delay.ts",
  "lib/format.ts",
  "lib/pagination.ts",
  "lib/sort.ts",
] as const;

const REACT_FAMILY_COMMON = [
  "src/layouts",
  "src/pages/admin",
  "src/routes",
  "src/components/admin",
  "src/components/theme",
  "src/config/admin.config.ts",
  "src/context",
  "src/hooks",
  "src/lib/admin-api",
  "src/lib/admin-data",
  "src/lib/admin-nav.ts",
  "src/lib/admin-ui.ts",
  "src/lib/cn.ts",
  "src/lib/delay.ts",
  "src/lib/format.ts",
  "src/lib/pagination.ts",
  "src/lib/sort.ts",
  "src/admin.css",
  "src/zenpanel-admin-routes.example.tsx",
] as const;

const SOLID_EXTRA = [
  "src/lib/admin-forms.ts",
  "src/lib/admin-resources.ts",
  "src/lib/admin-toast.ts",
  "src/lib/command-palette.ts",
  "src/lib/dialog.ts",
  "src/lib/preferences.ts",
] as const;

const ASTRO_COPY_PATHS = [
  "src/layouts/AdminLayout.astro",
  "src/pages/admin",
  "src/pages/404.astro",
  "src/scripts",
  "src/styles/admin.css",
  "src/styles/shell.css",
  "src/zenpanel-admin.example.ts",
  "public/favicon.svg",
] as const;

const HTML_COPY_PATHS = ["src", "public"] as const;

const SVELTE_COPY_PATHS = [
  "src/lib",
  "src/components",
  "src/pages",
  "src/layouts",
  "src/context",
  "src/hooks",
  "src/config",
  "src/routes",
  "src/App.svelte",
  "src/admin.css",
  "src/main.ts",
  "src/vite-env.d.ts",
  "src/zenpanel-admin-routes.example.ts",
  "index.html",
  "public/favicon.svg",
] as const;

const VUE_COPY_PATHS = [
  "src/lib",
  "src/components",
  "src/pages",
  "src/layouts",
  "src/composables",
  "src/config",
  "src/router",
  "src/App.vue",
  "src/admin.css",
  "src/main.ts",
  "src/vite-env.d.ts",
  "src/zenpanel-admin-routes.example.ts",
  "index.html",
  "public/favicon.svg",
] as const;

const ANGULAR_COPY_PATHS = [
  "src/app",
  "src/admin.css",
  "src/index.html",
  "src/main.ts",
  ".postcssrc.json",
  "public/favicon.svg",
] as const;

/** Class-based dark mode for next-themes (`attribute="class"`). */
const DARK_VARIANT_SNIPPET = `@custom-variant dark (&:where(.dark, .dark *));`;

const THEME_TOKENS_SNIPPET = `
/* ZenPanel theme tokens (added by create-zenpanel) */
@theme inline {
  --color-brand-50: #ecf3ff;
  --color-brand-100: #dde9ff;
  --color-brand-300: #9cb9ff;
  --color-brand-400: #7592ff;
  --color-brand-500: #465fff;
  --color-brand-600: #3641f5;
  --color-brand-800: #252dae;
  --color-brand-950: #161950;
  --color-gray-50: #f9fafb;
  --color-gray-100: #f2f4f7;
  --color-gray-200: #e4e7ec;
  --color-gray-300: #d0d5dd;
  --color-gray-400: #98a2b3;
  --color-gray-500: #667085;
  --color-gray-600: #475467;
  --color-gray-700: #344054;
  --color-gray-800: #1d2939;
  --color-gray-900: #101828;
  --color-success-50: #ecfdf3;
  --color-success-500: #12b76a;
  --color-success-600: #039855;
  --color-error-50: #fef3f2;
  --color-error-500: #f04438;
}
`;

function mergeZenpanelThemeCss(content: string): {
  content: string;
  changed: boolean;
} {
  let next = content;
  let changed = false;
  if (!next.includes("@custom-variant dark")) {
    next = injectAfterImports(next, DARK_VARIANT_SNIPPET);
    changed = true;
  }
  if (!next.includes("--color-brand-500")) {
    next = `${next.trimEnd()}\n${THEME_TOKENS_SNIPPET}`;
    changed = true;
  }
  return { content: next, changed };
}

function injectAfterImports(css: string, snippet: string): string {
  const importLine = /^[ \t]*@import\b[^\n]*$/gm;
  let lastEnd = -1;
  let match: RegExpExecArray | null;
  while ((match = importLine.exec(css)) !== null) {
    lastEnd = match.index + match[0].length;
  }
  const block = `\n${snippet}\n`;
  if (lastEnd >= 0) {
    return css.slice(0, lastEnd) + block + css.slice(lastEnd);
  }
  return `${snippet}\n\n${css}`;
}

/* ------------------------------------------------------------------ */
/* Planned writes: every mutation is computed before anything touches  */
/* disk, so the consent gate + backup cover copies, patches, CSS,     */
/* agent files and package.json alike.                                 */
/* ------------------------------------------------------------------ */

type PlannedWrite = { content?: string; src?: string };

class InstallPlan {
  writes = new Map<string, PlannedWrite>();
  notes: string[] = [];

  constructor(
    readonly projectDir: string,
    readonly templateDir: string,
  ) {}

  setContent(rel: string, content: string): void {
    this.writes.set(rel, { content });
  }

  setCopy(rel: string, srcRel: string): void {
    this.writes.set(rel, { src: path.join(this.templateDir, srcRel) });
  }

  /** Current planned content for rel, else host content, else null. */
  async currentContent(rel: string): Promise<string | null> {
    const planned = this.writes.get(rel);
    if (planned?.content !== undefined) return planned.content;
    if (planned?.src) return fs.readFile(planned.src, "utf8");
    const dest = path.join(this.projectDir, rel);
    if (await pathExists(dest)) return fs.readFile(dest, "utf8");
    return null;
  }

  async templateContent(rel: string): Promise<string> {
    return fs.readFile(path.join(this.templateDir, rel), "utf8");
  }
}

async function expandCopyJobs(
  plan: InstallPlan,
  jobs: Array<{ srcRel: string; destRel: string }>,
): Promise<void> {
  const missing: string[] = [];
  for (const job of jobs) {
    const src = path.join(plan.templateDir, job.srcRel);
    if (!(await pathExists(src))) {
      missing.push(job.srcRel);
      continue;
    }
    const stat = await fs.stat(src);
    if (stat.isDirectory()) {
      const files = await listFilesRecursive(src);
      for (const file of files) {
        const inner = path.relative(src, file).split(path.sep).join("/");
        const destRel = `${job.destRel}/${inner}`;
        if (isDeniedScaffoldPath(file)) continue;
        plan.writes.set(destRel, { src: file });
      }
    } else {
      plan.writes.set(job.destRel, { src });
    }
  }
  if (missing.length > 0) {
    throw new Error(
      `This create-zenpanel install is missing template files: ${missing.join(", ")}. ` +
        "Nothing was changed. Reinstall create-zenpanel (or report this as a bug) and try again.",
    );
  }
}

async function listFilesRecursive(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (isDeniedScaffoldPath(full)) continue;
    if (entry.isDirectory()) out.push(...(await listFilesRecursive(full)));
    else if (entry.isFile()) out.push(full);
  }
  return out.sort();
}

export async function installIntoExisting(
  options: InstallOptions = {},
): Promise<void> {
  const cwd = path.resolve(options.targetDir ?? process.cwd());
  const interactive = isInteractive();

  p.intro(pc.bgCyan(pc.black(" create-zenpanel ")));
  p.log.info(
    `Installing ZenPanel admin shell into ${pc.cyan(cwd)}.`,
  );

  const pkg = await readPackageJson(cwd);
  if (!pkg) {
    throw new Error(
      `No package.json found in ${cwd}. Run this inside an existing project, ` +
        "pass a directory with --install <dir>, or create a new project with `create-zenpanel my-admin`.",
    );
  }

  const unsupported = detectUnsupportedFramework(pkg);
  if (unsupported) {
    const label =
      unsupported === "sveltekit"
        ? "SvelteKit (@sveltejs/kit)"
        : unsupported === "nuxt"
          ? "Nuxt"
          : "Remix (@remix-run/*)";
    throw new Error(
      `Detected ${label}, which ZenPanel does not support yet. ` +
        "Installing a plain Vite template into it would break routing, so nothing was changed. " +
        `Supported install targets: ${frameworkList()}.`,
    );
  }

  const detected = detectFrameworkFromPackage(pkg);
  let framework: FrameworkId;

  if (options.framework) {
    framework = options.framework;
    if (detected !== "unknown" && detected !== framework) {
      p.log.warn(
        `You asked for --framework ${framework}, but this project looks like ${detected}. ` +
          `Honouring your explicit choice (${framework}); make sure that is really what you want.`,
      );
    } else {
      p.log.step(`Framework: ${pc.cyan(framework)} (from --framework)`);
    }
  } else if (detected !== "unknown") {
    framework = detected;
    p.log.step(`Detected framework: ${pc.cyan(framework)}`);
  } else if (!interactive) {
    throw new Error(
      `Could not detect the framework from package.json and stdin is not a TTY. ` +
        `Pass --framework <${frameworkList()}>. Nothing was changed.`,
    );
  } else {
    const result = await p.select({
      message: "Could not detect framework. Which are you using?",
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

  if (framework === "nextjs") {
    const hasApp =
      (await pathExists(path.join(cwd, "src/app"))) ||
      (await pathExists(path.join(cwd, "app")));
    const hasPages =
      (await pathExists(path.join(cwd, "src/pages"))) ||
      (await pathExists(path.join(cwd, "pages")));
    if (hasPages && !hasApp) {
      throw new Error(
        "This looks like a Next.js pages-router project (pages/ without app/). " +
          "The ZenPanel Next.js template targets the App Router, so installing it here would not work. " +
          "Migrate to the App Router first, or scaffold a fresh app with `create-zenpanel my-admin --framework nextjs`. Nothing was changed.",
      );
    }
  }

  const packageManager =
    options.packageManager ?? (await detectPackageManager(cwd, pkg));
  const templateDir = path.join(getTemplatesDir(), framework);
  if (!(await pathExists(templateDir))) {
    throw new Error(
      `Template not found: ${framework}. This create-zenpanel install looks incomplete; try reinstalling it.`,
    );
  }

  const plan = new InstallPlan(cwd, templateDir);

  /* ---- copy jobs ---- */
  if (framework === "nextjs") {
    const srcRoot = await detectNextSrcRoot(cwd);
    const prefix = srcRoot ? `${srcRoot}/` : "";
    await expandCopyJobs(
      plan,
      NEXT_RELATIVE_PATHS.map((rel) => ({
        srcRel: `src/${rel}`,
        destRel: `${prefix}${rel}`,
      })),
    );
    await planNextStyles(plan, prefix);
    await planNextThemeProvider(plan, prefix);
  } else if (
    framework === "react" ||
    framework === "preact" ||
    framework === "solid"
  ) {
    const paths = [
      ...REACT_FAMILY_COMMON,
      ...(framework === "solid" ? SOLID_EXTRA : []),
    ];
    await expandCopyJobs(
      plan,
      paths.map((rel) => ({ srcRel: rel, destRel: rel })),
    );
    await planHostIndexCss(plan);
    await planViteThemeProvider(plan);
  } else if (framework === "svelte") {
    await expandCopyJobs(
      plan,
      SVELTE_COPY_PATHS.map((rel) => ({ srcRel: rel, destRel: rel })),
    );
    await planHostIndexCss(plan);
  } else if (framework === "vue") {
    await expandCopyJobs(
      plan,
      VUE_COPY_PATHS.map((rel) => ({ srcRel: rel, destRel: rel })),
    );
    await planHostIndexCss(plan);
  } else if (framework === "astro") {
    await expandCopyJobs(
      plan,
      ASTRO_COPY_PATHS.map((rel) => ({ srcRel: rel, destRel: rel })),
    );
    await planAstroStyles(plan);
  } else if (framework === "angular") {
    await expandCopyJobs(
      plan,
      ANGULAR_COPY_PATHS.map((rel) => ({ srcRel: rel, destRel: rel })),
    );
    await planAngularStyles(plan);
  } else {
    await expandCopyJobs(
      plan,
      HTML_COPY_PATHS.map((rel) => ({ srcRel: rel, destRel: rel })),
    );
  }

  /* ---- build config (vite / astro / tsconfig / angular.json) ---- */
  await planBuildConfig(plan, framework);

  /* ---- dependencies + scripts (package.json) ---- */
  const deps = await planDependencies(plan, framework, pkg);
  const nextPkg = deps.pkg;
  if (framework === "html") {
    planHtmlScripts(nextPkg, plan);
  }
  if (JSON.stringify(nextPkg) !== JSON.stringify(pkg)) {
    plan.setContent("package.json", `${JSON.stringify(nextPkg, null, 2)}\n`);
  }

  /* ---- agent files ---- */
  const agentPlan = await planZenpanelAgentFiles(cwd, framework);

  /* ---- classify writes: create vs overwrite, drop no-ops ---- */
  const creates: string[] = [];
  const overwrites: string[] = [];
  for (const [rel, write] of [...plan.writes.entries()]) {
    const dest = path.join(cwd, rel);
    if (!(await pathExists(dest))) {
      creates.push(rel);
      continue;
    }
    const hostContent = await fs.readFile(dest);
    const nextContent =
      write.content !== undefined
        ? Buffer.from(write.content, "utf8")
        : await fs.readFile(write.src as string);
    if (hostContent.equals(nextContent)) {
      plan.writes.delete(rel);
    } else {
      overwrites.push(rel);
    }
  }
  for (const rel of agentPlan.changedPaths) {
    if (await pathExists(path.join(cwd, rel))) overwrites.push(rel);
    else creates.push(rel);
  }
  creates.sort();
  overwrites.sort();

  if (creates.length === 0 && overwrites.length === 0) {
    p.log.success("ZenPanel admin files are already up to date; nothing to change.");
    return;
  }

  /* ---- consent gate: list everything before touching disk ---- */
  p.log.info(
    `Plan for ${pc.cyan(framework)} (${packageManager}): ` +
      `${creates.length} new file(s), ${overwrites.length} file(s) to overwrite/patch.`,
  );
  if (overwrites.length > 0) {
    p.log.warn(
      "These existing files will be overwritten or patched (backed up first):\n" +
        overwrites.map((f) => `  - ${f}`).join("\n"),
    );
  }
  if (creates.length > 0) {
    p.log.info(
      "New files:\n" + creates.map((f) => `  - ${f}`).join("\n"),
    );
  }
  for (const note of plan.notes) p.log.info(note);
  if (deps.added.length > 0) {
    p.log.info(
      "Dependencies to add (template ranges):\n" +
        deps.added.map((d) => `  - ${d}`).join("\n"),
    );
  }
  for (const note of deps.keptNotes) p.log.info(note);

  const consented = Boolean(options.force || options.yes);
  if (!consented) {
    if (!interactive) {
      throw new Error(
        "Refusing to modify files without confirmation in a non-interactive shell. " +
          "Re-run with --yes (or --force) after reviewing the file list above. Nothing was changed.",
      );
    }
    const confirmed = await p.confirm({
      message:
        overwrites.length > 0
          ? `Overwrite/patch ${overwrites.length} existing file(s) and add ${creates.length} new file(s)? Originals are backed up to .zenpanel-backup/.`
          : `Add ${creates.length} new file(s) to this project?`,
      initialValue: false,
    });
    if (p.isCancel(confirmed) || !confirmed) {
      p.cancel("Cancelled - existing files left untouched.");
      process.exit(130);
    }
  } else if (options.force) {
    p.log.warn("--force given: proceeding with the overwrites listed above.");
  }

  /* ---- backup, then apply ---- */
  let backupDir: string | null = null;
  if (overwrites.length > 0) {
    const stamp = new Date()
      .toISOString()
      .replace(/[:.]/g, "-")
      .replace("T", "_")
      .replace("Z", "");
    backupDir = path.join(cwd, ".zenpanel-backup", stamp);
    for (const rel of overwrites) {
      const dest = path.join(backupDir, rel);
      await fs.ensureDir(path.dirname(dest));
      await fs.copy(path.join(cwd, rel), dest, { overwrite: true });
    }
    p.log.info(
      `Backed up ${overwrites.length} file(s) to ${pc.cyan(path.relative(cwd, backupDir))}/`,
    );
  }

  const spinner = p.spinner();
  spinner.start("Copying ZenPanel admin files…");
  try {
    for (const [rel, write] of plan.writes) {
      const dest = path.join(cwd, rel);
      await fs.ensureDir(path.dirname(dest));
      if (write.content !== undefined) {
        await fs.writeFile(dest, write.content, "utf8");
      } else {
        await fs.copy(write.src as string, dest, { overwrite: true });
      }
    }
    await agentPlan.apply();
    spinner.stop("Admin files copied.");
  } catch (error) {
    spinner.stop("Failed to copy admin files.");
    throw new Error(
      `${error instanceof Error ? error.message : String(error)}` +
        (backupDir
          ? `\nOriginal files are backed up in ${path.relative(cwd, backupDir)}/ - restore from there if needed.`
          : ""),
    );
  }

  /* ---- dependency install ---- */
  if (deps.added.length > 0 && !options.skipInstall) {
    const installSpinner = p.spinner();
    installSpinner.start(`Installing dependencies with ${packageManager}…`);
    try {
      await installDependencies(cwd, packageManager);
      installSpinner.stop("Dependencies installed.");
    } catch (error) {
      installSpinner.stop("Dependency install failed.");
      throw new Error(
        `${error instanceof Error ? error.message : String(error)}\n` +
          `Admin files were copied and package.json was updated, but dependencies are not installed. ` +
          `Fix the error above, then run \`${getInstallCommand(packageManager)}\` in ${cwd}.` +
          (backupDir
            ? ` Originals are backed up in ${path.relative(cwd, backupDir)}/.`
            : ""),
      );
    }
  } else if (deps.added.length > 0 && options.skipInstall) {
    p.log.info(
      `Dependencies were added to package.json; run \`${getInstallCommand(packageManager)}\` to install them.`,
    );
  }

  const runDev = getRunCommand(packageManager, "dev");
  const tips =
    framework === "nextjs"
      ? [
          "Tailwind CSS v4 + class-based dark mode were wired into your global CSS.",
          "Admin routes live under /admin (login at /admin/login).",
          "Customize branding in src/config/admin.config.ts.",
          "Preview credentials: admin / admin.",
        ]
      : framework === "react" || framework === "preact" || framework === "solid"
        ? [
            framework === "solid"
              ? "Merge ZenPanelAdminRoutes from src/routes/admin-routes.tsx into your <Router>."
              : "Merge zenPanelAdminRoute from src/routes/admin-routes.tsx (or the .example file) into your <Routes>.",
            "Customize branding in src/config/admin.config.ts.",
            "Preview credentials: admin / admin.",
          ]
        : framework === "svelte" || framework === "vue"
          ? [
              `Run \`${runDev}\` and open /admin/login.`,
              "Customize branding in src/config/admin.config.ts.",
              "Preview credentials: admin / admin.",
            ]
          : framework === "astro"
            ? [
                `Admin pages were copied to src/pages/admin - run \`${runDev}\` and open /admin/login.`,
                "Customize branding in src/scripts/config.js.",
                "Preview credentials: admin / admin.",
              ]
            : framework === "angular"
              ? [
                  `Run \`${runDev}\` (ng serve, port 4200) and open /admin/login.`,
                  "Customize branding in src/app/core/admin.config.ts.",
                  "Preview credentials: admin / admin.",
                ]
              : [
                  `Run \`${getRunCommand(packageManager, "build")}\` then \`${runDev}\` (static HTML + Tailwind CLI, port 5173).`,
                  "Open /admin/login - preview credentials: admin / admin.",
                  "Customize branding in src/js/config.js.",
                ];

  p.note(tips.map((t) => `• ${t}`).join("\n"), "Next steps");
  p.outro(pc.green("ZenPanel admin shell installed."));
}

/* ------------------------------------------------------------------ */
/* Dependencies: derived from the template's package.json at runtime   */
/* ------------------------------------------------------------------ */

/** Lint-only tooling is not forced into existing apps. */
function isLintOnlyDep(name: string): boolean {
  return (
    name === "eslint" ||
    name === "globals" ||
    name === "typescript-eslint" ||
    name === "eslint-config-next" ||
    name.startsWith("@eslint/") ||
    name.startsWith("eslint-")
  );
}

async function planDependencies(
  plan: InstallPlan,
  framework: FrameworkId,
  hostPkg: Record<string, unknown>,
): Promise<{
  pkg: Record<string, unknown>;
  added: string[];
  keptNotes: string[];
}> {
  const templatePkg = (await fs.readJson(
    path.join(plan.templateDir, "package.json"),
  )) as Record<string, unknown>;
  const templateDeps =
    (templatePkg.dependencies as Record<string, string> | undefined) ?? {};
  const templateDevDeps =
    (templatePkg.devDependencies as Record<string, string> | undefined) ?? {};

  const pkg: Record<string, unknown> = JSON.parse(JSON.stringify(hostPkg));
  const deps: Record<string, string> = {
    ...((pkg.dependencies as Record<string, string> | undefined) ?? {}),
  };
  const devDeps: Record<string, string> = {
    ...((pkg.devDependencies as Record<string, string> | undefined) ?? {}),
  };
  const existing = packageDeps(hostPkg);

  const added: string[] = [];
  const keptNotes: string[] = [];

  const consider = (
    name: string,
    range: string,
    section: "dependencies" | "devDependencies",
  ) => {
    if (isLintOnlyDep(name)) return;
    if (existing[name]) {
      if (existing[name] !== range) {
        keptNotes.push(
          `Keeping your existing ${name}@${existing[name]} (template uses ${range}); not upgraded automatically.`,
        );
      }
      return;
    }
    if (section === "dependencies") deps[name] = range;
    else devDeps[name] = range;
    added.push(
      `${name}@${range}${section === "devDependencies" ? " (dev)" : ""}`,
    );
  };

  for (const [name, range] of Object.entries(templateDeps)) {
    consider(name, range, "dependencies");
  }
  for (const [name, range] of Object.entries(templateDevDeps)) {
    // A runtime dep of the template must not be demoted to dev, and vice versa.
    if (templateDeps[name]) continue;
    consider(name, range, "devDependencies");
  }

  if (Object.keys(deps).length > 0) pkg.dependencies = sortRecord(deps);
  if (Object.keys(devDeps).length > 0) {
    pkg.devDependencies = sortRecord(devDeps);
  }
  void framework;
  return { pkg, added: added.sort(), keptNotes };
}

function sortRecord(
  record: Record<string, string>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(record).sort(([a], [b]) => a.localeCompare(b)),
  );
}

function planHtmlScripts(
  pkg: Record<string, unknown>,
  plan: InstallPlan,
): void {
  const scripts: Record<string, string> = {
    ...((pkg.scripts as Record<string, string> | undefined) ?? {}),
  };
  const defaults: Record<string, string> = {
    "css:build":
      "tailwindcss -i ./src/css/input.css -o ./src/css/styles.css --minify",
    "css:watch":
      "tailwindcss -i ./src/css/input.css -o ./src/css/styles.css --watch",
    dev: 'concurrently -k "npm:css:watch" "npm:serve"',
    serve: "serve src -l 5173 --no-clipboard",
    build: "npm run css:build",
    preview: "npm run serve",
    start: "npm run serve",
  };
  for (const [name, command] of Object.entries(defaults)) {
    if (!scripts[name]) {
      scripts[name] = command;
    } else if (scripts[name] !== command) {
      plan.notes.push(
        `Keeping your existing "${name}" script (${scripts[name]}); ZenPanel HTML expects: ${command}`,
      );
    }
  }
  pkg.scripts = scripts;
}

/* ------------------------------------------------------------------ */
/* CSS / layout planning                                               */
/* ------------------------------------------------------------------ */

async function detectNextSrcRoot(
  projectDir: string,
): Promise<"src" | ""> {
  if (await pathExists(path.join(projectDir, "src", "app"))) return "src";
  if (await pathExists(path.join(projectDir, "app"))) return "";
  if (await pathExists(path.join(projectDir, "src"))) return "src";
  return "src";
}

async function planNextStyles(
  plan: InstallPlan,
  prefix: string,
): Promise<void> {
  const candidates = [
    `${prefix}app/globals.css`,
    "src/app/globals.css",
    "app/globals.css",
    "src/index.css",
  ];
  for (const rel of [...new Set(candidates)]) {
    const content = await plan.currentContent(rel);
    if (content === null) continue;
    const merged = mergeZenpanelThemeCss(content);
    if (merged.changed) plan.setContent(rel, merged.content);
    return;
  }
  // No global CSS at all: seed it from the template so Tailwind runs.
  plan.setCopy(`${prefix}app/globals.css`, "src/app/globals.css");
  plan.notes.push(
    `Created ${prefix}app/globals.css from the template (no global CSS found). Import it from your root layout if it is not already.`,
  );
}

const THEME_PROVIDER_IMPORT =
  'import { ThemeProvider } from "@/components/theme/theme-provider";\n';

function hasZenpanelThemeProvider(content: string): boolean {
  return (
    content.includes("@/components/theme/theme-provider") ||
    content.includes("components/theme/theme-provider")
  );
}

function insertThemeProviderImport(content: string): string {
  if (hasZenpanelThemeProvider(content)) return content;
  const lastImport = [...content.matchAll(/^import\s.+;?\s*$/gm)].at(-1);
  if (lastImport) {
    const end = lastImport.index! + lastImport[0].length;
    return (
      content.slice(0, end) + "\n" + THEME_PROVIDER_IMPORT + content.slice(end)
    );
  }
  return THEME_PROVIDER_IMPORT + content;
}

function isThemeProviderWrapped(content: string): boolean {
  return /<ThemeProvider[\s>][\s\S]*\{children\}[\s\S]*<\/ThemeProvider>/.test(
    content,
  );
}

async function planNextThemeProvider(
  plan: InstallPlan,
  prefix: string,
): Promise<void> {
  for (const rel of [
    `${prefix}app/layout.tsx`,
    `${prefix}app/layout.jsx`,
  ]) {
    const content = await plan.currentContent(rel);
    if (content === null) continue;
    if (hasZenpanelThemeProvider(content) && isThemeProviderWrapped(content)) {
      return;
    }
    const patched = patchNextRootLayout(content);
    if (patched !== content && isThemeProviderWrapped(patched)) {
      plan.setContent(rel, patched);
      return;
    }
    plan.notes.push(
      `Could not auto-wire ThemeProvider into ${rel}; wrap {children} with <ThemeProvider> from "@/components/theme/theme-provider" manually.`,
    );
    return;
  }
  // Fallback: admin layout (copied by install).
  for (const rel of [
    `${prefix}app/admin/layout.tsx`,
    `${prefix}app/admin/layout.jsx`,
  ]) {
    const content = await plan.currentContent(rel);
    if (content === null) continue;
    if (hasZenpanelThemeProvider(content) && isThemeProviderWrapped(content)) {
      return;
    }
    const patched = patchAdminLayoutWithThemeProvider(content);
    if (patched !== content && isThemeProviderWrapped(patched)) {
      plan.setContent(rel, patched);
    }
    return;
  }
}

function patchNextRootLayout(content: string): string {
  const canWrap =
    /<body[\s>][\s\S]*\{children\}[\s\S]*<\/body>/.test(content) &&
    !isThemeProviderWrapped(content);
  if (!canWrap) return content;
  let next = insertThemeProviderImport(content);
  if (!/suppressHydrationWarning/.test(next)) {
    next = next.replace(/<html(\s[^>]*)?>/, (tag) =>
      tag.includes("suppressHydrationWarning")
        ? tag
        : tag.replace("<html", "<html suppressHydrationWarning"),
    );
  }
  if (!isThemeProviderWrapped(next)) {
    next = next.replace(
      "{children}",
      "<ThemeProvider>{children}</ThemeProvider>",
    );
  }
  return next;
}

function patchAdminLayoutWithThemeProvider(content: string): string {
  if (!content.includes("{children}") || isThemeProviderWrapped(content)) {
    return content;
  }
  let next = insertThemeProviderImport(content);
  next = next.replace(
    "{children}",
    "<ThemeProvider>{children}</ThemeProvider>",
  );
  return next;
}

/** src/index.css: copy from template when missing, merge when present. */
async function planHostIndexCss(plan: InstallPlan): Promise<void> {
  const rel = "src/index.css";
  const content = await plan.currentContent(rel);
  if (content === null) {
    plan.setCopy(rel, "src/index.css");
    return;
  }
  let next = content;
  let changed = false;
  if (!next.includes("admin.css")) {
    next = injectAfterImports(next, '@import "./admin.css";');
    changed = true;
  }
  if (!next.includes("@import \"tailwindcss\"") && !next.includes("@import 'tailwindcss'")) {
    next = `@import "tailwindcss";\n${next}`;
    changed = true;
  }
  const merged = mergeZenpanelThemeCss(next);
  next = merged.content;
  changed = changed || merged.changed;
  if (changed) plan.setContent(rel, next);
}

async function planViteThemeProvider(plan: InstallPlan): Promise<void> {
  for (const rel of ["src/App.tsx", "src/App.jsx"]) {
    const content = await plan.currentContent(rel);
    if (content === null) continue;
    if (hasZenpanelThemeProvider(content) && content.includes("<ThemeProvider")) {
      return;
    }
    const patched = patchViteAppWithThemeProvider(content);
    if (
      patched !== content &&
      patched.includes("<ThemeProvider>") &&
      patched.includes("</ThemeProvider>")
    ) {
      plan.setContent(rel, patched);
    } else {
      plan.notes.push(
        `Could not auto-wire ThemeProvider into ${rel}; wrap your app with <ThemeProvider> from "@/components/theme/theme-provider" manually.`,
      );
    }
    return;
  }
}

function patchViteAppWithThemeProvider(content: string): string {
  if (content.includes("<ThemeProvider")) return content;
  const wrapRe =
    /return\s*\(\s*\n(\s*)<([A-Za-z][\w.]*)([\s\S]*?\n\1)<\/\2>\s*\n(\s*)\);/;
  if (!wrapRe.test(content)) return content;
  let next = insertThemeProviderImport(content);
  next = next.replace(
    wrapRe,
    (
      _full,
      indent: string,
      tag: string,
      inner: string,
      closeIndent: string,
    ) => {
      if (tag === "ThemeProvider") return _full;
      return (
        `return (\n${indent}<ThemeProvider>\n` +
        `${indent}  <${tag}${inner}  </${tag}>\n` +
        `${indent}</ThemeProvider>\n${closeIndent});`
      );
    },
  );
  return next;
}

async function planAstroStyles(plan: InstallPlan): Promise<void> {
  const rel = "src/styles/global.css";
  const content = await plan.currentContent(rel);
  if (content === null) {
    plan.setCopy(rel, "src/styles/global.css");
    return;
  }
  let next = content;
  let changed = false;
  for (const sheet of ["admin.css", "shell.css"]) {
    if (!next.includes(sheet)) {
      next = injectAfterImports(next, `@import "./${sheet}";`);
      changed = true;
    }
  }
  if (!next.includes("tailwindcss")) {
    next = `@import "tailwindcss";\n${next}`;
    changed = true;
  }
  const merged = mergeZenpanelThemeCss(next);
  next = merged.content;
  changed = changed || merged.changed;
  if (changed) plan.setContent(rel, next);
}

async function planAngularStyles(plan: InstallPlan): Promise<void> {
  const rel = "src/styles.css";
  const content = await plan.currentContent(rel);
  if (content === null) {
    plan.setCopy(rel, "src/styles.css");
    return;
  }
  let next = content;
  let changed = false;
  if (!next.includes("admin.css")) {
    next = injectAfterImports(next, '@import "./admin.css";');
    changed = true;
  }
  if (!next.includes("tailwindcss")) {
    next = `@import "tailwindcss";\n${next}`;
    changed = true;
  }
  const merged = mergeZenpanelThemeCss(next);
  next = merged.content;
  changed = changed || merged.changed;
  if (changed) plan.setContent(rel, next);
}

/* ------------------------------------------------------------------ */
/* Build config planning (vite / astro / tsconfig / angular.json)      */
/* ------------------------------------------------------------------ */

const VITE_FRAMEWORK_PLUGINS: Partial<
  Record<FrameworkId, { importLine: string; call: string; detect: RegExp }>
> = {
  react: {
    importLine: 'import react from "@vitejs/plugin-react";',
    call: "react()",
    detect: /@vitejs\/plugin-react/,
  },
  preact: {
    importLine: 'import preact from "@preact/preset-vite";',
    call: "preact()",
    detect: /@preact\/preset-vite/,
  },
  solid: {
    importLine: 'import solid from "vite-plugin-solid";',
    call: "solid()",
    detect: /vite-plugin-solid/,
  },
  svelte: {
    importLine: 'import { svelte } from "@sveltejs/vite-plugin-svelte";',
    call: "svelte()",
    detect: /@sveltejs\/vite-plugin-svelte/,
  },
  vue: {
    importLine: 'import vue from "@vitejs/plugin-vue";',
    call: "vue()",
    detect: /@vitejs\/plugin-vue/,
  },
};

async function planBuildConfig(
  plan: InstallPlan,
  framework: FrameworkId,
): Promise<void> {
  if (
    framework === "react" ||
    framework === "preact" ||
    framework === "solid" ||
    framework === "svelte" ||
    framework === "vue"
  ) {
    await planViteConfig(plan, framework);
    await planTsconfigAlias(plan);
  } else if (framework === "nextjs") {
    await planTsconfigAlias(plan);
  } else if (framework === "astro") {
    await planAstroConfig(plan);
  } else if (framework === "angular") {
    await planAngularJson(plan);
    await planTsconfigAlias(plan);
  }
}

function configError(file: string, snippet: string): Error {
  return new Error(
    `Could not safely merge ZenPanel settings into ${file} automatically, ` +
      "so nothing was changed (installing anyway would leave a half-broken app). " +
      `Add this to ${file} yourself, then re-run:\n\n${snippet}`,
  );
}

async function planViteConfig(
  plan: InstallPlan,
  framework: FrameworkId,
): Promise<void> {
  const candidates = [
    "vite.config.ts",
    "vite.config.js",
    "vite.config.mts",
    "vite.config.mjs",
  ];
  let rel: string | null = null;
  let content: string | null = null;
  for (const candidate of candidates) {
    content = await plan.currentContent(candidate);
    if (content !== null) {
      rel = candidate;
      break;
    }
  }
  if (rel === null || content === null) {
    plan.setCopy("vite.config.ts", "vite.config.ts");
    plan.notes.push("Created vite.config.ts from the template (none found).");
    return;
  }

  const plugin = VITE_FRAMEWORK_PLUGINS[framework];
  const aliasEntries =
    framework === "preact"
      ? '"@": path.resolve(__dirname, "./src"),\n      react: "preact/compat",\n      "react-dom": "preact/compat",\n      "react/jsx-runtime": "preact/jsx-runtime",'
      : '"@": path.resolve(__dirname, "./src"),';
  const snippet = [
    'import path from "node:path";',
    'import { fileURLToPath } from "node:url";',
    'import tailwindcss from "@tailwindcss/vite";',
    plugin ? plugin.importLine : "",
    "",
    "const __dirname = path.dirname(fileURLToPath(import.meta.url));",
    "",
    "// inside defineConfig({ ... }):",
    `  plugins: [${plugin ? `${plugin.call}, ` : ""}tailwindcss()],`,
    "  resolve: {",
    "    alias: {",
    `      ${aliasEntries}`,
    "    },",
    "  },",
  ]
    .filter(Boolean)
    .join("\n");

  let next = content;

  // Plugins array must be a plain literal we can extend.
  const pluginsMatch = next.match(/plugins\s*:\s*\[/);
  const needsTailwind = !/@tailwindcss\/vite/.test(next);
  const needsFrameworkPlugin = plugin ? !plugin.detect.test(next) : false;
  if ((needsTailwind || needsFrameworkPlugin) && !pluginsMatch) {
    throw configError(rel, snippet);
  }
  if (pluginsMatch && (needsTailwind || needsFrameworkPlugin)) {
    const insertAt = pluginsMatch.index! + pluginsMatch[0].length;
    const calls = [
      needsFrameworkPlugin && plugin ? plugin.call : null,
      needsTailwind ? "tailwindcss()" : null,
    ]
      .filter(Boolean)
      .join(", ");
    next = `${next.slice(0, insertAt)} ${calls},${next.slice(insertAt)}`;
  }

  // "@" alias (plus preact/compat aliases for preact).
  const hasAtAlias = /["']@["']\s*:/.test(next);
  const hasPreactCompat =
    framework !== "preact" || /preact\/compat/.test(next);
  if (!hasAtAlias || !hasPreactCompat) {
    const aliasMatch = next.match(/alias\s*:\s*\{/);
    const resolveMatch = next.match(/resolve\s*:\s*\{/);
    const defineMatch = next.match(/defineConfig\s*\(\s*\{/);
    const exportMatch = next.match(/export\s+default\s*\{/);
    if (aliasMatch) {
      const insertAt = aliasMatch.index! + aliasMatch[0].length;
      next = `${next.slice(0, insertAt)}\n      ${aliasEntries}${next.slice(insertAt)}`;
    } else if (resolveMatch) {
      const insertAt = resolveMatch.index! + resolveMatch[0].length;
      next = `${next.slice(0, insertAt)}\n    alias: {\n      ${aliasEntries}\n    },${next.slice(insertAt)}`;
    } else if (defineMatch || exportMatch) {
      const match = (defineMatch ?? exportMatch)!;
      const insertAt = match.index! + match[0].length;
      next = `${next.slice(0, insertAt)}\n  resolve: {\n    alias: {\n      ${aliasEntries}\n    },\n  },${next.slice(insertAt)}`;
    } else {
      throw configError(rel, snippet);
    }
  }

  // Imports + __dirname shim (only what is missing).
  const imports: string[] = [];
  if (!/from\s+["']node:path["']/.test(next) && !/from\s+["']path["']/.test(next)) {
    imports.push('import path from "node:path";');
  }
  if (!/fileURLToPath/.test(next)) {
    imports.push('import { fileURLToPath } from "node:url";');
  }
  if (needsTailwind) imports.push('import tailwindcss from "@tailwindcss/vite";');
  if (needsFrameworkPlugin && plugin) imports.push(plugin.importLine);
  if (imports.length > 0) {
    next = `${imports.join("\n")}\n${next}`;
  }
  if (!/__dirname/.test(next.replace(/path\.resolve\(__dirname/g, ""))) {
    // alias uses __dirname but it is never defined
    const shim = "const __dirname = path.dirname(fileURLToPath(import.meta.url));\n";
    const lastImport = [...next.matchAll(/^import\s.+;?\s*$/gm)].at(-1);
    if (lastImport) {
      const end = lastImport.index! + lastImport[0].length;
      next = `${next.slice(0, end)}\n\n${shim}${next.slice(end)}`;
    } else {
      next = `${shim}\n${next}`;
    }
  }

  if (next !== content) plan.setContent(rel, next);
}

async function planAstroConfig(plan: InstallPlan): Promise<void> {
  const candidates = ["astro.config.mjs", "astro.config.ts", "astro.config.js"];
  let rel: string | null = null;
  let content: string | null = null;
  for (const candidate of candidates) {
    content = await plan.currentContent(candidate);
    if (content !== null) {
      rel = candidate;
      break;
    }
  }
  if (rel === null || content === null) {
    plan.setCopy("astro.config.mjs", "astro.config.mjs");
    plan.notes.push("Created astro.config.mjs from the template (none found).");
    return;
  }
  if (/@tailwindcss\/vite/.test(content)) return;

  const snippet = [
    'import tailwindcss from "@tailwindcss/vite";',
    "",
    "// inside defineConfig({ ... }):",
    "  vite: {",
    "    plugins: [tailwindcss()],",
    "  },",
  ].join("\n");

  let next = content;
  const vitePlugins = next.match(/vite\s*:\s*\{[^}]*plugins\s*:\s*\[/s);
  const viteBlock = next.match(/vite\s*:\s*\{/);
  const defineMatch = next.match(/defineConfig\s*\(\s*\{/);
  if (vitePlugins) {
    const insertAt = vitePlugins.index! + vitePlugins[0].length;
    next = `${next.slice(0, insertAt)} tailwindcss(),${next.slice(insertAt)}`;
  } else if (viteBlock) {
    const insertAt = viteBlock.index! + viteBlock[0].length;
    next = `${next.slice(0, insertAt)}\n    plugins: [tailwindcss()],${next.slice(insertAt)}`;
  } else if (defineMatch) {
    const insertAt = defineMatch.index! + defineMatch[0].length;
    next = `${next.slice(0, insertAt)}\n  vite: {\n    plugins: [tailwindcss()],\n  },${next.slice(insertAt)}`;
  } else {
    throw configError(rel, snippet);
  }
  next = `import tailwindcss from "@tailwindcss/vite";\n${next}`;
  plan.setContent(rel, next);
}

/** Ensure tsconfig has the "@/*" path alias the admin code imports with. */
async function planTsconfigAlias(plan: InstallPlan): Promise<void> {
  const candidates = ["tsconfig.app.json", "tsconfig.json"];
  let rel: string | null = null;
  let content: string | null = null;
  for (const candidate of candidates) {
    content = await plan.currentContent(candidate);
    if (content !== null) {
      rel = candidate;
      break;
    }
  }
  const snippet = [
    '"compilerOptions": {',
    '  "baseUrl": ".",',
    '  "paths": { "@/*": ["./src/*"] }',
    "}",
  ].join("\n");
  if (rel === null || content === null) {
    // No tsconfig: JS project or config elsewhere. Vite alias still works
    // at runtime; note it instead of failing.
    plan.notes.push(
      `No tsconfig found; if you use TypeScript, add the "@/*" path alias:\n${snippet}`,
    );
    return;
  }
  if (/"@\/\*"/.test(content)) return;

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(stripJsonComments(content)) as Record<
      string,
      unknown
    >;
  } catch {
    throw configError(rel, snippet);
  }
  const compilerOptions: Record<string, unknown> = {
    ...((parsed.compilerOptions as Record<string, unknown> | undefined) ??
      {}),
  };
  const paths: Record<string, unknown> = {
    ...((compilerOptions.paths as Record<string, unknown> | undefined) ??
      {}),
  };
  paths["@/*"] = ["./src/*"];
  compilerOptions.paths = paths;
  if (!compilerOptions.baseUrl) compilerOptions.baseUrl = ".";
  parsed.compilerOptions = compilerOptions;
  plan.setContent(rel, `${JSON.stringify(parsed, null, 2)}\n`);
}

function stripJsonComments(jsonc: string): string {
  return jsonc
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1")
    .replace(/,(\s*[}\]])/g, "$1");
}

async function planAngularJson(plan: InstallPlan): Promise<void> {
  const rel = "angular.json";
  const content = await plan.currentContent(rel);
  if (content === null) {
    plan.setCopy(rel, "angular.json");
    plan.notes.push("Created angular.json from the template (none found).");
    return;
  }
  if (content.includes("src/styles.css")) return;
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(content) as Record<string, unknown>;
  } catch {
    throw configError(
      rel,
      'Add "src/styles.css" to your build target "styles" array in angular.json.',
    );
  }
  let patched = false;
  const projects = parsed.projects as
    | Record<string, Record<string, unknown>>
    | undefined;
  for (const project of Object.values(projects ?? {})) {
    const architect = (project.architect ?? project.targets) as
      | Record<string, Record<string, unknown>>
      | undefined;
    const build = architect?.build;
    const buildOptions = build?.options as
      | Record<string, unknown>
      | undefined;
    if (buildOptions && Array.isArray(buildOptions.styles)) {
      buildOptions.styles.push("src/styles.css");
      patched = true;
    }
  }
  if (!patched) {
    throw configError(
      rel,
      'Add "src/styles.css" to your build target "styles" array in angular.json.',
    );
  }
  plan.setContent(rel, `${JSON.stringify(parsed, null, 2)}\n`);
}
