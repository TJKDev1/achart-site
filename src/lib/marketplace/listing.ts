// What every sample listing shares.
import type { Price } from "./types.ts";

/** Every listing is free for now. */
export const free: Price = "free";
export const source = (author: string, repo: string) => `https://example.org/${author}/${repo}`;
