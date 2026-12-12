// The marketplace's sample listings. The marketplace opens with milestone A6 (achart-app
// VISION §7); until then the site shows these made-up items, marked as a preview. Authors are
// made-up handles, hosts use example domains, and no exchange appears.
import { codeItems } from "./code-items.ts";
import { dataItems } from "./data-items.ts";
import { themeItems } from "./themes.ts";
import type { Item } from "./types.ts";

export const catalogue: readonly Item[] = [...themeItems, ...dataItems, ...codeItems];
