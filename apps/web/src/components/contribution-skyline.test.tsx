// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { graphSize, graphSvg } from "@/contribution-paths";

import { ContributionGraph } from "./contribution-graph";
import { mountSkyline } from "./contribution-skyline";
import {
  buildTones,
  createSkyline,
  parseGraphSvg,
} from "./contribution-skyline-scene";
import type {
  Rgb,
  SkylinePointer,
  SkylineScene,
  ThemeTokens,
} from "./contribution-skyline-scene";

const FRAME_S = 1 / 60;
const WEEKS = 53;

const LIGHT: ThemeTokens = {
  background: [239, 237, 234],
  foreground: [32, 30, 28],
  muted: [104, 100, 96],
};
const DARK: ThemeTokens = {
  background: [13, 14, 16],
  foreground: [238, 239, 241],
  muted: [184, 186, 190],
};

const yearOfLevels = () =>
  Array.from({ length: WEEKS }, (_week, week) =>
    Array.from({ length: 7 }, (_day, day) => (week * 7 + day) % 5)
  );

const makeScene = () => {
  const scene = createSkyline(
    parseGraphSvg(graphSvg(yearOfLevels())),
    graphSize(WEEKS)
  );
  scene.recolor(LIGHT);
  return scene;
};

/** Steps until the scene stops moving, so each assertion reads a settled frame. */
const settle = (scene: SkylineScene, pointer: SkylinePointer) => {
  for (let frame = 0; frame < 600; frame += 1) {
    if (!scene.step(FRAME_S, pointer)) {
      return;
    }
  }
  throw new Error("The scene never came to rest");
};

/* Draws into a recorder that reads each tower's height off its body's outline. */
const towerHeights = (scene: SkylineScene): number[] => {
  const heights: number[] = [];
  let groundY = 0;
  let edges = 0;
  const ctx = {
    beginPath: () => null,
    closePath: () => null,
    fill: () => null,
    lineTo: (_x: number, y: number) => {
      edges += 1;
      if (edges === 2) {
        heights.push(groundY - y);
      }
    },
    moveTo: (_x: number, y: number) => {
      groundY = y;
      edges = 0;
    },
    roundRect: () => null,
    stroke: () => null,
  };
  scene.draw(ctx as unknown as CanvasRenderingContext2D);
  return heights;
};

const total = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0);

const channels = (css: string): Rgb => {
  const [red, green, blue] = css.match(/\d+/gu)?.map(Number) ?? [];
  return [red, green, blue];
};

const brightness = (css: string) => total([...channels(css)]);

describe("parseGraphSvg", () => {
  it("reads every cell back with its exact position and level", () => {
    const cells = parseGraphSvg(
      graphSvg([
        // A short first week starts late: its one day is a Saturday (row 6, y 78).
        [1],
        [0, 2, 0, 4, 0, 1, 3],
      ])
    );

    expect(cells).toHaveLength(8);
    expect(cells.find((cell) => cell.x === 0 && cell.y === 78)?.level).toBe(1);
    expect(cells.find((cell) => cell.x === 13 && cell.y === 39)?.level).toBe(4);
    expect(cells.find((cell) => cell.x === 13 && cell.y === 0)?.level).toBe(0);
  });
});

describe("Skyline shading", () => {
  it.each([
    ["light", LIGHT],
    ["dark", DARK],
  ])("lights roofs from above on a %s page", (_scheme, tokens) => {
    const tones = buildTones(tokens);
    for (let level = 1; level < tones.roof.length; level += 1) {
      expect(brightness(tones.wall[level].at(-1) ?? "")).toBeLessThan(
        brightness(tones.roof[level].at(-1) ?? "")
      );
    }
  });
});

describe("Skyline motion", () => {
  const center = graphSize(WEEKS);
  const atCenter = (pressed: boolean): SkylinePointer => ({
    inside: true,
    pressed,
    x: center.width / 2,
    y: center.height / 2,
  });

  it("stands every active day up while the press is held", () => {
    const scene = makeScene();
    settle(scene, atCenter(true));

    const activeDays = parseGraphSvg(graphSvg(yearOfLevels())).filter(
      (cell) => cell.level > 0
    ).length;
    expect(towerHeights(scene).length / 2).toBe(activeDays);
  });

  it("starts sinking on the first frame after the press lets go", () => {
    const scene = makeScene();
    settle(scene, atCenter(true));
    const city = total(towerHeights(scene));

    scene.step(FRAME_S, atCenter(false));

    expect(total(towerHeights(scene))).toBeLessThan(city);
  });

  it("keeps the whole city up when the held pointer drags to an edge", () => {
    const scene = makeScene();
    settle(scene, atCenter(true));
    const city = total(towerHeights(scene));

    const edge: SkylinePointer = { inside: true, pressed: true, x: 0, y: 0 };
    let lowest = city;
    for (let frame = 0; frame < 30; frame += 1) {
      scene.step(FRAME_S, edge);
      lowest = Math.min(lowest, total(towerHeights(scene)));
    }

    expect(lowest).toBeGreaterThan(city * 0.98);
  });

  it("lies flat and stops asking for frames once the pointer leaves", () => {
    const scene = makeScene();
    settle(scene, atCenter(false));
    expect(towerHeights(scene).length).toBeGreaterThan(0);

    settle(scene, { ...atCenter(false), inside: false });

    expect(towerHeights(scene)).toHaveLength(0);
    expect(scene.step(FRAME_S, { ...atCenter(false), inside: false })).toBe(
      false
    );
  });
});

describe("ContributionGraph Lighthouse and touchscreen guards", () => {
  it("renders no canvas and does not fetch or schedule rAF on mount", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const rafSpy = vi.spyOn(window, "requestAnimationFrame");

    const { container, unmount } = render(
      <ContributionGraph contributions={{ total: 1234, weekCount: WEEKS }} />
    );

    expect(container.querySelector("canvas")).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(rafSpy).not.toHaveBeenCalled();

    unmount();
    fetchSpy.mockRestore();
    rafSpy.mockRestore();
  });

  it("ignores touch and pen pointers even on fine-pointer devices", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation((query: string) => ({
        addEventListener: vi.fn(),
        matches: query === "(hover: hover) and (pointer: fine)",
        media: query,
        removeEventListener: vi.fn(),
      }))
    );

    const container = document.createElement("div");
    const maskLayer = document.createElement("div");
    container.append(maskLayer);
    document.body.append(container);
    vi.spyOn(container, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 576, 74)
    );

    const unmount = mountSkyline({
      container,
      maskLayer,
      maskUrl: "/contributions.svg?total=1234",
      weekCount: WEEKS,
    });

    for (const pointerType of ["touch", "pen"]) {
      for (const type of ["pointerdown", "pointermove"]) {
        const event = new Event(type, { bubbles: true });
        Object.defineProperty(event, "pointerType", { value: pointerType });
        Object.defineProperty(event, "clientX", { value: 100 });
        Object.defineProperty(event, "clientY", { value: 30 });
        window.dispatchEvent(event);
      }
    }

    expect(container.querySelector("canvas")).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();

    unmount();
    container.remove();
    vi.unstubAllGlobals();
    fetchSpy.mockRestore();
  });
});
