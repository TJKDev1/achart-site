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

// Read every source before touching content/docs, so a missing checkout or file stops the sync
// with the old copies still in place.
const read = copies.flatMap(({ repo, from, files, to }) => {
  const dir = join(root, repo, from);
  const names =
    files ??
    readdirSync(dir)
      .filter((name) => name.endsWith(".md"))
      .toSorted();
  if (names.length === 0) throw new Error(`${dir} has no .md files to copy`);
  return names.map((name) => ({
    file: `${to}/${name.toLowerCase()}`,
    repo,
    path: `${from}/${name}`,
    text: readFileSync(join(dir, name), "utf8").replaceAll("\r\n", "\n"),
  }));
});

for (const { to } of copies) {
  rmSync(join("content/docs", to), { recursive: true, force: true });
  mkdirSync(join("content/docs", to), { recursive: true });
}
for (const { file, repo, path, text } of read) {
  writeFileSync(join("content/docs", file), text);
  console.log(`${repo}/${path} -> content/docs/${file}`);
}
const sources = read.map(({ file, repo, path }) => ({ file, repo, path }));
writeFileSync("content/docs/build/sources.json", `${JSON.stringify(sources, null, 2)}\n`);
