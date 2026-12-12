// Loaded on every page: the theme stylesheet, the shared styles, and the mode controls.
import "virtual:achart-themes.css";
import "../styles/base.css";
import { watchMenu } from "../browser/menu.ts";
import { followThemeColor } from "../browser/theme-color.ts";
import { onThemeChange, savedMode, setThemeState, themeState } from "../browser/theme-store.ts";
import { hashChoice } from "../lib/theme/ids.ts";

const toggle = document.querySelector<HTMLButtonElement>("[data-mode-toggle]");
const labelToggle = () => {
  const label = themeState().mode === "dark" ? "Light mode" : "Dark mode";
  toggle?.setAttribute("aria-label", label);
  if (toggle !== null) toggle.title = label;
};
toggle?.addEventListener("click", () => {
  setThemeState({ mode: themeState().mode === "dark" ? "light" : "dark" });
});
onThemeChange(labelToggle);
labelToggle();
followThemeColor();
watchMenu();

// #light, #dark and theme ids in the URL apply without being saved.
addEventListener("hashchange", () => {
  setThemeState(hashChoice(location.hash), { persist: false });
});

// Follow the system setting until the visitor picks a mode.
matchMedia("(prefers-color-scheme: light)").addEventListener("change", (e) => {
  if (savedMode() !== null || hashChoice(location.hash).mode !== undefined) return;
  setThemeState({ mode: e.matches ? "light" : "dark" }, { persist: false });
});
