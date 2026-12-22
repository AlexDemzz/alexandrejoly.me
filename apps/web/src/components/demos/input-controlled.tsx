import { Button } from "@portfolio/ui/components/button";
import {
  Input,
  InputClear,
  InputGroup,
  InputStage,
} from "@registry/input/input";
import { InputAudio } from "@registry/input/input-sound";
import { useState } from "react";

const openings = ["Dear reader,", "Once upon a time", "To be continued"];

export const InputControlled = () => {
  const [line, setLine] = useState("Dear reader,");

  return (
    <div className="flex w-full flex-col gap-6">
      <InputGroup>
        <InputStage>
          <Input
            aria-label="Opening line"
            onValueChange={setLine}
            value={line}
          />
          <InputClear />
        </InputStage>
        <InputAudio />
      </InputGroup>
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
