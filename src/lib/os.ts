export type Os = "Windows" | "macOS" | "Linux";
export const operatingSystems: readonly Os[] = ["Windows", "macOS", "Linux"];

/** The visitor's desktop OS, a best guess from the user agent; Windows when unsure. */
export function detectOs(userAgent: string): Os {
  if (userAgent.includes("Mac")) return "macOS";
  if (/Linux|X11/u.test(userAgent) && !userAgent.includes("Android")) return "Linux";
  return "Windows";
}
