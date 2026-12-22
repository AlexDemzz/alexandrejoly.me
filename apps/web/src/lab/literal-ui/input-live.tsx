import { Input, InputGroup, InputStage } from "@registry/input/input";
import { FRAME } from "@registry/input/input-frame";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";

import { INPUT_WINDOW } from "./input-window";
import type { LiveProps } from "./pieces";

const WINDOW_STYLE = {
  "--stage-w": `${(FRAME.width / INPUT_WINDOW.w) * 100}%`,
  "--stage-x": `${(-INPUT_WINDOW.x / INPUT_WINDOW.w) * 100}%`,
  "--stage-y": `${(-INPUT_WINDOW.y / INPUT_WINDOW.h) * 100}%`,
  "--window-ratio": `${INPUT_WINDOW.w} / ${INPUT_WINDOW.h}`,
} as CSSProperties;

const WORD = "Hello";
const KEY_EVERY_MS = 130;

/**
 * The typewriter in its slot: hovering types a word, a letter at a time
 * through `value`, and leaving clears it, so the carriage goes back.
 */
const InputLive = ({ active }: LiveProps) => {
  const frame = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState(0);

  useEffect(() => {
    if (!active) {
      return;
    }
    // The slot mounts the piece on its first hover: the keys wait for the scene.
    const timer = setInterval(() => {
      const stage = frame.current?.querySelector<HTMLElement>(
        '[data-slot="literal-input-stage"]'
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
      <InputGroup className="absolute top-(--stage-y) left-(--stage-x) w-(--stage-w)">
        <InputStage crop={false}>
          <Input aria-label="Line" readOnly value={WORD.slice(0, typed)} />
        </InputStage>
      </InputGroup>
    </div>
  );
};

export default InputLive;
