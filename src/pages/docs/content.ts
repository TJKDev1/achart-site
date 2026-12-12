// The docs' Markdown under content/docs/, rendered at build time. content/docs/use/ is written
// here; content/docs/build/ holds copies from chartscript and the engine (scripts/sync-docs.ts),
// listed with their origins in sources.json.
import synced from "../../../content/docs/build/sources.json";
import { type Source, sourceKey } from "../../lib/docs/links.ts";
import { renderDoc, type RenderedDoc } from "../../lib/docs/markdown.ts";
import { buildNav, docPath, navLabel, readingOrder, type SectionSpec } from "../../lib/docs/nav.ts";

const sections: SectionSpec[] = [
  { dir: "use", label: "Use AChart" },
  {
    dir: "build",
    label: "Build for AChart",
    groups: [
      { dir: "chartscript", label: "ChartScript" },
      { dir: "plugins", label: "Plugins" },
    ],
  },
];

export interface Doc {
  /** The file under content/docs/. */
  file: string;
  path: string;
  source: Source;
  /** Copied from another repository, which owns it. */
  synced: boolean;
  rendered: RenderedDoc;
}

const prefix = "../../../content/docs/";
const files = Object.entries(
  import.meta.glob<string>("../../../content/docs/**/*.md", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
).map(([key, text]) => ({ file: key.slice(prefix.length), text }));

const sourceOf = (file: string): Source =>
  synced.find((entry) => entry.file === file) ?? { repo: "achart-site", path: `content/docs/${file}` };

const pages = new Map(files.map(({ file }) => [sourceKey(sourceOf(file)), docPath(file)]));

export const docs: Doc[] = files.map(({ file, text }) => {
  const source = sourceOf(file);
  return {
    file,
    path: docPath(file),
    source: { repo: source.repo, path: source.path },
    synced: source.repo !== "achart-site",
    rendered: renderDoc(text, {
      source,
      pages,
      ...(file.startsWith("build/chartscript/") ? { codeLang: "chartscript" } : {}),
    }),
  };
});

export const nav = buildNav(
  docs.map((doc) => ({
    path: doc.path,
    label: doc.rendered.data["nav"] ?? navLabel(doc.rendered.title),
    // Synced pages keep the order sync-docs.ts copies them in.
    order: Number(doc.rendered.data["order"] ?? synced.findIndex((entry) => entry.file === doc.file)),
  })),
  sections,
);

export const order = readingOrder(nav);
