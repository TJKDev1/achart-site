import type { Assets } from "../server.tsx";
import type { Page } from "../pages.tsx";
import { themeBootstrap } from "../lib/theme/bootstrap.ts";
import { Header } from "./Header.tsx";
import { Footer } from "./Footer.tsx";
import { Meta } from "./Meta.tsx";

// Runs before first paint so the page never flashes the wrong theme or mode.
const bootstrap = themeBootstrap();

export function Layout({ page, assets }: { page: Page; assets: Assets }) {
  const title = page.path === "/" ? page.title : `${page.title} · AChart`;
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
        {assets.scripts.map((src) => (
          <script key={src} type="module" src={src} />
        ))}
      </head>
      <body>
        {page.bare !== true && <Header overlay={page.overlayHeader ?? false} />}
        <main>{page.body()}</main>
        {page.bare !== true && <Footer />}
      </body>
    </html>
  );
}
