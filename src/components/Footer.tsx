import { Logo } from "./Logo.tsx";

const columns = [
  {
    title: "App",
    links: [
      ["Download", "/download/"],
      ["Features", "/#charting"],
      ["Trading", "/#trading"],
    ],
  },
  {
    title: "Build",
    links: [
      ["Docs", "/docs/"],
      ["Marketplace", "/marketplace/"],
      ["Plugins", "/docs/#plugins"],
    ],
  },
  {
    title: "Project",
    links: [
      ["Source", "https://github.com/TJKDev1/achart-app"],
      ["Neutrality", "/neutrality/"],
    ],
  },
] as const;

export function Footer() {
  return (
    <footer class="foot">
      <Logo />
      {columns.map((column) => (
        <nav key={column.title} aria-label={column.title}>
          <h2>{column.title}</h2>
          {column.links.map(([label, href]) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
        </nav>
      ))}
    </footer>
  );
}
