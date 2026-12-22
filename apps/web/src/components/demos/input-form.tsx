import { Button } from "@portfolio/ui/components/button";
import {
  Input,
  InputClear,
  InputGroup,
  InputStage,
} from "@registry/input/input";
import { InputAudio } from "@registry/input/input-sound";
import { useState } from "react";

export const InputForm = () => {
  const [guests, setGuests] = useState<string[]>([]);

  return (
    <form
      className="flex w-full flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        const guest = new FormData(event.currentTarget).get("guest");
        if (typeof guest === "string") {
          setGuests([...guests, guest]);
        }
        event.currentTarget.reset();
      }}
    >
      <InputGroup>
        <InputStage>
          <Input
            aria-label="Guest name"
            name="guest"
            placeholder="Sign the guest book"
            required
          />
          <InputClear />
        </InputStage>
        <InputAudio />
      </InputGroup>
      <div className="flex items-center gap-3">
        <Button type="submit">Sign</Button>
        <output className="text-muted-foreground min-w-0 truncate text-sm">
          {guests.length > 0
            ? `Signed by ${guests.join(", ")}`
            : "No signatures yet"}
        </output>
      </div>
    </form>
  );
};
