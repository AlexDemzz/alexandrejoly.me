import { CARRIAGE, ROWS, SHEET, VIBRATOR } from "./typewriter-frame";

export interface Cell {
  char: string;
  covered: boolean;
}

export interface Sheet {
  lines: Cell[][][];
}

export interface Pose {
  bars: Map<number, number>;
  carriage: number;
  front: number;
  keys: Map<string, number>;
  lever: number;
  ribbon: number;
  roll: number;
  view: number;
}

export type TypewriterEvent =
  | {
      cell: number;
      char: string;
      covered: boolean;
      line: number;
      type: "strike";
    }
  | { name: string; type: "key" }
  | { type: "escapement" }
  | { type: "bell" }
  | { hand: boolean; type: "catch" }
  | { type: "jam" }
  | { speed: number; type: "carriage-move" }
  | { speed: number; type: "carriage-stop" }
  | { type: "lever-back" }
  | { type: "sheet-out" }
  | { type: "sheet" }
  | { type: "sheet-in" }
  | { type: "wind" }
  | { busy: boolean; type: "busy" };

const COVER_LIFT = VIBRATOR.cover / VIBRATOR.lift;
const LEVER_RUN = 0.014;

const CELLS = CARRIAGE.cells;
const BELL_BEFORE = 8;
const LINES_PER_SHEET = Math.floor(
  (SHEET.height - SHEET.topMargin - 0.03) / SHEET.line
);

const KEY_DOWN_MS = 18;
const KEY_UP_MS = 40;
const KEY_RISE_MS = 35;
const BAR_UP_MS = 18;
const BAR_DOWN_MS = 32;
const ESCAPE_MS = 26;
const PASTE_GAP_MS = 26;
const BACKSPACE_MS = 24;
const COVER_DELAY_MS = 14;
const ERASE_GAP_MS = 40;
const COVERED_MS = 42;
const STEPPED_MS = 4;
const SHIFT_HELD_MS = 220;
const JAM_DEPTH = 0.3;
const VIEW_RATE = 14;
const VIEW_SETTLED = 2e-5;
const THROW_MS = 95;
const FEED_FROM_MS = 15;
const LEVER_BACK_MS = 110;
const EJECT_MS = 460;
const EJECTED = SHEET.height + 0.3;
const GRIPPED = SHEET.height + 0.01;
const DROP_AFTER_MS = 60;
const DROP_MS = 300;
const HELD_ABOVE = -0.38;
const BEHIND = -0.09;
const WIND_MS = 460;
const RETURN_MIN_MS = 120;
const RETURN_PER_METRE_MS = 1700;
const GLIDE_MIN_SPEED = 0.4;
const GLIDE_EASE = 1.5;
const ESCAPE_STIFFNESS = 5200;
const ESCAPE_DAMPING = 120;
const MAX_STEP_S = 1 / 240;
const SETTLED = 1e-6;

export const SHIFTED: Record<string, string> = {
  "!": "1",
  '"': "2",
  "#": "3",
  $: "4",
  "%": "5",
  "&": "7",
  "(": "8",
  ")": "9",
  "*": "0",
  "+": ";",
  "/": ":",
  "<": ",",
  "=": "-",
  ">": ".",
  "@": "'",
  _: "6",
};
const ALL_KEYS = ROWS.join("");
const LETTER = /\p{L}/u;

const keyFor = (char: string) => {
  const base = char.normalize("NFD")[0] ?? char;
  const upper = base.toUpperCase();
  if (LETTER.test(base) && ALL_KEYS.includes(upper)) {
    return {
      code: upper.codePointAt(0) ?? 0,
      shift: base !== base.toLowerCase(),
    };
  }
  if (ALL_KEYS.includes(base)) {
    return { code: base.codePointAt(0) ?? 0, shift: false };
  }
  const shifted = SHIFTED[char];
  if (shifted) {
    return { code: shifted.codePointAt(0) ?? 0, shift: true };
  }
  const fallback = ALL_KEYS[(char.codePointAt(0) ?? 0) % ALL_KEYS.length];
  return { code: fallback.codePointAt(0) ?? 0, shift: true };
};

const keyName = (code: number) => `Key_${code}`;
const SHIFT = "Key_shift_left";
const BACKSPACE = "Key_backspace";
const SPACE = "Space";

const carriageAt = (cell: number) =>
  CARRIAGE.start - Math.min(cell, CELLS - 1) * CARRIAGE.pitch;
const HOME = carriageAt(0);

type Job =
  | { char: string; cell: number; kind: "type"; wait: number }
  | { cell: number; kind: "space"; wait: number }
  | { char: string; cell: number; kind: "erase"; wait: number };

interface Running {
  done: Set<string>;
  job: Job;
  start: number;
}

type Return =
  | { phase: "throw"; start: number }
  | { phase: "hand"; anchor: number | null }
  | { from: number; phase: "glide"; start: number; duration: number }
  | { caught: boolean; from: number; phase: "back"; start: number }
  | { from: number; phase: "eject"; start: number }
  | { phase: "drop"; start: number }
  | { phase: "wind"; start: number };

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const span = (t: number, from: number, to: number) =>
  clamp01((t - from) / (to - from));
const easeInOut = (t: number) =>
  t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const isBlank = (char: string) => char.trim() === "";

const press = (t: number) =>
  t < KEY_UP_MS
    ? span(t, 0, KEY_DOWN_MS)
    : 1 - span(t, KEY_UP_MS, KEY_UP_MS + KEY_RISE_MS);
const swing = (t: number) =>
  t < BAR_UP_MS
    ? span(t, 2, BAR_UP_MS) ** 1.6
    : 1 - span(t, BAR_UP_MS, BAR_UP_MS + BAR_DOWN_MS);
const lift = (t: number) =>
  span(t, 2, BAR_UP_MS - 4) * (1 - span(t, BAR_UP_MS + 6, BAR_UP_MS + 30));

export interface Rig {
  carriageReturn: () => void;
  latchKey: (name: string, down: boolean) => void;
  jamKey: (char: string) => void;
  readonly text: string;
  tapKey: (name: string) => void;
  dispose: () => void;
  holdLever: (metres: number) => boolean;
  invalidate: () => void;
  place: (value: string, heading?: string) => void;
  readonly pose: Pose;
  releaseLever: (speed: number) => void;
  setReducedMotion: (reduced: boolean) => void;
  setTracking: (tracking: boolean) => void;
  setValue: (value: string, strokes?: number) => void;
  readonly sheet: Sheet;
}

export const createRig = (
  draw: (pose: Pose) => void,
  emit: (event: TypewriterEvent) => void,
  pull: () => void
): Rig => {
  const sheet: Sheet = { lines: [[], []] };
  const latched = new Set<string>();
  let taps: { depth: number; name: string; start: number }[] = [];
  const pose: Pose = {
    bars: new Map(),
    carriage: HOME,
    front: SHEET.topMargin + SHEET.line,
    keys: new Map(),
    lever: 0,
    ribbon: 0,
    roll: SHEET.line,
    view: HOME,
  };
  let line = 1;
  let tracking = false;
  let planned = "";
  const queue: (Job | { kind: "return" })[] = [];
  let running: Running[] = [];
  let lastStart = Number.NEGATIVE_INFINITY;
  let coveredAt = Number.NEGATIVE_INFINITY;
  let steppedAt = Number.NEGATIVE_INFINITY;
  let shiftedAt = Number.NEGATIVE_INFINITY;
  let clock = 0;
  let frame = 0;
  let last = 0;
  let reduced = false;
  let carriageTarget = HOME;
  let carriageVelocity = 0;
  let returning: Return | null = null;
  let handTime = 0;
  let feedFrom: number = pose.front;
  let isFull = false;

  const feedTo = (front: number) => {
    const clicks = Math.floor(pose.roll / SHEET.line);
    pose.roll += front - pose.front;
    pose.front = front;
    if (isFull && Math.floor(pose.roll / SHEET.line) !== clicks) {
      emit({ type: "wind" });
    }
  };

  const cellsOf = (index: number) => {
    while (sheet.lines.length <= index) {
      sheet.lines.push([]);
    }
    return sheet.lines[index];
  };

  const strike = (char: string, cell: number, covered: boolean) => {
    const cells = cellsOf(line);
    while (cells.length <= cell) {
      cells.push([]);
    }
    if (covered) {
      const top = cells[cell].at(-1);
      if (top) {
        top.covered = true;
      }
    } else {
      cells[cell].push({ char, covered: false });
    }
    emit({ cell, char, covered, line, type: "strike" });
  };

  const escapeTo = (cell: number) => {
    carriageTarget = carriageAt(cell);
    if (cell === CELLS - BELL_BEFORE) {
      emit({ type: "bell" });
    }
    emit({ type: "escapement" });
  };

  const once = (run: Running, mark: string, action: () => void) => {
    if (!run.done.has(mark)) {
      run.done.add(mark);
      action();
    }
  };

  const hold = (name: string, value: number) => {
    pose.keys.set(name, Math.max(pose.keys.get(name) ?? 0, value));
  };
  const raise = (code: number, value: number) => {
    pose.bars.set(code, Math.max(pose.bars.get(code) ?? 0, value));
  };

  const blow = (run: Running, t: number) => {
    const { job } = run;
    if (job.kind === "space") {
      hold(SPACE, press(t));
      if (t >= ESCAPE_MS) {
        once(run, "escape", () => escapeTo(job.cell + 1));
      }
      return t >= KEY_UP_MS + KEY_RISE_MS;
    }
    const { code, shift } = keyFor(job.char);
    if (job.kind === "type") {
      hold(keyName(code), press(t));
      if (shift) {
        hold(SHIFT, press(t));
      }
      raise(code, swing(t));
      pose.ribbon = Math.max(pose.ribbon, lift(t));
      if (t >= BAR_UP_MS) {
        once(run, "strike", () => strike(job.char, job.cell, false));
      }
      if (t >= ESCAPE_MS) {
        once(run, "escape", () => escapeTo(job.cell + 1));
      }
      return t >= BAR_UP_MS + BAR_DOWN_MS && t >= KEY_UP_MS + KEY_RISE_MS;
    }
    hold(BACKSPACE, press(t));
    if (t >= BACKSPACE_MS) {
      once(run, "back", () => {
        carriageTarget = carriageAt(job.cell);
        emit({ type: "escapement" });
      });
    }
    if (isBlank(job.char)) {
      return t >= KEY_UP_MS + KEY_RISE_MS;
    }
    const cover = t - BACKSPACE_MS - COVER_DELAY_MS;
    if (cover > 0) {
      raise(code, swing(cover));
      pose.ribbon = Math.max(pose.ribbon, lift(cover) * COVER_LIFT);
      if (cover >= BAR_UP_MS) {
        once(run, "strike", () => strike(job.char, job.cell, true));
      }
    }
    return cover >= BAR_UP_MS + BAR_DOWN_MS;
  };

  const finish = (run: Running) => {
    let t = 0;
    while (!blow(run, t)) {
      t += 5;
    }
  };

  const announce = (job: Job) => {
    if (job.kind === "erase") {
      emit({ name: BACKSPACE, type: "key" });
    } else if (job.kind === "space") {
      emit({ name: SPACE, type: "key" });
    } else {
      const { code, shift } = keyFor(job.char);
      if (shift) {
        if (clock - shiftedAt > SHIFT_HELD_MS) {
          emit({ name: SHIFT, type: "key" });
        }
        shiftedAt = clock;
      }
      emit({ name: keyName(code), type: "key" });
    }
  };

  const startReturn = () => {
    feedFrom = pose.front;
    returning = { phase: "throw", start: clock };
    emit({ busy: true, type: "busy" });
  };

  const blocked = () =>
    returning !== null &&
    (isFull || !(returning.phase === "back" && returning.caught));

  const readyAt = (job: Job) =>
    Math.max(
      lastStart + job.wait,
      job.kind === "erase" ? steppedAt + STEPPED_MS : coveredAt
    );

  const startJobs = () => {
    while (queue.length > 0 && !blocked()) {
      const [job] = queue;
      if (job.kind === "return") {
        if (running.length === 0 && !returning) {
          queue.shift();
          startReturn();
        }
        return;
      }
      if (clock < readyAt(job)) {
        return;
      }
      queue.shift();
      running.push({ done: new Set(), job, start: clock });
      lastStart = clock;
      if (job.kind === "erase") {
        coveredAt = clock + COVERED_MS;
      } else {
        steppedAt = clock;
      }
      announce(job);
    }
  };

  const feed = (hand: boolean) => {
    line += 1;
    isFull = line >= LINES_PER_SHEET;
    if (!isFull) {
      cellsOf(line);
    }
    emit({ hand, type: "catch" });
  };

  const glide = (speed: number) => {
    const distance = HOME - pose.carriage;
    const duration =
      reduced || distance < SETTLED
        ? 0
        : Math.max(
            RETURN_MIN_MS,
            Math.min(
              RETURN_MIN_MS + distance * RETURN_PER_METRE_MS,
              ((GLIDE_EASE * distance) / Math.max(speed, GLIDE_MIN_SPEED)) *
                1000
            )
          );
    returning = { duration, from: pose.carriage, phase: "glide", start: clock };
  };

  const back = (caught: boolean) => {
    returning = { caught, from: pose.lever, phase: "back", start: clock };
  };

  const changeSheet = () => {
    if (returning?.phase === "eject") {
      const { from, start } = returning;
      const t = reduced ? 1 : span(clock - start, 0, EJECT_MS);
      const front = from + (EJECTED - from) * t ** 2.2;
      feedTo(Math.min(front, Math.max(GRIPPED, pose.front)));
      pose.front = front;
      if (t >= 1) {
        line = 0;
        sheet.lines = [[]];
        pose.front = HELD_ABOVE;
        emit({ type: "sheet" });
        returning = { phase: "drop", start: clock + DROP_AFTER_MS };
      }
    }
    if (returning?.phase === "drop") {
      const t = reduced ? 1 : span(clock - returning.start, 0, DROP_MS);
      pose.front = HELD_ABOVE + (BEHIND - HELD_ABOVE) * easeOut(t);
      if (t >= 1) {
        returning = { phase: "wind", start: clock };
        emit({ type: "sheet-in" });
      }
    }
    if (returning?.phase === "wind") {
      const t = reduced ? 1 : span(clock - returning.start, 0, WIND_MS);
      feedTo(BEHIND + (SHEET.topMargin - BEHIND) * easeInOut(t));
      if (t >= 1) {
        isFull = false;
        returning = null;
        emit({ busy: false, type: "busy" });
      }
    }
  };

  const stepReturn = () => {
    if (!returning) {
      return;
    }
    if (returning.phase === "throw") {
      const t = reduced ? 1 : span(clock - returning.start, 0, THROW_MS);
      pose.lever = easeInOut(t);
      feedTo(
        feedFrom +
          easeInOut(
            reduced ? 1 : span(clock - returning.start, FEED_FROM_MS, THROW_MS)
          ) *
            SHEET.line
      );
      if (t >= 1) {
        feedTo(feedFrom + SHEET.line);
        feed(false);
        glide(Number.POSITIVE_INFINITY);
      }
    }
    if (returning.phase === "glide") {
      const { duration, from, start } = returning;
      const t =
        reduced || duration === 0 ? 1 : span(clock - start, 0, duration);
      pose.carriage = from + (HOME - from) * (1 - (1 - t) ** GLIDE_EASE);
      carriageTarget = pose.carriage;
      carriageVelocity = 0;
      if (duration > 0 && t < 1) {
        emit({
          speed:
            (GLIDE_EASE * (HOME - from) * (1 - t) ** (GLIDE_EASE - 1)) /
            (duration / 1000),
          type: "carriage-move",
        });
      }
      if (t >= 1) {
        pose.carriage = HOME;
        carriageTarget = HOME;
        const speed =
          duration === 0 ? 0 : (GLIDE_EASE * (HOME - from)) / (duration / 1000);
        emit({ speed, type: "carriage-stop" });
        back(true);
      }
    }
    if (returning.phase === "back") {
      const { caught, from, start } = returning;
      const t = reduced ? 1 : span(clock - start, 0, LEVER_BACK_MS);
      pose.lever = from * (1 - easeInOut(t));
      if (!caught) {
        feedTo(feedFrom + easeInOut(pose.lever) * SHEET.line);
      }
      if (t >= 1) {
        pose.lever = 0;
        returning = isFull
          ? { from: pose.front, phase: "eject", start: clock }
          : null;
        emit(isFull ? { type: "sheet-out" } : { busy: false, type: "busy" });
        emit({ type: "lever-back" });
      }
    }
    changeSheet();
  };

  const runThrough = () => {
    for (const run of running) {
      finish(run);
    }
    running = [];
    while (queue.length > 0 || returning) {
      if (returning) {
        if (returning.phase === "hand") {
          break;
        }
        stepReturn();
      } else {
        const job = queue.shift();
        if (job?.kind === "return") {
          startReturn();
        } else if (job) {
          announce(job);
          finish({ done: new Set(), job, start: clock });
          pose.carriage = carriageTarget;
        }
      }
    }
    pose.keys.clear();
    pose.bars.clear();
    pose.ribbon = 0;
    pose.carriage = carriageTarget;
    carriageVelocity = 0;
  };

  const stepCarriage = (dt: number) => {
    if (blocked()) {
      return;
    }
    const force =
      -ESCAPE_STIFFNESS * (pose.carriage - carriageTarget) -
      ESCAPE_DAMPING * carriageVelocity;
    carriageVelocity += force * dt;
    pose.carriage += carriageVelocity * dt;
    if (
      Math.abs(pose.carriage - carriageTarget) < SETTLED &&
      Math.abs(carriageVelocity) < 1e-4
    ) {
      pose.carriage = carriageTarget;
      carriageVelocity = 0;
    }
  };

  const stepView = (dt: number) => {
    if (!tracking || returning?.phase === "hand") {
      return;
    }
    const away = pose.carriage - pose.view;
    pose.view =
      reduced || Math.abs(away) < VIEW_SETTLED
        ? pose.carriage
        : pose.view + away * (1 - Math.exp(-VIEW_RATE * dt));
  };

  const holdHands = () => {
    for (const name of latched) {
      hold(name, 1);
    }
    taps = taps.filter(({ depth, name, start }) => {
      const t = clock - start;
      hold(name, press(t) * depth);
      return t < KEY_UP_MS + KEY_RISE_MS;
    });
  };

  const step = (dt: number) => {
    clock += dt * 1000;
    pose.keys.clear();
    pose.bars.clear();
    pose.ribbon = 0;
    startJobs();
    running = running.filter((run) => !blow(run, clock - run.start));
    holdHands();
    stepReturn();
    stepCarriage(dt);
    stepView(dt);
  };

  const still = () =>
    queue.length === 0 &&
    running.length === 0 &&
    taps.length === 0 &&
    !returning &&
    (!tracking || pose.view === pose.carriage) &&
    pose.carriage === carriageTarget;

  const tick = (now: number) => {
    pull();
    frame = 0;
    const elapsed = Math.min((now - last) / 1000, 1 / 20);
    last = now;
    if (reduced) {
      clock += elapsed * 1000;
      runThrough();
      taps = [];
      holdHands();
      stepView(elapsed);
    } else {
      let left = elapsed;
      while (left > 0) {
        const dt = Math.min(left, MAX_STEP_S);
        step(dt);
        left -= dt;
      }
    }
    draw(pose);
    if (!still() && returning?.phase !== "hand") {
      frame = requestAnimationFrame(tick);
    }
  };

  const wake = () => {
    if (frame === 0) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };

  const plan = (next: string, strokes: number) => {
    if (next === planned) {
      return;
    }
    const was = [...planned].slice(0, CELLS);
    const chars = [...next].slice(0, CELLS);
    let common = 0;
    while (
      common < was.length &&
      common < chars.length &&
      was[common] === chars[common]
    ) {
      common += 1;
    }
    let free =
      blocked() || queue.some(({ kind }) => kind === "return") ? 0 : strokes;
    const after = (gap: number) => {
      free -= 1;
      return free >= 0 ? 0 : gap;
    };
    for (let cell = was.length - 1; cell >= common; cell -= 1) {
      queue.push({
        cell,
        char: was[cell],
        kind: "erase",
        wait: after(ERASE_GAP_MS),
      });
    }
    for (let cell = common; cell < chars.length; cell += 1) {
      const char = chars[cell];
      const wait = after(PASTE_GAP_MS);
      queue.push(
        isBlank(char)
          ? { cell, kind: "space", wait }
          : { cell, char, kind: "type", wait }
      );
    }
    planned = next;
  };

  return {
    carriageReturn: () => {
      const feeding = returning !== null || queue.at(-1)?.kind === "return";
      if (planned === "" && feeding) {
        return;
      }
      planned = "";
      queue.push({ kind: "return" });
      wake();
    },
    dispose: () => {
      cancelAnimationFrame(frame);
      frame = 0;
    },
    holdLever: (metres) => {
      if (returning && returning.phase !== "hand") {
        return false;
      }
      if (queue.some(({ kind }) => kind === "return")) {
        return false;
      }
      if (!returning) {
        runThrough();
        feedFrom = pose.front;
        returning = { anchor: null, phase: "hand" };
        emit({ busy: true, type: "busy" });
      }
      if (returning.phase !== "hand") {
        return false;
      }
      if (returning.anchor === null) {
        pose.lever = clamp01(metres / LEVER_RUN);
        feedTo(feedFrom + easeInOut(pose.lever) * SHEET.line);
        if (pose.lever >= 1) {
          feedTo(feedFrom + SHEET.line);
          returning.anchor = pose.carriage;
          queue.length = 0;
          planned = "";
          feed(true);
        }
      }
      if (returning.anchor !== null) {
        pose.lever = 1;
        const before = pose.carriage;
        pose.carriage = Math.min(
          returning.anchor + Math.max(metres - LEVER_RUN, 0),
          HOME
        );
        carriageTarget = pose.carriage;
        const now = performance.now();
        const dt = (now - handTime) / 1000;
        handTime = now;
        if (dt > 0 && dt < 0.1) {
          emit({
            speed: Math.abs(pose.carriage - before) / dt,
            type: "carriage-move",
          });
        }
      }
      draw(pose);
      return true;
    },
    invalidate: wake,
    jamKey: (char) => {
      const name = isBlank(char) ? SPACE : keyName(keyFor(char).code);
      taps.push({ depth: JAM_DEPTH, name, start: clock });
      emit({ type: "jam" });
      wake();
    },
    get text() {
      return planned;
    },
    place: (value, heading = "") => {
      queue.length = 0;
      running = [];
      planned = value;
      const typed = (text: string) =>
        [...text]
          .slice(0, CELLS)
          .map((char) => (isBlank(char) ? [] : [{ char, covered: false }]));
      sheet.lines[line - 1] = typed(heading);
      sheet.lines[line] = typed(value);
      carriageTarget = carriageAt([...value].length);
      pose.carriage = carriageTarget;
      pose.view = carriageTarget;
      carriageVelocity = 0;
      wake();
    },
    pose,
    releaseLever: (speed) => {
      if (returning?.phase !== "hand") {
        return;
      }
      if (returning.anchor === null) {
        back(false);
      } else {
        glide(Math.max(speed, GLIDE_MIN_SPEED));
      }
      wake();
    },
    setReducedMotion: (value) => {
      reduced = value;
    },
    setTracking: (value) => {
      if (value !== tracking) {
        tracking = value;
        pose.view = pose.carriage;
      }
    },
    latchKey: (name, down) => {
      if (down === latched.has(name)) {
        return;
      }
      if (down) {
        latched.add(name);
        emit({ name, type: "key" });
      } else {
        latched.delete(name);
      }
      wake();
    },
    setValue: (value, strokes = 1) => {
      plan(value, strokes);
      wake();
    },
    tapKey: (name) => {
      taps.push({ depth: 1, name, start: clock });
      emit({ name, type: "key" });
      wake();
    },
    sheet,
  };
};
