import { CAMERA, DRAWER, FLAG, FRAME, KEY, KEYS, SHEET } from "./drawer-frame";

export interface FrameWindow {
  h: number;
  w: number;
  x: number;
  y: number;
}

export interface Pose {
  drawer: number;
  flag: number;
  keys: number[];
}

export type DrawerEvent =
  | { place: number; type: "key-down" }
  | { place: number; type: "key-up" }
  | { place: number; type: "key-locked" }
  | { type: "flag-down" }
  | { type: "flag-up" }
  | { type: "bell" }
  | { type: "release" }
  | { speed: number; type: "roll" }
  | { speed: number; type: "stop" }
  | { speed: number; type: "shut" };

type Vector = readonly [number, number, number];

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const minus = (a: Vector, b: Vector): Vector => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
];
const along = (a: Vector, axis: Vector, by: number): Vector => [
  a[0] + axis[0] * by,
  a[1] + axis[1] * by,
  a[2] + axis[2] * by,
];

const FOCAL = FRAME.height / 2 / Math.tan(((CAMERA.fov / 2) * Math.PI) / 180);
const RIGHT: Vector = [1, 0, 0];
const FORWARD: Vector = (() => {
  const run = minus(CAMERA.target, CAMERA.position);
  const length = Math.hypot(...run);
  return [run[0] / length, run[1] / length, run[2] / length];
})();
const UP: Vector = [0, -FORWARD[2], FORWARD[1]];

const project = (v: Vector): Vector => {
  const depth = dot(FORWARD, v);
  return [
    FOCAL * dot(RIGHT, v) + (FRAME.width / 2) * depth,
    -FOCAL * dot(UP, v) + (FRAME.height / 2) * depth,
    depth,
  ];
};

export const frontTop = (out: number) => {
  const [, y, depth] = project(
    minus(along(DRAWER.front, [0, 0, 1], out), CAMERA.position)
  );
  return y / depth;
};
export const SHUT_Y = frontTop(0);
export const OPEN_Y = frontTop(DRAWER.travel);

const travelAt = (y: number) => {
  const shut = project(minus(DRAWER.front, CAMERA.position));
  const step = project([0, 0, 1]);
  return (y * shut[2] - shut[1]) / (step[1] - y * step[2]);
};

export const frontBox = (out: number) => {
  const [x, , z] = DRAWER.front;
  const at = (px: number, py: number) => {
    const [sx, sy, depth] = project(minus([px, py, z + out], CAMERA.position));
    return { x: sx / depth, y: sy / depth };
  };
  const top = at(x, DRAWER.front[1]);
  return {
    h: at(x, DRAWER.foot).y - top.y,
    w: 2 * (top.x - FRAME.width / 2),
    y: top.y,
  };
};

export interface View {
  scale: number;
  x: number;
  y: number;
}

const laid = (
  origin: Vector,
  across: Vector,
  down: Vector,
  metres: number,
  { scale, x, y }: View
) => {
  const columns = [
    project(along([0, 0, 0], across, metres)),
    project(along([0, 0, 0], down, metres)),
    project(minus(origin, CAMERA.position)),
  ].map(([sx, sy, depth]) => [
    (sx - x * depth) * scale,
    (sy - y * depth) * scale,
    depth,
  ]);
  const [a, b, c] = columns.map((column) =>
    column.map((value) => value / columns[2][2])
  );
  return `matrix3d(${a[0]},${a[1]},0,${a[2]},${b[0]},${b[1]},0,${b[2]},0,0,1,0,${c[0]},${c[1]},0,1)`;
};

const KEY_DOWN: Vector = [0, KEY.axis[2], -KEY.axis[1]];
const FACE_DEPTH = 0.0007;
const FLAG_PRINT = 0.0002;

export const sheetMatrix = (out: number, width: number, view: View) =>
  laid(
    [-SHEET.half, SHEET.far[1], SHEET.far[2] + out],
    RIGHT,
    [0, 0, 1],
    (2 * SHEET.half) / width,
    view
  );

export const keyMatrix = (
  place: number,
  down: number,
  width: number,
  view: View
) => {
  const { face, half } = KEYS[place];
  const centre = along(face, KEY.axis, down * KEY.travel + FACE_DEPTH);
  return laid(
    along(along(centre, RIGHT, -half), KEY_DOWN, -KEY.radius),
    RIGHT,
    KEY_DOWN,
    (2 * half) / width,
    view
  );
};

export const flagMatrix = (up: number, width: number, view: View) => {
  const centre = along(FLAG.center, FLAG.axis, (1 - up) * FLAG.drop);
  const corner = along(
    along(centre, RIGHT, -FLAG.half),
    FLAG.axis,
    -FLAG.height / 2
  );
  return laid(
    [corner[0], corner[1], corner[2] + FLAG_PRINT],
    RIGHT,
    FLAG.axis,
    (2 * FLAG.half) / width,
    view
  );
};

interface Spring {
  damping: number;
  rate: number;
}

const KEY_PRESS: Spring = { damping: 1, rate: 150 };
const KEY_RETURN: Spring = { damping: 0.62, rate: 62 };
const FLAG_FALL: Spring = { damping: 1, rate: 80 };
const FLAG_RISE: Spring = { damping: 0.6, rate: 40 };
const LOCKED_DEPTH = 0.13;
const STEP_S = 1 / 480;
const LONGEST_FRAME_S = 1 / 20;
const RESTED = 1e-3;

const REBOUND_PER_SPEED = 0.0032;
const REBOUND_MOST = 0.03;
const REBOUND_MS = 95;
const REBOUND_KEPT = 0.28;
const REBOUND_COUNT = 3;

const LATCH = 0.1;
const THROWN = 1.6;
const SPEED_WINDOW_MS = 80;
const WATCH_MS = 1400;
const ROLL_REST_MS = 60;

interface Part {
  at: number;
  speed: number;
  spring: Spring;
  target: number;
}

const advance = (part: Part, seconds: number) => {
  const { damping, rate } = part.spring;
  for (let left = seconds; left > 0; left -= STEP_S) {
    const step = Math.min(left, STEP_S);
    part.speed +=
      (rate * rate * (part.target - part.at) -
        2 * damping * rate * part.speed) *
      step;
    part.at += part.speed * step;
  }
  if (
    Math.abs(part.target - part.at) < RESTED &&
    Math.abs(part.speed) < RESTED * rate
  ) {
    part.at = part.target;
    part.speed = 0;
  }
};
const isMoving = (part: Part) => part.at !== part.target || part.speed !== 0;

interface Key extends Part {
  bottomed: boolean;
  tapped: boolean;
}

interface Hooks {
  emit: (event: DrawerEvent) => void;
  onHome: () => void;
  read: () => number;
  render: (pose: Pose) => void;
}

export const createRig = ({ emit, onHome, read, render }: Hooks) => {
  const keys: Key[] = KEYS.map(() => ({
    at: 0,
    bottomed: false,
    speed: 0,
    spring: KEY_RETURN,
    tapped: false,
    target: 0,
  }));
  const flag: Part = { at: 0, speed: 0, spring: FLAG_FALL, target: 0 };
  const pose: Pose = { drawer: 0, flag: 0, keys: keys.map(() => 0) };

  let frame = 0;
  let last = 0;
  let reduced = false;
  let open = false;
  let dragging = false;
  let out = 0;
  let stopped = false;
  let rebound: { from: number; height: number } | null = null;
  let samples: { at: number; t: number }[] = [];
  let watched = 0;
  let rolling = false;
  let rolledAt = 0;
  let isAsleep = false;
  let isSprung = false;
  let onFlagDown: (() => void) | null = null;

  const speed = (now?: number) => {
    const [first] = samples;
    const latest = samples.at(-1);
    const isStale = now && latest && now - latest.t > SPEED_WINDOW_MS;
    return first && latest && latest.t > first.t && !isStale
      ? ((latest.at - first.at) / (latest.t - first.t)) * 1000
      : 0;
  };

  const bounce = (now: number) => {
    if (!rebound) {
      return 0;
    }
    let left = now - rebound.from;
    let { height } = rebound;
    let length = REBOUND_MS;
    for (let count = 0; count < REBOUND_COUNT; count += 1) {
      if (left < length) {
        const s = left / length;
        return height * 4 * s * (1 - s);
      }
      left -= length;
      height *= REBOUND_KEPT;
      length *= Math.sqrt(REBOUND_KEPT);
    }
    rebound = null;
    return 0;
  };

  const followDrawer = (now: number) => {
    const next = reduced && !dragging ? Number(open) : read();
    if (next !== out || samples.length === 0) {
      samples.push({ at: next, t: now });
      while (samples.length > 2 && now - samples[0].t > SPEED_WINDOW_MS) {
        samples.shift();
      }
    }
    const before = out;
    if (dragging) {
      stopped = false;
      out = next;
      if (next === 0 && before > 0) {
        emit({ speed: Math.abs(speed()), type: "shut" });
        stopped = true;
        onHome();
      } else if (next === 1 && before < 1) {
        emit({ speed: Math.abs(speed()), type: "stop" });
      }
      return;
    }
    if (stopped) {
      return;
    }
    out = next;
    if (open && next === 1 && before < 1) {
      const arriving = Math.abs(speed());
      stopped = true;
      emit({ speed: arriving, type: "stop" });
      if (!reduced) {
        rebound = {
          from: now,
          height: Math.min(arriving * REBOUND_PER_SPEED, REBOUND_MOST),
        };
      }
    } else if (!open && next === 0 && before > 0) {
      stopped = true;
      emit({ speed: Math.abs(speed()), type: "shut" });
    }
  };

  const moveKeys = (seconds: number) => {
    for (const [place, key] of keys.entries()) {
      if (reduced) {
        key.at = key.target;
        key.speed = 0;
      } else {
        advance(key, seconds);
      }
      if (key.target === 1 && key.at > 0.96 && !key.bottomed) {
        key.bottomed = true;
        emit({ place, type: "key-down" });
        if (key.tapped) {
          key.tapped = false;
          key.target = 0;
          key.spring = KEY_RETURN;
        }
      }
      if (key.at <= 0) {
        key.at = 0;
        key.speed = Math.max(key.speed, 0);
      }
      if (key.bottomed && key.target === 0 && key.at < 0.02) {
        key.bottomed = false;
        emit({ place, type: "key-up" });
      }
      pose.keys[place] = key.at;
    }
  };

  const trip = () => {
    const isLanding = keys.some((key) => key.target === 1 && !key.bottomed);
    if (isSprung && (!isLanding || out > 0)) {
      isSprung = false;
      emit({ type: "bell" });
      emit({ type: "release" });
    }
  };

  const moveFlag = (seconds: number) => {
    if (reduced) {
      flag.at = flag.target;
      flag.speed = 0;
    } else {
      advance(flag, seconds);
    }
    if (flag.target === 0 && flag.at < 0.03) {
      flag.at = 0;
      flag.speed = 0;
      if (onFlagDown) {
        onFlagDown();
        onFlagDown = null;
        flag.target = 1;
        flag.spring = FLAG_RISE;
        emit({ type: "flag-up" });
      }
    }
    pose.flag = flag.at;
  };

  const step = (now: number) => {
    const seconds = Math.min((now - last) / 1000, LONGEST_FRAME_S);
    last = now;
    moveKeys(Math.max(seconds, 0));
    moveFlag(Math.max(seconds, 0));
    const before = out;
    followDrawer(now);
    trip();
    const back = dragging ? 0 : bounce(now);
    if (out !== before && !stopped) {
      rolling = true;
      rolledAt = now;
      emit({ speed: Math.abs(speed()), type: "roll" });
    } else if (rolling && (stopped || now - rolledAt > ROLL_REST_MS)) {
      rolling = false;
      emit({ speed: 0, type: "roll" });
    }
    pose.drawer = travelAt(SHUT_Y + (OPEN_Y - SHUT_Y) * (out - back));
    render(pose);
  };

  const isBusy = (now: number) =>
    now < watched ||
    rebound !== null ||
    onFlagDown !== null ||
    isSprung ||
    rolling ||
    isMoving(flag) ||
    keys.some(isMoving);

  const tick = (now: number) => {
    frame = 0;
    step(now);
    if (isBusy(now)) {
      frame = requestAnimationFrame(tick);
    }
  };
  const invalidate = () => {
    if (frame === 0 && !isAsleep) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };
  const watch = () => {
    watched = performance.now() + WATCH_MS;
    invalidate();
  };

  const dropFlag = () => {
    if (flag.target === 1) {
      flag.target = 0;
      flag.spring = FLAG_FALL;
      emit({ type: "flag-down" });
    }
  };

  return {
    dispose: () => {
      isAsleep = true;
      cancelAnimationFrame(frame);
      frame = 0;
    },
    get isOpen() {
      return open;
    },
    pose,
    press: (place: number) => {
      const key = keys[place];
      key.target = open ? LOCKED_DEPTH : 1;
      key.spring = KEY_PRESS;
      key.tapped = false;
      if (open) {
        emit({ place, type: "key-locked" });
      } else {
        dropFlag();
      }
      invalidate();
    },
    release: (place: number, letGo: boolean) => {
      const key = keys[place];
      if (letGo && key.target === 1 && !key.bottomed) {
        key.tapped = true;
        return;
      }
      key.target = 0;
      key.spring = KEY_RETURN;
      invalidate();
    },
    setOpen: (next: boolean, raise: (() => void) | null) => {
      if (next === open) {
        return;
      }
      open = next;
      isSprung = false;
      stopped = false;
      rebound = null;
      samples = [];
      if (next) {
        isSprung = true;
        if (raise) {
          dropFlag();
          onFlagDown = raise;
        }
      }
      watch();
    },
    settle: (raise: (() => void) | null) => {
      open = true;
      out = 1;
      stopped = true;
      raise?.();
      flag.at = raise ? 1 : 0;
      flag.target = flag.at;
      invalidate();
    },
    setReducedMotion: (next: boolean) => {
      reduced = next;
    },
    track: (held: boolean) => {
      if (held !== dragging) {
        dragging = held;
        rebound = null;
        stopped = false;
        samples = [];
      }
      if (held) {
        step(performance.now());
        invalidate();
      } else {
        watch();
      }
    },
    get shuts() {
      return out <= LATCH || -speed(performance.now()) > THROWN;
    },
    tap: (place: number) => {
      const key = keys[place];
      if (open) {
        return;
      }
      key.target = 1;
      key.spring = KEY_PRESS;
      key.tapped = true;
      key.bottomed = false;
      dropFlag();
      invalidate();
    },
    wake: () => {
      isAsleep = false;
      invalidate();
    },
  };
};
