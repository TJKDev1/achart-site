import { readdirSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { defineConfig, type Plugin, type ViteDevServer } from "vite";
import { asServerModule } from "./scripts/server-module.ts";

// Every file in src/client is an entry: pages name the ones they need (src/pages.tsx).
const clientEntries = Object.fromEntries(
  readdirSync("src/client")
    .filter((name) => name.endsWith(".ts"))
    .map((name) => [name.slice(0, -".ts".length), `src/client/${name}`]),
);

async function renderInDev(
  server: ViteDevServer,
  req: IncomingMessage,
  res: ServerResponse,
): Promise<boolean> {
  const url = new URL(req.url ?? "/", "http://localhost");
  const renderer = asServerModule(await server.ssrLoadModule("/src/server.tsx"));
  const page = renderer.findPage(url.pathname);
  if (page === undefined) return false;
  const html = renderer.render(page, {
    styles: [],
    scripts: renderer.scriptsOf(page).map((entry) => `/${entry}`),
  });
  res.setHeader("content-type", "text/html; charset=utf-8");
  res.end(await server.transformIndexHtml(url.pathname, html));
  return true;
}

// In dev, render each page on request with the same code the build uses to prerender it.
function pagesInDev(): Plugin {
  return {
    name: "achart-pages-dev",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        void (async () => {
          try {
            if (!(await renderInDev(server, req, res))) next();
          } catch (error) {
            if (error instanceof Error) server.ssrFixStacktrace(error);
            next(error);
          }
        })();
      });
    },
  };
}

export default defineConfig(({ isSsrBuild = false }) => ({
  appType: "custom",
  oxc: { jsx: { runtime: "automatic", importSource: "preact" } },
  plugins: [pagesInDev()],
  build: isSsrBuild ? { emptyOutDir: true } : { manifest: true, rolldownOptions: { input: clientEntries } },
}));
