"use client";

import { createElement, useEffect, useRef, useState } from "react";
import type { ComponentProps } from "react";

import { useCarouselFocus } from "./carousel";

const FOCUS_SHARP = 50;
const SETTLE_MS = 1000;

type CarouselImageProps = Omit<ComponentProps<"img">, "ref"> & {
  srcDepth?: string;
};

function CarouselImage({ srcDepth, ...props }: CarouselImageProps) {
  const focus = useCarouselFocus();
  const [defined, setDefined] = useState(false);
  const image = useRef<HTMLElement>(null);
  const turn = (focus - FOCUS_SHARP) / FOCUS_SHARP;
  const defocus = Math.abs(turn);
  const focusDepth = turn > 0 ? 0 : 1;

  useEffect(() => {
    let current = true;
    const define = async () => {
      try {
        await import("img-auto-parallax/define");
      } catch {
        return;
      }
      if (current) {
        setDefined(true);
      }
    };
    void define();
    return () => {
      current = false;
    };
  }, []);

  useEffect(() => {
    const element = image.current;
    if (!element) {
      return;
    }
    const until = performance.now() + SETTLE_MS;
    const redraw = (now: number) => {
      element.setAttribute("defocus", String(defocus));
      element.setAttribute("focus-depth", String(focusDepth));
      frame = now < until ? requestAnimationFrame(redraw) : 0;
    };
    let frame = requestAnimationFrame(redraw);
    return () => cancelAnimationFrame(frame);
  }, [defined, defocus, focusDepth]);

  if (!defined) {
    return <img data-literal-carousel="image" {...props} />;
  }
  return createElement("img-auto-parallax", {
    "data-literal-carousel": "image",
    defocus,
    "focus-depth": focusDepth,
    ref: image,
    "src-depth": srcDepth,
    trigger: "manual",
    ...props,
  });
}

export { CarouselImage };
export type { CarouselImageProps };
