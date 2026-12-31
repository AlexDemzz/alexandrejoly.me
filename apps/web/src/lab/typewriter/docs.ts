import { TypewriterControlled } from "@/components/demos/typewriter-controlled";
import { TypewriterDemo } from "@/components/demos/typewriter-demo";
import { TypewriterForm } from "@/components/demos/typewriter-form";
import type { ApiPart, Demo, Example } from "@/components/docs/registry-docs";
import { TypewriterSoundChrome } from "@/lab/typewriter/sound-chrome";

const UI_SDK = "https://ui-sdk.dev/docs/react/components";

/** The main demo, under the title: the typewriter at full size, with its sound on. */
export const TYPEWRITER_DEMO: Demo = {
  Chrome: TypewriterSoundChrome,
  Component: TypewriterDemo,
  file: "typewriter-demo",
};

/** The examples past the main demo, each behind Preview and Code tabs. */
export const TYPEWRITER_EXAMPLES: Example[] = [
  {
    Chrome: TypewriterSoundChrome,
    Component: TypewriterForm,
    description:
      "The line is a real input. Give `TypewriterInput` a `name` and its value submits with the form, and `required` blocks an empty one. Enter submits, then the carriage returns to a new line. The signatures stay on the paper above it.",
    file: "typewriter-form",
    title: "Form",
  },
  {
    Chrome: TypewriterSoundChrome,
    Component: TypewriterControlled,
    description:
      "Set `value` to write a line from your own code. The machine keeps the letters the old and new lines share at the start, covers the rest and types the new ones. An empty string returns the carriage. The keyboard, the machine's keys and the lever still work by hand, and `onValueChange` reports each change with its reason.",
    file: "typewriter-controlled",
    title: "Controlled",
  },
];

/** The parts' API on `/lab/literal-ui/typewriter`: only the props each part adds. */
export const TYPEWRITER_API: ApiPart[] = [
  {
    description:
      "Holds the machine and its line. Every other part goes inside it.",
    extends: { href: `${UI_SDK}/input`, name: "UI SDK InputGroup" },
    name: "Typewriter",
    props: [],
  },
  {
    description:
      "The typewriter in 3D, with the controls laid over its parts. A still picture stands in until the scene loads. Without WebGL 2 the picture stays, and the line you type is drawn on its paper. The machine's own keys type too, by mouse or by touch, and a tap on the paper opens the device's keyboard. They are hidden from screen readers, since a keyboard types in the `TypewriterInput` directly. A line runs left to right in every writing direction, so the stage sets `dir` to `ltr`.",
    extends: { name: "div" },
    name: "TypewriterStage",
    props: [
      {
        default: "true",
        description:
          "Closes in on the keyboard and the line while the stage is narrower than 480px, so the keys are wide enough for a finger. Set it to `false` to show the whole machine at every width.",
        name: "crop",
        type: "boolean",
      },
    ],
  },
  {
    description:
      "The line on the paper. Name it with `aria-label`: the stage shows no label. A letter prints as it is typed, Backspace covers it with the correcting ribbon, and Enter returns the carriage, after submitting the form if there is one. A sheet holds 28 lines: the next return rolls it out and winds in a new one. `value`, `defaultValue`, `onValueChange`, `name`, `required`, `disabled` and `readOnly` work as on any input. Every character is printed as typed, so it does not suit a password.",
    extends: { href: `${UI_SDK}/input`, name: "UI SDK Input" },
    name: "TypewriterInput",
    props: [
      {
        default: "24",
        description:
          "The longest line, in characters. The carriage has room for 24, so a higher number counts as 24. A longer `value` set from your code is kept whole, and the paper shows its first 24.",
        name: "maxLength",
        type: "number",
      },
      {
        description:
          "Its first 24 characters are printed on the line above when the typewriter mounts, and stay on the paper while you type.",
        name: "placeholder",
        type: "string",
      },
    ],
  },
  {
    description:
      "The carriage return lever. Press it, or drag it to the right, to clear the line and start a new one. On a touch screen, swiping the paper to the right does the same. As with the UI SDK `InputClear` under it, the button is there only while the line has text.",
    extends: { href: `${UI_SDK}/input`, name: "UI SDK InputClear" },
    name: "TypewriterClear",
    props: [
      {
        default: '"Clear line"',
        description: "Names the lever.",
        name: "aria-label",
        type: "string",
      },
    ],
  },
  {
    description:
      "Plays the typewriter's recorded sounds. It renders nothing, and loads nothing until the first press on the page. Import it from `typewriter-sound`.",
    name: "TypewriterAudio",
    props: [
      {
        default: "false",
        description: "Silences this typewriter alone.",
        name: "muted",
        type: "boolean",
      },
    ],
  },
  {
    description:
      "Mutes every `TypewriterAudio` inside it, for a sound preference that covers the whole app or one part of it. It renders nothing of its own.",
    name: "TypewriterAudioProvider",
    props: [
      {
        description:
          "Silences the typewriters below. Turned off during a press, their sounds unlock at once.",
        name: "muted",
        type: "boolean",
      },
    ],
  },
  {
    description:
      "Follows what the typewriter does as it happens, as `TypewriterAudio` does: each blow, the bell near the end of the line, the carriage and the lever.",
    name: "useTypewriterEvents",
    nameLabel: "Returns",
    props: [
      {
        description:
          "Calls `listener` with each event. Returns the unsubscribe.",
        name: "subscribe",
        type: "(listener: (event: TypewriterEvent) => void) => () => void",
      },
    ],
  },
];
