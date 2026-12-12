import { inSection } from "../lib/site.ts";
import { Logo } from "./Logo.tsx";
import { MoonIcon, SunIcon } from "./icons.tsx";

const nav = [
  { href: "/#charting", label: "Features" },
  { href: "/#trading", label: "Trading" },
  { href: "/marketplace/", label: "Marketplace" },
  { href: "/docs/", label: "Docs" },
  { href: "https://github.com/TJKDev1/achart-app", label: "Source" },
];

/**
 * `path` is the page's, to mark the section it's in. `overlay`: the header floats over a
 * full-bleed hero, quiet until the page scrolls and without its Download button until the hero's
 * own has scrolled away (src/browser/header.ts runs it).
 */
function Links({ path }: { path: string }) {
  return (
    <>
      {nav.map((item) => (
        <a key={item.href} href={item.href} aria-current={inSection(path, item.href) ? "page" : undefined}>
          {item.label}
        </a>
      ))}
    </>
  );
}

export function Header({ path, overlay = false }: { path: string; overlay?: boolean }) {
  return (
    <header class={overlay ? "top top-overlay" : "top"} data-header>
      <a href="/" class="top-logo" aria-label="AChart home">
        <Logo />
      </a>
      <nav class="nav" aria-label="Main">
        <Links path={path} />
      </nav>
      <span class="push" />
      {/* Narrow screens: the same links behind a disclosure, which opens without a script too
          (src/browser/menu.ts adds Escape and closing on a link). */}
      <details class="menu" data-menu>
        <summary class="btn btn-quiet">Menu</summary>
        <nav class="menu-links" aria-label="Main">
          <Links path={path} />
        </nav>
      </details>
      <button class="iconbtn" type="button" data-mode-toggle data-needs-js aria-label="Light or dark mode">
        <SunIcon class="i-sun" />
        <MoonIcon class="i-moon" />
      </button>
      <a class="btn btn-primary" href="/download/" data-dl-short>
        Download
      </a>
    </header>
  );
}
