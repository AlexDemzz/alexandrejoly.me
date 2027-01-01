# Figures

A figure is an animated scene between an article's paragraphs, built with the `stageshow` kit. Its look follows `DESIGN.md` › Figures and Figure style.

## Build

1. Load the `stageshow` skill, and import the kit from its copy vendored in `apps/web/src/stageshow/kit`. The skill comes from a public repo: make a fix for this app in the vendored copy, which can therefore differ from the skill's:
   - The app builds with the React Compiler, which deletes an unused read such as `void el.offsetWidth`. Force a reflow with a call: `el.getBoundingClientRect()` (as in `kit/motion/Roll.tsx`).
2. Put the figure in `src/writing/<slug>/<figure>-animation.tsx` and `.css`, its styles scoped under one short class (`.xx`). Register its name in `figure-names.ts` (`FIGURE_TEXT`, with a sentence for the Markdown twin when the caption is not enough) and its component in `figures.tsx`.
3. Give the `Stage` the `paused` from `useFigurePlayback()`, `play="loop"`, a `compact` layout below 560px and a `poster`: the story in one frame, which reduced motion shows.
4. Draw every colour from the figure tokens in `src/components/figure.css` (`--figure-*`), aliased to the scene's own `--xx-*` names. A colour no token covers goes into `figure.css`, so every figure shares it.
5. Fade an element with its own rule: a shared fade class that sets `transition` replaces the element's own `transition: transform`.

Done when the figure plays at its `<Figure>` tag in the article.

## Verify

Done when every check holds for the figure's class:

- **Posters:** screenshots in light and dark at 1280 and 390px wide (Playwright with `colorScheme` and `reducedMotion: "reduce"`), each one looked at.
- **Loop:** timed frames through one whole loop, the seam included.
- **Alignment:** measured with `getBoundingClientRect` for every set of lines that should share an edge or a centre.
- **Film gate:** the `stageshow` gate on the class is clean, apart from the known false positives below, each one named in the report.
- **Code:** `pnpm exec ultracite check apps/web/src/writing` and `pnpm --filter web check-types` pass.

Known false positives of the film gate, to name and leave:

- `uneven gutters` on one card of a subject made of several cards side by side, or on a phone or app screen that runs off the bottom edge.
- `uneven padding` or `lopsided` that counts a `pointer-events: none` overlay, such as an outline ring or a rule tag, as content.
- `uneven inset` that misses a small painted mark, such as a 6px dot, sitting on the inset.
- `half-pixel glyph` on an icon start-aligned on purpose.
- The hydration mismatch the film tool causes with its own `data-film-target` attribute.

## Review every figure

Run one subagent per figure with the `better-interface` skill. Each edits only its figure's two files and reports what belongs in a shared file; apply those yourself in `figure.css`, `figure.tsx` or `DESIGN.md`.
