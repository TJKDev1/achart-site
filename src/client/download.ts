// The download page: puts the visitor's platform first and marks it, when the user agent names
// a desktop OS.
import "../styles/download.css";
import { desktopOs } from "../lib/os.ts";

const plats = document.querySelector<HTMLElement>("[data-plats]");
const os = desktopOs(navigator.userAgent, navigator.maxTouchPoints);
const card = os === undefined ? null : plats?.querySelector<HTMLElement>(`[data-os="${os}"]`);
if (plats && card) {
  plats.prepend(card);
  plats.dataset.detected = "";
}
