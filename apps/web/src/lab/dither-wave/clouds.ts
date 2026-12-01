import { clamp01, hash } from "../engine";
import type { Frame, Scene } from "../engine";
import { BAYER } from "./ink";

/**
 * Smoke behind the card: a density that drifts and reshapes itself, dithered on a grid that stays put. A dot never
 * switches: it fades towards what the dither asks of its cell, so the smoke changes shape without the flicker hard
 * dots gave it.
 */

const TAU = Math.PI * 2;

/** The card's columns: a cloud cell is the size of one of the card's. */
const CARD_COLUMNS = 120;
/** Lattice points along each side of a noise before it repeats: at any scale below, wider than the frame. */
const PERIOD = 32;

interface Layer {
  /** Seconds a billow takes to thicken and thin out again, give or take a third. */
  breath: number;
  /** Cells per second. */
  driftX: number;
  driftY: number;
  /** Cells from one billow to the next. */
  scale: number;
  /** Share of the density. */
  weight: number;
}

/** Three sizes of billow, thickest where they agree. The smaller run ahead, so no shape holds as it drifts. */
const LAYERS: readonly Layer[] = [
  { breath: 34, driftX: -1.8, driftY: 0.6, scale: 32, weight: 0.55 },
  { breath: 24, driftX: -2.7, driftY: 0.95, scale: 16, weight: 0.3 },
  { breath: 16, driftX: -3.6, driftY: 1.3, scale: 8, weight: 0.15 },
];
/** The swirl that bends the billows out of the lattice: `reach` is how far it pushes them, in cells. */
const SWIRL = { breath: 36, driftX: -0.8, driftY: 0.3, reach: 7, scale: 40 };
/** Lattice steps between the swirl's two readings, across and down: far enough for them to be unrelated. */
const APART = 11.5;
/** The density below which there is no smoke, and how fast it thickens above: gently, so it stays dotted. */
const CLEAR = 0.4;
const GAIN = 1.8;
/** Seconds a dot takes to appear, and to fade once the smoke has left it. */
const FADE_IN = 0.5;
const FADE_OUT = 0.8;

const smooth = (t: number) => t * t * (3 - 2 * t);
const wrap = (value: number) => ((value % PERIOD) + PERIOD) % PERIOD;

/** Smooth noise from 0 to 1, whose lattice points each rise and sink at their own pace. */
const createNoise = (seed: number, breath: number) => {
  const size = PERIOD * PERIOD;
  const heights = new Float32Array(size);
  const starts = Float32Array.from({ length: size }, (_, index) =>
    hash(index, seed)
  );
  const paces = Float32Array.from(
    { length: size },
    (_, index) => (0.67 + 0.66 * hash(seed, index)) / breath
  );

  return {
    /** Brings every lattice point to its height at a time. */
    breathe: (seconds: number) => {
      for (let index = 0; index < size; index += 1) {
        heights[index] =
          0.5 + 0.5 * Math.sin(TAU * (starts[index] + seconds * paces[index]));
      }
    },
    /** The height at a point, in lattice steps. */
    sample: (x: number, y: number) => {
      const left = Math.floor(x);
      const top = Math.floor(y);
      const fx = smooth(x - left);
      const fy = smooth(y - top);
      const west = wrap(left);
      const east = wrap(left + 1);
      const north = wrap(top) * PERIOD;
      const south = wrap(top + 1) * PERIOD;
      const upper =
        heights[north + west] +
        (heights[north + east] - heights[north + west]) * fx;
      const lower =
        heights[south + west] +
        (heights[south + east] - heights[south + west]) * fx;
      return upper + (lower - upper) * fy;
    },
  };
};

/** The smoke itself, before any dither: how dense it is on each cell at a time. */
const createSmoke = () => {
  const swirl = createNoise(0, SWIRL.breath);
  const billows = LAYERS.map((layer, index) => ({
    ...layer,
    noise: createNoise(index + 1, layer.breath),
  }));
  let seconds = 0;

  return {
    /** The density on a cell, in dither levels: 0 is clear, 16 solid. */
    levelAt: (col: number, row: number) => {
      const sx = (col - SWIRL.driftX * seconds) / SWIRL.scale;
      const sy = (row - SWIRL.driftY * seconds) / SWIRL.scale;
      const x = col + (swirl.sample(sx, sy) - 0.5) * 2 * SWIRL.reach;
      const y =
        row + (swirl.sample(sx + APART, sy + APART) - 0.5) * 2 * SWIRL.reach;
      let billow = 0;
      for (const { driftX, driftY, noise, scale, weight } of billows) {
        billow +=
          weight *
          noise.sample(
            (x - driftX * seconds) / scale,
            (y - driftY * seconds) / scale
          );
      }
      return Math.max(0, (billow - CLEAR) * GAIN) * 16;
    },
    /** Brings the smoke to where it is at a time, in seconds. */
    moveTo: (now: number) => {
      seconds = now;
      swirl.breathe(now);
      for (const { noise } of billows) {
        noise.breathe(now);
      }
    },
  };
};

interface Grid {
  cols: number;
  /** How lit each cell is, from 0 to 1. */
  glow: Float32Array;
  rows: number;
  /** Each column's and row's edges, snapped to device pixels so cells stay crisp. */
  xs: Float32Array;
  ys: Float32Array;
}

/** Cell edges from the frame's start to its end or just outside them, one of them on `anchor`. */
const edges = (anchor: number, span: number, cell: number, ratio: number) => {
  const first = anchor - Math.ceil(anchor / cell) * cell;
  return Float32Array.from(
    { length: Math.ceil((span - first) / cell) + 1 },
    (_, index) => Math.round((first + index * cell) * ratio) / ratio
  );
};

/** The card's grid carried over the whole frame, so the smoke's cells are the ink's and stop at the card's edges. */
const buildGrid = ({ ctx, height, width }: Frame): Grid => {
  const frame = ctx.canvas.getBoundingClientRect();
  const card = ctx.canvas.parentElement
    ?.querySelector("canvas[data-dither-ink]")
    ?.getBoundingClientRect();
  const cell = (card?.width ?? width) / CARD_COLUMNS;
  const ratio = ctx.getTransform().a;
  const xs = edges(card ? card.left - frame.left : 0, width, cell, ratio);
  const ys = edges(card ? card.top - frame.top : 0, height, cell, ratio);
  const cols = xs.length - 1;
  const rows = ys.length - 1;
  return { cols, glow: new Float32Array(cols * rows), rows, xs, ys };
};

const paint = (
  { ctx, height, width }: Frame,
  { cols, glow, rows, xs, ys }: Grid,
  colour: string
) => {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = colour;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const lit = glow[row * cols + col];
      if (lit > 0) {
        ctx.globalAlpha = lit;
        ctx.fillRect(
          xs[col],
          ys[row],
          xs[col + 1] - xs[col],
          ys[row + 1] - ys[row]
        );
      }
    }
  }
  ctx.globalAlpha = 1;
};

/** The frame behind the card: black, and the smoke drifting and reshaping over it until motion is reduced. */
export const createClouds = (): Scene => {
  const smoke = createSmoke();
  let grid: Grid | null = null;
  let colour = "";
  let seconds = 0;

  return {
    draw: (frame) => {
      const { reducedMotion } = frame;
      if (frame.resized || !grid) {
        grid = buildGrid(frame);
        colour = getComputedStyle(frame.ctx.canvas)
          .getPropertyValue("--dither-cloud")
          .trim();
      }
      const elapsed = reducedMotion ? 0 : frame.dt / 1000;
      seconds += elapsed;
      smoke.moveTo(seconds);
      // A new grid and a still one show the dither as it is: an endless fade lands every dot at once.
      const fade =
        frame.resized || reducedMotion ? Number.POSITIVE_INFINITY : elapsed;
      const { cols, glow, rows } = grid;
      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
          const index = row * cols + col;
          const lit = BAYER[row % 4][col % 4] < smoke.levelAt(col, row);
          glow[index] = clamp01(
            glow[index] + (lit ? fade / FADE_IN : -fade / FADE_OUT)
          );
        }
      }
      paint(frame, grid, colour);
      return !reducedMotion;
    },
  };
};
