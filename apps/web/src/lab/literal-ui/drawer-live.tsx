import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerStage,
  DrawerTitle,
} from "@registry/drawer/drawer";
import { FRAME } from "@registry/drawer/drawer-frame";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";

import { DRAWER_FOLLOW, DRAWER_WINDOW } from "./drawer-window";
import type { LiveProps } from "./pieces";

const WINDOW_STYLE = {
  "--stage-follow": `${(-DRAWER_FOLLOW / FRAME.height) * 100}%`,
  "--stage-w": `${(FRAME.width / DRAWER_WINDOW.w) * 100}%`,
  "--stage-x": `${(-DRAWER_WINDOW.x / DRAWER_WINDOW.w) * 100}%`,
  "--stage-y": `${(-DRAWER_WINDOW.y / DRAWER_WINDOW.h) * 100}%`,
  "--window-ratio": `${DRAWER_WINDOW.w} / ${DRAWER_WINDOW.h}`,
} as CSSProperties;

const READY_EVERY_MS = 60;

/**
 * The register in its slot: hovering opens the drawer through `open`, the
 * window following it down, and leaving shuts it.
 */
const DrawerLive = ({ active }: LiveProps) => {
  const frame = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!active) {
      return;
    }
    // The slot mounts the piece on its first hover: the drawer waits for the scene.
    const timer = setInterval(() => {
      const stage = frame.current?.querySelector<HTMLElement>(
        '[data-slot="literal-drawer-stage"]'
      );
      if (stage && stage.dataset.view !== "loading") {
        clearInterval(timer);
        setOpen(true);
      }
    }, READY_EVERY_MS);
    return () => {
      clearInterval(timer);
      setOpen(false);
    };
  }, [active]);

  return (
    <div
      className="relative aspect-(--window-ratio) h-full overflow-clip"
      ref={frame}
      style={WINDOW_STYLE}
    >
      <div
        className="ease-settle absolute top-(--stage-y) left-(--stage-x) w-(--stage-w) data-open:translate-y-(--stage-follow) motion-safe:transition-transform motion-safe:duration-300"
        data-open={open ? "" : undefined}
      >
        <Drawer open={open}>
          <DrawerStage crop={false}>
            <DrawerContent>
              <DrawerHeader>
                <DrawerTitle className="text-xs">No sale</DrawerTitle>
                <DrawerDescription className="sr-only">
                  The drawer is open
                </DrawerDescription>
              </DrawerHeader>
            </DrawerContent>
          </DrawerStage>
        </Drawer>
      </div>
    </div>
  );
};

export default DrawerLive;
