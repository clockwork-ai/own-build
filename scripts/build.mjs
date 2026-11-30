import { cp, mkdir, readdir, rm } from "node:fs/promises";
import path from "node:path";
import { build } from "esbuild";
import { tarnhaleFiles, manifestSource } from "./tarnhale-manifest.mjs";
import { demoSites, sitesSource } from "./demo-sites.mjs";
import { readFile, writeFile } from "node:fs/promises";
import { buildHome } from "./home-build.mjs";
import { writeWebsiteLaunchTerms } from "./website-launch-terms.mjs";
import { applyBudgetQuestion } from "../lib/budget-question.mjs";

const root = process.cwd();
const publicDir = path.join(root, "public");

await rm(publicDir, { recursive: true, force: true });
await mkdir(path.join(root, "api"), { recursive: true });
await mkdir(publicDir, { recursive: true });

// Foundation launch terms: one source in scripts/website-launch-terms.mjs.
writeWebsiteLaunchTerms(root);

// Keep the Tarnhale subdomain file list in step with demos/tarnhale.
await writeFile(path.join(root, "lib", "tarnhale-files.js"), manifestSource(await tarnhaleFiles()));
// And every other demo with a site.json, each on its own subdomain.
await writeFile(path.join(root, "lib", "demo-sites.js"), sitesSource(await demoSites()));

await build({
  entryPoints: ["server/chat.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: "api/chat.js",
  packages: "external",
  target: "node22",
  legalComments: "none",
});

const skip = new Set([
  "api",
  "lib",
  "server",
  "scripts",
  "node_modules",
  "public",
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "vercel.json",
  "README.md",
  "middleware.js",
]);

for (const entry of await readdir(root, { withFileTypes: true })) {
  if (entry.name.startsWith(".") || skip.has(entry.name)) continue;
  await cp(path.join(root, entry.name), path.join(publicDir, entry.name), { recursive: true });
}

// Homepage switches: headline, Website Check target, Dale block and his live Which? figures.
await buildHome(publicDir);

// Budget question copy lives in lib/budget-question.mjs. The built page reads it from there.
const registerPage = path.join(publicDir, "register-interest.html");
await writeFile(registerPage, applyBudgetQuestion(await readFile(registerPage, "utf8")));
