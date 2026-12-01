/** A point on the grid, in cells. */
export interface Point {
  x: number;
  y: number;
}

export interface Fluid {
  /** Moves a point with the water for `seconds`, by `share` of the flow under it. */
  carry: (point: Point, seconds: number, share: number) => void;
  /** Advances the water by `seconds`; returns its fastest flow, in cells per second. */
  step: (seconds: number) => number;
  /** Drags the water along the segment a pointer covered in `seconds`. */
  stir: (from: Point, to: Point, seconds: number) => void;
}

/** Seconds for a flow nobody feeds to fall to 37%. */
const FADE = 1.2;
/** Puts back the swirls a grid this coarse smooths away. */
const VORTICITY = 10;
const PRESSURE_STEPS = 24;
/** The stir's radius, in cells. */
const REACH = 5;
/** Share of the pointer's speed the water under it takes. */
const GRIP = 0.5;
/** The fastest a pointer can push the water, in cells per second, so a flick bends ink without scattering it. */
const MAX_PUSH = 34;

/** Incompressible water on a grid of `cols` by `rows` cells, stirred by a pointer. */
export const createFluid = (cols: number, rows: number): Fluid => {
  const count = cols * rows;
  let u = new Float32Array(count);
  let v = new Float32Array(count);
  let nextU = new Float32Array(count);
  let nextV = new Float32Array(count);
  const pressure = new Float32Array(count);
  const divergence = new Float32Array(count);
  const curl = new Float32Array(count);

  const at = (x: number, y: number) =>
    Math.min(rows - 1, Math.max(0, y)) * cols +
    Math.min(cols - 1, Math.max(0, x));

  /** A field read between cell centres, held at the edges. */
  const sample = (field: Float32Array, x: number, y: number) => {
    const gridX = Math.min(cols - 1.001, Math.max(0, x - 0.5));
    const gridY = Math.min(rows - 1.001, Math.max(0, y - 0.5));
    const left = Math.floor(gridX);
    const top = Math.floor(gridY);
    const fx = gridX - left;
    const above = top * cols + left;
    const below = above + cols;
    const upper = field[above] + (field[above + 1] - field[above]) * fx;
    const lower = field[below] + (field[below + 1] - field[below]) * fx;
    return upper + (lower - upper) * (gridY - top);
  };

  /** Removes what would pile water up or thin it out, so the flow only turns. */
  const project = () => {
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        divergence[at(x, y)] =
          0.5 *
          (u[at(x + 1, y)] -
            u[at(x - 1, y)] +
            v[at(x, y + 1)] -
            v[at(x, y - 1)]);
      }
    }
    pressure.fill(0);
    for (let pass = 0; pass < PRESSURE_STEPS; pass += 1) {
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          const around =
            pressure[at(x - 1, y)] +
            pressure[at(x + 1, y)] +
            pressure[at(x, y - 1)] +
            pressure[at(x, y + 1)];
          pressure[at(x, y)] = (around - divergence[at(x, y)]) / 4;
        }
      }
    }
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const index = at(x, y);
        u[index] -= 0.5 * (pressure[at(x + 1, y)] - pressure[at(x - 1, y)]);
        v[index] -= 0.5 * (pressure[at(x, y + 1)] - pressure[at(x, y - 1)]);
      }
    }
  };

  const confine = (seconds: number) => {
    for (let y = 1; y < rows - 1; y += 1) {
      for (let x = 1; x < cols - 1; x += 1) {
        curl[at(x, y)] =
          0.5 *
          (v[at(x + 1, y)] -
            v[at(x - 1, y)] -
            u[at(x, y + 1)] +
            u[at(x, y - 1)]);
      }
    }
    for (let y = 2; y < rows - 2; y += 1) {
      for (let x = 2; x < cols - 2; x += 1) {
        const index = at(x, y);
        const slopeX =
          0.5 * (Math.abs(curl[at(x + 1, y)]) - Math.abs(curl[at(x - 1, y)]));
        const slopeY =
          0.5 * (Math.abs(curl[at(x, y + 1)]) - Math.abs(curl[at(x, y - 1)]));
        const length = Math.hypot(slopeX, slopeY) + 1e-5;
        const spin = curl[index] * VORTICITY * seconds;
        u[index] += (slopeY / length) * spin;
        v[index] -= (slopeX / length) * spin;
      }
    }
  };

  /** Carries the flow along itself: each cell takes the velocity that arrives there. */
  const advect = (seconds: number) => {
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const index = at(x, y);
        const fromX = x + 0.5 - u[index] * seconds;
        const fromY = y + 0.5 - v[index] * seconds;
        nextU[index] = sample(u, fromX, fromY);
        nextV[index] = sample(v, fromX, fromY);
      }
    }
    [u, nextU] = [nextU, u];
    [v, nextV] = [nextV, v];
  };

  const fade = (seconds: number) => {
    const kept = Math.exp(-seconds / FADE);
    let fastest = 0;
    for (let index = 0; index < count; index += 1) {
      u[index] *= kept;
      v[index] *= kept;
      fastest = Math.max(fastest, Math.hypot(u[index], v[index]));
    }
    return fastest;
  };

  /** Pulls the water around one spot towards a velocity, most at its centre. */
  const push = (spot: Point, velocity: Point, grip: number) => {
    const span = REACH * 2;
    for (let y = Math.floor(spot.y) - span; y <= spot.y + span; y += 1) {
      for (let x = Math.floor(spot.x) - span; x <= spot.x + span; x += 1) {
        if (x >= 0 && y >= 0 && x < cols && y < rows) {
          const distance = Math.hypot(x + 0.5 - spot.x, y + 0.5 - spot.y);
          const pull = Math.exp(-((distance / REACH) ** 2)) * grip;
          const index = at(x, y);
          u[index] += (velocity.x - u[index]) * pull;
          v[index] += (velocity.y - v[index]) * pull;
        }
      }
    }
  };

  return {
    carry: (point, seconds, share) => {
      const flowX = sample(u, point.x, point.y);
      const flowY = sample(v, point.x, point.y);
      point.x += flowX * seconds * share;
      point.y += flowY * seconds * share;
    },
    step: (seconds) => {
      confine(seconds);
      project();
      advect(seconds);
      project();
      return fade(seconds);
    },
    stir: (from, to, seconds) => {
      const distance = Math.hypot(to.x - from.x, to.y - from.y);
      if (distance === 0 || seconds === 0) {
        return;
      }
      const speed = Math.min(MAX_PUSH, distance / seconds) / distance;
      const velocity = {
        x: (to.x - from.x) * speed,
        y: (to.y - from.y) * speed,
      };
      const steps = Math.max(1, Math.ceil(distance));
      for (let step = 1; step <= steps; step += 1) {
        const along = step / steps;
        push(
          {
            x: from.x + (to.x - from.x) * along,
            y: from.y + (to.y - from.y) * along,
          },
          velocity,
          GRIP / steps
        );
      }
    },
  };
};
