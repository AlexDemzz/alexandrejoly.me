import { CELL, CORNER_RADIUS, graphSize } from "@/contribution-paths";

import {
  ATTRACT_RADIUS,
  ENERGY_STEPS,
  REPULSE_RADIUS,
  applyReleasePulse,
  buildOpaqueLevelPalette,
  clamp01,
  isFieldAtRest,
  magneticTarget,
  parseGraphSvg,
  parseOklch,
  stepMagneticField,
} from "./contribution-magnetic-math";
import type {
  MagneticCube,
  MagneticPointer,
  Point,
} from "./contribution-magnetic-math";

/** Extra canvas bleed around the graph (in SVG viewBox units) so outer cubes never clip. */
const CANVAS_BLEED = 28;
/** Small padding (px) around the graph where mousedown inverts polarity without hijacking nearby prose. */
const PRESS_MARGIN_PX = 14;
/** Displacement (viewBox units) at which a cube reaches full foreground energy lift. */
const ENERGY_DISPLACEMENT_MAX = 18;
/** Energy multiplier when repelling (1.0 when attracting). */
const REPEL_ENERGY_BOOST = 0.78;
/** Subtle tactile polish proportional to displacement. */
const MAX_TILT_RAD = 0.22;
const VELOCITY_TILT_FACTOR = 0.0008;
const OFFSET_TILT_FACTOR = 0.005;
const MAX_ATTRACT_SCALE = 1.1;
const REPULSE_SCALE_DELTA = 0.06;

const MAX_DT_MS = 50;
const MAX_DPR = 2;

const INTERACTIVE_SELECTOR =
  "a, button, input, textarea, select, summary, [role='button']";

export interface MountMagneticFieldOptions {
  container: HTMLDivElement;
  maskLayer: HTMLDivElement;
  maskUrl: string;
  weekCount: number;
}

interface DrawContext {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  cubes: MagneticCube[];
  palette: string[][];
  pointer: MagneticPointer;
  reducedMotion: boolean;
  scaleX: number;
  scaleY: number;
}

const readOpaquePalette = (canvas: HTMLCanvasElement): string[][] | null => {
  const style = getComputedStyle(canvas);
  const background = parseOklch(style.getPropertyValue("--background"));
  const muted = parseOklch(style.getPropertyValue("--muted-foreground"));
  const foreground = parseOklch(style.getPropertyValue("--foreground"));
  if (!(background && muted && foreground)) {
    return null;
  }
  return buildOpaqueLevelPalette(background, muted, foreground);
};

const addRoundedCell = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number
): void => {
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, CELL, CELL, CORNER_RADIUS);
  } else {
    ctx.rect(x, y, CELL, CELL);
  }
};

const drawCubes = ({
  canvas,
  ctx,
  cubes,
  palette,
  pointer,
  reducedMotion,
  scaleX,
  scaleY,
}: DrawContext): void => {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(
    scaleX,
    0,
    0,
    scaleY,
    CANVAS_BLEED * scaleX,
    CANVAS_BLEED * scaleY
  );

  const isAttracting = pointer.mode === "attract";
  const scaleDelta = isAttracting ? MAX_ATTRACT_SCALE - 1 : REPULSE_SCALE_DELTA;
  const energyBoost = isAttracting ? 1 : REPEL_ENERGY_BOOST;

  for (const cube of cubes) {
    const offset = reducedMotion
      ? magneticTarget(cube, pointer, true)
      : { x: cube.dx, y: cube.dy };
    const displaced = Math.hypot(offset.x, offset.y);
    const fullDisplaced = reducedMotion
      ? Math.hypot(
          magneticTarget(cube, pointer, false).x,
          magneticTarget(cube, pointer, false).y
        )
      : displaced;
    const energy = clamp01(fullDisplaced / ENERGY_DISPLACEMENT_MAX);
    const toneIndex = Math.round(clamp01(energy * energyBoost) * ENERGY_STEPS);
    const fillColor = palette[cube.level]?.[toneIndex];
    if (!fillColor) {
      continue;
    }

    const scale = reducedMotion ? 1 : 1 + energy * scaleDelta;
    const tilt = reducedMotion
      ? 0
      : Math.max(
          -MAX_TILT_RAD,
          Math.min(
            MAX_TILT_RAD,
            cube.vx * VELOCITY_TILT_FACTOR + cube.dx * OFFSET_TILT_FACTOR
          )
        );

    ctx.fillStyle = fillColor;
    if (scale !== 1 || tilt !== 0) {
      ctx.save();
      ctx.translate(
        cube.homeX + CELL / 2 + offset.x,
        cube.homeY + CELL / 2 + offset.y
      );
      if (tilt !== 0) {
        ctx.rotate(tilt);
      }
      if (scale !== 1) {
        ctx.scale(scale, scale);
      }
      ctx.beginPath();
      addRoundedCell(ctx, -CELL / 2, -CELL / 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.beginPath();
      addRoundedCell(ctx, cube.homeX + offset.x, cube.homeY + offset.y);
      ctx.fill();
    }
  }
};

const isWithinPad = (point: Point, rect: DOMRect, padPx: number): boolean =>
  rect.width > 0 &&
  rect.height > 0 &&
  point.x >= rect.left - padPx &&
  point.x <= rect.right + padPx &&
  point.y >= rect.top - padPx &&
  point.y <= rect.bottom + padPx;

const toGraphPoint = (
  client: Point,
  rect: DOMRect,
  graphWidth: number,
  graphHeight: number
): Point => ({
  x: ((client.x - rect.left) / rect.width) * graphWidth,
  y: ((client.y - rect.top) / rect.height) * graphHeight,
});

const createOverlayCanvas = (
  graphWidth: number,
  graphHeight: number
): HTMLCanvasElement => {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const bleedX = `${(CANVAS_BLEED / graphWidth) * 100}%`;
  const bleedY = `${(CANVAS_BLEED / graphHeight) * 100}%`;
  canvas.className = "pointer-events-none absolute";
  canvas.style.insetInlineStart = `calc(${bleedX} * -1)`;
  canvas.style.insetBlockStart = `calc(${bleedY} * -1)`;
  canvas.style.width = `calc(100% + ${bleedX} * 2)`;
  canvas.style.height = `calc(100% + ${bleedY} * 2)`;
  return canvas;
};

/**
 * Mounts passive proximity listeners for fine mouse pointers around the
 * contribution graph. Allocates no `<canvas>`, `fetch`, or `rAF` until the
 * cursor actually enters the magnetic halo, and sleeps cleanly once settled.
 */
export const mountMagneticField = ({
  container,
  maskLayer,
  maskUrl,
  weekCount,
}: MountMagneticFieldOptions): (() => void) => {
  const { height: graphHeight, width: graphWidth } = graphSize(weekCount);
  const totalWidth = graphWidth + CANVAS_BLEED * 2;
  const totalHeight = graphHeight + CANVAS_BLEED * 2;

  const abort = new AbortController();
  const { signal } = abort;
  const finePointerQuery = window.matchMedia(
    "(hover: hover) and (pointer: fine)"
  );

  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let cubes: MagneticCube[] | null = null;
  let palette: string[][] | null = null;
  let motionQuery: MediaQueryList | null = null;
  let forcedColorsQuery: MediaQueryList | null = null;
  let loadingCubes = false;
  let disposed = false;
  let canvasVisible = false;
  let scaleX = 1;
  let scaleY = 1;
  let raf = 0;
  let lastTickAt = 0;

  const pointer: MagneticPointer = { mode: "idle", x: 0, y: 0 };

  const stopLoop = () => {
    if (raf !== 0) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    lastTickAt = 0;
  };

  const setCanvasVisible = (visible: boolean) => {
    if (canvasVisible === visible) {
      return;
    }
    canvasVisible = visible;
    maskLayer.style.opacity = visible ? "0" : "";
  };

  const clearCanvas = () => {
    if (!(ctx && canvas)) {
      return;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const renderFrame = () => {
    if (!(canvas && ctx && cubes && palette)) {
      return;
    }
    drawCubes({
      canvas,
      ctx,
      cubes,
      palette,
      pointer,
      reducedMotion: motionQuery?.matches === true,
      scaleX,
      scaleY,
    });
  };

  const syncReducedFrame = () => {
    if (pointer.mode === "idle") {
      setCanvasVisible(false);
      clearCanvas();
    } else {
      setCanvasVisible(true);
      renderFrame();
    }
  };

  const tick = (now: number) => {
    raf = 0;
    if (!(ctx && cubes && palette)) {
      return;
    }
    const dt =
      lastTickAt === 0 ? 0 : Math.min(MAX_DT_MS, Math.max(0, now - lastTickAt));
    lastTickAt = now;

    const moving = stepMagneticField(cubes, dt / 1000, pointer);
    if (pointer.mode === "idle" && !moving && isFieldAtRest(cubes)) {
      setCanvasVisible(false);
      clearCanvas();
      lastTickAt = 0;
      return;
    }

    setCanvasVisible(true);
    renderFrame();
    if (moving) {
      raf = requestAnimationFrame(tick);
    } else {
      lastTickAt = 0;
    }
  };

  const wake = () => {
    if (!(cubes && palette)) {
      return;
    }
    if (motionQuery?.matches) {
      syncReducedFrame();
      return;
    }
    if (raf === 0) {
      lastTickAt = performance.now();
      raf = requestAnimationFrame(tick);
    }
  };

  const setIdle = (withPulse: boolean) => {
    if (
      withPulse &&
      pointer.mode === "attract" &&
      cubes &&
      !motionQuery?.matches
    ) {
      applyReleasePulse(cubes, { x: pointer.x, y: pointer.y });
    }
    pointer.mode = "idle";
    wake();
  };

  const loadCubesOnce = () => {
    if (cubes !== null || loadingCubes) {
      return;
    }
    loadingCubes = true;
    const run = async () => {
      try {
        const response = await fetch(maskUrl);
        if (!response.ok || disposed) {
          return;
        }
        const svgText = await response.text();
        if (disposed) {
          return;
        }
        cubes = parseGraphSvg(svgText);
        if (pointer.mode !== "idle") {
          wake();
        }
      } catch {
        // Static SVG stays visible if reading the cached SVG fails.
      } finally {
        loadingCubes = false;
      }
    };
    run();
  };

  const syncCanvasSize = (rect: DOMRect): boolean => {
    if (!(canvas && ctx && rect.width > 0 && rect.height > 0)) {
      return false;
    }
    const dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
    const targetW = Math.max(
      1,
      Math.round((totalWidth * rect.width * dpr) / graphWidth)
    );
    const targetH = Math.max(
      1,
      Math.round((totalHeight * rect.height * dpr) / graphHeight)
    );
    scaleX = targetW / totalWidth;
    scaleY = targetH / totalHeight;
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    return true;
  };

  const ensureReady = (rect: DOMRect): boolean => {
    forcedColorsQuery ??= window.matchMedia("(forced-colors: active)");
    if (forcedColorsQuery.matches || !finePointerQuery.matches) {
      return false;
    }

    if (canvas === null) {
      canvas = createOverlayCanvas(graphWidth, graphHeight);
      container.append(canvas);
      ctx = canvas.getContext("2d");
      if (!ctx) {
        canvas.remove();
        canvas = null;
        return false;
      }
      palette = readOpaquePalette(canvas);
      motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

      const schemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
      schemeQuery.addEventListener(
        "change",
        () => {
          if (!canvas) {
            return;
          }
          palette = readOpaquePalette(canvas);
          if (canvasVisible) {
            renderFrame();
          }
        },
        { signal }
      );

      motionQuery.addEventListener(
        "change",
        () => {
          if (motionQuery?.matches && cubes) {
            stopLoop();
            for (const cube of cubes) {
              cube.dx = 0;
              cube.dy = 0;
              cube.vx = 0;
              cube.vy = 0;
            }
            syncReducedFrame();
          }
        },
        { signal }
      );

      loadCubesOnce();
    }

    return palette !== null && syncCanvasSize(rect);
  };

  const activateAt = (
    client: Point,
    rect: DOMRect,
    mode: "attract" | "repel"
  ) => {
    if (!ensureReady(rect)) {
      return;
    }
    const point = toGraphPoint(client, rect, graphWidth, graphHeight);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.mode = mode;
    wake();
  };

  const handleMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") {
      return;
    }
    const rect = container.getBoundingClientRect();
    const client = { x: event.clientX, y: event.clientY };
    const radius = pointer.mode === "attract" ? ATTRACT_RADIUS : REPULSE_RADIUS;
    const padPx = (radius / graphWidth) * rect.width;
    const near = isWithinPad(client, rect, padPx);

    if (!(near || pointer.mode === "attract")) {
      if (pointer.mode !== "idle") {
        setIdle(false);
      }
      return;
    }
    activateAt(client, rect, pointer.mode === "attract" ? "attract" : "repel");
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
    const client = { x: event.clientX, y: event.clientY };
    if (!isWithinPad(client, rect, PRESS_MARGIN_PX)) {
      return;
    }
    activateAt(client, rect, "attract");
  };

  const handleUp = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || pointer.mode !== "attract") {
      return;
    }
    const rect = container.getBoundingClientRect();
    const client = { x: event.clientX, y: event.clientY };
    const padPx = (REPULSE_RADIUS / graphWidth) * rect.width;
    if (cubes && !motionQuery?.matches) {
      applyReleasePulse(cubes, { x: pointer.x, y: pointer.y });
    }
    pointer.mode = isWithinPad(client, rect, padPx) ? "repel" : "idle";
    wake();
  };

  const handleLeaveOrCancel = () => {
    if (pointer.mode !== "idle") {
      setIdle(true);
    }
  };

  window.addEventListener("pointermove", handleMove, { passive: true, signal });
  window.addEventListener("pointerdown", handleDown, { passive: true, signal });
  window.addEventListener("pointerup", handleUp, { passive: true, signal });
  window.addEventListener("pointercancel", handleLeaveOrCancel, { signal });
  window.addEventListener("blur", handleLeaveOrCancel, { signal });
  document.documentElement.addEventListener(
    "pointerleave",
    handleLeaveOrCancel,
    { signal }
  );
  finePointerQuery.addEventListener(
    "change",
    () => {
      if (!finePointerQuery.matches) {
        handleLeaveOrCancel();
      }
    },
    { signal }
  );

  return () => {
    disposed = true;
    stopLoop();
    abort.abort();
    setCanvasVisible(false);
    clearCanvas();
    canvas?.remove();
    canvas = null;
    ctx = null;
    cubes = null;
    palette = null;
  };
};
