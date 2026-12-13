import type { Assets } from "../server.tsx";
import type { Page } from "../pages.tsx";
import { themeBootstrap } from "../lib/theme/bootstrap.ts";
import { Header } from "./Header.tsx";
import { Footer } from "./Footer.tsx";
import { Meta } from "./Meta.tsx";

// Runs before first paint so the page never flashes the wrong theme or mode.
const bootstrap = themeBootstrap();

// Without JavaScript: nothing turns an overlay header solid on scroll, so keep it solid, and
// controls marked `data-needs-js` would do nothing, so hide them. (Hiding them here rather than
// showing them from a script keeps the page from shifting when the script runs.)
const noScript = `<style>${[
  ".top-overlay{background:var(--bg);border-bottom-color:var(--divider)}",
  ".top-overlay [data-dl-short]{visibility:visible}",
  "[data-needs-js]{display:none!important}",
].join("")}</style>`;

export function Layout({ page, assets }: { page: Page; assets: Assets }) {
  // A page titled after the site alone (the home page, the coming-soon pages) keeps it as it is.
  const title = page.path === "/" || page.title === "AChart" ? page.title : `${page.title} · AChart`;
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title}</title>
        <Meta page={page} title={title} />
        <script dangerouslySetInnerHTML={{ __html: bootstrap }} />
        {assets.styles.map((href) => (
          <link key={href} rel="stylesheet" href={href} />
        ))}
        {/* After the stylesheets, so its rules win over theirs. */}
        <noscript dangerouslySetInnerHTML={{ __html: noScript }} />
        {assets.scripts.map((src) => (
          <script key={src} type="module" src={src} />
        ))}
      </head>
      <body>
        <a class="skip" href="#main">
          Skip to content
        </a>
        {page.bare !== true && <Header path={page.path} overlay={page.overlayHeader ?? false} />}
        <main id="main">{page.body()}</main>
        {page.bare !== true && <Footer />}
      </body>
    </html>
  );
}
