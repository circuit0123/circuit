#!/usr/bin/env node
// make check-v5-tokens: v5 components use the kit's tokens only (design-kit/README.md "Rules").
// Fails on a raw hex colour, rgb()/hsl(), a pixel value (`w-[13px]`, `"44px"`, `style={{ width: "12px" }}`) or an arbitrary
// duration/ease (`duration-[300ms]`) in v5 files. Sizes come from Tailwind's 4px scale (`size-11`), colours, radii, type and motion from the tokens
// in packages/ui/src/v5/tokens.css. Comments are ignored. A line may opt out with `// v5-allow: reason` (use sparingly; say why).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
// Directories that hold v5 code. Later phases add their screen folders here.
const DIRS = ["packages/ui/src/v5", "apps/app/src/components/v5", "apps/landing/src/components/v5"];
// The kit's logo is the official mark and is never recoloured or redrawn, so its colours stay as shipped.
// The map style is the one file that holds the kit's raw map colours (design-kit/COMPONENTS.md "Map").
const EXEMPT = new Set(["packages/ui/src/v5/Logo.tsx", "packages/ui/src/v5/mapStyle.ts"]);

const RULES = [
  { name: "raw hex colour", re: /#[0-9a-fA-F]{3,8}\b/ },
  { name: "rgb()/hsl() colour", re: /\b(?:rgb|rgba|hsl|hsla)\(/ },
  { name: "pixel value", re: /\b\d+(?:\.\d+)?px\b/ },
  { name: "arbitrary duration/ease/delay", re: /\b(?:duration|ease|delay)-\[/ },
];

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (/\.(tsx?|css)$/.test(name) && !/\.test\./.test(name)) yield p;
  }
}

/** Blank out comments, keeping line numbers. Not a parser: `//` counts as a comment only at the start of a line or after whitespace. */
function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/(^|\s)\/\/.*$/gm, (_, lead) => lead);
}

const problems = [];
for (const d of DIRS) {
  let files = [];
  try { files = [...walk(join(ROOT, d))]; } catch { continue; }
  for (const file of files) {
    const rel = relative(ROOT, file);
    if (EXEMPT.has(rel) || rel.endsWith("tokens.css")) continue; // tokens.css is where the values live
    const raw = readFileSync(file, "utf8").split("\n");
    stripComments(raw.join("\n")).split("\n").forEach((line, i) => {
      if (/v5-allow:/.test(raw[i])) return;
      for (const r of RULES) if (r.re.test(line)) problems.push(`${rel}:${i + 1}  ${r.name}: ${line.trim().slice(0, 100)}`);
    });
  }
}

if (problems.length) {
  console.error(`check-v5-tokens: ${problems.length} problem(s). Use the kit tokens (design-kit/COMPONENTS.md), not raw values.\n`);
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("check-v5-tokens: ok");
