#!/usr/bin/env node
// zenpanel is a signpost package: the real CLI is create-zenpanel.
// Keep this version in sync with the root package.json release version
// (the Release workflow sets create-zenpanel's version from root; this
// stub is versioned manually alongside it).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const pkg = JSON.parse(
  readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), "..", "package.json"),
    "utf8",
  ),
);

const arg = process.argv[2];

if (arg === "--version" || arg === "-v" || arg === "version") {
  console.log(pkg.version);
  process.exit(0);
}

if (arg && arg !== "--help" && arg !== "-h" && arg !== "help") {
  console.error(`Unknown argument: ${arg}`);
  console.error("Run `zenpanel --help` for usage.");
  process.exit(1);
}

console.log(`
  ZenPanel - open-source admin UI shell (v${pkg.version})

  This package is a signpost. The scaffolding CLI is create-zenpanel:

    npm create zenpanel@latest

  Create a specific framework, or install into an existing project:

    npm create zenpanel@latest my-admin -- --framework react
    npx create-zenpanel@latest --install

  Docs & demo:
    https://github.com/foisalislambd/zenpanel
    https://zenpanel.foisal.org/
`);
