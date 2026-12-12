// Runs an overlay header (<Header overlay>): solid once the page scrolls, and its Download button
// shown once `hero` has mostly scrolled away.
export function watchHeader(hero: HTMLElement): void {
  const header = document.querySelector<HTMLElement>("[data-header]");
  if (!header) return;
  const update = () => {
    header.classList.toggle("scrolled", scrollY > 8);
    header.classList.toggle("past", scrollY > hero.offsetHeight - 140);
  };
  addEventListener("scroll", update, { passive: true });
  update();
}
