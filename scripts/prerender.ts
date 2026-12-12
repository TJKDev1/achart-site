// Writes one HTML file per page into dist/, linking the hashed client files from Vite's manifest.
import { readFileSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type * as Server from "../src/server.tsx";

interface Chunk {
  file: string;
  css?: string[];
  imports?: string[];
}

const manifest = JSON.parse(readFileSync("dist/.vite/manifest.json", "utf8")) as Record<string, Chunk>;
const server = (await import(pathToFileURL(".ssr/server.js").href)) as typeof Server;

function chunk(key: string): Chunk {
  const found = manifest[key];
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

for (const page of server.pages) {
  const entries = server.scriptsOf(page);
  const html = server.render(page, {
    styles: [...new Set(entries.flatMap((entry) => stylesOf(entry)))].map((file) => `/${file}`),
    scripts: entries.map((entry) => `/${chunk(entry).file}`),
  });
  const dir = join("dist", page.path);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), html);
  console.log(`${page.path} -> ${join(dir, "index.html")}`);
}

rmSync(".ssr", { recursive: true, force: true });
