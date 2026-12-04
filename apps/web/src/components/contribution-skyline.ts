import { graphSize } from "@/contribution-paths";

import {
  BLEED,
  HOVER_MARGIN,
  createSkyline,
  parseGraphSvg,
} from "./contribution-skyline-scene";
import type {
  Rgb,
  SkylineCell,
  SkylinePointer,
  SkylineScene,
  ThemeTokens,
} from "./contribution-skyline-scene";

const MAX_STEP_S = 0.05;
const FIRST_STEP_S = 1 / 60;

const INTERACTIVE_SELECTOR =
  "a, button, input, textarea, select, summary, [role='button']";

export interface MountSkylineOptions {
  container: HTMLDivElement;
  maskLayer: HTMLDivElement;
  maskUrl: string;
  weekCount: number;
}

/*
 * A token resolves through the element's own `color`, then through a canvas
 * pixel: whatever syntax the theme uses, the bytes are the ones the page shows.
 * Transitions are held off while it reads: the theme's reduced-motion rule
 * gives every element one, and a computed colour mid-transition is the old one.
 */
const readTokens = (element: HTMLElement): ThemeTokens | null => {
  const probe = document.createElement("canvas");
  probe.width = 1;
  probe.height = 1;
  const ctx = probe.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    return null;
  }
  const previousColor = element.style.color;
  const previousTransition = element.style.transition;
  element.style.setProperty("transition", "none", "important");
  const read = (token: string): Rgb => {
    element.style.color = `var(${token})`;
    ctx.fillStyle = getComputedStyle(element).color;
    ctx.fillRect(0, 0, 1, 1);
    const [red, green, blue] = ctx.getImageData(0, 0, 1, 1).data;
    return [red, green, blue];
  };
  const tokens = {
    background: read("--background"),
    foreground: read("--foreground"),
    muted: read("--muted-foreground"),
  };
  element.style.color = previousColor;
  element.style.transition = previousTransition;
  return tokens;
};

interface ClientPoint {
  clientX: number;
  clientY: number;
}

const isWithin = (point: ClientPoint, rect: DOMRect, pad: number): boolean =>
  rect.width > 0 &&
  point.clientX >= rect.left - pad &&
  point.clientX <= rect.right + pad &&
  point.clientY >= rect.top - pad &&
  point.clientY <= rect.bottom + pad;

/**
 * Listens for a mouse near the contribution graph. Nothing else happens until
 * one comes: the canvas, the read of the cells and the frame loop all wait for
 * it, and the loop sleeps again as soon as the scene stops moving.
 */
export const mountSkyline = ({
  container,
  maskLayer,
  maskUrl,
  weekCount,
}: MountSkylineOptions): (() => void) => {
  const size = graphSize(weekCount);
  const abort = new AbortController();
  const { signal } = abort;
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const schemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
  const forcedColorsQuery = window.matchMedia("(forced-colors: active)");

  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let tokens: ThemeTokens | null = null;
  let cells: SkylineCell[] | null = null;
  let scene: SkylineScene | null = null;
  let disposed = false;
  let shown = false;
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let raf = 0;
  let lastTickAt = 0;

  /* Where the mouse last was on screen, so a scroll under a still mouse can move the hill. */
  const lastMouse: ClientPoint = { clientX: 0, clientY: 0 };
  let mouseSeen = false;

  const pointer: SkylinePointer = {
    inside: false,
    pressed: false,
    x: 0,
    y: 0,
  };

  const buildScene = (from: SkylineCell[]): SkylineScene => {
    const built = createSkyline(from, size);
    if (tokens) {
      built.recolor(tokens);
    }
    return built;
  };

  const show = (visible: boolean) => {
    if (shown !== visible) {
      shown = visible;
      maskLayer.style.opacity = visible ? "0" : "";
    }
  };

  const clear = () => {
    if (ctx && canvas) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  const paint = () => {
    if (!(ctx && scene)) {
      return;
    }
    clear();
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    if (motionQuery.matches) {
      scene.drawStill(ctx, pointer);
    } else {
      scene.draw(ctx);
    }
  };

  const rest = () => {
    show(false);
    clear();
    lastTickAt = 0;
  };

  const tick = (now: number) => {
    raf = 0;
    if (!scene) {
      return;
    }
    if (motionQuery.matches) {
      lastTickAt = 0;
      if (pointer.inside) {
        show(true);
        paint();
      } else {
        rest();
      }
      return;
    }
    const seconds =
      lastTickAt === 0
        ? FIRST_STEP_S
        : Math.min(MAX_STEP_S, (now - lastTickAt) / 1000);
    lastTickAt = now;
    const moving = scene.step(seconds, pointer);
    if (!(moving || pointer.inside)) {
      rest();
      return;
    }
    show(true);
    paint();
    if (moving) {
      raf = requestAnimationFrame(tick);
    } else {
      lastTickAt = 0;
    }
  };

  const wake = () => {
    if (!(scene && tokens)) {
      return;
    }
    if (forcedColorsQuery.matches) {
      rest();
      return;
    }
    if (raf === 0) {
      raf = requestAnimationFrame(tick);
    }
  };

  /*
   * The bitmap covers whole device pixels and sits a whole number of them
   * from the graph, so the browser snaps both to the same grid. The drawing is
   * fitted like the static graph's image, at one scale and centred, and lands
   * exactly on it.
   */
  const syncSize = (rect: DOMRect) => {
    if (!canvas) {
      return;
    }
    const ratio = window.devicePixelRatio || 1;
    const boxWidth = rect.width * ratio;
    const boxHeight = rect.height * ratio;
    scale = Math.min(boxWidth / size.width, boxHeight / size.height);
    const margin = Math.ceil(BLEED * scale);
    const width = Math.round(boxWidth) + margin * 2;
    const height = Math.round(boxHeight) + margin * 2;
    offsetX = margin + (boxWidth - size.width * scale) / 2;
    offsetY = margin + (boxHeight - size.height * scale) / 2;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      canvas.style.width = `${width / ratio}px`;
      canvas.style.height = `${height / ratio}px`;
      canvas.style.left = `${-margin / ratio}px`;
      canvas.style.top = `${-margin / ratio}px`;
    }
  };

  const loadCells = async () => {
    try {
      const response = await fetch(maskUrl);
      if (!response.ok || disposed) {
        return;
      }
      const svg = await response.text();
      if (disposed) {
        return;
      }
      cells = parseGraphSvg(svg);
      scene = buildScene(cells);
      if (pointer.inside) {
        wake();
      }
    } catch {
      // The static graph stays up when its cells cannot be read.
    }
  };

  /** Builds the canvas the first time a mouse comes near; false where the effect stays off. */
  const ensureReady = (): boolean => {
    if (forcedColorsQuery.matches) {
      return false;
    }
    if (canvas) {
      return true;
    }
    canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.className = "pointer-events-none absolute";
    ctx = canvas.getContext("2d");
    if (!ctx) {
      canvas = null;
      return false;
    }
    container.append(canvas);
    tokens = readTokens(canvas);
    resizeObserver = new ResizeObserver(() => {
      if (shown) {
        syncSize(container.getBoundingClientRect());
        paint();
      }
    });
    resizeObserver.observe(container);
    void loadCells();
    return true;
  };

  const isNear = (point: ClientPoint, rect: DOMRect) =>
    isWithin(point, rect, (HOVER_MARGIN / size.width) * rect.width);

  const track = (point: ClientPoint, rect: DOMRect) => {
    syncSize(rect);
    pointer.x = ((point.clientX - rect.left) / rect.width) * size.width;
    pointer.y = ((point.clientY - rect.top) / rect.height) * size.height;
    pointer.inside = true;
  };

  const release = () => {
    if (pointer.pressed) {
      pointer.pressed = false;
      wake();
    }
  };

  const leave = () => {
    release();
    if (pointer.inside) {
      pointer.inside = false;
      wake();
    }
  };

  const follow = () => {
    const rect = container.getBoundingClientRect();
    if ((isNear(lastMouse, rect) || pointer.pressed) && ensureReady()) {
      track(lastMouse, rect);
      wake();
    } else {
      leave();
    }
  };

  const handleMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") {
      return;
    }
    /* A context menu or a release outside the window swallows the pointerup. */
    const primaryHeld = event.buttons % 2 === 1;
    if (pointer.pressed && !primaryHeld) {
      release();
    }
    lastMouse.clientX = event.clientX;
    lastMouse.clientY = event.clientY;
    mouseSeen = true;
    follow();
  };

  const handleScroll = () => {
    if (mouseSeen) {
      follow();
    }
  };

  const handleDown = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || event.button !== 0) {
      return;
    }
    if (
      event.target instanceof Element &&
      event.target.closest(INTERACTIVE_SELECTOR) !== null
    ) {
      return;
    }
    const rect = container.getBoundingClientRect();
    if (!(isNear(event, rect) && ensureReady())) {
      return;
    }
    track(event, rect);
    pointer.pressed = true;
    wake();
  };

  const handleUp = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || !pointer.pressed) {
      return;
    }
    pointer.pressed = false;
    pointer.inside = isNear(event, container.getBoundingClientRect());
    wake();
  };

  window.addEventListener("pointermove", handleMove, {
    passive: true,
    signal,
  });
  window.addEventListener("pointerdown", handleDown, {
    passive: true,
    signal,
  });
  window.addEventListener("pointerup", handleUp, { passive: true, signal });
  window.addEventListener("scroll", handleScroll, {
    capture: true,
    passive: true,
    signal,
  });
  window.addEventListener("pointercancel", leave, { signal });
  window.addEventListener("contextmenu", release, { signal });
  window.addEventListener("blur", leave, { signal });
  document.documentElement.addEventListener("pointerleave", leave, {
    signal,
  });
  schemeQuery.addEventListener(
    "change",
    () => {
      if (!canvas) {
        return;
      }
      tokens = readTokens(canvas);
      if (tokens) {
        scene?.recolor(tokens);
      }
      if (shown) {
        paint();
      }
    },
    { signal }
  );
  /* Turning motion off mid-flight drops the springs where they are and shows the still. */
  motionQuery.addEventListener(
    "change",
    () => {
      if (!cells) {
        return;
      }
      cancelAnimationFrame(raf);
      raf = 0;
      lastTickAt = 0;
      scene = buildScene(cells);
      wake();
    },
    { signal }
  );
  forcedColorsQuery.addEventListener("change", wake, { signal });

  return () => {
    disposed = true;
    cancelAnimationFrame(raf);
    abort.abort();
    resizeObserver?.disconnect();
    show(false);
    canvas?.remove();
  };
};
