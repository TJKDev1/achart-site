// The renderer is loaded at run time (by Vite in dev, from .ssr/ after a build), so its type has
// to be checked rather than asserted.
import type * as Server from "../src/server.tsx";

export type ServerModule = typeof Server;

const functions = ["findPage", "render", "scriptsOf", "siteFiles"] as const;

export function asServerModule(module: unknown): ServerModule {
  if (typeof module !== "object" || module === null) throw new TypeError("the renderer is not a module");
  for (const name of functions) {
    if (typeof Reflect.get(module, name) !== "function") throw new TypeError(`the renderer has no ${name}()`);
  }
  if (!Array.isArray(Reflect.get(module, "pages"))) throw new TypeError("the renderer has no pages");
  const builds: unknown = Reflect.get(module, "builds");
  if (typeof builds !== "object" || builds === null) throw new TypeError("the renderer has no builds");
  // Checked above: the module has every export ServerModule names.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- shape checked field by field
  return module as ServerModule;
}
