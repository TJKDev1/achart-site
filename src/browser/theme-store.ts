// The visitor's theme and mode in the browser. <html data-theme data-mode> holds the current
// choice (the inline bootstrap sets it before first paint, see bootstrap.ts); localStorage keeps
// it across pages.
import {
  defaultTheme,
  isMode,
  isThemeId,
  modeStorageKey,
  themeStorageKey,
  type Mode,
  type ThemeId,
} from "../lib/theme/ids.ts";
const changeEvent = "achart:theme";

export interface ThemeState {
  theme: ThemeId;
  mode: Mode;
}

export function themeState(): ThemeState {
  const { theme, mode } = document.documentElement.dataset;
  return { theme: isThemeId(theme) ? theme : defaultTheme, mode: isMode(mode) ? mode : "dark" };
}

function store(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage can be off (private windows, blocked cookies); the choice then lasts for this page.
  }
}

export function savedMode(): Mode | null {
  try {
    const mode = localStorage.getItem(modeStorageKey);
    return isMode(mode) ? mode : null;
  } catch {
    return null;
  }
}

/**
 * Switches the whole site to a theme or mode. `persist: false` is for choices that shouldn't
 * follow the visitor to other pages, such as `#light` in the URL or the system setting.
 */
export function setThemeState(next: Partial<ThemeState>, { persist = true } = {}): void {
  const root = document.documentElement;
  const before = themeState();
  if (next.theme) {
    root.dataset.theme = next.theme;
    if (persist) store(themeStorageKey, next.theme);
  }
  if (next.mode) {
    root.dataset.mode = next.mode;
    if (persist) store(modeStorageKey, next.mode);
  }
  const after = themeState();
  if (after.theme !== before.theme || after.mode !== before.mode) {
    root.dispatchEvent(new CustomEvent<ThemeState>(changeEvent, { detail: after }));
  }
}

/** Calls `listener` after every change of theme or mode. Returns a function that stops it. */
export function onThemeChange(listener: (state: ThemeState) => void): () => void {
  const root = document.documentElement;
  const handler = () => {
    listener(themeState());
  };
  root.addEventListener(changeEvent, handler);
  return () => {
    root.removeEventListener(changeEvent, handler);
  };
}
