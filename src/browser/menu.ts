// The narrow header's menu, a <details> that works without a script. With one, Escape closes it
// and gives focus back to its button, and choosing a link or clicking elsewhere closes it.
export function watchMenu(): void {
  const menu = document.querySelector<HTMLDetailsElement>("[data-menu]");
  const button = menu?.querySelector("summary");
  if (!menu || !button) return;
  menu.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !menu.open) return;
    menu.open = false;
    button.focus();
  });
  menu.addEventListener("click", (e) => {
    if (e.target instanceof Element && e.target.closest("a") !== null) menu.open = false;
  });
  document.addEventListener("click", (e) => {
    if (menu.open && e.target instanceof Node && !menu.contains(e.target)) menu.open = false;
  });
}
