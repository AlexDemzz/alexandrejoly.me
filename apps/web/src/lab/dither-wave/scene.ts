import type { Frame, Scene, SceneApi } from "../engine";
import { CARD_FONT, drawCardText } from "./card-text";
import type { CardLine } from "./card-text";
import { createFluid } from "./fluid";
import type { Fluid } from "./fluid";
import { LIFE, createInk, grainFor, inked, levelAt } from "./ink";
import type { InkField } from "./ink";

/** Cells across the stage at every width, so the wave keeps the card's proportions. */
const COLUMNS = 120;
/** Below this flow, in cells per second, the water is still and the loop can sleep. */
const STILL = 0.05;

interface Grid extends InkField {
  cell: number;
  fluid: Fluid;
  grain: Float32Array;
  /** Each column's and row's edges, snapped to device pixels so cells stay crisp. */
  xs: Float32Array;
  ys: Float32Array;
}

const edges = (count: number, cell: number, ratio: number) =>
  Float32Array.from(
    { length: count + 1 },
    (_, index) => Math.round(index * cell * ratio) / ratio
  );

const buildGrid = ({ ctx, height, width }: Frame): Grid => {
  const cell = width / COLUMNS;
  const rows = Math.ceil(height / cell);
  const ratio = ctx.getTransform().a;
  return {
    ages: new Float32Array(COLUMNS * rows).fill(LIFE),
    cell,
    cols: COLUMNS,
    fluid: createFluid(COLUMNS, rows),
    grain: grainFor(COLUMNS, rows),
    rows,
    xs: edges(COLUMNS, cell, ratio),
    ys: edges(rows, cell, ratio),
  };
};

/** The ink alone, on a clear canvas: the stage and its text show through. */
const paint = (
  { ctx, height, palette, width }: Frame,
  { ages, cols, grain, rows, xs, ys }: Grid
) => {
  ctx.clearRect(0, 0, width, height);
  ctx.globalAlpha = 1;
  ctx.fillStyle = palette.foreground;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const index = row * cols + col;
      if (ages[index] < LIFE && inked(col, row, ages[index] + grain[index])) {
        ctx.fillRect(
          xs[col],
          ys[row],
          xs[col + 1] - xs[col],
          ys[row + 1] - ys[row]
        );
      }
    }
  }
};

/**
 * One of the two canvases beside the ink that carry the card's text, found by `data-dither-layer` in the stage:
 * `rest` under the ink in the card's colours, `inked` over it, dark where the ink covers it.
 */
const layerOf = ({ ctx }: Frame, name: "inked" | "rest") =>
  ctx.canvas.parentElement?.querySelector<HTMLCanvasElement>(
    `canvas[data-dither-layer="${name}"]`
  ) ?? null;

/** A canvas the size of the stage at the device pixel ratio, cleared. */
const fit = (
  canvas: HTMLCanvasElement | null,
  { height, width }: Frame,
  ratio: number
) => {
  const ctx = canvas?.getContext("2d");
  if (!(canvas && ctx)) {
    return null;
  }
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return ctx;
};

const token = (canvas: HTMLCanvasElement, name: string) =>
  getComputedStyle(canvas).getPropertyValue(name).trim();

/**
 * The card's text in canvases: the card's colours under the ink, and the dark text over it, cut to how dense the
 * ink is. The density is read from the ink's level, not its dither, and smoothed between cells, so a letter darkens
 * and fades back with the ink instead of flickering cell by cell.
 */
const createText = (lines: readonly CardLine[]) => {
  /** One pixel per cell: how dense the ink is there, as alpha. */
  const levels = document.createElement("canvas");
  let dark: HTMLCanvasElement | null = null;
  let inkedCtx: CanvasRenderingContext2D | null = null;
  let size = { height: 0, width: 0 };
  let blank = true;

  return {
    /** Draws the text again: on a resize, or once the font has loaded. */
    lay: (frame: Frame) => {
      const ratio = frame.ctx.getTransform().a;
      size = { height: frame.height, width: frame.width };
      const rest = layerOf(frame, "rest");
      const restCtx = fit(rest, frame, ratio);
      inkedCtx = fit(layerOf(frame, "inked"), frame, ratio);
      if (!(rest && restCtx && inkedCtx)) {
        return;
      }
      drawCardText(restCtx, frame.width, lines, {
        description: token(rest, "--dither-text"),
        title: token(rest, "--dither-title"),
      });
      dark = document.createElement("canvas");
      dark.width = rest.width;
      dark.height = rest.height;
      const darkCtx = dark.getContext("2d");
      darkCtx?.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (darkCtx) {
        drawCardText(darkCtx, frame.width, lines, {
          description: token(rest, "--dither-text-inked"),
          title: token(rest, "--dither-title-inked"),
        });
      }
      blank = true;
    },
    /** The dark text where the ink is, as dense as the ink, so the text stays readable inside the wave. */
    mark: ({ ages, cols, rows }: InkField, wet: boolean) => {
      if (!(inkedCtx && dark)) {
        return;
      }
      inkedCtx.clearRect(0, 0, size.width, size.height);
      if (!wet) {
        // Nothing to cut: one clear frame, then the canvas stays blank.
        blank = true;
        return;
      }
      blank = false;
      levels.width = cols;
      levels.height = rows;
      const small = levels.getContext("2d");
      if (!small) {
        return;
      }
      const image = small.createImageData(cols, rows);
      for (let index = 0; index < ages.length; index += 1) {
        image.data[index * 4 + 3] =
          ages[index] < LIFE ? Math.round(levelAt(ages[index]) * 255) : 0;
      }
      small.putImageData(image, 0, 0);
      inkedCtx.save();
      inkedCtx.imageSmoothingEnabled = true;
      inkedCtx.drawImage(levels, 0, 0, size.width, size.height);
      inkedCtx.globalCompositeOperation = "source-in";
      inkedCtx.drawImage(dark, 0, 0, size.width, size.height);
      inkedCtx.restore();
    },
    get blank() {
      return blank;
    },
  };
};

/**
 * A stage to draw on: a press and drag lays a line that grows into the card's
 * wave, a press alone leaves a ripple, and a pointer passing over stirs the
 * water the ink floats on. The ink fades through the card's dither patterns,
 * and darkens the card's text where it covers it.
 */
export const createDitherWave =
  (lines: readonly CardLine[]) =>
  ({ wake }: SceneApi): Scene => {
    const ink = createInk();
    const text = createText(lines);
    let fontReady = document.fonts.check(CARD_FONT);
    let textStale = true;
    // A canvas cannot wait for a font: lay the text again once it is in.
    const loadFont = async () => {
      await document.fonts.load(CARD_FONT);
      fontReady = true;
      textStale = true;
      wake();
    };
    if (!fontReady) {
      loadFont();
    }
    /** Where the pointer was on the last frame, in cells. */
    const before = { inside: false, x: 0, y: 0 };
    let grid: Grid | null = null;
    let now = 0;
    let phase = 0;
    let flow = 0;

    return {
      draw: (frame) => {
        if (frame.resized || !grid) {
          grid = buildGrid(frame);
          flow = 0;
          textStale = true;
        }
        if (textStale && fontReady) {
          text.lay(frame);
          textStale = false;
        }
        const { pointer, reducedMotion } = frame;
        const seconds = frame.dt / 1000;
        now += seconds;
        if (!reducedMotion) {
          phase += seconds;
        }
        const here = { x: pointer.x / grid.cell, y: pointer.y / grid.cell };
        const stirs =
          !(reducedMotion || pointer.down || ink.isDry()) &&
          pointer.inside &&
          before.inside;
        if (stirs) {
          grid.fluid.stir(before, here, seconds);
        }
        before.inside = pointer.inside;
        before.x = here.x;
        before.y = here.y;
        ink.moveTo(here.x, here.y, seconds, now);
        if (stirs || flow > STILL) {
          flow = grid.fluid.step(seconds);
        }
        ink.flow(reducedMotion ? null : grid.fluid, seconds, now);
        ink.mark(grid, { lively: !reducedMotion, now, phase });
        paint(frame, grid);
        const wet = !ink.isDry();
        if (wet || !text.blank) {
          text.mark(grid, wet);
        }
        return pointer.down || wet || flow > STILL;
      },
      press: ({ x, y }) => {
        if (grid) {
          ink.press(x / grid.cell, y / grid.cell, now);
        }
      },
      release: () => {
        ink.release(now);
      },
    };
  };
