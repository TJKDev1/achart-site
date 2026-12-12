// Loaded on every page: the shared styles and the light/dark toggle.
import "../styles/base.css";

const root = document.documentElement;

document.querySelector("[data-mode-toggle]")?.addEventListener("click", () => {
  const mode = root.dataset.mode === "light" ? "dark" : "light";
  root.dataset.mode = mode;
  localStorage.setItem("achart-mode", mode);
  root.dispatchEvent(new CustomEvent("achart:mode", { detail: mode }));
});
