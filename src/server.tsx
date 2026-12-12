// Renders a page to HTML. The dev server calls this on each request; the build calls it once
// per page (scripts/prerender.ts). Pages ship no Preact: it only runs here.
import { render as renderToString } from "preact-render-to-string";
import { Layout } from "./components/Layout.tsx";
import { pages, type Page } from "./pages.tsx";

export interface Assets {
  styles: string[];
  scripts: string[];
}

export { pages };

/** The client entries a page loads: `base` first, then its own. */
export function scriptsOf(page: Page): string[] {
  return ["src/client/base.ts", ...(page.scripts ?? [])];
}

export function findPage(pathname: string): Page | undefined {
  const path = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return pages.find((page) => page.path === path);
}

export function render(page: Page, assets: Assets): string {
  return `<!doctype html>${renderToString(<Layout page={page} assets={assets} />)}`;
}
