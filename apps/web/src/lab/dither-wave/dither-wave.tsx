import "@fontsource-variable/inter/opsz.css";
import { DITHER_PAGE } from "@/content";

import { useGlyphCanvas } from "../engine";
import type { CardLine } from "./card-text";
import { createClouds } from "./clouds";
import { createDitherWave } from "./scene";

const [FIRST_LINE, SECOND_LINE] = DITHER_PAGE.card.description;

/** The card's lines where the original sets them, in its 1200px-wide pixels. */
const LINES: readonly CardLine[] = [
  { baseline: 390, role: "title", text: DITHER_PAGE.card.title },
  { baseline: 468, role: "description", text: FIRST_LINE },
  { baseline: 538, role: "description", text: SECOND_LINE },
];

const setup = createDitherWave(LINES);

/**
 * The card as a stage to draw on, rounded on a black frame of drifting smoke: its text at rest, the ink over it,
 * then the gestures.
 */
export const DitherWave = () => {
  const { canvasRef } = useGlyphCanvas(setup);
  const { canvasRef: cloudsRef } = useGlyphCanvas(createClouds);

  return (
    <div>
      <div
        className="relative overflow-clip rounded-2xl bg-(--dither-night)"
        data-dither-frame
      >
        <canvas
          aria-hidden
          className="pointer-events-none absolute inset-0 size-full"
          ref={cloudsRef}
        />
        <div
          // A touch that starts up or down scrolls the page; any other draws.
          className="@container relative aspect-1200/630 cursor-crosshair touch-pan-y overflow-clip rounded-xl bg-(--dither-stage) select-none"
          data-dither-stage
        >
          {/* The card's text, drawn by the scene: in its own colours under the ink, dark over it where it is inked. */}
          <canvas
            aria-hidden
            className="absolute inset-0 size-full"
            data-dither-layer="rest"
          />
          <canvas
            aria-hidden
            // The engine paints in the theme's foreground: on this stage, the card's ink.
            className="absolute inset-0 size-full [--foreground:var(--dither-ink)]"
            data-dither-ink
            ref={canvasRef}
          />
          <canvas
            aria-hidden
            className="pointer-events-none absolute inset-0 size-full"
            data-dither-layer="inked"
          />
        </div>
      </div>
      <p className="text-muted-foreground mt-4 text-sm">
        {DITHER_PAGE.hint}
        <span className="can-hover:inline hidden">{DITHER_PAGE.hoverHint}</span>
      </p>
    </div>
  );
};
