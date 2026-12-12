// Runs a menu button (the WAI-ARIA menu button pattern): `button` shows `popup`, which holds the
// menu, and focuses its first [role=menuitem]. The arrow keys, Home and End move between the
// items (menuMove in src/lib/menu.ts picks which), Escape closes the menu and returns focus to
// the button, and Tab, a click outside or choosing an item closes it. A click on a group's label
// or the note leaves it open.
import { menuMove } from "../lib/menu.ts";

export function menuButton(button: HTMLButtonElement, popup: HTMLElement): void {
  const items = [...popup.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  let isOpen = false;
  const open = (focus: number) => {
    isOpen = true;
    popup.hidden = false;
    button.setAttribute("aria-expanded", "true");
    items[focus]?.focus();
  };
  const close = (refocus: boolean) => {
    isOpen = false;
    popup.hidden = true;
    button.setAttribute("aria-expanded", "false");
    if (refocus) button.focus();
  };

  button.addEventListener("click", () => {
    if (isOpen) close(false);
    else open(0);
  });
  button.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close(false);
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    open(event.key === "ArrowDown" ? 0 : items.length - 1);
  });
  popup.addEventListener("keydown", (event) => {
    if (event.key === "Escape" || event.key === "Tab") {
      close(event.key === "Escape");
      return;
    }
    const current = items.findIndex((item) => item === document.activeElement);
    const next = menuMove(event.key, current, items.length);
    if (next === undefined) return;
    event.preventDefault();
    items[next]?.focus();
  });
  popup.addEventListener("click", (event) => {
    const target = event.target;
    if (target instanceof Element && target.closest('[role="menuitem"]') !== null) close(true);
  });
  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!isOpen || !(target instanceof Node)) return;
    if (!popup.contains(target) && !button.contains(target)) close(false);
  });
}
