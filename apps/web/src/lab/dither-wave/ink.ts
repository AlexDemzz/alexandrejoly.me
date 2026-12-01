import { clamp01, hash } from "../engine";
import type { Fluid, Point } from "./fluid";

const TAU = Math.PI * 2;

/**
 * The ribbon a stroke grows into, in cells of a grid 120 wide, measured on the card: its band is 25 of the card's
 * 63 rows, with a crest every 23 columns.
 */
const THICKNESS = 12;
const SWING = 6.5;
const PERIOD = 23;
/** Periods per second the wave runs along a stroke, towards its head. */
const WAVE_RATE = 0.55;
/** Cells between a stroke's points, and between the samples drawn along it. */
const SPACING = 0.5;
const SAMPLE = 0.35;
/** A stretched ribbon thins like pulled dough, and a squeezed one swells, between these shares. */
const THINNEST = 0.2;
const THICKEST = 1.25;
/** Points either side a normal is taken from, so a shaky hand does not show. */
const NORMAL_SPAN = 5;

/** Seconds ink stays solid, then how long until its last dots go. */
export const SOLID = 0.6;
export const LIFE = 3.2;
/** Each cell runs up to this many seconds early or late, so a pattern melts into the next instead of switching. */
const JITTER = 0.3;
/** Share of each dither level spent holding its clean pattern; the rest eases to the next. */
const DWELL = 0.3;
/** How much faster a ribbon's edge fades than its centre, and how far it spreads as it goes. */
const EDGE = 0.7;
const SPREAD = 0.35;
/** Seconds for a line to swell to the ribbon's thickness. */
const SWELL = 0.14;
/** Seconds the brush lags the pointer, which irons out a shaky hand. */
const BRUSH_LAG = 0.03;
/** Fresh ink sticks: it starts to flow after SET seconds, fully LOOSEN seconds later. */
const SET = 0.3;
const LOOSEN = 1.2;

/** A press shorter than this many cells is a tap: it leaves a ripple, not a ribbon. */
const TAP = 2;
const DOT = 1.6;
/** The ripple: seconds it lasts, cells it starts at and travels, and bumps around it. */
const DROP_LIFE = 1.3;
const DROP_START = 1.5;
const DROP_REACH = 21;
const LOBES = 9;
/** How hard a ripple pushes the ink it passes, in cells per second, and how wide its front is. */
const SHOVE = 34;
const SHOVE_BAND = 3.5;

/** The 4×4 ordered dither: at 3/4, 1/2 and 1/4 it draws the card's grid of holes, checker and grid of dots. */
export const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const smooth = (t: number) => t * t * (3 - 2 * t);

/** 0 to 1 with one overshoot, so the wave springs out of the line. */
const spring = (age: number) => 1 - Math.exp(-age * 9) * Math.cos(age * 16);

/**
 * Ink density at an age: solid, then down the card's patterns (grid of holes,
 * checker, grid of dots, nothing), holding each one before easing to the next.
 */
export const levelAt = (age: number) => {
  const stage = clamp01((age - SOLID) / (LIFE - SOLID)) * 4;
  const whole = Math.min(3, Math.floor(stage));
  const eased = smooth(clamp01((stage - whole - DWELL / 2) / (1 - DWELL)));
  return 1 - (whole + eased) / 4;
};

/** Whether a cell shows ink of that age. */
export const inked = (col: number, row: number, age: number) =>
  BAYER[row % 4][col % 4] < levelAt(age) * 16;

/** How early or late each cell of a grid runs, in seconds. */
export const grainFor = (cols: number, rows: number) => {
  const grain = new Float32Array(cols * rows);
  for (let index = 0; index < grain.length; index += 1) {
    grain[index] =
      (hash(index % cols, Math.floor(index / cols)) - 0.5) * JITTER;
  }
  return grain;
};

/** The age of the youngest ink on each cell, LIFE where there is none. */
export interface InkField {
  ages: Float32Array;
  cols: number;
  rows: number;
}

/** When a field is drawn: `phase` is the wave's own clock, which stops with reduced motion. */
export interface Moment {
  /** False under reduced motion: no spring, no travelling wave, no ripple. */
  lively: boolean;
  now: number;
  phase: number;
}

interface InkPoint extends Point {
  born: number;
  /** Distance along the stroke, in cells. */
  s: number;
}

interface Stroke {
  points: InkPoint[];
  /** Where the brush laid its last point, before the water moved it. */
  tip: Point;
}

interface Drop extends Point {
  born: number;
}

/** One slice across a ribbon. */
interface Section {
  age: number;
  /** Share of the full thickness. */
  girth: number;
  nx: number;
  ny: number;
  s: number;
  x: number;
  y: number;
}

const touch = (
  { ages, cols, rows }: InkField,
  x: number,
  y: number,
  age: number
) => {
  const col = Math.floor(x);
  const row = Math.floor(y);
  if (col < 0 || row < 0 || col >= cols || row >= rows) {
    return;
  }
  const index = row * cols + col;
  if (age < ages[index]) {
    ages[index] = age;
  }
};

/** A filled disc of ink of one age. */
const blot = (field: InkField, spot: Point, radius: number, age: number) => {
  for (let y = spot.y - radius; y <= spot.y + radius; y += 1) {
    for (let x = spot.x - radius; x <= spot.x + radius; x += 1) {
      const distance = Math.hypot(
        Math.floor(x) + 0.5 - spot.x,
        Math.floor(y) + 0.5 - spot.y
      );
      if (distance <= radius) {
        touch(field, x, y, age);
      }
    }
  }
};

const dropRadius = (age: number) =>
  DROP_START + DROP_REACH * (1 - (1 - age / DROP_LIFE) ** 3);

/** A ripple: the wave bent into a ring that grows, thins and fades through the same patterns. */
const ripple = (field: InkField, drop: Drop, { now, phase }: Moment) => {
  const age = now - drop.born;
  const progress = age / DROP_LIFE;
  const radius = dropRadius(age);
  const swing = Math.min(SWING, radius * 0.17) * spring(age);
  const half = Math.max(0.6, (THICKNESS / 2) * (0.8 - 0.55 * progress));
  const fading = Math.max(0, progress - 0.1) / 0.9;
  const inkAge = fading === 0 ? 0 : SOLID + fading * (LIFE - SOLID);
  const edgeAge = fading * (LIFE - SOLID) * EDGE * 0.5;
  // Until the ring opens, the drop is a filled blob.
  const open = radius >= half * 1.6;
  const reach = Math.ceil(radius + swing + half) + 1;
  for (let row = Math.floor(drop.y) - reach; row <= drop.y + reach; row += 1) {
    for (
      let col = Math.floor(drop.x) - reach;
      col <= drop.x + reach;
      col += 1
    ) {
      const dx = col + 0.5 - drop.x;
      const dy = row + 0.5 - drop.y;
      const ring =
        radius +
        swing *
          Math.sin(LOBES * Math.atan2(dy, dx) - TAU * phase * WAVE_RATE * 2);
      const edge = (Math.hypot(dx, dy) - ring) / half;
      if (edge <= 1 && (edge >= -1 || !open)) {
        touch(field, col, row, inkAge + edgeAge * Math.min(1, edge * edge));
      }
    }
  }
};

/** Marks one slice across a ribbon, swung off the stroke by the wave. */
const stamp = (field: InkField, section: Section, moment: Moment) => {
  const { age, nx, ny, x, y } = section;
  if (age >= LIFE) {
    return;
  }
  const fading = Math.max(0, age - SOLID);
  const spread = 1 + (SPREAD * fading) / (LIFE - SOLID);
  const swell = moment.lively ? smooth(clamp01(age / SWELL)) : 1;
  const wave = Math.sin(TAU * (section.s / PERIOD - moment.phase * WAVE_RATE));
  const offset = SWING * (moment.lively ? spring(age) : 1) * wave;
  const half = Math.max(0.5, (THICKNESS / 2) * section.girth * spread * swell);
  for (let across = -half; across <= half; across += 0.5) {
    const edge = across / half;
    touch(
      field,
      x + nx * (offset + across),
      y + ny * (offset + across),
      age + fading * EDGE * edge * edge
    );
  }
};

const normalsOf = (points: InkPoint[]) => {
  const normals = new Float32Array(points.length * 2);
  let nx = 0;
  let ny = -1;
  for (let index = 0; index < points.length; index += 1) {
    const before = points[Math.max(0, index - NORMAL_SPAN)];
    const after = points[Math.min(points.length - 1, index + NORMAL_SPAN)];
    const length = Math.hypot(after.x - before.x, after.y - before.y);
    if (length > 1e-3) {
      nx = (after.y - before.y) / length;
      ny = -(after.x - before.x) / length;
    }
    normals[index * 2] = nx;
    normals[index * 2 + 1] = ny;
  }
  return normals;
};

/** A stroke as a ribbon: slim while short, rounded at both ends, thinner where the water stretched it. */
const ribbon = (field: InkField, points: InkPoint[], moment: Moment) => {
  const last = points.length - 1;
  const total = points[last].s;
  const body = Math.min(1, total / THICKNESS);
  const normals = normalsOf(points);
  const section: Section = { age: 0, girth: 1, nx: 0, ny: 0, s: 0, x: 0, y: 0 };
  for (let index = 0; index <= last; index += 1) {
    const next = Math.min(last, index + 1);
    const from = points[index];
    const to = points[next];
    const gap = Math.hypot(to.x - from.x, to.y - from.y);
    const stretch =
      next === index
        ? 1
        : Math.min(
            THICKEST,
            Math.max(THINNEST, (SPACING / (gap + 1e-3)) ** 0.7)
          );
    const steps = Math.max(1, Math.ceil(gap / SAMPLE));
    for (let step = 0; step < steps; step += 1) {
      const t = step / steps;
      const along = from.s + (to.s - from.s) * t;
      const end = Math.min(along, total - along) / (THICKNESS / 2);
      const cap = end >= 1 ? 1 : Math.sqrt(1 - (1 - end) ** 2);
      section.age = moment.now - (from.born + (to.born - from.born) * t);
      section.girth = stretch * body * cap;
      section.nx =
        normals[index * 2] + (normals[next * 2] - normals[index * 2]) * t;
      section.ny =
        normals[index * 2 + 1] +
        (normals[next * 2 + 1] - normals[index * 2 + 1]) * t;
      section.s = along;
      section.x = from.x + (to.x - from.x) * t;
      section.y = from.y + (to.y - from.y) * t;
      stamp(field, section, moment);
    }
  }
};

export interface Ink {
  /** Lets the water and the ripples move the ink for `seconds`, and drops what has faded. */
  flow: (fluid: Fluid | null, seconds: number, now: number) => void;
  isDry: () => boolean;
  /** Writes the age of the youngest ink on each cell of the field. */
  mark: (field: InkField, moment: Moment) => void;
  /** Brings the pressed brush towards a point, laying the stroke behind it. */
  moveTo: (x: number, y: number, seconds: number, now: number) => void;
  press: (x: number, y: number, now: number) => void;
  release: (now: number) => void;
}

/** What a hand leaves on the stage: strokes that grow into the card's wave, and ripples. */
export const createInk = (): Ink => {
  let strokes: Stroke[] = [];
  let drops: Drop[] = [];
  let current: Stroke | null = null;
  const brush: Point = { x: 0, y: 0 };

  /** A ripple pushes the ink it passes outwards, so a tap sends a bump through a ribbon. */
  const shove = (point: Point, seconds: number, now: number) => {
    for (const drop of drops) {
      const age = now - drop.born;
      const dx = point.x - drop.x;
      const dy = point.y - drop.y;
      const distance = Math.hypot(dx, dy) + 1e-3;
      const near = Math.exp(
        -(((distance - dropRadius(age)) / SHOVE_BAND) ** 2)
      );
      const push = (SHOVE * near * (1 - age / DROP_LIFE) * seconds) / distance;
      point.x += dx * push;
      point.y += dy * push;
    }
  };

  return {
    flow: (fluid, seconds, now) => {
      drops = drops.filter((drop) => now - drop.born < DROP_LIFE);
      for (const stroke of strokes) {
        for (const point of stroke.points) {
          const loose = smooth(clamp01((now - point.born - SET) / LOOSEN));
          if (fluid && stroke !== current) {
            shove(point, seconds, now);
          }
          if (fluid && loose > 0) {
            fluid.carry(point, seconds, loose);
          }
        }
        stroke.points = stroke.points.filter(
          (point) => now - point.born < LIFE
        );
      }
      strokes = strokes.filter(
        (stroke) => stroke.points.length > 0 || stroke === current
      );
    },
    isDry: () => strokes.length === 0 && drops.length === 0,
    mark: (field, moment) => {
      field.ages.fill(LIFE);
      for (const { points } of strokes) {
        const head = points.at(-1);
        if (head && head.s >= TAP) {
          ribbon(field, points, moment);
        } else if (head) {
          // A press that has not moved yet shows as a dot under the pointer.
          blot(field, head, DOT, 0);
        }
      }
      for (const drop of drops) {
        if (moment.lively) {
          ripple(field, drop, moment);
        } else {
          const faded = (moment.now - drop.born) / DROP_LIFE;
          blot(field, drop, DOT * 2, SOLID + faded * (LIFE - SOLID));
        }
      }
    },
    moveTo: (x, y, seconds, now) => {
      if (!current) {
        return;
      }
      const lag = 1 - Math.exp(-seconds / BRUSH_LAG);
      brush.x += (x - brush.x) * lag;
      brush.y += (y - brush.y) * lag;
      const { points, tip } = current;
      let gap = Math.hypot(brush.x - tip.x, brush.y - tip.y);
      let { s } = points.at(-1) ?? { s: 0 };
      while (gap >= SPACING) {
        tip.x += ((brush.x - tip.x) * SPACING) / gap;
        tip.y += ((brush.y - tip.y) * SPACING) / gap;
        s += SPACING;
        points.push({ born: now, s, x: tip.x, y: tip.y });
        gap -= SPACING;
      }
    },
    press: (x, y, now) => {
      brush.x = x;
      brush.y = y;
      current = { points: [{ born: now, s: 0, x, y }], tip: { x, y } };
      strokes.push(current);
    },
    release: (now) => {
      const pressed = current;
      current = null;
      const head = pressed?.points.at(-1);
      if (pressed && head && head.s < TAP) {
        strokes = strokes.filter((stroke) => stroke !== pressed);
        drops.push({ born: now, x: pressed.tip.x, y: pressed.tip.y });
      }
    },
  };
};
