import type { Frame, Scene } from "../engine";
import { BAYER } from "./ink";

/**
 * Smoke behind the card: dithered smooth noise drawn once into a tile, then slid across the frame. Sliding moves
 * every dot together, so the smoke drifts without its dots flickering, which reshaping the noise every frame did.
 */

/** Cells across the tile; the noise repeats over it, so the tile wraps without a seam. */
const TILE = 192;
/** The card's columns: a cloud cell is the size of one of the card's. */
const CARD_COLUMNS = 120;
/** The drift, in cells per second. */
const DRIFT_X = -3.4;
const DRIFT_Y = 1.15;

const fract = (value: number) => value - Math.floor(value);
const smooth = (t: number) => t * t * (3 - 2 * t);

const hashOn = (x: number, y: number, period: number) => {
  const px = ((x % period) + period) % period;
  const py = ((y % period) + period) % period;
  return fract(Math.sin(px * 127.1 + py * 311.7) * 43_758.5453);
};

/** Smooth noise that repeats every `period` lattice steps. */
const noise = (x: number, y: number, period: number) => {
  const left = Math.floor(x);
  const top = Math.floor(y);
  const fx = smooth(x - left);
  const fy = smooth(y - top);
  const at = (dx: number, dy: number) => hashOn(left + dx, top + dy, period);
  const upper = at(0, 0) + (at(1, 0) - at(0, 0)) * fx;
  const lower = at(0, 1) + (at(1, 1) - at(0, 1)) * fx;
  return upper + (lower - upper) * fy;
};

/** Three sizes of noise, thickest where they agree. */
const density = (col: number, row: number) => {
  const billow =
    0.55 * noise(col / 32, row / 32, TILE / 32) +
    0.3 * noise(col / 16 + 9, row / 16 + 9, TILE / 16) +
    0.15 * noise(col / 8 + 4, row / 8 + 2, TILE / 8);
  return Math.max(0, (billow - 0.42) * 2.3);
};

interface Tile {
  canvas: HTMLCanvasElement;
  /** The tile's side, in CSS pixels. */
  span: number;
}

const renderTile = (cell: number, ratio: number, colour: string): Tile => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(TILE * cell * ratio);
  canvas.height = canvas.width;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.scale(ratio, ratio);
    ctx.fillStyle = colour;
    for (let row = 0; row < TILE; row += 1) {
      for (let col = 0; col < TILE; col += 1) {
        if (BAYER[row % 4][col % 4] < density(col, row) * 16) {
          ctx.fillRect(col * cell, row * cell, cell, cell);
        }
      }
    }
  }
  return { canvas, span: canvas.width / ratio };
};

/** The card's cell, read from the ink canvas the frame holds, so the smoke's dots match the ink's. */
const cardCell = ({ ctx, width }: Frame) => {
  const card = ctx.canvas.parentElement?.querySelector<HTMLCanvasElement>(
    "canvas[data-dither-ink]"
  );
  return (card?.clientWidth ?? width) / CARD_COLUMNS;
};

const wrap = (value: number, span: number) => ((value % span) + span) % span;

/** The frame behind the card: black, and the smoke drifting over it until motion is reduced. */
export const createClouds = (): Scene => {
  let tile: Tile | null = null;

  return {
    draw: (frame) => {
      const { ctx, height, reducedMotion, time, width } = frame;
      const ratio = ctx.getTransform().a;
      if (frame.resized || !tile) {
        const colour = getComputedStyle(ctx.canvas)
          .getPropertyValue("--dither-cloud")
          .trim();
        tile = renderTile(cardCell(frame), ratio, colour);
      }
      const cell = tile.span / TILE;
      const seconds = reducedMotion ? 0 : time / 1000;
      // Snapped to device pixels, so a dot never smears across two of them.
      const x =
        Math.round(wrap(DRIFT_X * cell * seconds, tile.span) * ratio) / ratio;
      const y =
        Math.round(wrap(DRIFT_Y * cell * seconds, tile.span) * ratio) / ratio;
      ctx.clearRect(0, 0, width, height);
      for (let top = y - tile.span; top < height; top += tile.span) {
        for (let left = x - tile.span; left < width; left += tile.span) {
          ctx.drawImage(tile.canvas, left, top, tile.span, tile.span);
        }
      }
      return !reducedMotion;
    },
  };
};
