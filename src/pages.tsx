// Every page on the site. A page's path ends in "/" and becomes dist/<path>/index.html.
import type { VNode } from "preact";
import { Docs } from "./pages/Docs.tsx";
import { Download } from "./pages/Download.tsx";
import { Home } from "./pages/Home.tsx";
import { Marketplace } from "./pages/Marketplace.tsx";
import { Neutrality } from "./pages/Neutrality.tsx";

export interface Page {
  path: string;
  /** The tab title; the layout adds " · AChart" except on the home page. */
  title: string;
  description: string;
  /** Client entries in src/client this page loads, on top of `base`. */
  scripts?: string[];
  /**
   * The page opens on a full-bleed hero the header floats over (see Header). The page's script
   * must call `watchHeader` from src/browser/header.ts.
   */
  overlayHeader?: boolean;
  body: () => VNode;
}

export const pages: Page[] = [
  {
    path: "/",
    title: "AChart",
    description: "Free, open-source desktop charting and trading.",
    scripts: ["src/client/home.ts"],
    overlayHeader: true,
    body: Home,
  },
  {
    path: "/download/",
    title: "Download",
    description: "AChart for Windows, macOS and Linux.",
    body: Download,
  },
  {
    path: "/marketplace/",
    title: "Marketplace",
    description: "Themes, presets, layouts, scripts and plugins for AChart.",
    body: Marketplace,
  },
  { path: "/docs/", title: "Docs", description: "Using AChart and building for it.", body: Docs },
  {
    path: "/neutrality/",
    title: "Neutrality",
    description: "No exchange or broker pays for a place in AChart.",
    body: Neutrality,
  },
];
