import {
  Typewriter,
  TypewriterClear,
  TypewriterInput,
  TypewriterStage,
} from "@registry/typewriter/typewriter";
import { TypewriterAudio } from "@registry/typewriter/typewriter-sound";

export const TypewriterDemo = () => (
  <Typewriter className="w-full max-w-3xl">
    <TypewriterStage>
      <TypewriterInput aria-label="Line" placeholder="Type. Pull the lever." />
      <TypewriterClear />
    </TypewriterStage>
    <TypewriterAudio />
  </Typewriter>
);
