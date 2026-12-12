import { setThemeState, themeState } from "../../browser/theme-store.ts";
import { isMode, isThemeId } from "../../lib/theme/themes.ts";
import { $, onButton, press, type Home } from "./context.ts";
import type { CodePart } from "../../lib/code.ts";
import { themeFileExcerpt } from "../../lib/home.ts";

function codeNodes(parts: readonly CodePart[]): Array<Node | string> {
  return parts.map(([text, kind]) => {
    if (!kind) return text;
    const span = document.createElement("span");
    span.className = kind;
    span.textContent = text;
    return span;
  });
}

export function initCustomize(home: Home): void {
  const section = $("[data-section=customize]");
  const swatches = $("[data-swatches]", section);
  const redUp = $('[data-switch="red-up"]', section);
  // Which customization levels the visitor has tried; each lights up on the scale.
  const touched = new Set<number>();
  const touch = (level: number) => {
    touched.add(level);
    for (const el of section.querySelectorAll<HTMLElement>("[data-lv]")) {
      el.classList.toggle("hit", touched.has(Number(el.dataset.lv)));
    }
  };

  home.chart("custom", { volume: true, ma: true, pane: "none" }, { barPx: 8, topMin: 16, rightPad: 4 });

  // Theme buttons anywhere on the page (the hero's bar and the list here) switch the whole site.
  onButton(document, "[data-set-theme]", (b) => {
    if (!isThemeId(b.dataset.setTheme)) return;
    touch(1);
    setThemeState({ theme: b.dataset.setTheme });
  });
  onButton(section, "[data-set-mode]", (b) => {
    if (!isMode(b.dataset.setMode)) return;
    touch(0);
    setThemeState({ mode: b.dataset.setMode });
  });
  onButton(section, "[data-body]", (b) => {
    touch(0);
    home.look.hollow = b.dataset.body === "hollow";
    home.restyle();
  });
  onButton(section, '[data-switch="red-up"]', () => {
    touch(0);
    home.look.redUp = !home.look.redUp;
    home.restyle();
  });

  home.onRestyle(() => {
    const { theme, mode } = themeState();
    const { hollow, redUp: red } = home.look;
    press("[data-set-theme]", (b) => b.dataset.setTheme === theme);
    press("[data-set-mode]", (b) => b.dataset.setMode === mode, section);
    press("[data-body]", (b) => (b.dataset.body === "hollow") === hollow, section);
    redUp.setAttribute("aria-checked", String(red));
    swatches.classList.toggle("hollow", hollow);
    swatches.classList.toggle("red-up", red);
    $("[data-fname]", section).textContent = `${theme}.json`;
    $("[data-json]", section).replaceChildren(...codeNodes(themeFileExcerpt(theme, mode, hollow)));
  });
}
