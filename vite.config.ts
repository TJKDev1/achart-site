import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { extname, join } from "node:path";
import { defineConfig, type Plugin, type ViteDevServer } from "vite";
import { asServerModule } from "./scripts/server-module.ts";
import { buildOf, entriesOf, outDirOf } from "./src/lib/build.ts";
import { themeStylesheet } from "./src/lib/theme/css.ts";

// Every file in src/client is an entry: pages name the ones they need (src/pages.tsx). The
// coming-soon build (`--mode soon`) bundles only its own (entriesOf in src/lib/build.ts).
const clientEntries = Object.fromEntries(
  readdirSync("src/client")
    .filter((name) => name.endsWith(".ts"))
    .map((name) => [name.slice(0, -".ts".length), `src/client/${name}`]),
);

const contentTypes: Record<string, string> = {
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
};

async function renderInDev(
  server: ViteDevServer,
  req: IncomingMessage,
  res: ServerResponse,
): Promise<boolean> {
  const url = new URL(req.url ?? "/", "http://localhost");
  const renderer = asServerModule(await server.ssrLoadModule("/src/server.tsx"));
  const file = renderer.siteFiles().find((site) => site.path === url.pathname);
  if (file !== undefined) {
    res.setHeader("content-type", contentTypes[extname(file.path)] ?? "application/octet-stream");
    res.end(file.body());
    return true;
  }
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

// `virtual:achart-themes.css`: the custom properties of every theme and mode, written from the
// theme files (src/lib/theme/css.ts). base.ts imports it, so it's part of every page's CSS.
function themeStyles(): Plugin {
  const id = "virtual:achart-themes.css";
  const resolved = `\0${id}`;
  return {
    name: "achart-theme-styles",
    resolveId: (source) => (source === id ? resolved : undefined),
    load: (source) => (source === resolved ? themeStylesheet() : undefined),
  };
}

// `vite preview` serves dist/ (or `--outDir dist-soon`) the way a static host does: /docs/ is dist/docs/index.html, /docs
// redirects to /docs/, and an address with no file gets dist/404.html. With appType "custom",
// Vite serves no HTML by itself.
function pagesInPreview(): Plugin {
  return {
    name: "achart-pages-preview",
    configurePreviewServer(server) {
      const outDir = server.config.build.outDir;
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url ?? "/", "http://localhost");
        const hasIndex = existsSync(join(outDir, url.pathname, "index.html"));
        if (url.pathname.endsWith("/")) {
          if (hasIndex) req.url = `${url.pathname}index.html${url.search}`;
        } else if (hasIndex) {
          res.statusCode = 301;
          res.setHeader("location", `${url.pathname}/${url.search}`);
          res.end();
          return;
        }
        const target = join(outDir, url.pathname);
        if (!hasIndex && !(existsSync(target) && statSync(target).isFile())) {
          const notFound = join(outDir, "404.html");
          res.statusCode = 404;
          if (existsSync(notFound)) {
            res.setHeader("content-type", "text/html; charset=utf-8");
            res.end(readFileSync(notFound));
          } else {
            res.end();
          }
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig(({ isSsrBuild = false, mode }) => {
  const build = buildOf(mode);
  return {
    appType: "custom",
    oxc: { jsx: { runtime: "automatic", importSource: "preact" } },
    plugins: [themeStyles(), pagesInDev(), pagesInPreview()],
    build: isSsrBuild
      ? { emptyOutDir: true }
      : {
          outDir: outDirOf(build),
          manifest: true,
          rolldownOptions: { input: entriesOf(build, clientEntries) },
        },
  };
});
