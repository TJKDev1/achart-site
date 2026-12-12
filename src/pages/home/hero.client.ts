import { menuButton } from "../../browser/menu-button.ts";
import { watchHeader } from "../../browser/header.ts";
import {
  downloadLabel,
  downloadUrl,
  heroInstaller,
  menuGroups,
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
  const os = desktopOs(navigator.userAgent);
  const main = $("[data-dl]", hero);
  main.dataset.os = os ?? "";
  $("[data-dl-label]", main).textContent = downloadLabel(release, os);
  const installer = heroInstaller(release, os);
  if (installer) {
    main.setAttribute("href", downloadUrl(release, installer));
    main.setAttribute("download", "");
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
  const menu = buildMenu(menuGroups(release, os));
  button.setAttribute("aria-controls", menu.id);
  more.replaceWith(button, menu);
  menuButton(button, menu);
}

function el(tag: string, className: string, text = ""): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function menuItem(href: string, file: boolean): HTMLAnchorElement {
  const link = document.createElement("a");
  link.className = "dlm-item";
  link.href = href;
  link.role = "menuitem";
  link.tabIndex = -1;
  if (file) link.setAttribute("download", "");
  return link;
}

function buildMenu(groups: MenuGroup[]): HTMLElement {
  const menu = el("div", "dlm");
  menu.id = "dl-menu";
  menu.role = "menu";
  menu.ariaLabel = "Other downloads";
  menu.hidden = true;
  for (const group of groups) {
    const box = el("div", "dlm-group");
    box.role = "group";
    box.ariaLabel = group.os;
    const label = el("div", "dlm-os", group.os);
    label.ariaHidden = "true";
    box.append(label);
    for (const item of group.items) {
      const link = menuItem(item.href, item.file);
      link.append(
        el("span", "fmt", item.format),
        el("span", "chip", item.arch),
        el("span", "size num", item.size),
      );
      box.append(link);
    }
    menu.append(box);
  }
  const rule = el("div", "dlm-rule");
  rule.role = "separator";
  const all = menuItem("/download/", false);
  all.textContent = "All downloads";
  menu.append(rule, all);
  return menu;
}
