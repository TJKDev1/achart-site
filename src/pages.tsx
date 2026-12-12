// Every page on the site. A page's path ends in "/" and becomes dist/<path>/index.html.
import type { VNode } from "preact";
import { Home } from "./pages/Home.tsx";

export interface Page {
  path: string;
  /** The tab title; the layout adds " · AChart" except on the home page. */
  title: string;
  description: string;
  /** Client entries in src/client this page loads, on top of `base`. */
  scripts?: string[];
  body: () => VNode;
}

export const pages: Page[] = [
  {
    path: "/",
    title: "AChart",
    description: "Free, open-source desktop charting and trading.",
    scripts: ["src/client/home.ts"],
    body: Home,
  },
];
