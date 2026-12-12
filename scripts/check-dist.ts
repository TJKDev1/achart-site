// Checks the built site in dist/, or dist-soon/ with the argument `soon`: every internal link and
// asset resolves (including absolute URLs on the site's origin, such as the canonical link and the
// Open Graph image), every `#id` link finds its target, each page has one <h1>, and each page's
// JavaScript and CSS stay within budget.
// The engine keeps a size budget for its wasm (scripts/check-wasm-size.sh); this is the site's.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { gzipSync } from "node:zlib";
import { outDirOf, parseBuild } from "../src/lib/build.ts";
import { siteOrigin } from "../src/lib/site.ts";

/** Gzipped bytes a page may load, summed over its files. */
const budget = { js: 60 * 1024, css: 24 * 1024 };

const root = outDirOf(parseBuild(process.argv.slice(2)));

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return htmlFiles(path);
    return name.endsWith(".html") ? [path] : [];
  });
}

/** The file a site path serves, or undefined if there is none. */
function fileFor(path: string): string | undefined {
  const file = join(root, decodeURI(path));
  if (existsSync(file) && statSync(file).isFile()) return file;
  const index = join(file, "index.html");
  return existsSync(index) ? index : undefined;
}

function idsIn(html: string): Set<string> {
  return new Set([...html.matchAll(/\sid="(?<id>[^"]+)"/gu)].map((m) => m.groups?.["id"] ?? ""));
}

const gzipped = (file: string) => gzipSync(readFileSync(file)).length;

/** Every URL a page links or loads, with the site's own origin taken off. */
function urlsIn(html: string): string[] {
  const linked = [...html.matchAll(/\s(?:href|src)="(?<url>[^"]*)"/gu)].map((m) => m.groups?.["url"] ?? "");
  const meta = [...html.matchAll(/\scontent="(?<url>[^"]*)"/gu)].map((m) => m.groups?.["url"] ?? "");
  return [...linked, ...meta.filter((url) => url.startsWith(`${siteOrigin}/`))].map((url) =>
    url.startsWith(`${siteOrigin}/`) ? url.slice(siteOrigin.length) : url,
  );
}

const problems: string[] = [];
const pages = htmlFiles(root);

for (const page of pages) {
  const html = readFileSync(page, "utf8");
  const name = `/${relative(root, page).replaceAll("\\", "/")}`;

  const h1s = html.match(/<h1[\s>]/gu)?.length ?? 0;
  if (h1s !== 1) problems.push(`${name}: has ${h1s} <h1> elements, wants 1`);

  const size = { js: 0, css: 0 };
  for (const url of urlsIn(html)) {
    if (/^(?:[a-z]+:|\/\/)/iu.test(url)) continue;
    const [path = "", hash] = url.split("#");
    const target = path === "" ? page : fileFor(path.startsWith("/") ? path : join(name, "..", path));
    if (target === undefined) {
      problems.push(`${name}: ${url} doesn't exist`);
      continue;
    }
    if (
      hash !== undefined &&
      hash !== "" &&
      target.endsWith(".html") &&
      !idsIn(readFileSync(target, "utf8")).has(hash)
    ) {
      problems.push(`${name}: ${url} has no element with id "${hash}"`);
    }
    if (target.endsWith(".js")) size.js += gzipped(target);
    if (target.endsWith(".css")) size.css += gzipped(target);
  }
  for (const kind of ["js", "css"] as const) {
    if (size[kind] > budget[kind]) {
      problems.push(`${name}: loads ${size[kind]} B of gzipped ${kind}, over the ${budget[kind]} B budget`);
    }
  }
  console.log(
    `${name}: ${(size.js / 1024).toFixed(1)} KB js, ${(size.css / 1024).toFixed(1)} KB css (gzipped)`,
  );
}

if (problems.length > 0) {
  for (const problem of problems) console.error(`${root}: ${problem}`);
  process.exit(1);
}
console.log(`${root}: ${pages.length} pages ok`);
