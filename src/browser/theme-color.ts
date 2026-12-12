// Keeps the browser's theme colour (<meta name="theme-color">, see Meta.tsx) on the page's
// background once the visitor picks a theme or mode the build couldn't know.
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
