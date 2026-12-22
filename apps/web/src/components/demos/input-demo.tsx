import {
  Input,
  InputClear,
  InputGroup,
  InputStage,
} from "@registry/input/input";
import { InputAudio } from "@registry/input/input-sound";

export const InputDemo = () => (
  <InputGroup className="w-full max-w-3xl">
    <InputStage>
      <Input aria-label="Line" placeholder="Type. Pull the lever." />
      <InputClear />
    </InputStage>
    <InputAudio />
  </InputGroup>
);
