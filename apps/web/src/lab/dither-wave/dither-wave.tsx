import "@fontsource-variable/inter/opsz.css";
import { cn } from "@portfolio/ui/lib/utils";
import { useState } from "react";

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
 * A native checkbox drawn as a switch: the thumb's side says on or off, and its colour never has to.
 * The transparent borders are what forced-colors mode draws, since it drops both fills.
 */
const SWITCH = cn(
  "bg-border relative h-5 w-9 flex-none cursor-pointer appearance-none rounded-full border border-transparent",
  "before:bg-muted-foreground before:absolute before:inset-y-0.5 before:start-0.5 before:aspect-square before:rounded-full before:border before:border-transparent",
  "checked:bg-foreground checked:before:bg-background checked:before:translate-x-4 rtl:checked:before:-translate-x-4",
  "transition-colors duration-150 ease-out motion-safe:before:transition-transform motion-safe:before:duration-150 motion-safe:before:ease-out",
  "focus-visible:outline-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid"
);

/**
 * The card as a stage to draw on, rounded on a black frame of drifting smoke: its text at rest, the ink over it,
 * then the gestures and the text's toggle.
 */
export const DitherWave = () => {
  const { canvasRef } = useGlyphCanvas(setup);
  const { canvasRef: cloudsRef } = useGlyphCanvas(createClouds);
  const [text, setText] = useState(true);
  const hidden = text ? undefined : "";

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
            data-dither-text
            data-hidden={hidden}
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
            data-dither-text
            data-hidden={hidden}
            data-dither-layer="inked"
          />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-muted-foreground text-sm">
          {DITHER_PAGE.hint}
          <span className="can-hover:inline hidden">
            {DITHER_PAGE.hoverHint}
          </span>
        </p>
        <label className="text-foreground flex min-h-8 cursor-pointer items-center gap-2 text-sm font-medium select-none">
          <input
            checked={text}
            className={SWITCH}
            onChange={(event) => {
              setText(event.target.checked);
            }}
            type="checkbox"
          />
          {DITHER_PAGE.textToggle}
        </label>
      </div>
    </div>
  );
};
