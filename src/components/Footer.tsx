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
      ["ChartScript", "/#script"],
      ["Plugins", "/#plugins"],
      ["Marketplace", "/marketplace/"],
    ],
  },
  {
    title: "Project",
    links: [
      ["Source", "https://github.com/TJKDev1/achart-app"],
      ["Docs", "/docs/"],
      ["Neutrality", "/neutrality/"],
    ],
  },
] as const;

export function Footer() {
  return (
    <footer class="foot">
      <div class="wrap">
        <div class="fgrid">
          <div>
            <a href="/" class="foot-logo" aria-label="AChart home">
              <Logo />
            </a>
          </div>
          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2>{column.title}</h2>
              {column.links.map(([label, href]) => (
                <a key={label} href={href}>
                  {label}
                </a>
              ))}
            </nav>
          ))}
        </div>
        <div class="fbase">
          <span>GPL-3.0</span>
          <span>No exchange pays for a place.</span>
        </div>
      </div>
    </footer>
  );
}
