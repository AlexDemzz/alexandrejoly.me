import { describe, expect, it } from "vitest";

import { createFluid } from "./fluid";
import { LIFE, SOLID, createInk, inked } from "./ink";
import type { Ink, InkField } from "./ink";

const COLS = 120;
const ROWS = 63;

const emptyField = (): InkField => ({
  ages: new Float32Array(COLS * ROWS).fill(LIFE),
  cols: COLS,
  rows: ROWS,
});

/** The rows that hold ink in one column, top to bottom. */
const inkedRows = ({ ages }: InkField, col: number) => {
  const rows: number[] = [];
  for (let row = 0; row < ROWS; row += 1) {
    if (ages[row * COLS + col] < LIFE) {
      rows.push(row);
    }
  }
  return rows;
};

/** The row midway between a column's first and last inked cells. */
const centre = (field: InkField, col: number) => {
  const rows = inkedRows(field, col);
  return ((rows.at(0) ?? 0) + (rows.at(-1) ?? 0)) / 2;
};

/** Draws a level line from column 20 to column 100 on row 30, in 0.8 s; returns when it ended. */
const drawLine = (ink: Ink) => {
  ink.press(20, 30, 0);
  let now = 0;
  for (let step = 1; step <= 80; step += 1) {
    now = step * 0.01;
    ink.moveTo(20 + step, 30, 0.01, now);
  }
  // The brush lags the pointer: give it time to arrive.
  for (let wait = 0; wait < 20; wait += 1) {
    now += 0.01;
    ink.moveTo(100, 30, 0.01, now);
  }
  ink.release(now);
  return now;
};

/** The age at which ink has faded by `share` of the way to nothing. */
const fadedBy = (share: number) => SOLID + share * (LIFE - SOLID);

describe("inked", () => {
  it("fades through the card's patterns: a grid of holes, a checker, then a grid of dots", () => {
    for (let row = 0; row < 8; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        const hole = row % 2 === 1 && col % 2 === 0;
        const dot = row % 2 === 0 && col % 2 === 0;
        expect(inked(col, row, 0)).toBe(true);
        expect(inked(col, row, fadedBy(0.25))).toBe(!hole);
        expect(inked(col, row, fadedBy(0.5))).toBe((row + col) % 2 === 0);
        expect(inked(col, row, fadedBy(0.75))).toBe(dot);
        expect(inked(col, row, LIFE)).toBe(false);
      }
    }
  });
});

describe("createInk", () => {
  it("grows a level line into a ribbon that swings either side of it", () => {
    const ink = createInk();
    const field = emptyField();
    const drawn = drawLine(ink);
    ink.mark(field, { lively: true, now: drawn + 0.3, phase: drawn + 0.3 });

    const centres: number[] = [];
    for (let col = 40; col <= 80; col += 1) {
      const rows = inkedRows(field, col);
      // The card's ribbon is 12 cells thick; it spreads a little as it ages.
      expect(rows.length).toBeGreaterThanOrEqual(11);
      expect(rows.length).toBeLessThanOrEqual(19);
      centres.push(centre(field, col));
    }
    // The wave swings 6.5 cells each way around the line drawn on row 30.
    expect(Math.min(...centres)).toBeLessThan(26);
    expect(Math.max(...centres)).toBeGreaterThan(34);
  });

  it("holds the wave still when motion is reduced", () => {
    const ink = createInk();
    const drawn = drawLine(ink);
    const first = emptyField();
    const later = emptyField();
    ink.mark(first, { lively: false, now: drawn, phase: 0 });
    ink.mark(later, { lively: false, now: drawn + 0.2, phase: 0 });

    for (let col = 40; col <= 80; col += 1) {
      // In 0.2 s a travelling wave would lift or drop its steepest parts by 2 cells and more.
      const moved = Math.abs(centre(later, col) - centre(first, col));
      expect(moved).toBeLessThanOrEqual(0.5);
    }
  });

  it("leaves a ring, not a ribbon, where a press never moved", () => {
    const ink = createInk();
    const field = emptyField();
    ink.press(60, 30, 0);
    ink.release(0.05);
    ink.mark(field, { lively: true, now: 0.7, phase: 0.7 });

    const rows = inkedRows(field, 60);
    const farthest = Math.max(...rows.map((row) => Math.abs(row + 0.5 - 30)));
    expect(rows).not.toContain(30);
    expect(farthest).toBeGreaterThan(10);
  });

  it("is dry again once its last dots have faded", () => {
    const ink = createInk();
    const drawn = drawLine(ink);
    ink.flow(null, 0, drawn + 1);
    expect(ink.isDry()).toBe(false);

    ink.flow(null, 0, drawn + LIFE);
    expect(ink.isDry()).toBe(true);
  });

  it("is carried by the water a pointer stirred through it", () => {
    const ink = createInk();
    const fluid = createFluid(COLS, ROWS);
    const drawn = drawLine(ink);
    const settled = drawn + 1.6;
    const before = emptyField();
    ink.mark(before, { lively: false, now: settled, phase: 0 });

    // A pointer sweeping down through the middle of the line.
    fluid.stir({ x: 60, y: 22 }, { x: 60, y: 38 }, 0.5);
    for (let frame = 0; frame < 60; frame += 1) {
      fluid.step(0.016);
      ink.flow(fluid, 0.016, settled);
    }
    const after = emptyField();
    ink.mark(after, { lively: false, now: settled, phase: 0 });

    const sunk = (col: number) =>
      (inkedRows(after, col).at(0) ?? 0) - (inkedRows(before, col).at(0) ?? 0);
    expect(sunk(60)).toBeGreaterThan(2);
    // The water turns back on itself further out, so the far end moves far less.
    expect(sunk(60)).toBeGreaterThan(sunk(25) * 2);
  });
});
