---
name: article-writing
description: Articles in apps/web/src/writing/ and their figures (media). Use when writing an article, or building or reviewing a figure.
---

# Article writing

`DESIGN.md` › Writing, with its Figures and Figure style rules, holds how an article and its figures look. Read it first; this skill holds the process.

Every string in an article or a figure is a **claim**: take each number, name, duration and quote from the source, and ask the user for any you lack. Give a private tool an anonymised name and keep its file keys, URLs and node ids out.

## Article

1. Write the body in `apps/web/src/writing/<slug>.md` and add its entry to `apps/web/writing.json`, newest first.
2. Write the copy with the `better-writing` skill, in the Markdown `apps/web/plugins/writing.ts` reads:
   - `##` headings, each anchored
   - GFM tables, which render as the shadcn `Table`
   - a ` ```tree ` fence drawn as `tree` prints it, a note two spaces after a name; it renders as `FileTree`
   - `>` for a pull quote
   - `bash`, `css`, `json` and `tsx` fences, highlighted; other languages render plain
   - `<Figure name="<slug>/<figure>" caption="…" />`, alone in its block
3. Run `pnpm --filter web og:images` and commit the card with `scripts/og-images.lock.json`; CI fails on a stale card.

Done when `pnpm --filter web check-types` and `pnpm --filter web test` pass.

## Figures

Building or reviewing a figure: read [FIGURES.md](FIGURES.md).
