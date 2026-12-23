import {
  Typewriter,
  TypewriterInput,
  TypewriterStage,
} from "@registry/typewriter/typewriter";
import { FRAME } from "@registry/typewriter/typewriter-frame";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";

import type { LiveProps } from "./pieces";
import { TYPEWRITER_WINDOW } from "./typewriter-window";

const WINDOW_STYLE = {
  "--stage-w": `${(FRAME.width / TYPEWRITER_WINDOW.w) * 100}%`,
  "--stage-x": `${(-TYPEWRITER_WINDOW.x / TYPEWRITER_WINDOW.w) * 100}%`,
  "--stage-y": `${(-TYPEWRITER_WINDOW.y / TYPEWRITER_WINDOW.h) * 100}%`,
  "--window-ratio": `${TYPEWRITER_WINDOW.w} / ${TYPEWRITER_WINDOW.h}`,
} as CSSProperties;

const WORD = "Hello";
const KEY_EVERY_MS = 130;

/**
 * The typewriter in its slot: hovering types a word, a letter at a time
 * through `value`, and leaving clears it, so the carriage goes back.
 */
const TypewriterLive = ({ active }: LiveProps) => {
  const frame = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState(0);

  useEffect(() => {
    if (!active) {
      return;
    }
    // The slot mounts the piece on its first hover: the keys wait for the scene.
    const timer = setInterval(() => {
      const stage = frame.current?.querySelector<HTMLElement>(
        '[data-slot="literal-typewriter-stage"]'
      );
      if (stage && stage.dataset.view !== "loading") {
        setTyped((count) => Math.min(count + 1, WORD.length));
      }
    }, KEY_EVERY_MS);
    return () => {
      clearInterval(timer);
      setTyped(0);
    };
  }, [active]);

  return (
    <div
      className="relative aspect-(--window-ratio) h-full overflow-clip"
      ref={frame}
      style={WINDOW_STYLE}
    >
      <Typewriter className="absolute top-(--stage-y) left-(--stage-x) w-(--stage-w)">
        <TypewriterStage crop={false}>
          <TypewriterInput
            aria-label="Line"
            readOnly
            value={WORD.slice(0, typed)}
          />
        </TypewriterStage>
      </Typewriter>
    </div>
  );
};

export default TypewriterLive;
