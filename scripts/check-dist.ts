// Checks the built site in dist/, or dist-soon/ with the argument `soon`: every internal link and
// asset resolves (including absolute URLs on the site's origin, such as the canonical link and the
// Open Graph image), every `#id` link finds its target, each page has one <h1>, the accessibility
// basics hold (see a11yProblems), and each page's JavaScript and CSS stay within budget.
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

// The text a screen reader reads from markup: an element hidden with aria-hidden says nothing
// (only an innermost one, which is all the pages use), and an image or icon says its alt or label.
const textOf = (html: string) =>
  html
    .replaceAll(/<(?<tag>[a-z]+)[^>]*\saria-hidden="true"[^>]*>[^<]*<\/\k<tag>>/gu, "")
    .replaceAll(/<(?:img|svg)[^>]*\s(?:alt|aria-label)="(?<name>[^"]*)"[^>]*>/gu, "$<name>")
    .replaceAll(/<[^>]*>/gu, "")
    .replaceAll(/&[a-z#\d]+;/giu, "x")
    .trim();
const named = (attrs: string) => /\saria-label(?:ledby)?="[^"]+"/u.test(attrs);

/**
 * What the prerendered HTML can show about accessibility: a skip link to <main id="main"> first in
 * the body, headings that start at h1 and never skip a level going down, a name on every button,
 * chart host and form field, every <canvas> either named or hidden from screen readers, no id used
 * twice, and every aria-labelledby pointing at an id on the page.
 */
function a11yProblems(html: string): string[] {
  const found: string[] = [];
  const body = html.slice(html.indexOf("<body"));
  if (!/^<body[^>]*><a class="skip" href="#main">/u.test(body)) found.push("doesn't open on the skip link");
  if (!/<main id="main"[\s>]/u.test(body)) found.push('has no <main id="main">');

  const levels = [...body.matchAll(/<h(?<n>[1-6])[\s>]/gu)].map((m) => Number(m.groups?.["n"]));
  if (levels[0] !== 1) found.push(`starts on h${levels[0] ?? "-"}, not h1`);
  for (const [i, level] of levels.entries()) {
    const before = levels[i - 1];
    if (before !== undefined && level > before + 1) found.push(`skips from h${before} to h${level}`);
  }

  for (const m of body.matchAll(/<button(?<attrs>[^>]*)>(?<inner>.*?)<\/button>/gsu)) {
    const { attrs = "", inner = "" } = m.groups ?? {};
    if (!named(attrs) && textOf(inner) === "") found.push(`has a button with no name: <button${attrs}>`);
  }
  // A canvas or a chart host (data-chart) must be named, or hidden when another says the same.
  for (const m of body.matchAll(/<(?:canvas(?<c>[^>]*)|[a-z]+(?<h>[^>]*\sdata-chart="[^"]*"[^>]*))>/gu)) {
    const attrs = m.groups?.["c"] ?? m.groups?.["h"] ?? "";
    if (!named(attrs) && !attrs.includes('aria-hidden="true"')) {
      found.push(`has a canvas or chart host neither named nor hidden: ${attrs.trim()}`);
    }
  }
  for (const m of body.matchAll(/<(?:input|select|textarea)(?<attrs>[^>]*)>/gu)) {
    const attrs = m.groups?.["attrs"] ?? "";
    const before = body.slice(0, m.index);
    const inLabel = before.lastIndexOf("<label") > before.lastIndexOf("</label>");
    if (!attrs.includes('type="hidden"') && !named(attrs) && !inLabel) {
      found.push(`has a form field with no label: ${attrs.trim()}`);
    }
  }
  const ids = [...body.matchAll(/\sid="(?<id>[^"]*)"/gu)].map((m) => m.groups?.["id"] ?? "");
  for (const [i, id] of ids.entries()) {
    if (ids.indexOf(id) !== i) found.push(`uses the id "${id}" twice`);
  }
  for (const m of body.matchAll(/\saria-labelledby="(?<refs>[^"]*)"/gu)) {
    for (const ref of (m.groups?.["refs"] ?? "").split(/\s+/u)) {
      if (!ids.includes(ref)) found.push(`has aria-labelledby="${ref}" with no such id`);
    }
  }
  for (const m of body.matchAll(/<img(?<attrs>[^>]*)>/gu)) {
    if (!/\salt="/u.test(m.groups?.["attrs"] ?? "")) found.push("has an <img> with no alt");
  }
  return found;
}

const problems: string[] = [];
const pages = htmlFiles(root);

for (const page of pages) {
  const html = readFileSync(page, "utf8");
  const name = `/${relative(root, page).replaceAll("\\", "/")}`;

  const h1s = html.match(/<h1[\s>]/gu)?.length ?? 0;
  if (h1s !== 1) problems.push(`${name}: has ${h1s} <h1> elements, wants 1`);
  for (const problem of a11yProblems(html)) problems.push(`${name}: ${problem}`);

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
