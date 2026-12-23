"use client";

import {
  DrawerContent as SdkDrawerContent,
  DrawerDescription as SdkDrawerDescription,
  DrawerTitle as SdkDrawerTitle,
  DrawerTrigger as SdkDrawerTrigger,
  Drawer as SdkDrawer,
  createDrawerController,
} from "@ui-sdk/react/drawer";
import type { DrawerController } from "@ui-sdk/react/drawer";
import { mergeProps } from "@ui-sdk/react/primitive";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type {
  ComponentProps,
  CSSProperties,
  KeyboardEvent,
  MouseEvent,
  PointerEvent,
  ReactNode,
} from "react";

import { cn } from "@/lib/utils";

import { FRAME, KEY, KEYS, LIP, SHEET, WINDOW } from "./drawer-frame";
import {
  createRig,
  flagMatrix,
  frontBox,
  frontTop,
  keyMatrix,
  OPEN_Y,
  sheetMatrix,
  SHUT_Y,
} from "./drawer-rig";
import type { DrawerEvent, FrameWindow, Pose, View } from "./drawer-rig";
import type { DrawerScene } from "./drawer-scene";

import "./drawer-placeholder.css";
import "./drawer.css";

type DrawerView = "live" | "loading" | "static";
type KeyShape = "round" | "wide";

const CROP: FrameWindow = { h: 1800, w: 1160, x: 200, y: 60 };
const CROP_BELOW = 480;
const BAY = { w: 1190, x: 185 };
const SHEET_WIDTH = 1077;
const PLACES: Record<KeyShape, readonly (readonly number[])[]> = {
  round: [[], [2], [1, 3], [1, 2, 3], [0, 1, 3, 4], [0, 1, 2, 3, 4]],
  wide: [[], [6], [5, 7], [5, 6, 7]],
};

const PHYSICS = {
  dampingRatio: 0.5,
  minFlingVelocity: 0.3,
  momentumDampingRatio: 0.5,
  response: 0.46,
  rubberBand: 0.5,
  rubberBandDimension: 400,
};

const PAGE = "page";

const webglAvailable = () => {
  const probe = document.createElement("canvas").getContext("webgl2");
  probe?.getExtension("WEBGL_lose_context")?.loseContext();
  return probe !== null;
};

type Listener = (event: DrawerEvent) => void;
type CloseDrawer = DrawerController["close"];

interface KeyPart {
  element: HTMLElement;
  id: string;
  label: HTMLElement;
  place: number | null;
  setPlace: (place: number | null) => void;
  shape: KeyShape;
}

interface ContentParts {
  bay: HTMLElement;
  content: HTMLElement;
  front: HTMLElement;
  sheet: HTMLElement;
}

function createStage() {
  let scene: DrawerScene | null = null;
  let frame: HTMLElement | null = null;
  let flag: HTMLElement | null = null;
  let parts: ContentParts | null = null;
  let crops = true;
  let close: CloseDrawer = () => false;
  let byKey = false;
  let holder: string | null = null;
  let isModal = false;
  const watchers = new Set<() => void>();
  const keys = new Set<KeyPart>();
  const listeners = new Set<Listener>();

  const isCropped = () =>
    crops &&
    frame !== null &&
    frame.clientWidth > 0 &&
    frame.clientWidth < CROP_BELOW;
  const view = (): View => {
    const { w, x, y } = isCropped()
      ? CROP
      : { w: FRAME.width as number, x: 0, y: 0 };
    return { scale: (frame?.clientWidth ?? 0) / w, x, y };
  };

  const layFlag = (up: number, at: View) => {
    if (!flag) {
      return;
    }
    const width = flag.offsetWidth;
    flag.style.visibility = up > 0 ? "visible" : "hidden";
    flag.style.transform = flagMatrix(up, width, {
      scale: at.scale,
      x: WINDOW.x,
      y: WINDOW.y,
    });
  };
  const layKeys = (depths: readonly number[], at: View) => {
    for (const { element, label, place } of keys) {
      if (place !== null) {
        const { box } = KEYS[place];
        label.style.transform = keyMatrix(
          place,
          depths[place],
          label.offsetWidth,
          { scale: at.scale, x: box.x, y: box.y }
        );
        element.toggleAttribute("data-down", depths[place] > 0.5);
      }
    }
  };
  const layDrawer = (out: number, { scale }: View) => {
    if (!parts) {
      return;
    }
    const { bay, front, sheet } = parts;
    bay.style.height = `${Math.max(0, frontTop(out) - LIP) * scale}px`;
    sheet.style.transform = sheetMatrix(out, sheet.offsetWidth, {
      scale,
      x: BAY.x,
      y: LIP,
    });
    const box = frontBox(out);
    front.style.width = `${box.w * scale}px`;
    front.style.height = `${box.h * scale}px`;
    front.style.translate = `-50% ${(box.y - SHUT_Y) * scale}px`;
  };
  const lay = (pose: Pose) => {
    const at = view();
    if (at.scale > 0) {
      layFlag(pose.flag, at);
      layKeys(pose.keys, at);
      layDrawer(pose.drawer, at);
    }
  };

  const rig = createRig({
    emit: (event) => {
      for (const listener of listeners) {
        listener(event);
      }
    },
    onHome: () => close({ reason: "swipe" }),
    read: () =>
      parts
        ? Number.parseFloat(
            getComputedStyle(parts.content).getPropertyValue(
              "--drawer-progress"
            )
          ) || 0
        : 0,
    render: (pose) => {
      lay(pose);
      scene?.render(pose);
    },
  });

  const show = (next: DrawerScene | null) => {
    scene = next;
    if (frame) {
      next?.setSize(frame.clientWidth, isCropped() ? CROP : null);
    }
    lay(rig.pose);
    next?.render(rig.pose);
  };

  const seat = () => {
    const sorted = [...keys].toSorted((a, b) =>
      a.element.compareDocumentPosition(b.element) &
      Node.DOCUMENT_POSITION_FOLLOWING
        ? -1
        : 1
    );
    const seats = (shape: KeyShape) => {
      const count = sorted.filter((key) => key.shape === shape).length;
      const rows = PLACES[shape];
      return [...rows[Math.min(count, rows.length - 1)]];
    };
    const free = { round: seats("round"), wide: seats("wide") };
    for (const key of sorted) {
      const place = free[key.shape].shift() ?? null;
      if (place !== key.place) {
        key.place = place;
        key.setPlace(place);
      }
    }
  };

  const hold = (next: string | null) => {
    if (next !== holder) {
      holder = next;
      for (const watcher of watchers) {
        watcher();
      }
    }
  };

  const raise = () => {
    const opener = byKey
      ? [...keys].find(({ element }) => Object.hasOwn(element.dataset, "open"))
      : undefined;
    byKey = false;
    hold(opener?.id ?? PAGE);
    const words =
      opener?.label ?? parts?.sheet.querySelector('[data-slot="drawer-title"]');
    if (!words) {
      return null;
    }
    const nodes = words.cloneNode(true).childNodes;
    return () => flag?.replaceChildren(...nodes);
  };

  return {
    addKey: (key: KeyPart) => {
      keys.add(key);
      seat();
      return () => {
        keys.delete(key);
        key.setPlace(null);
        seat();
      };
    },
    events: {
      subscribe: (listener: Listener) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
    },
    close: (request: Parameters<CloseDrawer>[0]) => close(request),
    escape: (event: globalThis.KeyboardEvent) => {
      const { activeElement, body } = document;
      const isNear =
        activeElement === null ||
        activeElement === body ||
        frame?.contains(activeElement);
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        isNear &&
        !parts?.content.contains(activeElement)
      ) {
        event.preventDefault();
        close({ event, reason: "escape-key" });
      }
    },
    holder: () => holder,
    lay: () => lay(rig.pose),
    mounted: false,
    open: (next: boolean) => {
      if (!next) {
        hold(null);
        rig.setOpen(false, null);
      } else if (!rig.isOpen) {
        rig.setOpen(true, raise());
        if (isModal) {
          parts?.content.scrollIntoView({ block: "nearest" });
        }
      }
    },
    pressed: () => {
      byKey = true;
      window.setTimeout(() => {
        byKey = false;
      });
    },
    rig,
    seat,
    setCrops: (next: boolean) => {
      if (next !== crops) {
        crops = next;
        show(scene);
      }
    },
    setFlag: (element: HTMLElement | null) => {
      flag = element;
    },
    setFrame: (element: HTMLElement | null) => {
      frame = element;
    },
    setClose: (handler: CloseDrawer) => {
      close = handler;
    },
    setParts: (next: ContentParts | null) => {
      parts = next;
      lay(rig.pose);
    },
    get hasContent() {
      return parts !== null;
    },
    settle: () => rig.settle(raise()),
    show,
    setModal: (next: boolean) => {
      isModal = next;
    },
    walksPast: (target: EventTarget) =>
      holder !== null &&
      !isModal &&
      ([...keys].some(
        ({ element, id }) => id !== holder && element === target
      ) ||
        (target instanceof Node && parts?.content.contains(target) === true)),
    watchHolder: (watcher: () => void) => {
      watchers.add(watcher);
      return () => {
        watchers.delete(watcher);
      };
    },
  };
}

type StageController = ReturnType<typeof createStage>;

const DrawerContext = createContext<StageController | null>(null);

function useStage() {
  const stage = use(DrawerContext);
  if (!stage) {
    throw new Error("Drawer parts must be used within a Drawer component");
  }
  return stage;
}

function useDrawerEvents() {
  return useStage().events;
}

type DrawerProps = Omit<
  ComponentProps<typeof SdkDrawer>,
  | "container"
  | "defaultSnapPoint"
  | "driver"
  | "modalAbove"
  | "onSnapPointChange"
  | "physics"
  | "side"
  | "snapPoint"
  | "snapPoints"
>;

function Drawer({
  closeOnOutsidePress = false,
  controller: given,
  modal = false,
  onOpenChange,
  ...props
}: DrawerProps) {
  const [stage] = useState(createStage);
  const [own] = useState(() => createDrawerController());
  const controller: DrawerController = given ?? own;

  useLayoutEffect(() => {
    stage.setClose((request) => controller.close(request));
    stage.setModal(modal !== false);
  }, [controller, modal, stage]);
  useEffect(() => {
    stage.mounted = true;
    stage.rig.wake();
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const follow = () => stage.rig.setReducedMotion(motion.matches);
    follow();
    motion.addEventListener("change", follow);
    return () => {
      motion.removeEventListener("change", follow);
      stage.rig.dispose();
    };
  }, [stage]);

  return (
    <DrawerContext value={stage}>
      <SdkDrawer
        closeOnOutsidePress={closeOnOutsidePress}
        controller={controller}
        driver="pointer"
        modal={modal}
        onOpenChange={(open, details) => {
          const isKey =
            details.reason === "trigger-press" || details.reason === "shortcut";
          const springsBack = details.reason === "swipe" && !stage.rig.shuts;
          if (!open && (isKey || springsBack)) {
            details.cancel();
            return;
          }
          if (open && isKey) {
            stage.pressed();
          }
          onOpenChange?.(open, details);
        }}
        physics={PHYSICS}
        side="top"
        {...props}
      />
    </DrawerContext>
  );
}

function startScene(
  canvas: HTMLCanvasElement,
  frame: HTMLElement,
  hooks: {
    onLost: () => void;
    onReady: (scene: DrawerScene) => void;
    onStop: () => void;
    onUnavailable: () => void;
  }
) {
  let disposed = false;
  let scene: DrawerScene | null = null;
  let made: DrawerScene | null = null;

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
      const { createDrawerScene } = await import("./drawer-scene");
      if (disposed) {
        return;
      }
      made = await createDrawerScene(canvas, {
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
    hooks.onStop();
    resize.disconnect();
    made?.dispose();
    made = null;
    scene = null;
  };
}

function DrawerCanvas({
  onLost,
  onReady,
  onRestored,
  onStop,
  onUnavailable,
}: {
  onLost: () => void;
  onReady: (scene: DrawerScene) => void;
  onRestored: () => void;
  onStop: () => void;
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
    const stop = startScene(element, frame, {
      onLost,
      onReady,
      onStop,
      onUnavailable,
    });
    return () => {
      element.removeEventListener("webglcontextrestored", onRestored);
      stop();
    };
  }, [onLost, onReady, onRestored, onStop, onUnavailable]);
  return (
    <canvas aria-hidden="true" data-slot="literal-drawer-canvas" ref={canvas} />
  );
}

const FRAME_BOXES = {
  "--bay-w": BAY.w,
  "--bay-x": BAY.x,
  "--crop-h": CROP.h,
  "--crop-w": CROP.w,
  "--crop-x": CROP.x,
  "--crop-y": CROP.y,
  "--frame-h": FRAME.height,
  "--frame-w": FRAME.width,
  "--key-radius": KEY.radius,
  "--lip": LIP,
  "--open-y": OPEN_Y,
  "--sheet-ratio": SHEET.half / (SHEET.depth / 2),
  "--sheet-w": SHEET_WIDTH,
  "--shut-y": SHUT_Y,
  "--window-h": WINDOW.h,
  "--window-w": WINDOW.w,
  "--window-x": WINDOW.x,
  "--window-y": WINDOW.y,
};

const VIEWPORT = '[data-slot="drawer-viewport"]';

const keepInStage = (event: Event) => {
  const { target } = event;
  if (
    target instanceof HTMLElement &&
    target.matches(VIEWPORT) &&
    (event as ToggleEvent).newState === "open"
  ) {
    event.preventDefault();
  }
};

function DrawerStage({
  children,
  crop = true,
  ...props
}: ComponentProps<"div"> & { crop?: boolean }) {
  const stage = useStage();
  const [view, setView] = useState<DrawerView>("loading");
  const [generation, setGeneration] = useState(0);
  const [poster, setPoster] = useState<string | null>(null);
  useEffect(() => {
    let current = true;
    const show = async () => {
      const { drawerPoster } = await import("./drawer-poster");
      if (current) {
        setPoster(drawerPoster);
      }
    };
    void show().catch(() => null);
    return () => {
      current = false;
    };
  }, []);
  useLayoutEffect(() => stage.setCrops(crop), [crop, stage]);

  const frame = useCallback(
    (element: HTMLDivElement) => {
      stage.setFrame(element);
      element.addEventListener("beforetoggle", keepInStage, true);
      const shown = element.querySelector<HTMLElement>(
        `${VIEWPORT}:popover-open`
      );
      shown?.hidePopover();
      const resize = new ResizeObserver(() => stage.lay());
      resize.observe(element);
      return () => {
        resize.disconnect();
        element.removeEventListener("beforetoggle", keepInStage, true);
        stage.setFrame(null);
      };
    },
    [stage]
  );
  const flag = useCallback(
    (element: HTMLSpanElement | null) => stage.setFlag(element),
    [stage]
  );

  const onLost = useCallback(() => {
    stage.show(null);
    setView("loading");
  }, [stage]);
  const onReady = useCallback(
    (scene: DrawerScene) => {
      stage.show(scene);
      setView("live");
    },
    [stage]
  );
  const onStop = useCallback(() => stage.show(null), [stage]);
  const onRestored = useCallback(() => setGeneration((each) => each + 1), []);
  const onUnavailable = useCallback(() => setView("static"), []);

  return (
    <div
      data-crop={crop ? "" : undefined}
      data-slot="literal-drawer-stage"
      data-view={view}
      {...mergeProps(
        {
          onKeyDownCapture: (event: KeyboardEvent<HTMLDivElement>) => {
            if (
              event.key === "Tab" &&
              !event.shiftKey &&
              stage.walksPast(event.target)
            ) {
              event.stopPropagation();
            }
          },
          ref: frame,
          style: FRAME_BOXES as CSSProperties,
        },
        props
      )}
    >
      {view !== "live" && (
        <div data-slot="literal-drawer-poster">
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
      <DrawerCanvas
        key={generation}
        onLost={onLost}
        onReady={onReady}
        onRestored={onRestored}
        onStop={onStop}
        onUnavailable={onUnavailable}
      />
      <span aria-hidden="true" data-literal-drawer="window">
        <span data-literal-drawer="flag" ref={flag} />
      </span>
      {children}
    </div>
  );
}

type SdkTriggerProps = ComponentProps<typeof SdkDrawerTrigger>;

const closedOnServer = () => null;

function DrawerTrigger({
  children,
  disabled = false,
  focusableWhenDisabled,
  onClick,
  shape = "wide",
  ...props
}: Omit<SdkTriggerProps, "children"> & {
  children?: ReactNode;
  shape?: KeyShape;
}) {
  const stage = useStage();
  const id = useId();
  const holder = useSyncExternalStore(
    stage.watchHolder,
    stage.holder,
    closedOnServer
  );
  const [place, setPlace] = useState<number | null>(null);
  const element = useRef<HTMLButtonElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const held = useRef<number | null>(null);
  const isStruck = useRef(false);
  const isLocked = holder !== null && holder !== id;

  const press = () => {
    if (place !== null && !disabled) {
      held.current = place;
      stage.rig.press(place);
    }
  };
  const release = useCallback(
    (letGo: boolean) => {
      if (held.current !== null) {
        stage.rig.release(held.current, letGo);
        held.current = null;
      }
    },
    [stage]
  );

  useLayoutEffect(() => {
    if (!element.current || !label.current) {
      return;
    }
    return stage.addKey({
      element: element.current,
      id,
      label: label.current,
      place: null,
      setPlace,
      shape,
    });
  }, [id, shape, stage]);
  useLayoutEffect(() => {
    stage.seat();
  });
  useLayoutEffect(() => {
    if (place !== null) {
      stage.lay();
    }
  }, [children, place, stage]);
  useEffect(() => () => release(false), [place, release]);

  return (
    <SdkDrawerTrigger
      data-literal-drawer="key"
      data-place={place ?? undefined}
      data-shape={shape}
      disabled={disabled || isLocked}
      focusableWhenDisabled={
        isLocked && !disabled ? true : focusableWhenDisabled
      }
      {...mergeProps(
        {
          onBlur: () => release(false),
          onClick: (event: MouseEvent<HTMLButtonElement>) => {
            if (!isLocked) {
              onClick?.(event);
            }
            const isTap = event.detail === 0 && !isStruck.current;
            isStruck.current = false;
            if (isTap && place !== null && !disabled) {
              stage.rig.tap(place);
            }
          },
          onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
            if (event.key === " " && !event.repeat) {
              press();
            }
          },
          onKeyUp: (event: KeyboardEvent<HTMLButtonElement>) => {
            if (event.key === " ") {
              isStruck.current = held.current !== null;
              release(true);
            }
          },
          onMouseDown: (event: MouseEvent<HTMLButtonElement>) => {
            if (stage.rig.isOpen) {
              event.preventDefault();
            }
          },
          onPointerCancel: () => release(false),
          onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
            isStruck.current = false;
            if (event.button === 0) {
              press();
            }
          },
          onPointerLeave: () => release(false),
          onPointerUp: () => release(true),
          ref: element,
          style:
            place === null
              ? undefined
              : ({
                  "--box-h": KEYS[place].box.h,
                  "--box-w": KEYS[place].box.w,
                  "--box-x": KEYS[place].box.x,
                  "--box-y": KEYS[place].box.y,
                  "--face": KEYS[place].half,
                } as CSSProperties),
        },
        props
      )}
    >
      <span data-literal-drawer="label" ref={label}>
        {children}
      </span>
    </SdkDrawerTrigger>
  );
}

type SheetProps = Pick<
  ComponentProps<"div">,
  "children" | "className" | "style"
>;

const PAGE_OF_SHEET = 0.85;
const scrollFor = (key: string, sheet: HTMLElement) => {
  const page = sheet.clientHeight * PAGE_OF_SHEET;
  const steps: Record<string, number> = {
    " ": page,
    ArrowDown: 40,
    ArrowUp: -40,
    End: sheet.scrollHeight,
    Home: -sheet.scrollHeight,
    PageDown: page,
    PageUp: -page,
  };
  return steps[key];
};

const scrollByKey = (event: KeyboardEvent<HTMLDivElement>) => {
  const sheet = event.currentTarget.querySelector<HTMLElement>(
    '[data-literal-drawer="sheet"]'
  );
  const isOnDrawer = event.target === event.currentTarget;
  if (!sheet || !isOnDrawer || sheet.scrollHeight <= sheet.clientHeight + 1) {
    return;
  }
  const by = scrollFor(event.key, sheet);
  if (by !== undefined) {
    event.preventDefault();
    sheet.scrollBy({ top: event.shiftKey ? -by : by });
  }
};

const hasOpenPopup = (element: Element) =>
  element.querySelector(":popover-open") !== null;

const pushByMouse = (event: PointerEvent<HTMLDivElement>) => {
  if (event.pointerType !== "mouse" || event.button !== 0) {
    return;
  }
  const sheet = event.currentTarget;
  sheet.dataset.pushed = "";
  const letGo = new AbortController();
  const restore = () => {
    delete sheet.dataset.pushed;
    letGo.abort();
  };
  document.addEventListener("pointerup", restore, { signal: letGo.signal });
  document.addEventListener("pointercancel", restore, {
    signal: letGo.signal,
  });
};

function DrawerSheet({ open, ...props }: SheetProps & { open: boolean }) {
  const stage = useStage();
  const bay = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [name, setName] = useState<string | null>(null);

  useLayoutEffect(() => {
    const content = bay.current?.parentElement;
    if (!content || !bay.current || !front.current || !sheet.current) {
      return;
    }
    stage.setParts({
      bay: bay.current,
      content,
      front: front.current,
      sheet: sheet.current,
    });
    const moved = new MutationObserver(() =>
      stage.rig.track(Object.hasOwn(content.dataset, "dragging"))
    );
    moved.observe(content, {
      attributeFilter: ["data-dragging", "style"],
      attributes: true,
    });
    return () => {
      moved.disconnect();
      stage.setParts(null);
      queueMicrotask(() => {
        if (!stage.hasContent) {
          stage.open(false);
        }
      });
    };
  }, [stage]);
  useLayoutEffect(() => {
    if (open && !stage.mounted) {
      stage.settle();
    } else {
      stage.open(open);
    }
    if (!open) {
      return;
    }
    document.addEventListener("keydown", stage.escape, true);
    return () => document.removeEventListener("keydown", stage.escape, true);
  }, [open, stage]);

  const measure = useCallback(() => {
    const element = sheet.current;
    if (!element) {
      return;
    }
    const { clientHeight, scrollHeight, scrollTop } = element;
    const below = scrollHeight - clientHeight - scrollTop;
    element.toggleAttribute("data-more-above", scrollTop > 1);
    element.toggleAttribute("data-more-below", below > 1);
    setName(
      scrollHeight - clientHeight > 1
        ? (element.querySelector('[data-slot="drawer-title"]')?.textContent ??
            "")
        : null
    );
  }, []);
  useLayoutEffect(measure);
  useEffect(() => {
    if (!sheet.current) {
      return;
    }
    const resize = new ResizeObserver(measure);
    resize.observe(sheet.current);
    return () => resize.disconnect();
  }, [measure]);

  return (
    <>
      <div data-literal-drawer="bay" data-slot="drawer-handle" ref={bay}>
        <div
          data-literal-drawer="sheet"
          onPointerDown={pushByMouse}
          onScroll={measure}
          ref={sheet}
          {...(name === null
            ? {}
            : { "aria-label": name, role: "region", tabIndex: 0 })}
          {...props}
        />
      </div>
      <div data-literal-drawer="front" data-slot="drawer-handle" ref={front} />
    </>
  );
}

function DrawerContent<Payload = unknown>({
  children,
  className,
  initialFocus = "content",
  style,
  ...props
}: Omit<
  ComponentProps<typeof SdkDrawerContent>,
  "children" | "className" | "container" | "keepMounted" | "render" | "style"
> &
  Pick<SheetProps, "className" | "style"> & {
    children?: ReactNode | ((payload: Payload | undefined) => ReactNode);
  }) {
  const stage = useStage();
  return (
    <SdkDrawerContent<Payload>
      initialFocus={initialFocus}
      {...mergeProps(
        {
          onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
            const isEscape = event.key === "Escape" && !event.defaultPrevented;
            if (isEscape && !hasOpenPopup(event.currentTarget)) {
              event.preventDefault();
              stage.close({ event: event.nativeEvent, reason: "escape-key" });
              return;
            }
            scrollByKey(event);
          },
        },
        props
      )}
    >
      {({ open, payload }) => (
        <DrawerSheet className={className} open={open} style={style}>
          {typeof children === "function" ? children(payload) : children}
        </DrawerSheet>
      )}
    </SdkDrawerContent>
  );
}

function DrawerHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("flex flex-col gap-0.5", className)}
      data-slot="drawer-header"
      {...props}
    />
  );
}

function DrawerTitle({
  className,
  ...props
}: Omit<ComponentProps<typeof SdkDrawerTitle>, "className"> & {
  className?: string;
}) {
  return (
    <SdkDrawerTitle
      className={cn("text-lg leading-tight font-semibold", className)}
      {...props}
    />
  );
}

function DrawerDescription({
  className,
  ...props
}: Omit<ComponentProps<typeof SdkDrawerDescription>, "className"> & {
  className?: string;
}) {
  return (
    <SdkDrawerDescription
      className={cn("text-sm text-balance", className)}
      {...props}
    />
  );
}

export {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerStage,
  DrawerTitle,
  DrawerTrigger,
  useDrawerEvents,
};
export type { DrawerEvent };
