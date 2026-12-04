import { CELL, CORNER_RADIUS, LEVEL_OPACITY } from "@/contribution-paths";

/*
 * Skyline: the year stands up. Under the pointer each cell extrudes into a
 * tower as tall as its contribution level, a hill of buildings that follows
 * the hand. Holding the press raises the whole year into a city, outwards from
 * the pointer; letting go sinks it back to the hill. Sizes are in the graph's
 * viewBox units.
 */

export interface SkylineCell {
  cx: number;
  cy: number;
  level: number;
  x: number;
  y: number;
}

export interface SkylinePointer {
  inside: boolean;
  pressed: boolean;
  x: number;
  y: number;
}

export interface GraphSize {
  height: number;
  width: number;
}

export type Rgb = readonly [number, number, number];

/** The theme's colours as the browser paints them. */
export interface ThemeTokens {
  background: Rgb;
  foreground: Rgb;
  muted: Rgb;
}

export interface SkylineScene {
  draw: (ctx: CanvasRenderingContext2D) => void;
  /** The frame shown with reduced motion. */
  drawStill: (ctx: CanvasRenderingContext2D, pointer: SkylinePointer) => void;
  recolor: (tokens: ThemeTokens) => void;
  /** Advances the scene; returns true while something still moves. */
  step: (seconds: number, pointer: SkylinePointer) => boolean;
}

/* An empty day stays on the ground. */
const LEVEL_HEIGHT = [0, 5.5, 10, 15, 20];
const TALLEST = Math.max(...LEVEL_HEIGHT);
/** Canvas margin around the graph: the tallest tower, its lean and its spring's overshoot. */
export const BLEED = TALLEST + 6;
/** The hill is already up when the pointer gets this close to the graph. */
export const HOVER_MARGIN = 28;

/* Towers lean a little away from the pointer, so the city shifts as it moves. */
const SIDE_LEAN = 0.16;
const LEAN_DISTANCE = 120;
const FLAT_BELOW = 0.3;

const HILL_REACH = 112;
const HILL_SLOPE = 92;
/* The hill answers the pointer at once; the city spreads at the pace of a hold. */
const ENTER_SPEED = 2400;
const SPREAD_SPEED = 950;
const SINK_SPEED = 1500;
const RISE_SPRING = { damping: 30, stiffness: 400 } as const;
const SPRING_SUBSTEP_S = 0.008;
const SPRING_REST = 0.004;

/* A line of page colour around each tower, so it stands clear of the one behind. */
const KEYLINE = 1.6;
const KEYLINE_PER_HEIGHT = 0.4;

/*
 * Light falls from above in both schemes: roofs keep their level's tone, so
 * the year stays readable, and walls sit in shade, towards the foreground on a
 * light page and towards the page itself on a dark one.
 */
const LIGHT_WALL = 0.55;
const LIGHT_ROOF = 0.06;
const DARK_WALL = 0.5;
const DARK_ROOF = 0.35;
const STILL_GLOW = 0.6;
const TONE_STEPS = 16;

const PATH_TAG_RE = /<path\b(?<attrs>[^>]*)\/>/gu;
const ATTR_D_RE = /\bd="(?<d>[^"]+)"/u;
const ATTR_OPACITY_RE = /\bopacity="(?<opacity>[^"]+)"/u;
const MOVE_RE =
  /(?<cmd>[Mm])(?<x>-?\d+(?:\.\d+)?)(?:\s+|(?=-))(?<y>-?\d+(?:\.\d+)?)/gu;

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

const smoothstep = (t: number): number => t * t * (3 - 2 * t);

const nearestLevel = (opacity: number): number => {
  let best = 0;
  for (const [level, levelOpacity] of LEVEL_OPACITY.entries()) {
    if (
      Math.abs(opacity - levelOpacity) < Math.abs(opacity - LEVEL_OPACITY[best])
    ) {
      best = level;
    }
  }
  return best;
};

/**
 * Reads the cells back out of `/contributions.svg`, which the browser already
 * holds for the mask, so the page's HTML never carries them.
 */
export const parseGraphSvg = (svgText: string): SkylineCell[] => {
  const cells: SkylineCell[] = [];
  for (const match of svgText.matchAll(PATH_TAG_RE)) {
    const attrs = match.groups?.attrs ?? "";
    const d = ATTR_D_RE.exec(attrs)?.groups?.d;
    if (!d) {
      continue;
    }
    const opacity = ATTR_OPACITY_RE.exec(attrs)?.groups?.opacity;
    const level = nearestLevel(opacity === undefined ? 1 : Number(opacity));

    /* Each path moves to a cell's inner corner, inset by the corner radius. */
    let penX = 0;
    let penY = 0;
    for (const move of d.matchAll(MOVE_RE)) {
      const { cmd, x, y } = move.groups ?? {};
      penX = cmd === "M" ? Number(x) : penX + Number(x);
      penY = cmd === "M" ? Number(y) : penY + Number(y);
      const left = penX - CORNER_RADIUS;
      const top = penY - CORNER_RADIUS;
      cells.push({
        cx: left + CELL / 2,
        cy: top + CELL / 2,
        level,
        x: left,
        y: top,
      });
    }
  }
  return cells;
};

export const mixRgb = (from: Rgb, to: Rgb, amount: number): Rgb => [
  from[0] + (to[0] - from[0]) * amount,
  from[1] + (to[1] - from[1]) * amount,
  from[2] + (to[2] - from[2]) * amount,
];

const cssRgb = ([red, green, blue]: Rgb): string =>
  `rgb(${Math.round(red)} ${Math.round(green)} ${Math.round(blue)})`;

const brightness = ([red, green, blue]: Rgb): number => red + green + blue;

interface Tones {
  background: string;
  glow: string[][];
  rest: string[];
  roof: string[][];
  wall: string[][];
}

const ramp = (from: Rgb, to: Rgb): string[] =>
  Array.from({ length: TONE_STEPS + 1 }, (_, step) =>
    cssRgb(mixRgb(from, to, step / TONE_STEPS))
  );

/** The ramps from each level's resting tone to its lit roof, shaded wall and reduced-motion glow. */
export const buildTones = (tokens: ThemeTokens): Tones => {
  const { background, foreground, muted } = tokens;
  const dark = brightness(background) < brightness(foreground);
  /* The static graph is the muted tone at each level's opacity over the page. */
  const rests = LEVEL_OPACITY.map((opacity) =>
    mixRgb(background, muted, opacity)
  );
  return {
    background: cssRgb(background),
    glow: rests.map((rest) => ramp(rest, mixRgb(rest, foreground, STILL_GLOW))),
    rest: rests.map(cssRgb),
    roof: rests.map((rest) =>
      ramp(rest, mixRgb(rest, foreground, dark ? DARK_ROOF : LIGHT_ROOF))
    ),
    wall: rests.map((rest) =>
      ramp(
        rest,
        dark
          ? mixRgb(rest, background, DARK_WALL)
          : mixRgb(rest, foreground, LIGHT_WALL)
      )
    ),
  };
};

const toneAt = (tones: string[][], level: number, amount: number): string =>
  tones[level][Math.round(clamp01(amount) * TONE_STEPS)];

interface Sprung {
  value: number;
  velocity: number;
}

/** Unit-mass spring, sub-stepped; returns true while it still moves. */
const stepSpring = (sprung: Sprung, target: number, seconds: number) => {
  const substeps = Math.max(1, Math.ceil(seconds / SPRING_SUBSTEP_S));
  const dt = seconds / substeps;
  for (let step = 0; step < substeps; step += 1) {
    const force =
      -RISE_SPRING.stiffness * (sprung.value - target) -
      RISE_SPRING.damping * sprung.velocity;
    sprung.velocity += force * dt;
    sprung.value += sprung.velocity * dt;
  }
  if (
    Math.abs(sprung.value - target) < SPRING_REST &&
    Math.abs(sprung.velocity) < SPRING_REST * 10
  ) {
    sprung.value = target;
    sprung.velocity = 0;
    return false;
  }
  return true;
};

const traceCell = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
  ctx.roundRect(x, y, CELL, CELL, CORNER_RADIUS);
};

/* The tower's body: the cell's middle swept from the ground up to the roof's. */
const traceBody = (
  ctx: CanvasRenderingContext2D,
  cell: SkylineCell,
  roofX: number,
  roofY: number
) => {
  const middle = CELL / 2;
  ctx.beginPath();
  ctx.moveTo(cell.x, cell.y + middle);
  ctx.lineTo(cell.x + CELL, cell.y + middle);
  ctx.lineTo(roofX + CELL, roofY + middle);
  ctx.lineTo(roofX, roofY + middle);
  ctx.closePath();
};

export const createSkyline = (
  cells: SkylineCell[],
  size: GraphSize
): SkylineScene => {
  const rises: Sprung[] = cells.map(() => ({ value: 0, velocity: 0 }));
  const heights = cells.map((cell) => LEVEL_HEIGHT[cell.level] ?? 0);
  const leans = new Float32Array(cells.length);
  const standing: number[] = [];
  let tones: Tones | null = null;
  let originX = 0;
  let originY = 0;
  let front = 0;
  let cityStanding = false;

  /* How far the front must travel from the pointer to stand the whole year up. */
  const cityReach = (): number =>
    Math.hypot(
      Math.max(originX, size.width - originX),
      Math.max(originY, size.height - originY)
    ) + HILL_SLOPE;

  /* Back rows first; in a row, the tower nearer the pointer leans over the farther one. */
  const byDepth = (a: number, b: number): number =>
    cells[a].y - cells[b].y ||
    Math.abs(cells[b].cx - originX) - Math.abs(cells[a].cx - originX);

  const isFlat = (index: number) =>
    rises[index].value * heights[index] < FLAT_BELOW;

  /* One path per level, as the static graph draws them, so the edges match it to the pixel. */
  const drawAtRest = (
    ctx: CanvasRenderingContext2D,
    rest: string[],
    isAtRest: (index: number) => boolean
  ) => {
    for (const [level, tone] of rest.entries()) {
      ctx.fillStyle = tone;
      ctx.beginPath();
      for (const [index, cell] of cells.entries()) {
        if (cell.level === level && isAtRest(index)) {
          traceCell(ctx, cell.x, cell.y);
        }
      }
      ctx.fill();
    }
  };

  return {
    draw: (ctx) => {
      if (!tones) {
        return;
      }
      drawAtRest(ctx, tones.rest, isFlat);

      standing.length = 0;
      for (const [index, cell] of cells.entries()) {
        if (!isFlat(index)) {
          const offset = (cell.cx - originX) / LEAN_DISTANCE;
          leans[index] = Math.max(-1, Math.min(1, offset));
          standing.push(index);
        }
      }
      standing.sort(byDepth);

      ctx.strokeStyle = tones.background;
      ctx.lineJoin = "round";
      for (const index of standing) {
        const cell = cells[index];
        const rise = rises[index].value;
        const height = rise * heights[index];
        const roofX = cell.x + leans[index] * height * SIDE_LEAN;
        const roofY = cell.y - height;

        ctx.lineWidth = Math.min(KEYLINE, height * KEYLINE_PER_HEIGHT);
        ctx.beginPath();
        traceCell(ctx, cell.x, cell.y);
        traceCell(ctx, roofX, roofY);
        ctx.stroke();
        traceBody(ctx, cell, roofX, roofY);
        ctx.stroke();

        ctx.fillStyle = toneAt(tones.wall, cell.level, rise);
        ctx.beginPath();
        traceCell(ctx, cell.x, cell.y);
        ctx.fill();
        traceBody(ctx, cell, roofX, roofY);
        ctx.fill();

        ctx.fillStyle = toneAt(tones.roof, cell.level, rise);
        ctx.beginPath();
        traceCell(ctx, roofX, roofY);
        ctx.fill();
      }
    },
    /* Nothing rises with reduced motion: the cells the hill would lift take its light instead. */
    drawStill: (ctx, pointer) => {
      if (!tones) {
        return;
      }
      const glowOf = (cell: SkylineCell) =>
        1 - Math.hypot(cell.cx - pointer.x, cell.cy - pointer.y) / HILL_REACH;
      drawAtRest(ctx, tones.rest, (index) => glowOf(cells[index]) <= 0);
      for (const cell of cells) {
        const glow = glowOf(cell);
        if (glow > 0) {
          ctx.fillStyle = toneAt(tones.glow, cell.level, glow);
          ctx.beginPath();
          traceCell(ctx, cell.x, cell.y);
          ctx.fill();
        }
      }
    },
    recolor: (tokens) => {
      tones = buildTones(tokens);
    },
    step: (seconds, pointer) => {
      if (pointer.inside) {
        originX = pointer.x;
        originY = pointer.y;
      }
      const reach = cityReach();
      const holding = pointer.inside && pointer.pressed;
      let target = 0;
      if (pointer.inside) {
        target = pointer.pressed ? reach : HILL_REACH;
      }
      /* Once the whole year stands, dragging the hold keeps all of it up. */
      if (holding && cityStanding) {
        front = reach;
      }
      /* A front beyond the last cell would only delay the way back. */
      front = Math.min(front, reach);
      let speed = SINK_SPEED;
      if (target > front) {
        speed = front < HILL_REACH ? ENTER_SPEED : SPREAD_SPEED;
      }
      const stride = speed * seconds;
      const spreading = Math.abs(target - front) > stride;
      front = spreading ? front + Math.sign(target - front) * stride : target;
      cityStanding = holding && front >= reach;

      let moving = spreading;
      for (const [index, cell] of cells.entries()) {
        const sprung = rises[index];
        const distance = Math.hypot(cell.cx - originX, cell.cy - originY);
        const rise = smoothstep(clamp01((front - distance) / HILL_SLOPE));
        if (rise === 0 && sprung.value <= 0) {
          /* Below the ground nothing shows, so the tail of the spring is not worth a frame. */
          sprung.value = 0;
          sprung.velocity = 0;
        } else if (stepSpring(sprung, rise, seconds)) {
          moving = true;
        }
      }
      return moving;
    },
  };
};
