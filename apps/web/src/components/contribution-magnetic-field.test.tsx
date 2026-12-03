// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { graphSvg } from "@/contribution-paths";

import { ContributionGraph } from "./contribution-graph";
import { mountMagneticField } from "./contribution-magnetic-field";
import {
  REDUCED_MOTION_SCALE,
  applyReleasePulse,
  buildOpaqueLevelPalette,
  isFieldAtRest,
  magneticTarget,
  parseGraphSvg,
  parseOklch,
  stepMagneticField,
} from "./contribution-magnetic-math";

describe("parseGraphSvg", () => {
  it("extracts every cube with exact home coordinates and level from graphSvg", () => {
    const svg = graphSvg([
      // Short first week: aligns to Saturday (row 6 → y = 78).
      [1],
      [0, 2, 0, 4, 0, 1, 3],
    ]);

    const cubes = parseGraphSvg(svg);
    expect(cubes).toHaveLength(8);

    const saturdayWeek0 = cubes.find(
      (cube) => cube.homeX === 0 && cube.homeY === 78
    );
    expect(saturdayWeek0?.level).toBe(1);

    const level4 = cubes.find((cube) => cube.homeX === 13 && cube.homeY === 39);
    expect(level4?.level).toBe(4);

    const level0 = cubes.find((cube) => cube.homeX === 13 && cube.homeY === 0);
    expect(level0?.level).toBe(0);
  });
});

describe("opaque OKLCH palette generation", () => {
  it("generates monotonic opaque oklch() ramps with zero alpha in light and dark modes", () => {
    const light = buildOpaqueLevelPalette(
      { c: 0.004, h: 70, l: 0.946 },
      { c: 0.008, h: 70, l: 0.505 },
      { c: 0.005, h: 70, l: 0.238 }
    );
    const dark = buildOpaqueLevelPalette(
      { c: 0.0027, h: 255, l: 0.166 },
      { c: 0.0063, h: 255, l: 0.785 },
      { c: 0.0036, h: 255, l: 0.955 }
    );

    expect(light).toHaveLength(5);
    expect(dark).toHaveLength(5);

    for (const ramp of [...light, ...dark]) {
      for (const swatch of ramp) {
        expect(swatch).toMatch(/^oklch\([\d.]+ [\d.]+ [\d.]+\)$/u);
        expect(swatch).not.toContain("/");
      }
    }

    const lightRestL = light.map((ramp) => parseOklch(ramp[0])?.l ?? 0);
    const darkRestL = dark.map((ramp) => parseOklch(ramp[0])?.l ?? 0);
    for (let index = 1; index < 5; index += 1) {
      expect(lightRestL[index]).toBeLessThan(lightRestL[index - 1]);
      expect(darkRestL[index]).toBeGreaterThan(darkRestL[index - 1]);
    }
  });
});

describe("magnetic field polarity and springs", () => {
  // Center sits at (135, 44).
  const cube = { homeX: 130, homeY: 39 };

  it("repels nearby cubes radially away from the cursor by default", () => {
    const offset = magneticTarget(cube, { mode: "repel", x: 110, y: 44 });

    expect(offset.x).toBeGreaterThan(8);
    expect(Math.abs(offset.y)).toBeLessThan(0.01);
  });

  it("inverts polarity on press to attract cubes inward toward the cursor", () => {
    const offset = magneticTarget(cube, { mode: "attract", x: 100, y: 44 });

    expect(offset.x).toBeLessThan(-10);
    expect(Math.abs(offset.y)).toBeLessThan(0.01);
  });

  it("reduces motion gently rather than zeroing it under prefers-reduced-motion", () => {
    const full = magneticTarget(cube, { mode: "attract", x: 100, y: 44 });
    const reduced = magneticTarget(
      cube,
      { mode: "attract", x: 100, y: 44 },
      true
    );

    expect(reduced.x).toBeCloseTo(full.x * REDUCED_MOTION_SCALE, 5);
    expect(reduced.x).toBeLessThan(0);
  });

  it("starts nudging edge cubes progressively as the cursor approaches outside the graph", () => {
    const topCube = { homeX: 130, homeY: 0 };
    const farAbove = magneticTarget(topCube, { mode: "repel", x: 135, y: -90 });
    const closerAbove = magneticTarget(topCube, {
      mode: "repel",
      x: 135,
      y: -30,
    });

    expect(farAbove.y).toBeGreaterThan(0);
    expect(closerAbove.y).toBeGreaterThan(farAbove.y);
  });

  it("leaves cubes outside the magnetic field radius untouched", () => {
    expect(magneticTarget(cube, { mode: "repel", x: 400, y: 44 })).toEqual({
      x: 0,
      y: 0,
    });
    expect(magneticTarget(cube, { mode: "attract", x: 400, y: 44 })).toEqual({
      x: 0,
      y: 0,
    });
  });

  it("applies an outward pulse on release and springs every cube back to rest", () => {
    const cubes = parseGraphSvg(graphSvg([[0, 1, 2, 3, 4, 2, 1]]));
    const origin = { x: 5, y: 44 };

    for (let frame = 0; frame < 20; frame += 1) {
      stepMagneticField(cubes, 1 / 60, {
        mode: "attract",
        x: origin.x,
        y: origin.y,
      });
    }
    expect(isFieldAtRest(cubes)).toBe(false);

    applyReleasePulse(cubes, origin);
    let moving = true;
    let steps = 0;
    while (moving && steps < 240) {
      moving = stepMagneticField(cubes, 1 / 60, {
        mode: "idle",
        x: origin.x,
        y: origin.y,
      });
      steps += 1;
    }

    expect(moving).toBe(false);
    expect(isFieldAtRest(cubes)).toBe(true);
  });
});

describe("ContributionGraph Lighthouse and touchscreen guards", () => {
  it("renders no canvas and does not fetch or schedule rAF on mount", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const rafSpy = vi.spyOn(window, "requestAnimationFrame");

    const { container, unmount } = render(
      <ContributionGraph contributions={{ total: 1234, weekCount: 53 }} />
    );

    expect(container.querySelector("canvas")).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(rafSpy).not.toHaveBeenCalled();

    unmount();
    fetchSpy.mockRestore();
    rafSpy.mockRestore();
  });

  it("ignores touch and pen pointer events even on fine-pointer devices", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const matchMediaMock = vi.fn().mockImplementation((query: string) => ({
      addEventListener: vi.fn(),
      matches: query === "(hover: hover) and (pointer: fine)",
      media: query,
      removeEventListener: vi.fn(),
    }));
    vi.stubGlobal("matchMedia", matchMediaMock);

    const container = document.createElement("div");
    const maskLayer = document.createElement("div");
    container.append(maskLayer);
    document.body.append(container);
    vi.spyOn(container, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 576, 74)
    );

    const unmount = mountMagneticField({
      container,
      maskLayer,
      maskUrl: "/contributions.svg?total=1234",
      weekCount: 53,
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
