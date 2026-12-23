import { FRAME } from "@registry/drawer/drawer-frame";
import { FRAME as SLOT_FRAME } from "@registry/toast/toast-frame";

import { cutToWindow } from "./carousel-window";
import type { SlotWindow } from "./carousel-window";

// How far down each frame the front of its machine meets the counter.
const TOASTER_FRONT = 1550;
const REGISTER_FRONT = 1310;
/** Where the window stands to hold the whole drawer once it is out. */
const WINDOW_OPEN_Y = 105;

/**
 * What the slot shows of the register's frame, in that frame's pixels. The
 * pieces share one scale, so the slot shows it through the toaster's own
 * frame, standing on the toaster's own line.
 */
export const DRAWER_WINDOW: SlotWindow = {
  h: SLOT_FRAME.height,
  w: SLOT_FRAME.width,
  x: (FRAME.width - SLOT_FRAME.width) / 2,
  y: REGISTER_FRONT - TOASTER_FRONT,
};

/** How far the window follows the drawer down as it opens. */
export const DRAWER_FOLLOW = WINDOW_OPEN_Y - DRAWER_WINDOW.y;

/** The item's poster in the slot's window, so it stands where the live piece will. */
export const windowedDrawerPoster = (poster: string) =>
  cutToWindow(poster, FRAME.width, DRAWER_WINDOW);
