import { Logo } from "./Logo.tsx";

const nav = [
  { href: "/#charting", label: "Features" },
  { href: "/#trading", label: "Trading" },
  { href: "/marketplace/", label: "Marketplace" },
  { href: "/docs/", label: "Docs" },
  { href: "https://github.com/TJKDev1/achart-app", label: "Source" },
];

export function Header() {
  return (
    <header class="top">
      <a href="/" class="top-logo" aria-label="AChart home">
        <Logo />
      </a>
      <nav class="nav" aria-label="Main">
        {nav.map((item) => (
          <a key={item.href} href={item.href}>
            {item.label}
          </a>
        ))}
      </nav>
      <span class="push" />
      <button class="iconbtn" type="button" data-mode-toggle aria-label="Light or dark">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          <circle cx="12" cy="12" r="8" />
          <path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor" />
        </svg>
      </button>
      <a class="btn btn-primary" href="/download/">
        Download
      </a>
    </header>
  );
}
