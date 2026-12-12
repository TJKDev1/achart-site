// Copies the docs for building on AChart from the repositories that own them: the ChartScript
// language from chartscript, and every guide in the engine's docs/guide. Run it after either
// changes there: `pnpm sync-docs`, with the folder holding the checkouts if it isn't "..".
// The copies are committed unchanged but for line endings, so a build never needs the other checkouts; links between
// them are fixed when the pages are rendered (src/lib/docs/links.ts), and
// content/docs/build/sources.json records where each copy came from.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2] ?? "..";

interface Copy {
  repo: string;
  /** The folder in the repository. */
  from: string;
  /** The files to copy, or every .md file in the folder. */
  files?: string[];
  /** The folder under content/docs. */
  to: string;
}

const copies: Copy[] = [
  {
    repo: "chartscript",
    from: "docs",
    files: ["LANGUAGE.md", "GRAMMAR.md", "BUILTINS.md"],
    to: "build/chartscript",
  },
  { repo: "achartengine", from: "docs/guide", to: "build/plugins" },
];

const sources: Array<{ file: string; repo: string; path: string }> = [];
for (const { repo, from, files, to } of copies) {
  const dir = join(root, repo, from);
  const names =
    files ??
    readdirSync(dir)
      .filter((name) => name.endsWith(".md"))
      .toSorted();
  const out = join("content/docs", to);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const name of names) {
    const file = `${to}/${name.toLowerCase()}`;
    const text = readFileSync(join(dir, name), "utf8").replaceAll("\r\n", "\n");
    writeFileSync(join("content/docs", file), text);
    sources.push({ file, repo, path: `${from}/${name}` });
    console.log(`${repo}/${from}/${name} -> content/docs/${file}`);
  }
}
writeFileSync("content/docs/build/sources.json", `${JSON.stringify(sources, null, 2)}\n`);
