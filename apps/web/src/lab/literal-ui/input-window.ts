import { FRAME } from "@registry/input/input-frame";
import { FRAME as SLOT_FRAME } from "@registry/toast/toast-frame";

import { cutToWindow } from "./carousel-window";
import type { SlotWindow } from "./carousel-window";

// Where the item's camera sees the middle of the typewriter's body, in the
// frame's own pixels (`scene.json`'s camera, the origin projected).
const BODY_CENTRE = 1068.6;

/**
 * What the slot shows of the typewriter's frame, in that frame's pixels. The
 * pieces share one scale, so the slot shows it through the toaster's own
 * frame, standing on the foot of the typewriter's and centred on its body.
 */
export const INPUT_WINDOW: SlotWindow = {
  h: SLOT_FRAME.height,
  w: SLOT_FRAME.width,
  x: BODY_CENTRE - SLOT_FRAME.width / 2,
  y: FRAME.height - SLOT_FRAME.height,
};

/** The item's poster in the slot's window, so it stands where the live piece will. */
export const windowedInputPoster = (poster: string) =>
  cutToWindow(poster, FRAME.width, INPUT_WINDOW);
