import { Button } from "@portfolio/ui/components/button";
import {
  Typewriter,
  TypewriterClear,
  TypewriterInput,
  TypewriterStage,
} from "@registry/typewriter/typewriter";
import { TypewriterAudio } from "@registry/typewriter/typewriter-sound";
import { useState } from "react";

const openings = ["Dear reader,", "Once upon a time", "To be continued"];

export const TypewriterControlled = () => {
  const [line, setLine] = useState("Dear reader,");

  return (
    <div className="flex w-full flex-col gap-6">
      <Typewriter>
        <TypewriterStage>
          <TypewriterInput
            aria-label="Opening line"
            onValueChange={setLine}
            value={line}
          />
          <TypewriterClear />
        </TypewriterStage>
        <TypewriterAudio />
      </Typewriter>
      <div className="flex flex-wrap gap-2">
        {openings.map((opening) => (
          <Button
            key={opening}
            onClick={() => setLine(opening)}
            variant="outline"
          >
            {opening}
          </Button>
        ))}
        <Button onClick={() => setLine("")} variant="outline">
          New line
        </Button>
      </div>
    </div>
  );
};
