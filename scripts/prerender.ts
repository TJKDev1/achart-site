// Writes one HTML file per page into dist/, linking the hashed client files from Vite's manifest,
// then the files beside the pages: icons, the Open Graph image, sitemap.xml and robots.txt.
// `node scripts/prerender.ts soon` writes the coming-soon build into dist-soon/ instead.
import { readFileSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { outDirOf, parseBuild } from "../src/lib/build.ts";
import { pageFile } from "../src/lib/site.ts";
import { asServerModule } from "./server-module.ts";

interface Chunk {
  file: string;
  css?: string[];
  imports?: string[];
}

function isChunk(value: unknown): value is Chunk {
  return typeof value === "object" && value !== null && typeof Reflect.get(value, "file") === "string";
}

function readManifest(path: string): Map<string, Chunk> {
  const parsed: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (typeof parsed !== "object" || parsed === null) throw new Error(`${path} is not an object`);
  const chunks = new Map<string, Chunk>();
  for (const [key, value] of Object.entries(parsed)) {
    if (!isChunk(value)) throw new Error(`${path}: ${key} is not a chunk`);
    chunks.set(key, value);
  }
  return chunks;
}

const build = parseBuild(process.argv.slice(2));
const out = outDirOf(build);
const manifest = readManifest(join(out, ".vite/manifest.json"));
const server = asServerModule(await import(pathToFileURL(".ssr/server.js").href));

function chunk(key: string): Chunk {
  const found = manifest.get(key);
  if (!found) throw new Error(`${key} is not a client entry (is it in src/client?)`);
  return found;
}

// An entry's CSS includes the CSS of every chunk it imports.
function stylesOf(key: string, seen = new Set<string>()): string[] {
  if (seen.has(key)) return [];
  seen.add(key);
  const { css = [], imports = [] } = chunk(key);
  return [...css, ...imports.flatMap((child) => stylesOf(child, seen))];
}

for (const page of server.builds[build]) {
  const entries = server.scriptsOf(page);
  const html = server.render(page, {
    styles: [...new Set(entries.flatMap((entry) => stylesOf(entry)))].map((file) => `/${file}`),
    scripts: entries.map((entry) => `/${chunk(entry).file}`),
  });
  const file = join(out, pageFile(page.path));
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
  console.log(`${page.path} -> ${file}`);
}

for (const { path, body } of server.siteFiles(build)) {
  writeFileSync(join(out, path), body());
  console.log(path);
}

rmSync(".ssr", { recursive: true, force: true });
