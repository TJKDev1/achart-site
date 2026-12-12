// The download page: puts the visitor's platform first.
import "../styles/download.css";
import { detectOs } from "../lib/os.ts";

const plats = document.querySelector<HTMLElement>("[data-plats]");
const os = detectOs(navigator.userAgent);
const card = plats?.querySelector<HTMLElement>(`[data-os="${os}"]`);
if (plats && card) {
  plats.prepend(card);
  plats.dataset.detected = "";
}
