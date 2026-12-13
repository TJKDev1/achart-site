# achart-site

The website for [AChart](https://github.com/TJKDev1/achart-app), the free, open-source desktop
charting and trading app.

It's a static site: pages are TSX components rendered to HTML at build time, and each page loads
only the small TypeScript modules it needs. Preact runs only during the build.

```sh
pnpm install
pnpm dev      # http://localhost:5173
pnpm check    # types, lint, format, tests, unused code, prose
pnpm build    # static files in dist/, then link and size checks
pnpm build:soon   # only the coming-soon page, in dist-soon/
lefthook install   # once per clone: the git hooks
```

## Layout

| Path                        | What's there                                                                                                                                                  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/pages.tsx`             | Every page: its path, title, client scripts, and `overlayHeader` for a page that opens on a full-bleed hero                                                   |
| `src/pages/`                | The page bodies. `home/` holds the home page's sections: `*.tsx` markup, `*.client.ts` the browser code for each                                              |
| `src/components/`           | The layout, header (`<Header overlay>`), footer, logo, icons, `<ChartHost>` and `<Readout>`                                                                   |
| `src/client/`               | Code that runs in the browser; each file is an entry a page can name                                                                                          |
| `src/lib/`                  | Plain functions with Vitest tests: chart maths in `chart/`, themes in `theme/`, sample data in `home.ts`, the marketplace's sample listings in `marketplace/` |
| `src/browser/`              | DOM and canvas code: the chart renderer in `chart/`, thumbnails, the theme store, the overlay header                                                          |
| `src/styles/`               | CSS: `base.css` on every page (header, footer, buttons, panes, readout), one file per page on top                                                             |
| `src/brand/`, `src/themes/` | Copies of the app's logo and theme files (`pnpm sync-brand`)                                                                                                  |
| `scripts/prerender.ts`      | Writes the HTML for each page after the Vite build                                                                                                            |

### Release, origin and site files

Every fact about the current release (version, date, installers, sizes, checksums,
requirements) is in `src/lib/release.ts`; until `released` is true the site says "Not released
yet" instead of showing them, and a test holds a released release to real values. The site's
origin for canonical URLs, link previews and the sitemap is `siteOrigin` in `src/lib/site.ts`.
`siteFiles()` in `src/server.tsx` makes `sitemap.xml`, `robots.txt`, the icons and the Open Graph
image from the page registry and `src/brand` at build time; the PNGs are drawn by
`src/lib/raster.ts` and encoded by `src/lib/png.ts`. A page path ending in `.html`, such as
`/404.html`, is written as that file (`pageFile` in `src/lib/site.ts`).

### Docs

The docs are Markdown under `content/docs/`, one page per file, rendered at build time
(`src/pages/docs/`). `content/docs/use/` is the user guide, written here. `content/docs/build/`
holds copies of the ChartScript docs and the engine's guides: `pnpm sync-docs` copies them from
the `chartscript` and `achartengine` checkouts beside this one and records their origins in
`content/docs/build/sources.json`; never edit the copies here. The pure parts (front matter,
heading ids, the nav, link rewriting, code colours and the Markdown renderer, which shows raw
HTML as text) are in `src/lib/docs/`. Links from a copy to another copied file become a page
here, links to the engine's other docs go to its published book, and the rest go to GitHub.
A quote that starts `[!NOTE]` or `[!WARNING]` becomes a callout.

### The coming-soon build

Until the app is out, achart.app serves only the coming-soon page (`src/pages/Soon.tsx`): a chart
whose candles spell "Coming soon", from the small candle font in `src/lib/lettering.ts`. `pnpm build:soon` writes it to
dist-soon/ as `index.html` and `404.html`, with the icons, the Open Graph image, `robots.txt` and a
sitemap of that one page. `src/lib/build.ts` picks the build: `builds` in `src/pages.tsx` lists
each build's pages, and the Vite config bundles only the client entries the page loads, so no
other page's code ships. The full site has the page at `/soon/` to preview it.

### Charts

`createChart(host, { data, features, theme, ...tuning })` in `src/browser/chart/chart.ts` draws a
candlestick chart that fills `host` (a `<ChartHost>`) and returns
`{ setTheme, layout, draw, follow, destroy }`. `features` (`src/lib/chart/features.ts`) says what
to draw: volume, moving averages, Bollinger, Ichimoku, anchored VWAP, volume profile, sample
drawings, a lower pane, draggable orders, a replay `cut`. Change it in place and call `draw()`.
Elements marked `data-ob="top"` or `"bottom"` beside the host are overlays the bars stay clear
of, and a `<Readout>` beside it follows the crosshair. `makeCandles()` in `src/lib/chart/data.ts`
makes the seeded sample series, so prerendered prices match the chart. `src/browser/mini.ts`
draws thumbnails and sparklines, and `src/lib/chart/format.ts` formats prices and times.

### Themes

Every theme and mode is a block of CSS custom properties (`--bg`, `--text`, `--up`, …), written
at build time from the theme files (`src/lib/theme/css.ts`, served as
`virtual:achart-themes.css`). `<html data-theme data-mode>` picks one. An inline script in the
layout (`src/lib/theme/bootstrap.ts`) sets both before first paint from the URL (`#light`,
`#dark`, `#paper-light`), the visitor's saved choice (`achart-theme` and `achart-mode` in
localStorage), or the system setting. In the browser, `setThemeState({ theme, mode })` and
`onThemeChange(listener)` in `src/browser/theme-store.ts` switch it and follow it.
`resolveTheme(id, mode)` in `src/lib/theme/resolve.ts` gives the same values as plain strings for
canvases.
