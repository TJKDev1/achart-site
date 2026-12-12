// Runs a menu button (the WAI-ARIA menu button pattern): `button` opens `menu` and focuses its
// first [role=menuitem]. The arrow keys, Home and End move between the items, Escape closes the
// menu and returns focus to the button, and Tab, a click outside or choosing an item closes it.
import { menuMove } from "../lib/menu.ts";

export function menuButton(button: HTMLButtonElement, menu: HTMLElement): void {
  const items = [...menu.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  let isOpen = false;
  const open = (focus: number) => {
    isOpen = true;
    menu.hidden = false;
    button.setAttribute("aria-expanded", "true");
    items[focus]?.focus();
  };
  const close = (refocus: boolean) => {
    isOpen = false;
    menu.hidden = true;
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
  menu.addEventListener("keydown", (event) => {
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
  menu.addEventListener("click", () => {
    close(true);
  });
  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!isOpen || !(target instanceof Node)) return;
    if (!menu.contains(target) && !button.contains(target)) close(false);
  });
}
