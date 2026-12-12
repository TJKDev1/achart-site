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
lefthook install   # once per clone: the git hooks
```

## Layout

| Path                        | What's there                                                         |
| --------------------------- | -------------------------------------------------------------------- |
| `src/pages.tsx`             | Every page: its path, title and client scripts                       |
| `src/pages/`                | The page bodies                                                      |
| `src/components/`           | The layout, header, footer and logo                                  |
| `src/client/`               | Code that runs in the browser; each file is an entry a page can name |
| `src/styles/`               | CSS                                                                  |
| `src/brand/`, `src/themes/` | Copies of the app's logo and theme files (`pnpm sync-brand`)         |
| `scripts/prerender.ts`      | Writes the HTML for each page after the Vite build                   |
