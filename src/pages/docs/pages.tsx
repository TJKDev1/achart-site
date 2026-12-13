// The docs' pages for the registry in src/pages.tsx: the docs home and one page per Markdown file.
import { Docs } from "../Docs.tsx";
import { docs, nav, order } from "./content.ts";
import { DocPage } from "./DocPage.tsx";

const scripts = ["src/client/docs.ts"];

export const docsPages = [
  { path: "/docs/", title: "Docs", description: "Using AChart and building for it.", scripts, body: Docs },
  ...docs.map((doc) => ({
    path: doc.path,
    title: doc.rendered.title,
    description: doc.rendered.description,
    scripts,
    body: () => <DocPage doc={doc} nav={nav} order={order} />,
  })),
];
