#!/usr/bin/env node

// src/index.ts
import { Command } from "commander";
import path7 from "path";
import pc3 from "picocolors";

// src/create-app.ts
import * as p from "@clack/prompts";
import fs4 from "fs-extra";
import path5 from "path";
import pc from "picocolors";

// src/agent-files.ts
import fs from "fs-extra";
import path from "path";
var ZENPANEL_AGENT_RULES_START = "<!-- BEGIN:zenpanel-agent-rules -->";
var ZENPANEL_AGENT_RULES_END = "<!-- END:zenpanel-agent-rules -->";
var CLAUDE_MD_CONTENT = "@AGENTS.md\n";
function frameworkGuide(framework) {
  switch (framework) {
    case "nextjs":
      return `- App Router admin lives under \`src/app/admin\` (or \`app/admin\` when the host has no \`src/\`).
- Branding: \`src/config/admin.config.ts\` (or \`config/admin.config.ts\`). Sidebar: \`src/lib/admin-nav.ts\` (or \`lib/admin-nav.ts\`).
- Shared UI: \`src/components/admin/\` (or \`components/admin/\`). Auth preview: \`\u2026/components/admin/auth/\`.
- Keep Next.js's own \`<!-- BEGIN:nextjs-agent-rules -->\` block intact. Read \`node_modules/next/dist/docs/\` before changing Next.js APIs.`;
    case "react":
    case "preact":
      return `- Vite SPA. Admin pages: \`src/pages/admin/\`. Routes: \`src/routes/admin-routes.tsx\` (merge into the host \`<Routes>\` on existing apps).
- Branding: \`src/config/admin.config.ts\`. Sidebar: \`src/lib/admin-nav.ts\`.
- Shared UI: \`src/components/admin/\`. Styles: \`src/admin.css\` imported from \`src/index.css\`.`;
    case "solid":
      return `- Vite + Solid. Admin pages: \`src/pages/admin/\`. Routes: \`src/routes/admin-routes.tsx\` (merge into the host \`<Router>\`).
- Branding: \`src/config/admin.config.ts\`. Sidebar: \`src/lib/admin-nav.ts\`.
- Shared UI: \`src/components/admin/\`. Styles: \`src/admin.css\`.`;
    case "svelte":
      return `- Vite + Svelte 5. Admin pages: \`src/pages/admin/\`. UI: \`src/components/admin/\`. Entry: \`src/App.svelte\` + \`src/main.ts\`.
- Branding: \`src/config/admin.config.ts\`. Sidebar: \`src/lib/admin-nav.ts\`. Styles: \`src/admin.css\`.`;
    case "vue":
      return `- Vite + Vue 3. Admin pages: \`src/pages/admin/\`. Router: \`src/router/\`. Entry: \`src/App.vue\` + \`src/main.ts\`.
- Branding: \`src/config/admin.config.ts\`. Sidebar: \`src/lib/admin-nav.ts\`. Styles: \`src/admin.css\`.`;
    case "html":
      return `- Static HTML under \`src/\` (admin pages in \`src/admin/\`). No bundler.
- Branding: \`src/js/config.js\`. Tailwind CLI builds \`src/css/styles.css\`.`;
    case "astro":
      return `- Astro pages: \`src/pages/admin/\`. Layout: \`src/layouts/AdminLayout.astro\`.
- Branding: \`src/scripts/config.js\`. Styles: \`src/styles/admin.css\`.`;
    case "angular":
      return `- Angular app under \`src/app/\`. Admin routes open at \`/admin/login\` (ng serve, port 4200).
- Branding: \`src/app/core/admin.config.ts\`. Sidebar: \`src/app/core/admin-nav.ts\`. Styles: \`src/admin.css\` imported from \`src/styles.css\`.`;
  }
}
function buildZenpanelAgentRulesBlock(framework) {
  return `${ZENPANEL_AGENT_RULES_START}

# ZenPanel admin

This repo includes a ZenPanel admin shell. When the user asks to change the admin panel, extend these files - do not replace them with a new dashboard.

## Preview auth

- Login is UI-only. Preview credentials: \`admin\` / \`admin\`.
- Do not add real authentication, env secrets, or a backend unless the user asks.

## Where to edit (${framework})

${frameworkGuide(framework)}

## Conventions

- Reuse existing admin components (layout, tables, charts, chat, forms).
- Tailwind v4 with brand tokens (\`brand-*\`, \`gray-*\`). Dark mode is class-based (\`.dark\`), not \`prefers-color-scheme\` alone.
- Keep admin URLs under \`/admin\`.
- Match the template's file names, import aliases, and component patterns.
- Content outside these markers is yours; create-zenpanel only rewrites this block.

${ZENPANEL_AGENT_RULES_END}`;
}
function detectEol(content) {
  return /\r\n/.test(content) ? "\r\n" : "\n";
}
function normalizeEol(s, eol) {
  return s.replace(/\r?\n/g, eol);
}
function upsertZenpanelAgentRulesBlock(existing, block) {
  const eol = detectEol(existing.length > 0 ? existing : block);
  const normalizedBlock = normalizeEol(block, eol);
  const startIdx = existing.indexOf(ZENPANEL_AGENT_RULES_START);
  if (startIdx !== -1) {
    const endIdx = existing.indexOf(ZENPANEL_AGENT_RULES_END, startIdx);
    if (endIdx !== -1) {
      const before = existing.slice(0, startIdx);
      const after = existing.slice(endIdx + ZENPANEL_AGENT_RULES_END.length);
      return before + normalizedBlock + after;
    }
    const orphaned = existing.slice(0, startIdx) + "<!-- zenpanel-agent-rules: orphan start marker (missing END) - content below preserved -->" + existing.slice(startIdx + ZENPANEL_AGENT_RULES_START.length);
    const separator2 = /\r?\n$/.test(orphaned) ? eol : eol + eol;
    return orphaned + separator2 + normalizedBlock + eol;
  }
  if (existing.length === 0) {
    return normalizedBlock + eol;
  }
  const separator = /\r?\n$/.test(existing) ? eol : eol + eol;
  return existing + separator + normalizedBlock + eol;
}
async function tryReadFile(filePath) {
  try {
    return await fs.readFile(filePath, "utf8");
  } catch {
    return null;
  }
}
async function planZenpanelAgentFiles(projectDir, framework) {
  const agentsMdPath = path.join(projectDir, "AGENTS.md");
  const claudeMdPath = path.join(projectDir, "CLAUDE.md");
  const block = buildZenpanelAgentRulesBlock(framework);
  const existingAgents = await tryReadFile(agentsMdPath);
  const nextAgents = upsertZenpanelAgentRulesBlock(existingAgents ?? "", block);
  const claudeExists = await fs.pathExists(claudeMdPath);
  const changedPaths = [];
  if (existingAgents === null || nextAgents !== existingAgents) {
    changedPaths.push("AGENTS.md");
  }
  if (!claudeExists) changedPaths.push("CLAUDE.md");
  return {
    changedPaths,
    apply: async () => {
      let agentsMd;
      if (existingAgents === null) {
        await fs.writeFile(agentsMdPath, nextAgents, "utf8");
        agentsMd = "created";
      } else if (nextAgents === existingAgents) {
        agentsMd = "unchanged";
      } else {
        await fs.writeFile(agentsMdPath, nextAgents, "utf8");
        agentsMd = "updated";
      }
      if (!claudeExists) {
        await fs.writeFile(claudeMdPath, CLAUDE_MD_CONTENT, "utf8");
        return { agentsMd, claudeMd: "created" };
      }
      return { agentsMd, claudeMd: "skipped" };
    }
  };
}
async function writeZenpanelAgentFiles(projectDir, framework) {
  const agentsMdPath = path.join(projectDir, "AGENTS.md");
  const claudeMdPath = path.join(projectDir, "CLAUDE.md");
  const block = buildZenpanelAgentRulesBlock(framework);
  const existingAgents = await tryReadFile(agentsMdPath);
  const nextAgents = upsertZenpanelAgentRulesBlock(existingAgents ?? "", block);
  let agentsMd;
  if (existingAgents === null) {
    await fs.writeFile(agentsMdPath, nextAgents, "utf8");
    agentsMd = "created";
  } else if (nextAgents === existingAgents) {
    agentsMd = "unchanged";
  } else {
    await fs.writeFile(agentsMdPath, nextAgents, "utf8");
    agentsMd = "updated";
  }
  const claudeExists = await fs.pathExists(claudeMdPath);
  if (!claudeExists) {
    await fs.writeFile(claudeMdPath, CLAUDE_MD_CONTENT, "utf8");
    return { agentsMd, claudeMd: "created" };
  }
  return { agentsMd, claudeMd: "skipped" };
}

// src/constants.ts
import path2 from "path";
import { fileURLToPath } from "url";
var __dirname = path2.dirname(fileURLToPath(import.meta.url));
function getPackageRoot() {
  return path2.resolve(__dirname, "..");
}
function getTemplatesDir() {
  return path2.join(getPackageRoot(), "templates");
}
var FRAMEWORKS = [
  { id: "nextjs", label: "Next.js", hint: "App Router + Tailwind" },
  { id: "react", label: "React", hint: "Vite + React Router + Tailwind" },
  { id: "preact", label: "Preact", hint: "Vite + Preact + Tailwind" },
  { id: "solid", label: "Solid", hint: "Vite + Solid Router + Tailwind" },
  { id: "svelte", label: "Svelte", hint: "Vite + Svelte 5 SPA" },
  { id: "vue", label: "Vue", hint: "Vite + Vue 3 SPA" },
  { id: "html", label: "HTML", hint: "Plain HTML + Tailwind v4 CLI (no Vite)" },
  { id: "astro", label: "Astro", hint: "Astro 7 + vanilla JS admin + Tailwind" },
  { id: "angular", label: "Angular", hint: "Angular 22 + Tailwind" }
];
var FRAMEWORK_IDS = FRAMEWORKS.map((f) => f.id);
function frameworkList() {
  return FRAMEWORK_IDS.join(", ");
}
function normalizeFrameworkId(id) {
  const normalized = id.trim().toLowerCase();
  if (normalized === "vite") return "react";
  if (normalized === "next") return "nextjs";
  return FRAMEWORK_IDS.includes(normalized) ? normalized : null;
}
var FALLBACK_GITIGNORE = `# dependencies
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

// src/helpers.ts
import fs2 from "fs-extra";
import path3 from "path";
import spawn from "cross-spawn";
var WINDOWS_RESERVED = /* @__PURE__ */ new Set([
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
  "lpt9"
]);
function projectNameError(name) {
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
async function pathExists(target) {
  try {
    await fs2.access(target);
    return true;
  } catch {
    return false;
  }
}
async function isDirectoryEmpty(dir) {
  if (!await pathExists(dir)) return true;
  const entries = await fs2.readdir(dir);
  return entries.filter((e) => e !== ".git" && e !== ".DS_Store").length === 0;
}
async function readPackageJson(dir) {
  const pkgPath = path3.join(dir, "package.json");
  if (!await pathExists(pkgPath)) return null;
  try {
    return await fs2.readJson(pkgPath);
  } catch (error) {
    throw new Error(
      `Could not parse ${pkgPath}: ${error instanceof Error ? error.message : String(error)}. Fix the JSON and try again.`
    );
  }
}
async function tryReadPackageJson(dir) {
  try {
    return await readPackageJson(dir);
  } catch {
    return null;
  }
}
function packageDeps(pkg2) {
  return {
    ...pkg2.dependencies ?? {},
    ...pkg2.devDependencies ?? {}
  };
}
function detectUnsupportedFramework(pkg2) {
  const deps = packageDeps(pkg2);
  if (deps["@sveltejs/kit"]) return "sveltekit";
  if (deps.nuxt || deps["nuxt3"]) return "nuxt";
  if (Object.keys(deps).some((d) => d.startsWith("@remix-run/"))) {
    return "remix";
  }
  return null;
}
function detectFrameworkFromPackage(pkg2) {
  const deps = packageDeps(pkg2);
  if (deps.next) return "nextjs";
  if (deps.astro) return "astro";
  if (deps["@angular/core"] || deps["@angular/cli"]) return "angular";
  if (deps.preact || deps["@preact/preset-vite"]) return "preact";
  if (deps["solid-js"] || deps["vite-plugin-solid"]) return "solid";
  if (deps.svelte || deps["@sveltejs/vite-plugin-svelte"]) return "svelte";
  if (deps.vue || deps["@vitejs/plugin-vue"]) return "vue";
  if (deps["@vitejs/plugin-react"] || deps.vite && deps.react) return "react";
  return "unknown";
}
function installDependencies(cwd, packageManager, packages, options = {}) {
  return new Promise((resolve, reject) => {
    const args = packages && packages.length > 0 ? getAddArgs(packageManager, packages, options.dev ?? false) : ["install"];
    const child = spawn(packageManager, args, {
      cwd,
      stdio: "inherit",
      env: { ...process.env, ADBLOCK: "1", DISABLE_OPENCOLLECTIVE: "1" },
      shell: process.platform === "win32"
    });
    child.on("error", (error) => {
      reject(
        new Error(
          `Could not run ${packageManager}: ${error.message}. Is ${packageManager} installed and on your PATH?`
        )
      );
    });
    child.on("close", (code) => {
      if (code !== 0) {
        reject(
          new Error(
            `${packageManager} ${args.join(" ")} failed with exit code ${code}`
          )
        );
        return;
      }
      resolve();
    });
  });
}
function getAddArgs(pm, packages, dev) {
  switch (pm) {
    case "yarn":
      return dev ? ["add", "-D", ...packages] : ["add", ...packages];
    case "pnpm":
      return dev ? ["add", "-D", ...packages] : ["add", ...packages];
    case "bun":
      return dev ? ["add", "-d", ...packages] : ["add", ...packages];
    default:
      return dev ? ["install", "-D", ...packages] : ["install", ...packages];
  }
}
async function updatePackageName(projectDir, name) {
  const pkgPath = path3.join(projectDir, "package.json");
  const pkg2 = await fs2.readJson(pkgPath);
  pkg2.name = name;
  await fs2.writeJson(pkgPath, pkg2, { spaces: 2 });
  const lockPath = path3.join(projectDir, "package-lock.json");
  if (await pathExists(lockPath)) {
    try {
      const lock = await fs2.readJson(lockPath);
      lock.name = name;
      if (lock.packages && typeof lock.packages === "object") {
        const rootEntry = lock.packages[""];
        if (rootEntry && typeof rootEntry === "object") {
          rootEntry.name = name;
        }
      }
      await fs2.writeJson(lockPath, lock, { spaces: 2 });
    } catch {
    }
  }
}
function shellQuote(value) {
  if (/^[A-Za-z0-9_@%+=:,./-]+$/.test(value)) return value;
  if (process.platform === "win32") {
    return `"${value.replace(/"/g, '\\"')}"`;
  }
  return `'${value.replace(/'/g, `'\\''`)}'`;
}
function isInteractive() {
  return Boolean(process.stdin.isTTY && process.stdout.isTTY);
}

// src/package-manager.ts
import fs3 from "fs-extra";
import path4 from "path";
var LOCKFILES = {
  npm: ["package-lock.json"],
  pnpm: ["pnpm-lock.yaml"],
  yarn: ["yarn.lock"],
  bun: ["bun.lock", "bun.lockb"]
};
function getPackageManagerFromUserAgent() {
  const ua = process.env.npm_config_user_agent ?? "";
  if (ua.startsWith("pnpm")) return "pnpm";
  if (ua.startsWith("yarn")) return "yarn";
  if (ua.startsWith("bun")) return "bun";
  return "npm";
}
async function hasLockfile(dir, pm) {
  for (const lock of LOCKFILES[pm]) {
    if (await fs3.pathExists(path4.join(dir, lock))) return true;
  }
  return false;
}
async function detectPackageManager(dir, pkg2) {
  const declared = pkg2?.packageManager;
  if (typeof declared === "string") {
    const name = declared.split("@")[0]?.trim().toLowerCase();
    if (name === "npm" || name === "pnpm" || name === "yarn" || name === "bun") {
      return name;
    }
  }
  for (const pm of ["pnpm", "yarn", "bun", "npm"]) {
    if (await hasLockfile(dir, pm)) return pm;
  }
  return getPackageManagerFromUserAgent();
}
function getRunCommand(pm, script) {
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
function getInstallCommand(pm) {
  return `${pm} install`;
}

// src/create-app.ts
function isDeniedScaffoldPath(src) {
  const base = path5.basename(src);
  if (base === "node_modules" || base === ".git" || base === "dist" || base === ".next" || base === ".astro" || base === ".angular" || base === "coverage" || base === ".DS_Store" || base === ".zenpanel-backup") {
    return true;
  }
  if (base === ".env" || base.startsWith(".env.") && base !== ".env.example") {
    return true;
  }
  if (base.endsWith(".tsbuildinfo")) return true;
  return false;
}
async function createApp(options = {}) {
  const cwd = process.cwd();
  const interactive = isInteractive();
  p.intro(pc.bgCyan(pc.black(" create-zenpanel ")));
  let projectName = options.projectName;
  if (!projectName) {
    if (!interactive) {
      if (!options.yes) {
        throw new Error(
          "No project name given and stdin is not a TTY, so prompts are unavailable. Pass a name and framework, e.g. `create-zenpanel my-admin --framework react`, or pass --yes to use the defaults (my-admin, nextjs)."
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
          return projectNameError(path5.basename(name)) ?? void 0;
        }
      });
      if (p.isCancel(result)) {
        p.cancel("Cancelled.");
        process.exit(130);
      }
      projectName = result.trim() || "my-admin";
    }
  }
  const packageName = path5.basename(path5.resolve(cwd, projectName));
  const nameError = projectNameError(packageName);
  if (nameError) {
    throw new Error(
      `${nameError} (from "${projectName}"). No files were created.`
    );
  }
  const targetDir = path5.resolve(cwd, projectName);
  const relativeToCwd = path5.relative(cwd, targetDir);
  const outsideCwd = relativeToCwd.startsWith("..") || path5.isAbsolute(relativeToCwd);
  if (outsideCwd && !options.force) {
    if (!interactive) {
      throw new Error(
        `Target ${targetDir} is outside the current directory. Re-run with --force if that is really where you want the project.`
      );
    }
    const confirmed = await p.confirm({
      message: `Create the project outside the current directory, at ${targetDir}?`,
      initialValue: false
    });
    if (p.isCancel(confirmed) || !confirmed) {
      p.cancel("Cancelled.");
      process.exit(130);
    }
  }
  if (await pathExists(targetDir)) {
    const stat = await fs4.stat(targetDir);
    if (!stat.isDirectory()) {
      throw new Error(
        `${targetDir} already exists and is not a directory. Choose another name.`
      );
    }
    if (!await isDirectoryEmpty(targetDir)) {
      throw new Error(
        `Target directory ${pc.cyan(packageName)} is not empty, so create mode will not touch it` + (options.force ? " (even with --force, to avoid deleting your files)." : ".") + ` Choose another name, remove the folder, or use install mode (\`create-zenpanel --install ${shellQuote(projectName)}\`) to add ZenPanel to the existing project.`
      );
    }
  }
  let framework = options.framework ? normalizeFrameworkId(options.framework) ?? void 0 : void 0;
  if (!framework) {
    if (!interactive) {
      if (!options.yes) {
        throw new Error(
          `No framework given and stdin is not a TTY. Pass --framework <${frameworkList()}> or --yes for the nextjs default.`
        );
      }
      framework = "nextjs";
    } else {
      const result = await p.select({
        message: "Which framework would you like to use?",
        options: FRAMEWORKS.map((f) => ({
          value: f.id,
          label: f.label,
          hint: f.hint
        }))
      });
      if (p.isCancel(result)) {
        p.cancel("Cancelled.");
        process.exit(130);
      }
      framework = result;
    }
  }
  const templateDir = path5.join(getTemplatesDir(), framework);
  if (!await pathExists(templateDir)) {
    throw new Error(
      `Template not found: ${framework}. This create-zenpanel install looks incomplete; try reinstalling it.`
    );
  }
  const packageManager = options.packageManager ?? await detectPackageManager(cwd, await tryReadPackageJson(cwd));
  const spinner3 = p.spinner();
  spinner3.start(`Creating ${pc.cyan(packageName)} (${framework})\u2026`);
  const parentDir = path5.dirname(targetDir);
  await fs4.ensureDir(parentDir);
  const tempDir = path5.join(
    parentDir,
    `.zenpanel-tmp-${packageName}-${process.pid}-${Date.now()}`
  );
  try {
    await fs4.copy(templateDir, tempDir, {
      filter: (src) => !isDeniedScaffoldPath(src)
    });
    const gitignoreDest = path5.join(tempDir, ".gitignore");
    const underscoreGitignore = path5.join(tempDir, "_gitignore");
    if (await pathExists(underscoreGitignore)) {
      if (!await pathExists(gitignoreDest)) {
        await fs4.move(underscoreGitignore, gitignoreDest);
      } else {
        await fs4.remove(underscoreGitignore);
      }
    } else if (!await pathExists(gitignoreDest)) {
      await fs4.writeFile(gitignoreDest, FALLBACK_GITIGNORE, "utf8");
    }
    await updatePackageName(tempDir, packageName);
    const templateLock = path5.join(tempDir, "package-lock.json");
    let removedLockfile = false;
    if (packageManager !== "npm" && await pathExists(templateLock)) {
      await fs4.remove(templateLock);
      removedLockfile = true;
    }
    await writeZenpanelAgentFiles(tempDir, framework);
    if (await pathExists(targetDir)) {
      const gitDir = path5.join(targetDir, ".git");
      const hadGit = await pathExists(gitDir);
      if (hadGit) {
        await fs4.move(gitDir, path5.join(tempDir, ".git"));
      }
      await fs4.remove(targetDir);
    }
    await fs4.move(tempDir, targetDir);
    spinner3.stop(`Project ${pc.cyan(packageName)} created.`);
    if (removedLockfile) {
      p.log.info(
        `Removed the template's package-lock.json because you are using ${packageManager}; ${getInstallCommand(packageManager)} will generate the right lockfile.`
      );
    }
  } catch (error) {
    spinner3.stop("Failed to create project.");
    await fs4.remove(tempDir).catch(() => void 0);
    throw error;
  }
  if (!options.skipInstall) {
    const installSpinner = p.spinner();
    installSpinner.start(`Installing dependencies with ${packageManager}\u2026`);
    try {
      await installDependencies(targetDir, packageManager);
      installSpinner.stop("Dependencies installed.");
    } catch (error) {
      installSpinner.stop("Dependency install failed.");
      throw new Error(
        `${error instanceof Error ? error.message : String(error)}
The project files were created at ${targetDir}, but dependencies are not installed. Fix the error above, then run: cd ${shellQuote(relativeToCwd || ".")} && ${getInstallCommand(packageManager)}`
      );
    }
  }
  const relative = relativeToCwd || ".";
  const cd = relative === "." ? "" : `  cd ${shellQuote(relative)}
`;
  const installStep = options.skipInstall ? `  ${getInstallCommand(packageManager)}
` : "";
  const loginUrl = framework === "astro" ? "http://localhost:4321/admin/login" : framework === "angular" ? "http://localhost:4200/admin/login" : framework === "nextjs" ? "http://localhost:3000/admin/login" : "http://localhost:5173/admin/login";
  p.note(
    `${cd}${installStep}  ${getRunCommand(packageManager, "dev")}

  Admin login: ${pc.cyan(loginUrl)}
  Preview credentials: ${pc.cyan("admin / admin")}`,
    "Next steps"
  );
  p.outro(pc.green("Done! Happy building with ZenPanel."));
}

// src/install.ts
import * as p2 from "@clack/prompts";
import fs5 from "fs-extra";
import path6 from "path";
import pc2 from "picocolors";
var NEXT_RELATIVE_PATHS = [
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
  "lib/sort.ts"
];
var REACT_FAMILY_COMMON = [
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
  "src/zenpanel-admin-routes.example.tsx"
];
var SOLID_EXTRA = [
  "src/lib/admin-forms.ts",
  "src/lib/admin-resources.ts",
  "src/lib/admin-toast.ts",
  "src/lib/command-palette.ts",
  "src/lib/dialog.ts",
  "src/lib/preferences.ts"
];
var ASTRO_COPY_PATHS = [
  "src/layouts/AdminLayout.astro",
  "src/pages/admin",
  "src/pages/404.astro",
  "src/scripts",
  "src/styles/admin.css",
  "src/styles/shell.css",
  "src/zenpanel-admin.example.ts",
  "public/favicon.svg"
];
var HTML_COPY_PATHS = ["src", "public"];
var SVELTE_COPY_PATHS = [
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
  "public/favicon.svg"
];
var VUE_COPY_PATHS = [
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
  "public/favicon.svg"
];
var ANGULAR_COPY_PATHS = [
  "src/app",
  "src/admin.css",
  "src/index.html",
  "src/main.ts",
  ".postcssrc.json",
  "public/favicon.svg"
];
var DARK_VARIANT_SNIPPET = `@custom-variant dark (&:where(.dark, .dark *));`;
var THEME_TOKENS_SNIPPET = `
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
function mergeZenpanelThemeCss(content) {
  let next = content;
  let changed = false;
  if (!next.includes("@custom-variant dark")) {
    next = injectAfterImports(next, DARK_VARIANT_SNIPPET);
    changed = true;
  }
  if (!next.includes("--color-brand-500")) {
    next = `${next.trimEnd()}
${THEME_TOKENS_SNIPPET}`;
    changed = true;
  }
  return { content: next, changed };
}
function injectAfterImports(css, snippet) {
  const importLine = /^[ \t]*@import\b[^\n]*$/gm;
  let lastEnd = -1;
  let match;
  while ((match = importLine.exec(css)) !== null) {
    lastEnd = match.index + match[0].length;
  }
  const block = `
${snippet}
`;
  if (lastEnd >= 0) {
    return css.slice(0, lastEnd) + block + css.slice(lastEnd);
  }
  return `${snippet}

${css}`;
}
var InstallPlan = class {
  constructor(projectDir, templateDir) {
    this.projectDir = projectDir;
    this.templateDir = templateDir;
  }
  projectDir;
  templateDir;
  writes = /* @__PURE__ */ new Map();
  notes = [];
  setContent(rel, content) {
    this.writes.set(rel, { content });
  }
  setCopy(rel, srcRel) {
    this.writes.set(rel, { src: path6.join(this.templateDir, srcRel) });
  }
  /** Current planned content for rel, else host content, else null. */
  async currentContent(rel) {
    const planned = this.writes.get(rel);
    if (planned?.content !== void 0) return planned.content;
    if (planned?.src) return fs5.readFile(planned.src, "utf8");
    const dest = path6.join(this.projectDir, rel);
    if (await pathExists(dest)) return fs5.readFile(dest, "utf8");
    return null;
  }
  async templateContent(rel) {
    return fs5.readFile(path6.join(this.templateDir, rel), "utf8");
  }
};
async function expandCopyJobs(plan, jobs) {
  const missing = [];
  for (const job of jobs) {
    const src = path6.join(plan.templateDir, job.srcRel);
    if (!await pathExists(src)) {
      missing.push(job.srcRel);
      continue;
    }
    const stat = await fs5.stat(src);
    if (stat.isDirectory()) {
      const files = await listFilesRecursive(src);
      for (const file of files) {
        const inner = path6.relative(src, file).split(path6.sep).join("/");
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
      `This create-zenpanel install is missing template files: ${missing.join(", ")}. Nothing was changed. Reinstall create-zenpanel (or report this as a bug) and try again.`
    );
  }
}
async function listFilesRecursive(dir) {
  const out = [];
  for (const entry of await fs5.readdir(dir, { withFileTypes: true })) {
    const full = path6.join(dir, entry.name);
    if (isDeniedScaffoldPath(full)) continue;
    if (entry.isDirectory()) out.push(...await listFilesRecursive(full));
    else if (entry.isFile()) out.push(full);
  }
  return out.sort();
}
async function installIntoExisting(options = {}) {
  const cwd = path6.resolve(options.targetDir ?? process.cwd());
  const interactive = isInteractive();
  p2.intro(pc2.bgCyan(pc2.black(" create-zenpanel ")));
  p2.log.info(
    `Installing ZenPanel admin shell into ${pc2.cyan(cwd)}.`
  );
  const pkg2 = await readPackageJson(cwd);
  if (!pkg2) {
    throw new Error(
      `No package.json found in ${cwd}. Run this inside an existing project, pass a directory with --install <dir>, or create a new project with \`create-zenpanel my-admin\`.`
    );
  }
  const unsupported = detectUnsupportedFramework(pkg2);
  if (unsupported) {
    const label = unsupported === "sveltekit" ? "SvelteKit (@sveltejs/kit)" : unsupported === "nuxt" ? "Nuxt" : "Remix (@remix-run/*)";
    throw new Error(
      `Detected ${label}, which ZenPanel does not support yet. Installing a plain Vite template into it would break routing, so nothing was changed. Supported install targets: ${frameworkList()}.`
    );
  }
  const detected = detectFrameworkFromPackage(pkg2);
  let framework;
  if (options.framework) {
    framework = options.framework;
    if (detected !== "unknown" && detected !== framework) {
      p2.log.warn(
        `You asked for --framework ${framework}, but this project looks like ${detected}. Honouring your explicit choice (${framework}); make sure that is really what you want.`
      );
    } else {
      p2.log.step(`Framework: ${pc2.cyan(framework)} (from --framework)`);
    }
  } else if (detected !== "unknown") {
    framework = detected;
    p2.log.step(`Detected framework: ${pc2.cyan(framework)}`);
  } else if (!interactive) {
    throw new Error(
      `Could not detect the framework from package.json and stdin is not a TTY. Pass --framework <${frameworkList()}>. Nothing was changed.`
    );
  } else {
    const result = await p2.select({
      message: "Could not detect framework. Which are you using?",
      options: FRAMEWORKS.map((f) => ({
        value: f.id,
        label: f.label,
        hint: f.hint
      }))
    });
    if (p2.isCancel(result)) {
      p2.cancel("Cancelled.");
      process.exit(130);
    }
    framework = result;
  }
  if (framework === "nextjs") {
    const hasApp = await pathExists(path6.join(cwd, "src/app")) || await pathExists(path6.join(cwd, "app"));
    const hasPages = await pathExists(path6.join(cwd, "src/pages")) || await pathExists(path6.join(cwd, "pages"));
    if (hasPages && !hasApp) {
      throw new Error(
        "This looks like a Next.js pages-router project (pages/ without app/). The ZenPanel Next.js template targets the App Router, so installing it here would not work. Migrate to the App Router first, or scaffold a fresh app with `create-zenpanel my-admin --framework nextjs`. Nothing was changed."
      );
    }
  }
  const packageManager = options.packageManager ?? await detectPackageManager(cwd, pkg2);
  const templateDir = path6.join(getTemplatesDir(), framework);
  if (!await pathExists(templateDir)) {
    throw new Error(
      `Template not found: ${framework}. This create-zenpanel install looks incomplete; try reinstalling it.`
    );
  }
  const plan = new InstallPlan(cwd, templateDir);
  if (framework === "nextjs") {
    const srcRoot = await detectNextSrcRoot(cwd);
    const prefix = srcRoot ? `${srcRoot}/` : "";
    await expandCopyJobs(
      plan,
      NEXT_RELATIVE_PATHS.map((rel) => ({
        srcRel: `src/${rel}`,
        destRel: `${prefix}${rel}`
      }))
    );
    await planNextStyles(plan, prefix);
    await planNextThemeProvider(plan, prefix);
  } else if (framework === "react" || framework === "preact" || framework === "solid") {
    const paths = [
      ...REACT_FAMILY_COMMON,
      ...framework === "solid" ? SOLID_EXTRA : []
    ];
    await expandCopyJobs(
      plan,
      paths.map((rel) => ({ srcRel: rel, destRel: rel }))
    );
    await planHostIndexCss(plan);
    await planViteThemeProvider(plan);
  } else if (framework === "svelte") {
    await expandCopyJobs(
      plan,
      SVELTE_COPY_PATHS.map((rel) => ({ srcRel: rel, destRel: rel }))
    );
    await planHostIndexCss(plan);
  } else if (framework === "vue") {
    await expandCopyJobs(
      plan,
      VUE_COPY_PATHS.map((rel) => ({ srcRel: rel, destRel: rel }))
    );
    await planHostIndexCss(plan);
  } else if (framework === "astro") {
    await expandCopyJobs(
      plan,
      ASTRO_COPY_PATHS.map((rel) => ({ srcRel: rel, destRel: rel }))
    );
    await planAstroStyles(plan);
  } else if (framework === "angular") {
    await expandCopyJobs(
      plan,
      ANGULAR_COPY_PATHS.map((rel) => ({ srcRel: rel, destRel: rel }))
    );
    await planAngularStyles(plan);
  } else {
    await expandCopyJobs(
      plan,
      HTML_COPY_PATHS.map((rel) => ({ srcRel: rel, destRel: rel }))
    );
  }
  await planBuildConfig(plan, framework);
  const deps = await planDependencies(plan, framework, pkg2);
  const nextPkg = deps.pkg;
  if (framework === "html") {
    planHtmlScripts(nextPkg, plan);
  }
  if (JSON.stringify(nextPkg) !== JSON.stringify(pkg2)) {
    plan.setContent("package.json", `${JSON.stringify(nextPkg, null, 2)}
`);
  }
  const agentPlan = await planZenpanelAgentFiles(cwd, framework);
  const creates = [];
  const overwrites = [];
  for (const [rel, write] of [...plan.writes.entries()]) {
    const dest = path6.join(cwd, rel);
    if (!await pathExists(dest)) {
      creates.push(rel);
      continue;
    }
    const hostContent = await fs5.readFile(dest);
    const nextContent = write.content !== void 0 ? Buffer.from(write.content, "utf8") : await fs5.readFile(write.src);
    if (hostContent.equals(nextContent)) {
      plan.writes.delete(rel);
    } else {
      overwrites.push(rel);
    }
  }
  for (const rel of agentPlan.changedPaths) {
    if (await pathExists(path6.join(cwd, rel))) overwrites.push(rel);
    else creates.push(rel);
  }
  creates.sort();
  overwrites.sort();
  if (creates.length === 0 && overwrites.length === 0) {
    p2.log.success("ZenPanel admin files are already up to date; nothing to change.");
    return;
  }
  p2.log.info(
    `Plan for ${pc2.cyan(framework)} (${packageManager}): ${creates.length} new file(s), ${overwrites.length} file(s) to overwrite/patch.`
  );
  if (overwrites.length > 0) {
    p2.log.warn(
      "These existing files will be overwritten or patched (backed up first):\n" + overwrites.map((f) => `  - ${f}`).join("\n")
    );
  }
  if (creates.length > 0) {
    p2.log.info(
      "New files:\n" + creates.map((f) => `  - ${f}`).join("\n")
    );
  }
  for (const note3 of plan.notes) p2.log.info(note3);
  if (deps.added.length > 0) {
    p2.log.info(
      "Dependencies to add (template ranges):\n" + deps.added.map((d) => `  - ${d}`).join("\n")
    );
  }
  for (const note3 of deps.keptNotes) p2.log.info(note3);
  const consented = Boolean(options.force || options.yes);
  if (!consented) {
    if (!interactive) {
      throw new Error(
        "Refusing to modify files without confirmation in a non-interactive shell. Re-run with --yes (or --force) after reviewing the file list above. Nothing was changed."
      );
    }
    const confirmed = await p2.confirm({
      message: overwrites.length > 0 ? `Overwrite/patch ${overwrites.length} existing file(s) and add ${creates.length} new file(s)? Originals are backed up to .zenpanel-backup/.` : `Add ${creates.length} new file(s) to this project?`,
      initialValue: false
    });
    if (p2.isCancel(confirmed) || !confirmed) {
      p2.cancel("Cancelled - existing files left untouched.");
      process.exit(130);
    }
  } else if (options.force) {
    p2.log.warn("--force given: proceeding with the overwrites listed above.");
  }
  let backupDir = null;
  if (overwrites.length > 0) {
    const stamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-").replace("T", "_").replace("Z", "");
    backupDir = path6.join(cwd, ".zenpanel-backup", stamp);
    for (const rel of overwrites) {
      const dest = path6.join(backupDir, rel);
      await fs5.ensureDir(path6.dirname(dest));
      await fs5.copy(path6.join(cwd, rel), dest, { overwrite: true });
    }
    p2.log.info(
      `Backed up ${overwrites.length} file(s) to ${pc2.cyan(path6.relative(cwd, backupDir))}/`
    );
  }
  const spinner3 = p2.spinner();
  spinner3.start("Copying ZenPanel admin files\u2026");
  try {
    for (const [rel, write] of plan.writes) {
      const dest = path6.join(cwd, rel);
      await fs5.ensureDir(path6.dirname(dest));
      if (write.content !== void 0) {
        await fs5.writeFile(dest, write.content, "utf8");
      } else {
        await fs5.copy(write.src, dest, { overwrite: true });
      }
    }
    await agentPlan.apply();
    spinner3.stop("Admin files copied.");
  } catch (error) {
    spinner3.stop("Failed to copy admin files.");
    throw new Error(
      `${error instanceof Error ? error.message : String(error)}` + (backupDir ? `
Original files are backed up in ${path6.relative(cwd, backupDir)}/ - restore from there if needed.` : "")
    );
  }
  if (deps.added.length > 0 && !options.skipInstall) {
    const installSpinner = p2.spinner();
    installSpinner.start(`Installing dependencies with ${packageManager}\u2026`);
    try {
      await installDependencies(cwd, packageManager);
      installSpinner.stop("Dependencies installed.");
    } catch (error) {
      installSpinner.stop("Dependency install failed.");
      throw new Error(
        `${error instanceof Error ? error.message : String(error)}
Admin files were copied and package.json was updated, but dependencies are not installed. Fix the error above, then run \`${getInstallCommand(packageManager)}\` in ${cwd}.` + (backupDir ? ` Originals are backed up in ${path6.relative(cwd, backupDir)}/.` : "")
      );
    }
  } else if (deps.added.length > 0 && options.skipInstall) {
    p2.log.info(
      `Dependencies were added to package.json; run \`${getInstallCommand(packageManager)}\` to install them.`
    );
  }
  const runDev = getRunCommand(packageManager, "dev");
  const tips = framework === "nextjs" ? [
    "Tailwind CSS v4 + class-based dark mode were wired into your global CSS.",
    "Admin routes live under /admin (login at /admin/login).",
    "Customize branding in src/config/admin.config.ts.",
    "Preview credentials: admin / admin."
  ] : framework === "react" || framework === "preact" || framework === "solid" ? [
    framework === "solid" ? "Merge ZenPanelAdminRoutes from src/routes/admin-routes.tsx into your <Router>." : "Merge zenPanelAdminRoute from src/routes/admin-routes.tsx (or the .example file) into your <Routes>.",
    "Customize branding in src/config/admin.config.ts.",
    "Preview credentials: admin / admin."
  ] : framework === "svelte" || framework === "vue" ? [
    `Run \`${runDev}\` and open /admin/login.`,
    "Customize branding in src/config/admin.config.ts.",
    "Preview credentials: admin / admin."
  ] : framework === "astro" ? [
    `Admin pages were copied to src/pages/admin - run \`${runDev}\` and open /admin/login.`,
    "Customize branding in src/scripts/config.js.",
    "Preview credentials: admin / admin."
  ] : framework === "angular" ? [
    `Run \`${runDev}\` (ng serve, port 4200) and open /admin/login.`,
    "Customize branding in src/app/core/admin.config.ts.",
    "Preview credentials: admin / admin."
  ] : [
    `Run \`${getRunCommand(packageManager, "build")}\` then \`${runDev}\` (static HTML + Tailwind CLI, port 5173).`,
    "Open /admin/login - preview credentials: admin / admin.",
    "Customize branding in src/js/config.js."
  ];
  p2.note(tips.map((t) => `\u2022 ${t}`).join("\n"), "Next steps");
  p2.outro(pc2.green("ZenPanel admin shell installed."));
}
function isLintOnlyDep(name) {
  return name === "eslint" || name === "globals" || name === "typescript-eslint" || name === "eslint-config-next" || name.startsWith("@eslint/") || name.startsWith("eslint-");
}
async function planDependencies(plan, framework, hostPkg) {
  const templatePkg = await fs5.readJson(
    path6.join(plan.templateDir, "package.json")
  );
  const templateDeps = templatePkg.dependencies ?? {};
  const templateDevDeps = templatePkg.devDependencies ?? {};
  const pkg2 = JSON.parse(JSON.stringify(hostPkg));
  const deps = {
    ...pkg2.dependencies ?? {}
  };
  const devDeps = {
    ...pkg2.devDependencies ?? {}
  };
  const existing = packageDeps(hostPkg);
  const added = [];
  const keptNotes = [];
  const consider = (name, range, section) => {
    if (isLintOnlyDep(name)) return;
    if (existing[name]) {
      if (existing[name] !== range) {
        keptNotes.push(
          `Keeping your existing ${name}@${existing[name]} (template uses ${range}); not upgraded automatically.`
        );
      }
      return;
    }
    if (section === "dependencies") deps[name] = range;
    else devDeps[name] = range;
    added.push(
      `${name}@${range}${section === "devDependencies" ? " (dev)" : ""}`
    );
  };
  for (const [name, range] of Object.entries(templateDeps)) {
    consider(name, range, "dependencies");
  }
  for (const [name, range] of Object.entries(templateDevDeps)) {
    if (templateDeps[name]) continue;
    consider(name, range, "devDependencies");
  }
  if (Object.keys(deps).length > 0) pkg2.dependencies = sortRecord(deps);
  if (Object.keys(devDeps).length > 0) {
    pkg2.devDependencies = sortRecord(devDeps);
  }
  void framework;
  return { pkg: pkg2, added: added.sort(), keptNotes };
}
function sortRecord(record) {
  return Object.fromEntries(
    Object.entries(record).sort(([a], [b]) => a.localeCompare(b))
  );
}
function planHtmlScripts(pkg2, plan) {
  const scripts = {
    ...pkg2.scripts ?? {}
  };
  const defaults = {
    "css:build": "tailwindcss -i ./src/css/input.css -o ./src/css/styles.css --minify",
    "css:watch": "tailwindcss -i ./src/css/input.css -o ./src/css/styles.css --watch",
    dev: 'concurrently -k "npm:css:watch" "npm:serve"',
    serve: "serve src -l 5173 --no-clipboard",
    build: "npm run css:build",
    preview: "npm run serve",
    start: "npm run serve"
  };
  for (const [name, command] of Object.entries(defaults)) {
    if (!scripts[name]) {
      scripts[name] = command;
    } else if (scripts[name] !== command) {
      plan.notes.push(
        `Keeping your existing "${name}" script (${scripts[name]}); ZenPanel HTML expects: ${command}`
      );
    }
  }
  pkg2.scripts = scripts;
}
async function detectNextSrcRoot(projectDir) {
  if (await pathExists(path6.join(projectDir, "src", "app"))) return "src";
  if (await pathExists(path6.join(projectDir, "app"))) return "";
  if (await pathExists(path6.join(projectDir, "src"))) return "src";
  return "src";
}
async function planNextStyles(plan, prefix) {
  const candidates = [
    `${prefix}app/globals.css`,
    "src/app/globals.css",
    "app/globals.css",
    "src/index.css"
  ];
  for (const rel of [...new Set(candidates)]) {
    const content = await plan.currentContent(rel);
    if (content === null) continue;
    const merged = mergeZenpanelThemeCss(content);
    if (merged.changed) plan.setContent(rel, merged.content);
    return;
  }
  plan.setCopy(`${prefix}app/globals.css`, "src/app/globals.css");
  plan.notes.push(
    `Created ${prefix}app/globals.css from the template (no global CSS found). Import it from your root layout if it is not already.`
  );
}
var THEME_PROVIDER_IMPORT = 'import { ThemeProvider } from "@/components/theme/theme-provider";\n';
function hasZenpanelThemeProvider(content) {
  return content.includes("@/components/theme/theme-provider") || content.includes("components/theme/theme-provider");
}
function insertThemeProviderImport(content) {
  if (hasZenpanelThemeProvider(content)) return content;
  const lastImport = [...content.matchAll(/^import\s.+;?\s*$/gm)].at(-1);
  if (lastImport) {
    const end = lastImport.index + lastImport[0].length;
    return content.slice(0, end) + "\n" + THEME_PROVIDER_IMPORT + content.slice(end);
  }
  return THEME_PROVIDER_IMPORT + content;
}
function isThemeProviderWrapped(content) {
  return /<ThemeProvider[\s>][\s\S]*\{children\}[\s\S]*<\/ThemeProvider>/.test(
    content
  );
}
async function planNextThemeProvider(plan, prefix) {
  for (const rel of [
    `${prefix}app/layout.tsx`,
    `${prefix}app/layout.jsx`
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
      `Could not auto-wire ThemeProvider into ${rel}; wrap {children} with <ThemeProvider> from "@/components/theme/theme-provider" manually.`
    );
    return;
  }
  for (const rel of [
    `${prefix}app/admin/layout.tsx`,
    `${prefix}app/admin/layout.jsx`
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
function patchNextRootLayout(content) {
  const canWrap = /<body[\s>][\s\S]*\{children\}[\s\S]*<\/body>/.test(content) && !isThemeProviderWrapped(content);
  if (!canWrap) return content;
  let next = insertThemeProviderImport(content);
  if (!/suppressHydrationWarning/.test(next)) {
    next = next.replace(
      /<html(\s[^>]*)?>/,
      (tag) => tag.includes("suppressHydrationWarning") ? tag : tag.replace("<html", "<html suppressHydrationWarning")
    );
  }
  if (!isThemeProviderWrapped(next)) {
    next = next.replace(
      "{children}",
      "<ThemeProvider>{children}</ThemeProvider>"
    );
  }
  return next;
}
function patchAdminLayoutWithThemeProvider(content) {
  if (!content.includes("{children}") || isThemeProviderWrapped(content)) {
    return content;
  }
  let next = insertThemeProviderImport(content);
  next = next.replace(
    "{children}",
    "<ThemeProvider>{children}</ThemeProvider>"
  );
  return next;
}
async function planHostIndexCss(plan) {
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
  if (!next.includes('@import "tailwindcss"') && !next.includes("@import 'tailwindcss'")) {
    next = `@import "tailwindcss";
${next}`;
    changed = true;
  }
  const merged = mergeZenpanelThemeCss(next);
  next = merged.content;
  changed = changed || merged.changed;
  if (changed) plan.setContent(rel, next);
}
async function planViteThemeProvider(plan) {
  for (const rel of ["src/App.tsx", "src/App.jsx"]) {
    const content = await plan.currentContent(rel);
    if (content === null) continue;
    if (hasZenpanelThemeProvider(content) && content.includes("<ThemeProvider")) {
      return;
    }
    const patched = patchViteAppWithThemeProvider(content);
    if (patched !== content && patched.includes("<ThemeProvider>") && patched.includes("</ThemeProvider>")) {
      plan.setContent(rel, patched);
    } else {
      plan.notes.push(
        `Could not auto-wire ThemeProvider into ${rel}; wrap your app with <ThemeProvider> from "@/components/theme/theme-provider" manually.`
      );
    }
    return;
  }
}
function patchViteAppWithThemeProvider(content) {
  if (content.includes("<ThemeProvider")) return content;
  const wrapRe = /return\s*\(\s*\n(\s*)<([A-Za-z][\w.]*)([\s\S]*?\n\1)<\/\2>\s*\n(\s*)\);/;
  if (!wrapRe.test(content)) return content;
  let next = insertThemeProviderImport(content);
  next = next.replace(
    wrapRe,
    (_full, indent, tag, inner, closeIndent) => {
      if (tag === "ThemeProvider") return _full;
      return `return (
${indent}<ThemeProvider>
${indent}  <${tag}${inner}  </${tag}>
${indent}</ThemeProvider>
${closeIndent});`;
    }
  );
  return next;
}
async function planAstroStyles(plan) {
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
    next = `@import "tailwindcss";
${next}`;
    changed = true;
  }
  const merged = mergeZenpanelThemeCss(next);
  next = merged.content;
  changed = changed || merged.changed;
  if (changed) plan.setContent(rel, next);
}
async function planAngularStyles(plan) {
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
    next = `@import "tailwindcss";
${next}`;
    changed = true;
  }
  const merged = mergeZenpanelThemeCss(next);
  next = merged.content;
  changed = changed || merged.changed;
  if (changed) plan.setContent(rel, next);
}
var VITE_FRAMEWORK_PLUGINS = {
  react: {
    importLine: 'import react from "@vitejs/plugin-react";',
    call: "react()",
    detect: /@vitejs\/plugin-react/
  },
  preact: {
    importLine: 'import preact from "@preact/preset-vite";',
    call: "preact()",
    detect: /@preact\/preset-vite/
  },
  solid: {
    importLine: 'import solid from "vite-plugin-solid";',
    call: "solid()",
    detect: /vite-plugin-solid/
  },
  svelte: {
    importLine: 'import { svelte } from "@sveltejs/vite-plugin-svelte";',
    call: "svelte()",
    detect: /@sveltejs\/vite-plugin-svelte/
  },
  vue: {
    importLine: 'import vue from "@vitejs/plugin-vue";',
    call: "vue()",
    detect: /@vitejs\/plugin-vue/
  }
};
async function planBuildConfig(plan, framework) {
  if (framework === "react" || framework === "preact" || framework === "solid" || framework === "svelte" || framework === "vue") {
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
function configError(file, snippet) {
  return new Error(
    `Could not safely merge ZenPanel settings into ${file} automatically, so nothing was changed (installing anyway would leave a half-broken app). Add this to ${file} yourself, then re-run:

${snippet}`
  );
}
async function planViteConfig(plan, framework) {
  const candidates = [
    "vite.config.ts",
    "vite.config.js",
    "vite.config.mts",
    "vite.config.mjs"
  ];
  let rel = null;
  let content = null;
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
  const aliasEntries = framework === "preact" ? '"@": path.resolve(__dirname, "./src"),\n      react: "preact/compat",\n      "react-dom": "preact/compat",\n      "react/jsx-runtime": "preact/jsx-runtime",' : '"@": path.resolve(__dirname, "./src"),';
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
    "  },"
  ].filter(Boolean).join("\n");
  let next = content;
  const pluginsMatch = next.match(/plugins\s*:\s*\[/);
  const needsTailwind = !/@tailwindcss\/vite/.test(next);
  const needsFrameworkPlugin = plugin ? !plugin.detect.test(next) : false;
  if ((needsTailwind || needsFrameworkPlugin) && !pluginsMatch) {
    throw configError(rel, snippet);
  }
  if (pluginsMatch && (needsTailwind || needsFrameworkPlugin)) {
    const insertAt = pluginsMatch.index + pluginsMatch[0].length;
    const calls = [
      needsFrameworkPlugin && plugin ? plugin.call : null,
      needsTailwind ? "tailwindcss()" : null
    ].filter(Boolean).join(", ");
    next = `${next.slice(0, insertAt)} ${calls},${next.slice(insertAt)}`;
  }
  const hasAtAlias = /["']@["']\s*:/.test(next);
  const hasPreactCompat = framework !== "preact" || /preact\/compat/.test(next);
  if (!hasAtAlias || !hasPreactCompat) {
    const aliasMatch = next.match(/alias\s*:\s*\{/);
    const resolveMatch = next.match(/resolve\s*:\s*\{/);
    const defineMatch = next.match(/defineConfig\s*\(\s*\{/);
    const exportMatch = next.match(/export\s+default\s*\{/);
    if (aliasMatch) {
      const insertAt = aliasMatch.index + aliasMatch[0].length;
      next = `${next.slice(0, insertAt)}
      ${aliasEntries}${next.slice(insertAt)}`;
    } else if (resolveMatch) {
      const insertAt = resolveMatch.index + resolveMatch[0].length;
      next = `${next.slice(0, insertAt)}
    alias: {
      ${aliasEntries}
    },${next.slice(insertAt)}`;
    } else if (defineMatch || exportMatch) {
      const match = defineMatch ?? exportMatch;
      const insertAt = match.index + match[0].length;
      next = `${next.slice(0, insertAt)}
  resolve: {
    alias: {
      ${aliasEntries}
    },
  },${next.slice(insertAt)}`;
    } else {
      throw configError(rel, snippet);
    }
  }
  const imports = [];
  if (!/from\s+["']node:path["']/.test(next) && !/from\s+["']path["']/.test(next)) {
    imports.push('import path from "node:path";');
  }
  if (!/fileURLToPath/.test(next)) {
    imports.push('import { fileURLToPath } from "node:url";');
  }
  if (needsTailwind) imports.push('import tailwindcss from "@tailwindcss/vite";');
  if (needsFrameworkPlugin && plugin) imports.push(plugin.importLine);
  if (imports.length > 0) {
    next = `${imports.join("\n")}
${next}`;
  }
  if (!/__dirname/.test(next.replace(/path\.resolve\(__dirname/g, ""))) {
    const shim = "const __dirname = path.dirname(fileURLToPath(import.meta.url));\n";
    const lastImport = [...next.matchAll(/^import\s.+;?\s*$/gm)].at(-1);
    if (lastImport) {
      const end = lastImport.index + lastImport[0].length;
      next = `${next.slice(0, end)}

${shim}${next.slice(end)}`;
    } else {
      next = `${shim}
${next}`;
    }
  }
  if (next !== content) plan.setContent(rel, next);
}
async function planAstroConfig(plan) {
  const candidates = ["astro.config.mjs", "astro.config.ts", "astro.config.js"];
  let rel = null;
  let content = null;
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
    "  },"
  ].join("\n");
  let next = content;
  const vitePlugins = next.match(/vite\s*:\s*\{[^}]*plugins\s*:\s*\[/s);
  const viteBlock = next.match(/vite\s*:\s*\{/);
  const defineMatch = next.match(/defineConfig\s*\(\s*\{/);
  if (vitePlugins) {
    const insertAt = vitePlugins.index + vitePlugins[0].length;
    next = `${next.slice(0, insertAt)} tailwindcss(),${next.slice(insertAt)}`;
  } else if (viteBlock) {
    const insertAt = viteBlock.index + viteBlock[0].length;
    next = `${next.slice(0, insertAt)}
    plugins: [tailwindcss()],${next.slice(insertAt)}`;
  } else if (defineMatch) {
    const insertAt = defineMatch.index + defineMatch[0].length;
    next = `${next.slice(0, insertAt)}
  vite: {
    plugins: [tailwindcss()],
  },${next.slice(insertAt)}`;
  } else {
    throw configError(rel, snippet);
  }
  next = `import tailwindcss from "@tailwindcss/vite";
${next}`;
  plan.setContent(rel, next);
}
async function planTsconfigAlias(plan) {
  const candidates = ["tsconfig.app.json", "tsconfig.json"];
  let rel = null;
  let content = null;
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
    "}"
  ].join("\n");
  if (rel === null || content === null) {
    plan.notes.push(
      `No tsconfig found; if you use TypeScript, add the "@/*" path alias:
${snippet}`
    );
    return;
  }
  if (/"@\/\*"/.test(content)) return;
  let parsed;
  try {
    parsed = JSON.parse(stripJsonComments(content));
  } catch {
    throw configError(rel, snippet);
  }
  const compilerOptions = {
    ...parsed.compilerOptions ?? {}
  };
  const paths = {
    ...compilerOptions.paths ?? {}
  };
  paths["@/*"] = ["./src/*"];
  compilerOptions.paths = paths;
  if (!compilerOptions.baseUrl) compilerOptions.baseUrl = ".";
  parsed.compilerOptions = compilerOptions;
  plan.setContent(rel, `${JSON.stringify(parsed, null, 2)}
`);
}
function stripJsonComments(jsonc) {
  return jsonc.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1").replace(/,(\s*[}\]])/g, "$1");
}
async function planAngularJson(plan) {
  const rel = "angular.json";
  const content = await plan.currentContent(rel);
  if (content === null) {
    plan.setCopy(rel, "angular.json");
    plan.notes.push("Created angular.json from the template (none found).");
    return;
  }
  if (content.includes("src/styles.css")) return;
  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw configError(
      rel,
      'Add "src/styles.css" to your build target "styles" array in angular.json.'
    );
  }
  let patched = false;
  const projects = parsed.projects;
  for (const project of Object.values(projects ?? {})) {
    const architect = project.architect ?? project.targets;
    const build = architect?.build;
    const buildOptions = build?.options;
    if (buildOptions && Array.isArray(buildOptions.styles)) {
      buildOptions.styles.push("src/styles.css");
      patched = true;
    }
  }
  if (!patched) {
    throw configError(
      rel,
      'Add "src/styles.css" to your build target "styles" array in angular.json.'
    );
  }
  plan.setContent(rel, `${JSON.stringify(parsed, null, 2)}
`);
}

// src/index.ts
import { createRequire } from "module";
var require2 = createRequire(import.meta.url);
var pkg = require2("../package.json");
async function main() {
  const program = new Command().name("create-zenpanel").description(
    "Create a ZenPanel admin app, or install the admin panel into an existing project."
  ).version(pkg.version).argument(
    "[project-directory]",
    "Project name / directory (omit to install into the current project when package.json exists)"
  ).option(
    "-f, --framework <framework>",
    `Framework template: ${frameworkList()} (vite \u2192 react alias, case-insensitive)`
  ).option("--use-npm", "Use npm").option("--use-pnpm", "Use pnpm").option("--use-yarn", "Use yarn").option("--use-bun", "Use bun").option("--skip-install", "Skip installing dependencies").option(
    "--force",
    "Overwrite existing admin files when installing (still lists them and backs them up); in create mode, allow a target outside the current directory"
  ).option(
    "-y, --yes",
    "Accept defaults and confirm file changes without prompting (for scripts/CI)"
  ).option(
    "--install [directory]",
    "Install into an existing project (default: current directory, or the given directory)"
  ).action(async (projectDirectory, opts) => {
    const packageManager = resolvePackageManager(opts);
    const rawFramework = opts.framework;
    const framework = rawFramework ? normalizeFrameworkId(rawFramework) : void 0;
    if (rawFramework && !framework) {
      throw new Error(
        `Unsupported framework "${rawFramework}". Available: ${frameworkList()} (vite is an alias for react).`
      );
    }
    const cwd = process.cwd();
    const installOpt = opts.install;
    if (installOpt !== void 0 && installOpt !== false) {
      const installDir = typeof installOpt === "string" ? installOpt : projectDirectory;
      if (typeof installOpt === "string" && projectDirectory && path7.resolve(projectDirectory) !== path7.resolve(installOpt)) {
        throw new Error(
          `Conflicting directories: positional "${projectDirectory}" and --install "${installOpt}". Pass only one.`
        );
      }
      await installIntoExisting({
        targetDir: installDir ? path7.resolve(cwd, installDir) : cwd,
        framework: framework ?? void 0,
        packageManager,
        skipInstall: Boolean(opts.skipInstall),
        force: Boolean(opts.force),
        yes: Boolean(opts.yes)
      });
      return;
    }
    if (!projectDirectory) {
      if (await pathExists(path7.join(cwd, "package.json"))) {
        await readPackageJson(cwd);
        await installIntoExisting({
          targetDir: cwd,
          framework: framework ?? void 0,
          packageManager,
          skipInstall: Boolean(opts.skipInstall),
          force: Boolean(opts.force),
          yes: Boolean(opts.yes)
        });
        return;
      }
      await createApp({
        framework: framework ?? void 0,
        packageManager,
        skipInstall: Boolean(opts.skipInstall),
        force: Boolean(opts.force),
        yes: Boolean(opts.yes)
      });
      return;
    }
    if (path7.resolve(cwd, projectDirectory) === cwd) {
      if (await pathExists(path7.join(cwd, "package.json"))) {
        await readPackageJson(cwd);
        await installIntoExisting({
          targetDir: cwd,
          framework: framework ?? void 0,
          packageManager,
          skipInstall: Boolean(opts.skipInstall),
          force: Boolean(opts.force),
          yes: Boolean(opts.yes)
        });
        return;
      }
      throw new Error(
        "Cannot create a project in the current directory because it is not empty / has no package.json to install into. Pass a new project name, e.g. `create-zenpanel my-admin`."
      );
    }
    await createApp({
      projectName: projectDirectory,
      framework: framework ?? void 0,
      packageManager,
      skipInstall: Boolean(opts.skipInstall),
      force: Boolean(opts.force),
      yes: Boolean(opts.yes)
    });
  });
  await program.parseAsync(process.argv);
}
function resolvePackageManager(opts) {
  const chosen = [];
  if (opts.useNpm) chosen.push("npm");
  if (opts.usePnpm) chosen.push("pnpm");
  if (opts.useYarn) chosen.push("yarn");
  if (opts.useBun) chosen.push("bun");
  if (chosen.length > 1) {
    throw new Error(
      `Conflicting package manager flags: ${chosen.map((pm) => `--use-${pm}`).join(", ")}. Pass only one.`
    );
  }
  return chosen[0];
}
main().catch((error) => {
  console.error(
    pc3.red(error instanceof Error ? error.message : String(error))
  );
  process.exit(1);
});
