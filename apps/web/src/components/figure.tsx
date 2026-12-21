import { PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { buttonVariants } from "@portfolio/ui/components/button";
import { cn } from "@portfolio/ui/lib/utils";
import { createContext, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { useReducedMotion } from "@/stageshow/kit/reduced-motion";

import "./figure.css";

type Playback = "playing" | "paused";

const CONTROL = {
  paused: { icon: PlayIcon, label: "Play" },
  playing: { icon: PauseIcon, label: "Pause" },
} as const;

interface FigurePlayback {
  paused: boolean;
}

const PlaybackContext = createContext<FigurePlayback>({ paused: false });

/** What a figure's stage plays by: spread it on the `Stage`. */
export const useFigurePlayback = () => useContext(PlaybackContext);

// DESIGN.md › Writing › Figures: the animation in a hairline card on the
// page's ground, its caption centred below it. The card is the
// animation's play/pause button, as on the Carbon landing's film.
export const Figure = ({
  caption,
  children,
}: {
  caption: string;
  children: ReactNode;
}) => {
  const reduced = useReducedMotion();
  const [playback, setPlayback] = useState<Playback>("playing");
  const control = CONTROL[playback];
  const Icon = control.icon;
  const paused = playback === "paused";
  const value = useMemo(() => ({ paused }), [paused]);

  const toggle = () => setPlayback(paused ? "playing" : "paused");

  return (
    <figure className="flex flex-col gap-3 py-3">
      <div
        className="group/figure ring-border relative overflow-clip rounded-xl ring-1"
        data-slot="figure-media"
      >
        {/* The caption tells the story; the scene's mock text stays out of the accessibility tree. */}
        <div aria-hidden>
          <PlaybackContext value={value}>{children}</PlaybackContext>
        </div>
        {reduced ? null : (
          <button
            aria-label={`${control.label} animation`}
            // The card clips its corners, so the focus ring sits inside them.
            className="absolute inset-0 flex items-end rounded-xl p-3 focus-visible:-outline-offset-2"
            onClick={toggle}
            type="button"
          >
            {/* While it plays, the pill hides until the card is hovered or focused. */}
            <span
              className={cn(
                "transition-opacity duration-200 ease-out",
                playback === "playing" &&
                  "can-hover:group-hover/figure:opacity-100 opacity-0 group-has-focus-visible/figure:opacity-100"
              )}
            >
              <span
                className={buttonVariants({ size: "sm", variant: "secondary" })}
              >
                <Icon data-icon="inline-start" weight="fill" />
                {control.label}
              </span>
            </span>
          </button>
        )}
      </div>
      <figcaption className="text-muted-foreground px-6 text-center text-sm text-balance">
        {caption}
      </figcaption>
    </figure>
  );
};
