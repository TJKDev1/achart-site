// Keeps the browser's theme colour (<meta name="theme-color">, see Meta.tsx) on the page's
// background once the visitor picks a theme or mode the build couldn't know.
//
// Before this runs, the browser picks the meta whose media matches the system scheme, which is
// right for a visitor who follows it. After, both metas hold the background the page shows, so
// whichever the browser picks is right: a visitor who chose a mode keeps it when the system
// scheme flips, and for one who follows the system, base.ts switches the mode, which fires
// onThemeChange and runs this again.
import { onThemeChange } from "./theme-store.ts";

export function followThemeColor(): void {
  const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
  const update = () => {
    const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
    if (bg === "") return;
    for (const meta of metas) meta.content = bg;
  };
  onThemeChange(update);
  update();
}
