# achart-site: notes for Claude

AChart's website. Until launch https://achart.app shows only a coming-soon page and the full site
is at https://preview.achart.app behind Cloudflare Access (`wrangler.preview.jsonc`). Repo public. Static: TSX pages rendered at build time with Preact,
small per-page TypeScript modules in the browser, Vite 8 and TypeScript 7. The rules are as
strict as the engine's and the app's.

## Commands

- Everything: `pnpm check` (types, lint, format, tests, unused code, prose), then `pnpm build`
  (which also checks links, anchors, one `<h1>` per page, the accessibility basics and the size
  budget)
- Types: `pnpm typecheck` (TypeScript 7, every strict flag in `tsconfig.json`)
- Lint: `pnpm lint` (oxlint with type information; every warning fails)
- Format: `pnpm format`, checked by `pnpm format:check`
- Tests: `pnpm test` (Vitest)
- Mutation tests: `pnpm mutate`, or `pnpm mutate --mutate src/lib/foo.ts` for one file
- Unused files, exports and dependencies: `pnpm knip`
- Prose: `pnpm prose` (padding and sales words in pages, comments, docs and commit messages)

Hooks: oxfmt runs after every Edit/Write, an edit to `package.json` or a `pnpm add` that adds a dependency asks
the user first, and a Stop hook runs the type check and the linter when site files changed.
Git hooks (`lefthook install` once per clone): format, lint and prose before a commit,
Conventional Commits and prose on the message, `pnpm check` and `pnpm build` before a push.
Fix what they report; never silence them.

## Rules

- Lints are denied, not warned. Suppress one only on its line with a reason:
  `// oxlint-disable-next-line rule -- why`. Never disable a rule for a file or the repo without
  asking. No `any`, no `!` non-null assertions, no `@ts-ignore`; `@ts-expect-error` needs a
  description. Narrow `unknown` with a type guard instead of an `as` cast.
- Tests must fail when the behaviour breaks. CI mutation-tests every changed file in `src/lib`
  and fails on any surviving mutant. Mark a mutant that can't change behaviour with
  `// Stryker disable next-line <mutator>: why`, and say why it's equivalent.
- Logic that can be tested lives in `src/lib` as plain functions; `src/client` wires it to the
  DOM. Keep DOM and canvas code thin.
- Named exports only (config files excepted). No import cycles.
- No new dependency without asking. Preact must stay build-only: client code is plain TypeScript.
- Each page stays within the size budget in `scripts/check-dist.ts`. Raising it is a decision
  to ask about.
- Simple over clever. Add complexity only when the simple version fails a requirement, with a
  comment explaining why.
- Code, comments, docs and commit messages follow the engine's `docs/STYLE.md`. Reread what you
  wrote for its "patterns to avoid" before committing.
- Write files with LF line endings.

## Content and design

- The brand comes from achart-app: `docs/DESIGN-SYSTEM.md` §4 (rules for every screen) and §6
  (brand). The logo and theme files are copies (`pnpm sync-brand`); never redraw or edit them here.
- The ChartScript docs and the engine's guides under `content/docs/build/` are copies too
  (`pnpm sync-docs`); change them in their own repositories.
- Every theme in both modes meets WCAG AA: 4.5 for text, 3 for lines and controls. Tests check
  this with `src/lib/contrast.ts`; check new colours the same way.
- Brand teal is allowed on the site (it's marketing) but only for the logo and links. No purple,
  violet, indigo or magenta, no gradients, glows or tinted washes.
- Minimal text: headlines of a few words, at most one short line under each, sentence case.
  Do a word-count pass before finishing a page.
- Neutral about brokers and exchanges (achart-app `docs/NEUTRALITY.md`): no exchange is promoted
  over another and nobody pays for a place.
- Say only what the app does or is planned to do in achart-app `docs/VISION.md`.
- Prices in tabular numerals, light and dark modes, works at 390 px wide.

## Workflow

- Conventional Commits (`feat(home): ...`), subjects of 72 characters at most; a hook checks
  them.
- Every change goes through a PR: `main` requires CI's `required` job (engine ADR 0069). Turn on
  auto-merge with `gh pr merge --auto --squash` and move on; don't poll CI with sleep loops. A
  change to only the root Markdown files skips the build. Larger changes (a new page, a
  dependency, the build pipeline, >~300 lines) also need an independent `/code-review` first.
