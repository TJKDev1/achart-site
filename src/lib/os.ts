export type Os = "Windows" | "macOS" | "Linux";
export const operatingSystems: readonly Os[] = ["Windows", "macOS", "Linux"];

/**
 * The visitor's desktop OS if the user agent names one, or undefined on a phone, a tablet,
 * ChromeOS or anything else. iPadOS says "Macintosh" too, but unlike a Mac it has a touch screen,
 * so `touchPoints` (navigator.maxTouchPoints) tells them apart.
 */
export function desktopOs(userAgent: string, touchPoints: number): Os | undefined {
  if (/Android|iPhone|iPad|iPod|CrOS/u.test(userAgent)) return undefined;
  if (userAgent.includes("Windows")) return "Windows";
  if (userAgent.includes("Macintosh")) return touchPoints > 0 ? undefined : "macOS";
  if (/Linux|X11/u.test(userAgent)) return "Linux";
  return undefined;
}
