// What a page tells browsers, crawlers and link previews: its description, canonical URL, Open
// Graph and Twitter cards, icons and the browser's theme colour. The files it names are written
// by siteFiles() in src/server.tsx.
import type { Page } from "../pages.tsx";
import { absoluteUrl } from "../lib/site.ts";
import { resolveTheme } from "../lib/theme/resolve.ts";
import { defaultTheme, modes } from "../lib/theme/themes.ts";

export function Meta({ page, title }: { page: Page; title: string }) {
  const url = page.noindex === true ? undefined : absoluteUrl(page.path);
  const image = absoluteUrl("/og.png");
  return (
    <>
      <meta name="description" content={page.description} />
      {url === undefined ? <meta name="robots" content="noindex" /> : <link rel="canonical" href={url} />}
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="AChart" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={page.description} />
      {url !== undefined && <meta property="og:url" content={url} />}
      <meta property="og:image" content={image} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content="AChart" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={page.description} />
      <meta name="twitter:image" content={image} />
      {/* The default theme's background; the page's script follows the visitor's theme. */}
      {modes.map((mode) => (
        <meta
          key={mode}
          name="theme-color"
          media={`(prefers-color-scheme: ${mode})`}
          content={resolveTheme(defaultTheme, mode).bg}
        />
      ))}
      <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      <link rel="icon" href="/icon-24.svg" type="image/svg+xml" sizes="24x24" />
      <link rel="icon" href="/icon-16.svg" type="image/svg+xml" sizes="16x16" />
      <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    </>
  );
}
