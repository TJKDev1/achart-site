# achart-site: notes for Claude

AChart's website. Private until launch. Static: TSX pages rendered at build time with Preact,
small per-page TypeScript modules in the browser, Vite 8 and TypeScript 7.

## Rules

- The brand comes from achart-app: `docs/DESIGN-SYSTEM.md` §4 (rules for every screen) and §6
  (brand). The logo and theme files are copies (`pnpm sync-brand`); never redraw or edit them here.
- Brand teal is allowed on the site (it's marketing) but only for the logo and links. No purple,
  violet, indigo or magenta, no gradients, glows or tinted washes.
- Minimal text: headlines of a few words, at most one short line under each, sentence case, no
  marketing clichés. Do a word-count pass before finishing a page.
- Neutral about brokers and exchanges (achart-app `docs/NEUTRALITY.md`): no exchange is promoted
  over another and nobody pays for a place.
- Say only what the app does or is planned to do in achart-app `docs/VISION.md`.
- Prices in tabular numerals, WCAG AA contrast, light and dark modes, works at 390 px wide.
- No new dependency without asking. Preact must stay build-only: client code is plain TypeScript.
- Write files with LF line endings.

## Checks

`pnpm check && pnpm build` must pass before a commit. CI runs the same.
