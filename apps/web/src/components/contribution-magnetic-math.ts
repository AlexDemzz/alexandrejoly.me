import { CELL, CORNER_RADIUS, LEVEL_OPACITY } from "@/contribution-paths";

/** Magnetic field geometry & strength (in SVG viewBox units; one cell = 10, pitch = 13). */
export const REPULSE_RADIUS = 118;
const REPULSE_STRENGTH = 32;
const REPULSE_SOFTENING = 12;

export const ATTRACT_RADIUS = 148;
const ATTRACT_PULL = 0.72;
const RELEASE_KICK = 140;
const RELEASE_MIN_DISPLACEMENT = 0.5;
const RELEASE_DISPLACEMENT_SCALE = 24;
const RELEASE_SOFTENING = 6;

/** Spring physics (unit-mass, sub-stepped for 60Hz–120Hz+ stability). */
const HOVER_SPRING = { damping: 20, stiffness: 230 } as const;
const ATTRACT_SPRING = { damping: 22, stiffness: 270 } as const;
const RETURN_SPRING = { damping: 18, stiffness: 200 } as const;
const SPRING_SUBSTEP_S = 0.008;

/** Thresholds below which a cube is considered back home so rAF can sleep. */
const REST_POS_EPS = 0.05;
const REST_VEL_EPS = 0.3;

/** Precomputed opaque OKLCH steps from resting tone to energized tone per level. */
export const ENERGY_STEPS = 16;
/** Perceptual exponents matching sRGB alpha compositing lightness so the SVG handoff never blinks. */
const DARK_MODE_EXPONENT = 0.88;
const LIGHT_MODE_EXPONENT = 0.97;
/** Extra foreground lift applied to energized lower-level cubes so motion stays legible. */
const ACTIVE_LEVEL_BOOST = 0.14;
/** Reduced-motion displacement scale: gentler motion, not zero. */
export const REDUCED_MOTION_SCALE = 0.16;

export interface OklchColor {
  c: number;
  h: number;
  l: number;
}

export interface Point {
  x: number;
  y: number;
}

export type MagneticMode = "attract" | "idle" | "repel";

export interface MagneticPointer {
  mode: MagneticMode;
  x: number;
  y: number;
}

export interface MagneticCube {
  dx: number;
  dy: number;
  homeX: number;
  homeY: number;
  /** Index into the generated opaque OKLCH level palette (0..4). */
  level: number;
  vx: number;
  vy: number;
}

const PATH_TAG_RE = /<path\b(?<attrs>[^>]*)\/>/gu;
const ATTR_D_RE = /\bd="(?<d>[^"]+)"/u;
const ATTR_OPACITY_RE = /\bopacity="(?<opacity>[^"]+)"/u;
const MOVE_RE =
  /(?<cmd>[Mm])(?<x>-?\d+(?:\.\d+)?)(?:\s+|(?=-))(?<y>-?\d+(?:\.\d+)?)/gu;
const OKLCH_RE =
  /^oklch\(\s*(?<l>[\d.]+)(?<pct>%?)\s+(?<c>[\d.]+)\s+(?<h>[\d.]+|none)/u;

export const clamp01 = (value: number): number =>
  Math.min(1, Math.max(0, value));

const smoothstep = (t: number): number => t * t * (3 - 2 * t);

export const parseOklch = (value: string): OklchColor | null => {
  const match = OKLCH_RE.exec(value.trim());
  if (!match?.groups) {
    return null;
  }
  const rawL = Number(match.groups.l);
  const l = match.groups.pct === "%" ? rawL / 100 : rawL;
  const c = Number(match.groups.c);
  const h = match.groups.h === "none" ? 0 : Number(match.groups.h);
  return { c, h, l };
};

const formatOklch = ({ c, h, l }: OklchColor): string =>
  `oklch(${l.toFixed(4)} ${c.toFixed(4)} ${h.toFixed(2)})`;

const mixOklch = (from: OklchColor, to: OklchColor, t: number): OklchColor => {
  const factor = clamp01(t);
  let dh = to.h - from.h;
  if (dh > 180) {
    dh -= 360;
  } else if (dh < -180) {
    dh += 360;
  }
  return {
    c: from.c + (to.c - from.c) * factor,
    h: (from.h + dh * factor + 360) % 360,
    l: from.l + (to.l - from.l) * factor,
  };
};

/**
 * Generates an opaque `oklch()` color ramp for each contribution level (no
 * alpha channel). Each level maps `[0..ENERGY_STEPS]` from its resting tone on
 * `--background` to its energized `--foreground` tone.
 */
export const buildOpaqueLevelPalette = (
  background: OklchColor,
  muted: OklchColor,
  foreground: OklchColor
): string[][] => {
  const exponent =
    background.l < muted.l ? DARK_MODE_EXPONENT : LIGHT_MODE_EXPONENT;

  return LEVEL_OPACITY.map((strength) => {
    const restT = strength ** exponent;
    const activeT = Math.min(1, restT + ACTIVE_LEVEL_BOOST * (1 - restT));
    const restColor = mixOklch(background, muted, restT);
    const activeColor = mixOklch(background, foreground, activeT);

    return Array.from({ length: ENERGY_STEPS + 1 }, (_, step) =>
      formatOklch(mixOklch(restColor, activeColor, step / ENERGY_STEPS))
    );
  });
};

const nearestLevel = (strength: number): number => {
  let bestIndex = 0;
  let bestDiff = Math.abs(strength - LEVEL_OPACITY[0]);
  for (let index = 1; index < LEVEL_OPACITY.length; index += 1) {
    const diff = Math.abs(strength - LEVEL_OPACITY[index]);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIndex = index;
    }
  }
  return bestIndex;
};

/**
 * Parses `/contributions.svg` into individual cubes with exact home positions
 * and contribution level indices, reusing the browser-cached SVG so the home
 * HTML never carries cell markup.
 */
export const parseGraphSvg = (svgText: string): MagneticCube[] => {
  const cubes: MagneticCube[] = [];
  for (const match of svgText.matchAll(PATH_TAG_RE)) {
    const attrs = match.groups?.attrs;
    if (!attrs) {
      continue;
    }
    const d = ATTR_D_RE.exec(attrs)?.groups?.d;
    if (!d) {
      continue;
    }
    const opacityAttr = ATTR_OPACITY_RE.exec(attrs)?.groups?.opacity;
    const strength = opacityAttr === undefined ? 1 : Number(opacityAttr);
    const level = nearestLevel(strength);

    let penX = 0;
    let penY = 0;
    for (const move of d.matchAll(MOVE_RE)) {
      const { cmd, x, y } = move.groups ?? {};
      const mx = Number(x);
      const my = Number(y);
      if (cmd === "M") {
        penX = mx;
        penY = my;
      } else {
        penX += mx;
        penY += my;
      }
      cubes.push({
        dx: 0,
        dy: 0,
        homeX: penX - CORNER_RADIUS,
        homeY: penY - CORNER_RADIUS,
        level,
        vx: 0,
        vy: 0,
      });
    }
  }
  return cubes;
};

/**
 * Computes the magnetic target offset `(x, y)` for one cube given the pointer
 * position and polarity (`repel` on hover, `attract` on mousedown, `idle` at rest).
 */
export const magneticTarget = (
  cube: Pick<MagneticCube, "homeX" | "homeY">,
  pointer: MagneticPointer,
  reducedMotion = false
): Point => {
  if (pointer.mode === "idle") {
    return { x: 0, y: 0 };
  }
  const cx = cube.homeX + CELL / 2;
  const cy = cube.homeY + CELL / 2;
  const rx = cx - pointer.x;
  const ry = cy - pointer.y;
  const distance = Math.hypot(rx, ry);
  const amplitude = reducedMotion ? REDUCED_MOTION_SCALE : 1;

  if (pointer.mode === "attract") {
    if (distance >= ATTRACT_RADIUS) {
      return { x: 0, y: 0 };
    }
    const influence = smoothstep(1 - distance / ATTRACT_RADIUS);
    return {
      x: -rx * ATTRACT_PULL * influence * amplitude,
      y: -ry * ATTRACT_PULL * influence * amplitude,
    };
  }

  if (distance >= REPULSE_RADIUS) {
    return { x: 0, y: 0 };
  }
  const influence = smoothstep(1 - distance / REPULSE_RADIUS);
  const norm = Math.hypot(rx, ry, REPULSE_SOFTENING);
  const push = REPULSE_STRENGTH * influence * amplitude;
  return {
    x: (rx / norm) * push,
    y: (ry / norm) * push,
  };
};

/**
 * Gives cubes pulled inward during an inverted-polarity hold a gentle outward
 * impulse on release so flipping back feels responsive.
 */
export const applyReleasePulse = (
  cubes: MagneticCube[],
  origin: Point
): void => {
  for (const cube of cubes) {
    const cx = cube.homeX + CELL / 2 + cube.dx;
    const cy = cube.homeY + CELL / 2 + cube.dy;
    const rx = cx - origin.x;
    const ry = cy - origin.y;
    const distance = Math.hypot(rx, ry);
    if (distance >= ATTRACT_RADIUS) {
      continue;
    }
    const displaced = Math.hypot(cube.dx, cube.dy);
    if (displaced < RELEASE_MIN_DISPLACEMENT) {
      continue;
    }
    const strength =
      clamp01(displaced / RELEASE_DISPLACEMENT_SCALE) * RELEASE_KICK;
    const norm = Math.hypot(rx, ry, RELEASE_SOFTENING);
    cube.vx += (rx / norm) * strength;
    cube.vy += (ry / norm) * strength;
  }
};

const springForMode = (mode: MagneticMode) => {
  if (mode === "attract") {
    return ATTRACT_SPRING;
  }
  if (mode === "repel") {
    return HOVER_SPRING;
  }
  return RETURN_SPRING;
};

/**
 * Advances all cube springs by `seconds`.
 * Returns `true` while any cube is still moving toward its target, `false` once
 * settled so `requestAnimationFrame` can sleep.
 */
export const stepMagneticField = (
  cubes: MagneticCube[],
  seconds: number,
  pointer: MagneticPointer
): boolean => {
  const spring = springForMode(pointer.mode);
  const substeps = Math.max(1, Math.ceil(seconds / SPRING_SUBSTEP_S));
  const dt = seconds / substeps;
  let moving = false;

  for (const cube of cubes) {
    const target = magneticTarget(cube, pointer);
    const hasMotion =
      target.x !== 0 ||
      target.y !== 0 ||
      cube.dx !== 0 ||
      cube.dy !== 0 ||
      cube.vx !== 0 ||
      cube.vy !== 0;

    if (!hasMotion) {
      continue;
    }

    for (let step = 0; step < substeps; step += 1) {
      const fx =
        -spring.stiffness * (cube.dx - target.x) - spring.damping * cube.vx;
      const fy =
        -spring.stiffness * (cube.dy - target.y) - spring.damping * cube.vy;
      cube.vx += fx * dt;
      cube.vy += fy * dt;
      cube.dx += cube.vx * dt;
      cube.dy += cube.vy * dt;
    }

    const atTarget =
      Math.abs(cube.dx - target.x) < REST_POS_EPS &&
      Math.abs(cube.dy - target.y) < REST_POS_EPS &&
      Math.abs(cube.vx) < REST_VEL_EPS &&
      Math.abs(cube.vy) < REST_VEL_EPS;

    if (atTarget) {
      cube.dx = target.x;
      cube.dy = target.y;
      cube.vx = 0;
      cube.vy = 0;
    } else {
      moving = true;
    }
  }

  return moving;
};

export const isFieldAtRest = (cubes: MagneticCube[]): boolean => {
  for (const cube of cubes) {
    if (cube.dx !== 0 || cube.dy !== 0 || cube.vx !== 0 || cube.vy !== 0) {
      return false;
    }
  }
  return true;
};
