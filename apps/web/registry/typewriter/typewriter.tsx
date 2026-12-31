"use client";

import { Button } from "@ui-sdk/react/button";
import {
  InputClear as SdkInputClear,
  Input as SdkInput,
  InputGroup as SdkInputGroup,
  createInputController,
} from "@ui-sdk/react/input";
import type { InputController } from "@ui-sdk/react/input";
import { mergeProps } from "@ui-sdk/react/primitive";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type {
  ComponentProps,
  CSSProperties,
  KeyboardEvent,
  MouseEvent,
  PointerEvent,
} from "react";

import {
  CARRIAGE,
  FRAME,
  KEYS,
  LEVER_END,
  LEVER_START,
  LINE_ABOVE,
  PRINT,
  PX_PER_METRE,
} from "./typewriter-frame";
import { SHIFTED, createRig } from "./typewriter-rig";
import type { TypewriterEvent, Pose } from "./typewriter-rig";
import type { FrameWindow, TypewriterScene } from "./typewriter-scene";

import "./typewriter-placeholder.css";
import "./typewriter.css";

type TypewriterView = "live" | "loading" | "static";

const CELLS = CARRIAGE.cells;
const LEVER_TRAVEL = CARRIAGE.pitch * (CELLS - 1);
const LEVER_PX_PER_METRE = (LEVER_START.x - LEVER_END.x) / LEVER_TRAVEL;
const PITCH = CARRIAGE.pitch * PX_PER_METRE;
const CROP: FrameWindow = { h: 1200, w: 1060, x: 547, y: 540 };
const CROP_BELOW = 480;
const DRAG_SLOP = 3;
const SWIPE_SLOP = 8;
const VELOCITY_WINDOW_MS = 80;

const webglAvailable = () => {
  const probe = document.createElement("canvas").getContext("webgl2");
  probe?.getExtension("WEBGL_lose_context")?.loseContext();
  return probe !== null;
};

const printed = (text: string) => [...text].slice(0, CELLS).join("");

type Listener = (event: TypewriterEvent) => void;

function createStage() {
  let scene: TypewriterScene | null = null;
  let frame: HTMLElement | null = null;
  let mark: HTMLElement | null = null;
  let lit = false;
  let touched = false;
  let crops = true;
  const listeners = new Set<Listener>();
  let onHandCatch = () => {};
  let onFrame = () => {};
  let text: HTMLElement | null = null;

  const travelled = (x: number) => (x - CARRIAGE.start) * PX_PER_METRE;
  const place = (pose: Pose) => {
    frame?.style.setProperty("--carriage", String(travelled(pose.carriage)));
  };
  const isCropped = () =>
    crops &&
    frame !== null &&
    frame.clientWidth > 0 &&
    frame.clientWidth < CROP_BELOW;
  const scale = () =>
    (isCropped() ? CROP.w : FRAME.width) / (frame?.clientWidth || FRAME.width);

  const rig = createRig(
    (pose) => {
      place(pose);
      scene?.render(pose);
    },
    (event) => {
      if (event.type === "strike") {
        scene?.print(event.line, event.cell, {
          char: event.char,
          covered: event.covered,
        });
      } else if (event.type === "sheet") {
        scene?.drawSheet(rig.sheet);
      } else if (event.type === "catch") {
        if (event.hand) {
          onHandCatch();
        }
      } else if (event.type === "busy") {
        frame?.toggleAttribute("data-busy", event.busy);
      }
      for (const listener of listeners) {
        listener(event);
      }
    },
    () => onFrame()
  );

  const show = (next: TypewriterScene | null) => {
    scene = next;
    if (frame) {
      next?.setSize(frame.clientWidth, isCropped() ? CROP : null);
    }
    next?.setLamp(lit);
    place(rig.pose);
    next?.drawSheet(rig.sheet);
    next?.render(rig.pose);
  };

  const events = {
    subscribe: (listener: Listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };

  return {
    cellAt: (clientX: number) => {
      const left = frame?.getBoundingClientRect().left ?? 0;
      const live = scene !== null;
      const carriage = live ? travelled(rig.pose.carriage) : 0;
      const x = (clientX - left) * scale() + (isCropped() ? CROP.x : 0);
      return Math.max(
        0,
        Math.round((x - PRINT.x + PITCH / 2 - carriage) / PITCH)
      );
    },
    dispose: () => rig.dispose(),
    events,
    light: (next: boolean) => {
      if (next !== lit) {
        lit = next;
        frame?.toggleAttribute("data-keyboard", lit);
        scene?.setLamp(lit);
        rig.invalidate();
      }
    },
    mark: (range: { from: number; to: number } | null) => {
      if (!mark) {
        return;
      }
      mark.hidden = range === null;
      if (range) {
        mark.style.setProperty("--from", String(range.from));
        mark.style.setProperty("--to", String(range.to));
        mark.toggleAttribute("data-range", range.to > range.from);
      }
    },
    rig,
    scale,
    get touched() {
      return touched;
    },
    setTouched: (next: boolean) => {
      touched = next;
    },
    setHandCatch: (handler: () => void) => {
      onHandCatch = handler;
    },
    setOnFrame: (handler: () => void) => {
      onFrame = handler;
    },
    setFrame: (element: HTMLElement | null) => {
      frame = element;
      place(rig.pose);
    },
    setHeading: (heading: string) => {
      if (text) {
        text.dataset.heading = printed(heading);
      }
    },
    setMark: (element: HTMLElement | null) => {
      mark = element;
    },
    setText: (element: HTMLElement | null) => {
      text = element;
      if (element) {
        element.textContent = printed(rig.text);
      }
    },
    write: (value: string) => {
      if (text) {
        text.textContent = printed(value);
      }
    },
    setCrops: (next: boolean) => {
      if (next !== crops) {
        crops = next;
        show(scene);
      }
    },
    show,
  };
}

type StageController = ReturnType<typeof createStage>;

interface TypewriterContextValue {
  byHand: { current: boolean };
  clear: { current: HTMLButtonElement | null };
  controller: { current: InputController | null };
  field: { current: HTMLInputElement | null };
  leave: { current: (clicked?: boolean) => void };
  stage: StageController;
}

const TypewriterContext = createContext<TypewriterContextValue | null>(null);

function useTypewriterContext() {
  const context = use(TypewriterContext);
  if (!context) {
    throw new Error(
      "Typewriter parts must be used within a Typewriter component"
    );
  }
  return context;
}

function useTypewriterEvents() {
  const { stage } = useTypewriterContext();
  return stage.events;
}

function Typewriter(props: ComponentProps<typeof SdkInputGroup>) {
  const [stage] = useState(createStage);
  const field = useRef<HTMLInputElement | null>(null);
  const clear = useRef<HTMLButtonElement | null>(null);
  const controller = useRef<InputController | null>(null);
  const byHand = useRef(false);
  const leave = useRef<(clicked?: boolean) => void>(() => {});

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const follow = () => stage.rig.setReducedMotion(motion.matches);
    follow();
    motion.addEventListener("change", follow);
    return () => {
      motion.removeEventListener("change", follow);
      stage.dispose();
    };
  }, [stage]);

  return (
    <TypewriterContext
      value={{ byHand, clear, controller, field, leave, stage }}
    >
      <SdkInputGroup data-slot="literal-typewriter" {...props} />
    </TypewriterContext>
  );
}

function startScene(
  canvas: HTMLCanvasElement,
  frame: HTMLElement,
  hooks: {
    onLost: () => void;
    onReady: (scene: TypewriterScene) => void;
    onUnavailable: () => void;
  }
) {
  let disposed = false;
  let scene: TypewriterScene | null = null;
  let made: TypewriterScene | null = null;

  const resize = new ResizeObserver(() => {
    if (scene) {
      hooks.onReady(scene);
    }
  });

  const load = async () => {
    try {
      if (!webglAvailable()) {
        hooks.onUnavailable();
        return;
      }
      const { createTypewriterScene } = await import("./typewriter-scene");
      if (disposed) {
        return;
      }
      made = await createTypewriterScene(canvas, {
        onContextLost: () => {
          scene = null;
          hooks.onLost();
        },
      });
      if (disposed) {
        made.dispose();
        return;
      }
      scene = made;
      resize.observe(frame);
      hooks.onReady(made);
    } catch {
      if (!disposed) {
        hooks.onUnavailable();
      }
    }
  };
  void load();

  return () => {
    disposed = true;
    resize.disconnect();
    made?.dispose();
    made = null;
    scene = null;
  };
}

function TypewriterCanvas({
  onLost,
  onReady,
  onRestored,
  onUnavailable,
}: {
  onLost: () => void;
  onReady: (scene: TypewriterScene) => void;
  onRestored: () => void;
  onUnavailable: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    const frame = element?.parentElement;
    if (!element || !frame) {
      return;
    }
    element.addEventListener("webglcontextrestored", onRestored);
    const stop = startScene(element, frame, { onLost, onReady, onUnavailable });
    return () => {
      element.removeEventListener("webglcontextrestored", onRestored);
      stop();
    };
  }, [onLost, onReady, onRestored, onUnavailable]);
  return (
    <canvas
      aria-hidden="true"
      data-slot="literal-typewriter-canvas"
      ref={canvas}
    />
  );
}

const FRAME_BOXES = {
  "--crop-h": CROP.h,
  "--crop-w": CROP.w,
  "--crop-x": CROP.x,
  "--crop-y": CROP.y,
  "--frame-h": FRAME.height,
  "--frame-w": FRAME.width,
  "--lever-h": LEVER_START.h,
  "--lever-run": LEVER_PX_PER_METRE / PX_PER_METRE,
  "--lever-w": LEVER_START.w,
  "--lever-x": LEVER_START.x,
  "--lever-y": LEVER_START.y,
  "--line-above": LINE_ABOVE,
  "--pitch": PITCH,
  "--print-x": PRINT.x,
  "--print-y": PRINT.y,
};

function TypewriterStage({
  children,
  crop = true,
  ...props
}: ComponentProps<"div"> & { crop?: boolean }) {
  const { field, stage } = useTypewriterContext();
  const [view, setView] = useState<TypewriterView>("loading");
  const [generation, setGeneration] = useState(0);
  const [poster, setPoster] = useState<string | null>(null);
  useEffect(() => {
    let current = true;
    const show = async () => {
      const { typewriterPoster } = await import("./typewriter-poster");
      if (current) {
        setPoster(typewriterPoster);
      }
    };
    void show().catch(() => null);
    return () => {
      current = false;
    };
  }, []);
  useLayoutEffect(() => stage.setCrops(crop), [crop, stage]);
  const frame = useCallback(
    (element: HTMLDivElement | null) => stage.setFrame(element),
    [stage]
  );
  const text = useCallback(
    (element: HTMLSpanElement | null) => stage.setText(element),
    [stage]
  );

  const mark = useCallback(
    (element: HTMLSpanElement | null) => stage.setMark(element),
    [stage]
  );

  const onLost = useCallback(() => {
    stage.show(null);
    setView("loading");
  }, [stage]);
  const onReady = useCallback(
    (scene: TypewriterScene) => {
      stage.show(scene);
      setView("live");
    },
    [stage]
  );
  const onRestored = useCallback(() => setGeneration((each) => each + 1), []);
  const onUnavailable = useCallback(() => setView("static"), []);

  return (
    <div
      data-crop={crop ? "" : undefined}
      data-slot="literal-typewriter-stage"
      data-view={view}
      {...mergeProps(
        {
          dir: "ltr",
          onClick: (event: MouseEvent<HTMLDivElement>) => {
            const { target } = event;
            if (
              target instanceof Element &&
              !target.closest(
                '[data-literal-typewriter="lever"], [data-literal-typewriter="key"]'
              )
            ) {
              const line = field.current?.getBoundingClientRect();
              if (!stage.touched || (line && event.clientY <= line.bottom)) {
                field.current?.focus({ preventScroll: true });
              }
            }
          },
          onPointerDownCapture: (event: PointerEvent<HTMLDivElement>) => {
            stage.setTouched(event.pointerType === "touch");
            stage.light(false);
          },
          ref: frame,
          style: FRAME_BOXES as CSSProperties,
        },
        props
      )}
    >
      {view !== "live" && (
        <div data-slot="literal-typewriter-poster">
          {poster && (
            <img
              alt=""
              decoding="sync"
              height={FRAME.height}
              src={poster}
              width={FRAME.width}
            />
          )}
        </div>
      )}
      <TypewriterCanvas
        key={generation}
        onLost={onLost}
        onReady={onReady}
        onRestored={onRestored}
        onUnavailable={onUnavailable}
      />
      <span aria-hidden="true" data-literal-typewriter="text" ref={text} />
      <span
        aria-hidden="true"
        data-literal-typewriter="mark"
        hidden
        ref={mark}
      />
      <TypewriterKeys />
      {children}
    </div>
  );
}

const UPPER = Object.fromEntries(
  Object.entries(SHIFTED).map(([upper, lower]) => [lower, upper])
);
const LETTER = /\p{L}/u;
const SHIFTS = new Set(["Key_shift_left", "Key_shift_right"]);
const LOCK = "Key_shift_lock";
const SILENT = new Set(["Key_margin_release", "Key_tab"]);

const REPEAT_AFTER_MS = 420;
const REPEAT_MS = 55;

const isLocked = (element: HTMLInputElement) =>
  element.readOnly || element.matches(":disabled");
const isFull = (element: HTMLInputElement) => {
  const start = element.selectionStart ?? element.value.length;
  const end = element.selectionEnd ?? start;
  return element.value.length - (end - start) >= element.maxLength;
};

function TypewriterKeys() {
  const { byHand, controller, field, stage } = useTypewriterContext();
  const shift = useRef<{ lock: boolean; once: string | null }>({
    lock: false,
    once: null,
  });
  const repeat = useRef(0);
  const repeated = useRef(false);
  useEffect(() => () => window.clearTimeout(repeat.current), []);

  const type = (element: HTMLInputElement, text: string) => {
    if (isFull(element)) {
      stage.rig.jamKey(text);
      return;
    }
    if (document.activeElement === element) {
      document.execCommand("insertText", false, text);
      return;
    }
    const { value } = element;
    const start = element.selectionStart ?? value.length;
    const end = element.selectionEnd ?? start;
    byHand.current = true;
    controller.current?.setValue(
      value.slice(0, start) + text + value.slice(end)
    );
  };

  const erase = (element: HTMLInputElement) => {
    if (document.activeElement === element) {
      document.execCommand("delete");
      return;
    }
    const { value } = element;
    const end = element.selectionEnd ?? value.length;
    const start = element.selectionStart ?? end;
    const kept =
      start === end
        ? [...value.slice(0, start)].slice(0, -1).join("")
        : value.slice(0, start);
    byHand.current = true;
    controller.current?.setValue(kept + value.slice(end));
  };

  const stopRepeat = () => {
    window.clearTimeout(repeat.current);
    repeat.current = 0;
  };
  const eraseAgain = () => {
    const element = field.current;
    if (element && !isLocked(element) && element.value !== "") {
      erase(element);
      repeat.current = window.setTimeout(eraseAgain, REPEAT_MS);
    }
  };

  const holdErase = () => {
    stopRepeat();
    repeat.current = window.setTimeout(() => {
      repeated.current = true;
      eraseAgain();
    }, REPEAT_AFTER_MS);
  };

  const release = () => {
    const { once } = shift.current;
    if (once) {
      shift.current.once = null;
      stage.rig.latchKey(once, shift.current.lock && once === "Key_shift_left");
    }
  };

  const strike = (name: string, char: string | null) => {
    const element = field.current;
    if (!element || isLocked(element)) {
      return;
    }
    const { lock, once } = shift.current;
    if (SHIFTS.has(name)) {
      if (once) {
        release();
      } else {
        shift.current.once = name;
        stage.rig.latchKey(name, true);
      }
      return;
    }
    if (name === LOCK) {
      shift.current.lock = !lock;
      stage.rig.latchKey(LOCK, !lock);
      stage.rig.latchKey("Key_shift_left", !lock || once === "Key_shift_left");
      return;
    }
    if (SILENT.has(name)) {
      stage.rig.tapKey(name);
      return;
    }
    if (name === "Key_backspace") {
      erase(element);
      return;
    }
    const typed = name === "Space" ? " " : (char ?? "");
    let text = typed.toLowerCase();
    if (lock || once !== null) {
      text = LETTER.test(typed) ? typed.toUpperCase() : (UPPER[typed] ?? typed);
    }
    type(element, text);
    release();
  };

  return (
    <div aria-hidden="true" data-literal-typewriter="keys">
      {KEYS.map(({ char, h, name, w, x, y }) => (
        <Button
          data-literal-typewriter="key"
          data-name={name}
          key={name}
          onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
            if (event.button !== 0) {
              return;
            }
            event.preventDefault();
            repeated.current = false;
            if (event.pointerType !== "touch") {
              field.current?.focus({ preventScroll: true });
              strike(name, char);
            }
            if (name === "Key_backspace") {
              holdErase();
            }
          }}
          onMouseDown={(event: MouseEvent<HTMLButtonElement>) =>
            event.preventDefault()
          }
          onPointerCancel={stopRepeat}
          onPointerLeave={stopRepeat}
          onPointerUp={(event: PointerEvent<HTMLButtonElement>) => {
            stopRepeat();
            if (event.pointerType === "touch" && !repeated.current) {
              strike(name, char);
            }
          }}
          style={
            {
              "--box-h": h,
              "--box-w": w,
              "--box-x": x,
              "--box-y": y,
            } as CSSProperties
          }
          tabIndex={-1}
        />
      ))}
    </div>
  );
}

interface Pull {
  held: boolean;
  id: number;
  samples: { t: number; x: number }[];
  scale: number;
  slop: number;
  startX: number;
}

function useCarriagePull() {
  const { clear, stage } = useTypewriterContext();
  const pull = useRef<Pull | null>(null);

  const cancel = () => {
    if (pull.current?.held) {
      stage.rig.releaseLever(0);
    }
    pull.current = null;
  };

  const start = (event: PointerEvent<HTMLElement>, slop: number) => {
    if (event.button !== 0 || !clear.current || pull.current) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    pull.current = {
      held: false,
      id: event.pointerId,
      samples: [{ t: event.timeStamp, x: event.clientX }],
      scale: stage.scale(),
      slop,
      startX: event.clientX,
    };
  };

  const move = (event: PointerEvent<HTMLElement>) => {
    const state = pull.current;
    if (!state || state.id !== event.pointerId) {
      return false;
    }
    state.samples.push({ t: event.timeStamp, x: event.clientX });
    while (
      state.samples.length > 2 &&
      event.timeStamp - state.samples[0].t > VELOCITY_WINDOW_MS
    ) {
      state.samples.shift();
    }
    if (!state.held) {
      if (Math.abs(event.clientX - state.startX) < state.slop) {
        return false;
      }
      state.held = stage.rig.holdLever(0);
      if (!state.held) {
        pull.current = null;
        return false;
      }
    }
    stage.rig.holdLever(
      ((event.clientX - state.startX) * state.scale) / LEVER_PX_PER_METRE
    );
    return true;
  };

  const end = (event: PointerEvent<HTMLElement>) => {
    const state = pull.current;
    if (!state || state.id !== event.pointerId) {
      return null;
    }
    pull.current = null;
    if (!state.held) {
      return "press";
    }
    const [first] = state.samples;
    const dt = (event.timeStamp - first.t) / 1000;
    const speed =
      dt > 0
        ? ((event.clientX - first.x) * state.scale) / LEVER_PX_PER_METRE / dt
        : 0;
    stage.rig.releaseLever(Math.max(speed, 0));
    return "pull";
  };

  return { cancel, end, move, start };
}

const WORD = /[\p{L}\p{N}'_-]/u;

const cellsBefore = (value: string, offset: number) =>
  [...value.slice(0, offset)].length;
const offsetOf = (value: string, cell: number) =>
  [...value].slice(0, cell).join("").length;

const wordAt = (value: string, cell: number) => {
  const chars = [...value];
  const inWord = (index: number) => WORD.test(chars[index] ?? "");
  let from = Math.min(cell, chars.length);
  let to = from;
  while (from > 0 && inWord(from - 1)) {
    from -= 1;
  }
  while (to < chars.length && inWord(to)) {
    to += 1;
  }
  return { from, to };
};

const DEAD_ACCENT = /^[\^¨`´~ˆ˜]$/u;

type SdkInputProps = ComponentProps<typeof SdkInput>;

function TypewriterInput({
  controller: given,
  maxLength,
  onKeyDown,
  ...props
}: SdkInputProps) {
  const {
    byHand,
    clear,
    controller: shared,
    field,
    leave,
    stage,
  } = useTypewriterContext();
  const [own] = useState(createInputController);
  const controller = given ?? own;
  useLayoutEffect(() => {
    shared.current = controller;
  }, [controller, shared]);
  const pull = useCarriagePull();
  const placed = useRef(false);
  const timer = useRef(0);
  const leaving = useRef<string | null>(null);
  const strokes = useRef(0);
  const anchor = useRef<number | null>(null);
  const heading = useRef(props.placeholder ?? "");
  const entered = useRef(false);
  const afterSubmit = useRef<(() => void) | null>(null);

  const mark = useCallback(() => {
    const element = field.current;
    if (!element || document.activeElement !== element) {
      stage.mark(null);
      return;
    }
    const { selectionEnd, selectionStart, value } = element;
    const from = cellsBefore(value, selectionStart ?? value.length);
    const to = cellsBefore(value, selectionEnd ?? value.length);
    stage.mark(from === to && to === [...value].length ? null : { from, to });
  }, [field, stage]);

  const select = (element: HTMLInputElement, from: number, to: number) => {
    const { value } = element;
    element.setSelectionRange(
      offsetOf(value, Math.min(from, to)),
      offsetOf(value, Math.max(from, to)),
      to < from ? "backward" : "forward"
    );
    mark();
  };

  const settle = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = 0;
    const left = leaving.current;
    const erased = byHand.current;
    const struck = Math.max(strokes.current, 1);
    strokes.current = 0;
    leaving.current = null;
    byHand.current = false;
    const element = field.current;
    if (!element) {
      return;
    }
    const { value } = element;
    stage.write(value);
    mark();
    if (!placed.current) {
      placed.current = true;
      stage.setHeading(heading.current);
      stage.rig.place(value, heading.current);
      return;
    }
    const kept = left !== null && left !== "" && value.startsWith(left);
    const emptied = value === "" && !erased && stage.rig.text !== "";
    if ((left !== null && !kept) || emptied) {
      stage.rig.carriageReturn();
    }
    stage.rig.setValue(value, struck);
  }, [byHand, field, mark, stage]);

  const schedule = useCallback(() => {
    if (timer.current === 0) {
      timer.current = window.setTimeout(settle);
      stage.rig.invalidate();
    }
  }, [settle, stage]);

  const empty = useCallback(() => {
    const button = clear.current;
    const wasFocused = document.activeElement === field.current;
    if (button?.isConnected) {
      button.dataset.allow = "";
      button.click();
      delete button.dataset.allow;
    } else {
      controller.clear();
    }
    if (stage.touched && !wasFocused) {
      field.current?.blur();
    }
  }, [clear, controller, field, stage]);

  useLayoutEffect(() => {
    stage.setOnFrame(() => {
      if (timer.current !== 0) {
        settle();
      }
    });
    stage.setHandCatch(() => {
      if (field.current?.value) {
        empty();
        schedule();
      }
    });
    leave.current = (clicked = false) => {
      const element = field.current;
      if (!element || isLocked(element)) {
        return;
      }
      if (timer.current !== 0) {
        settle();
      }
      leaving.current = element.value;
      if (element.value !== "" && !clicked) {
        empty();
      }
      schedule();
    };
  }, [empty, field, leave, schedule, settle, stage]);

  useEffect(() => {
    const element = field.current;
    if (!element) {
      return;
    }
    settle();
    const { form } = element;
    const input = (event: Event) => {
      byHand.current ||= event.isTrusted;
      strokes.current += 1;
      const { data = null, isComposing = false } =
        event as Partial<globalThis.InputEvent>;
      if (!isComposing || data === null || !DEAD_ACCENT.test(data)) {
        schedule();
      }
    };
    const beforeInput = (event: globalThis.InputEvent) => {
      if (event.data && !event.isComposing && isFull(element)) {
        stage.rig.jamKey(event.data[0]);
      }
    };
    const keyUp = (event: globalThis.KeyboardEvent) => {
      entered.current = false;
      if (event.key === "Tab") {
        stage.light(true);
      }
    };
    const blur = () => {
      stage.light(false);
      mark();
    };
    const submit = () => {
      if (!entered.current) {
        return;
      }
      entered.current = false;
      if (isLocked(element)) {
        return;
      }
      if (timer.current !== 0) {
        settle();
      }
      const { value } = element;
      leaving.current = value;
      const finish = () => {
        if (afterSubmit.current !== finish) {
          return;
        }
        afterSubmit.current = null;
        if (leaving.current === null) {
          return;
        }
        if (value !== "" && element.value === value) {
          empty();
        }
        settle();
      };
      afterSubmit.current = finish;
      window.setTimeout(finish);
    };
    document.addEventListener("selectionchange", mark);
    element.addEventListener("beforeinput", beforeInput);
    element.addEventListener("blur", blur);
    element.addEventListener("focus", mark);
    element.addEventListener("compositionend", schedule);
    element.addEventListener("input", input, true);
    element.addEventListener("keyup", keyUp);
    form?.addEventListener("reset", schedule);
    form?.addEventListener("submit", submit, true);
    return () => {
      window.clearTimeout(timer.current);
      timer.current = 0;
      document.removeEventListener("selectionchange", mark);
      element.removeEventListener("beforeinput", beforeInput);
      element.removeEventListener("blur", blur);
      element.removeEventListener("focus", mark);
      element.removeEventListener("compositionend", schedule);
      element.removeEventListener("input", input, true);
      element.removeEventListener("keyup", keyUp);
      form?.removeEventListener("reset", schedule);
      form?.removeEventListener("submit", submit, true);
    };
  }, [byHand, empty, field, mark, schedule, settle, stage]);

  useEffect(() => {
    settle();
  }, [settle, props.value]);

  return (
    <SdkInput
      autoComplete="off"
      controller={controller}
      data-literal-typewriter="field"
      maxLength={Math.min(maxLength ?? CELLS, CELLS)}
      spellCheck={false}
      {...mergeProps(
        {
          onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
            onKeyDown?.(event);
            entered.current = false;
            afterSubmit.current?.();
            if (
              event.key !== "Enter" ||
              event.nativeEvent.isComposing ||
              event.defaultPrevented
            ) {
              return;
            }
            if (event.currentTarget.form) {
              entered.current = true;
            } else {
              leave.current();
            }
          },
          onMouseDown: (event: MouseEvent<HTMLInputElement>) => {
            const element = event.currentTarget;
            if (event.button !== 0 || element.selectionStart === null) {
              return;
            }
            event.preventDefault();
            const { value } = element;
            const { length } = [...value];
            const cell = Math.min(stage.cellAt(event.clientX), length);
            element.focus({ preventScroll: true });
            anchor.current = cell;
            if (event.shiftKey) {
              const { selectionDirection, selectionEnd, selectionStart } =
                element;
              anchor.current = cellsBefore(
                value,
                (selectionDirection === "backward"
                  ? selectionEnd
                  : selectionStart) ?? value.length
              );
              select(element, anchor.current, cell);
            } else if (event.detail === 2) {
              const { from, to } = wordAt(value, cell);
              select(element, from, to);
            } else if (event.detail > 2) {
              select(element, 0, length);
            } else {
              select(element, cell, cell);
            }
          },
          onPointerCancel: () => {
            anchor.current = null;
            pull.cancel();
          },
          onPointerDown: (event: PointerEvent<HTMLInputElement>) => {
            if (event.pointerType === "touch") {
              pull.start(event, SWIPE_SLOP);
            }
            if (event.pointerType === "mouse" && event.button === 0) {
              event.currentTarget.setPointerCapture(event.pointerId);
            }
          },
          onPointerMove: (event: PointerEvent<HTMLInputElement>) => {
            if (event.pointerType === "touch") {
              pull.move(event);
              return;
            }
            const element = event.currentTarget;
            const from = anchor.current;
            const cell = Math.min(
              stage.cellAt(event.clientX),
              [...element.value].length
            );
            if (
              from !== null &&
              cell !== from &&
              element.hasPointerCapture(event.pointerId)
            ) {
              select(element, from, cell);
            }
          },
          onPointerUp: (event: PointerEvent<HTMLInputElement>) => {
            anchor.current = null;
            pull.end(event);
          },
          ref: field,
        },
        props
      )}
    />
  );
}

function TypewriterClear({
  "aria-label": label = "Clear line",
  ...props
}: ComponentProps<typeof SdkInputClear>) {
  const { clear, field, leave, stage } = useTypewriterContext();
  const pull = useCarriagePull();

  return (
    <div
      data-literal-typewriter="lever"
      onClickCapture={(event) => {
        if (clear.current?.dataset.allow !== undefined) {
          return;
        }
        if (event.detail === 0) {
          leave.current(true);
          stage.light(true);
          return;
        }
        event.preventDefault();
        event.stopPropagation();
      }}
      onMouseDown={(event) => event.preventDefault()}
      onPointerCancel={(event) => {
        event.currentTarget.removeAttribute("data-held");
        pull.cancel();
      }}
      onPointerDown={(event) => pull.start(event, DRAG_SLOP)}
      onPointerMove={(event) => {
        if (pull.move(event)) {
          event.currentTarget.dataset.held = "";
        }
      }}
      onPointerUp={(event) => {
        event.currentTarget.removeAttribute("data-held");
        const ended = pull.end(event);
        if (ended === "press") {
          leave.current();
        } else if (ended === "pull" && event.pointerType !== "touch") {
          field.current?.focus({ preventScroll: true });
        }
      }}
    >
      <SdkInputClear
        aria-label={label}
        {...mergeProps({ ref: clear }, props)}
      />
    </div>
  );
}

export {
  Typewriter,
  TypewriterClear,
  TypewriterInput,
  TypewriterStage,
  useTypewriterEvents,
};
export type { TypewriterEvent };
