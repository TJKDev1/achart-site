import { readdirSync } from "node:fs";
import { defineConfig, type Plugin, type ViteDevServer } from "vite";
import type * as Server from "./src/server.tsx";

// Every file in src/client is an entry: pages name the ones they need (src/pages.ts).
const clientEntries = Object.fromEntries(
  readdirSync("src/client")
    .filter((name) => name.endsWith(".ts"))
    .map((name) => [name.replace(/\.ts$/, ""), `src/client/${name}`]),
);

// In dev, render each page on request with the same code the build uses to prerender it.
function pagesInDev(): Plugin {
  return {
    name: "achart-pages-dev",
    apply: "serve",
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        try {
          const url = new URL(req.url ?? "/", "http://localhost");
          const server_ = (await server.ssrLoadModule("/src/server.tsx")) as typeof Server;
          const page = server_.findPage(url.pathname);
          if (!page) return next();
          const html = server_.render(page, {
            styles: [],
            scripts: server_.scriptsOf(page).map((entry) => `/${entry}`),
          });
          res.setHeader("content-type", "text/html; charset=utf-8");
          res.end(await server.transformIndexHtml(url.pathname, html));
        } catch (error) {
          server.ssrFixStacktrace(error as Error);
          next(error);
        }
      });
    },
  };
}

export default defineConfig(({ isSsrBuild }) => ({
  appType: "custom",
  oxc: { jsx: { runtime: "automatic", importSource: "preact" } },
  plugins: [pagesInDev()],
  build: isSsrBuild
    ? { emptyOutDir: true }
    : { manifest: true, rolldownOptions: { input: clientEntries } },
}));
