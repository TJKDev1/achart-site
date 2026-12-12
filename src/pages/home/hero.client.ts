import { menuButton } from "../../browser/menu-button.ts";
import { watchHeader } from "../../browser/header.ts";
import {
  downloadLabel,
  downloadUrl,
  heroInstaller,
  menuGroups,
  menuNote,
  versionLine,
  type MenuGroup,
} from "../../lib/download.ts";
import { desktopOs } from "../../lib/os.ts";
import { release } from "../../lib/release.ts";
import { $, type Home } from "./context.ts";

export function initHero(home: Home): void {
  const hero = $("[data-hero]");
  home.chart("hero", { volume: true, ma: true }, { barPx: 13, topMin: 76, rightPad: 10, frameTop: 64 });
  watchHeader(hero);

  // The main button downloads the visitor's default installer once it's out; otherwise it leads
  // to the download page, as it does without JavaScript. The chevron opens every other installer.
  const os = desktopOs(navigator.userAgent, navigator.maxTouchPoints);
  const main = $("[data-dl]", hero);
  main.dataset.os = os ?? "";
  $("[data-dl-label]", main).textContent = downloadLabel(release, os);
  const installer = heroInstaller(release, os);
  if (installer) {
    main.setAttribute("href", downloadUrl(release, installer));
    $("[data-dl-line]", hero).textContent = versionLine(release, installer);
  }

  const more = $("[data-dl-more]", hero);
  const button = document.createElement("button");
  button.type = "button";
  button.className = more.className;
  button.ariaLabel = more.ariaLabel;
  button.ariaHasPopup = "menu";
  button.ariaExpanded = "false";
  button.append(...more.childNodes);
  const popup = buildPopup(menuGroups(release, os), menuNote(release));
  button.setAttribute("aria-controls", "dl-menu");
  more.replaceWith(button, popup);
  menuButton(button, popup);
}

function el(tag: string, className: string, text = ""): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

// No `download` attribute: browsers ignore it on another origin, and GitHub serves release files
// as attachments anyway.
function menuItem(href: string): HTMLAnchorElement {
  const link = document.createElement("a");
  link.className = "dlm-item";
  link.href = href;
  link.role = "menuitem";
  link.tabIndex = -1;
  return link;
}

// The note sits outside the menu, which may hold only items, groups and separators; the menu
// points at it with aria-describedby.
function buildPopup(groups: MenuGroup[], note: string | undefined): HTMLElement {
  const popup = el("div", "dlm");
  popup.hidden = true;
  const menu = el("div", "dlm-menu");
  menu.id = "dl-menu";
  menu.role = "menu";
  menu.ariaLabel = "Other downloads";
  if (note !== undefined) {
    const line = el("div", "dlm-note", note);
    line.id = "dl-menu-note";
    menu.setAttribute("aria-describedby", line.id);
    popup.append(line);
  }
  for (const group of groups) {
    const box = el("div", "dlm-group");
    box.role = "group";
    box.ariaLabel = group.os;
    const label = el("div", "dlm-os", group.os);
    label.ariaHidden = "true";
    box.append(label);
    for (const item of group.items) {
      const link = menuItem(item.href);
      link.append(el("span", "fmt", item.format), el("span", "chip", item.arch));
      if (item.size !== undefined) link.append(el("span", "size num", item.size));
      box.append(link);
    }
    menu.append(box);
  }
  const rule = el("div", "dlm-rule");
  rule.role = "separator";
  const all = menuItem("/download/");
  all.textContent = "All downloads";
  menu.append(rule, all);
  popup.append(menu);
  return popup;
}
