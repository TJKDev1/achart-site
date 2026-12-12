export type Os = "Windows" | "macOS" | "Linux";
export const operatingSystems: readonly Os[] = ["Windows", "macOS", "Linux"];

/**
 * The visitor's desktop OS if the user agent names one, or undefined on a phone, a tablet,
 * ChromeOS or anything else. iPadOS can say "Macintosh" too, so a tablet may pass as a Mac.
 */
export function desktopOs(userAgent: string): Os | undefined {
  if (/Android|iPhone|iPad|iPod|CrOS/u.test(userAgent)) return undefined;
  if (userAgent.includes("Windows")) return "Windows";
  if (userAgent.includes("Macintosh")) return "macOS";
  if (/Linux|X11/u.test(userAgent)) return "Linux";
  return undefined;
}

/**
 * The OS to offer first, a best guess: the desktop OS the user agent names, Linux on ChromeOS
 * (it runs Linux apps), and Windows otherwise.
 */
export function detectOs(userAgent: string): Os {
  return desktopOs(userAgent) ?? (userAgent.includes("CrOS") ? "Linux" : "Windows");
}
