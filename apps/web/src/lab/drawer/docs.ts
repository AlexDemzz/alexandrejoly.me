import { DrawerControlled } from "@/components/demos/drawer-controlled";
import { DrawerDemo } from "@/components/demos/drawer-demo";
import { DrawerOneKey } from "@/components/demos/drawer-one-key";
import type { ApiPart, Demo, Example } from "@/components/docs/registry-docs";
import { DrawerSoundChrome } from "@/lab/drawer/sound-chrome";

const UI_SDK = "https://ui-sdk.dev/docs/react/components";

/** The main demo, under the title: the register at full size, with its sound on. */
export const DRAWER_DEMO: Demo = {
  Chrome: DrawerSoundChrome,
  Component: DrawerDemo,
  file: "drawer-demo",
};

/** The examples past the main demo, each behind Preview and Code tabs. */
export const DRAWER_EXAMPLES: Example[] = [
  {
    Chrome: DrawerSoundChrome,
    Component: DrawerOneKey,
    description:
      "One `DrawerTrigger` is enough. It takes the middle of its row, and the places left over keep a blank key.",
    file: "drawer-one-key",
    title: "One key",
  },
  {
    Chrome: DrawerSoundChrome,
    Component: DrawerControlled,
    description:
      "Set `open` to work the drawer from your own code, with or without a key. Opened that way, the flag shows the `DrawerTitle`. `onOpenChange` reports a drawer pushed home by hand, with `swipe` as its reason.",
    file: "drawer-controlled",
    title: "Controlled",
  },
];

/** The parts' API on `/lab/literal-ui/drawer`: only the props each part adds. */
export const DRAWER_API: ApiPart[] = [
  {
    description:
      "Holds the drawer's state. Every other part goes inside it. The drawer closes when it is pushed home, through `open`, or on Escape while focus is in the register or nowhere on the page. Let go halfway, it springs back out. It always slides out of the same cabinet and rests at one place, so `side`, `driver`, `physics`, `container` and the snap point props are not taken.",
    extends: { href: `${UI_SDK}/drawer`, name: "UI SDK Drawer" },
    name: "Drawer",
    props: [
      {
        default: "false",
        description:
          "The page stays usable while the drawer is out. Set it to `true` to block the page and keep focus in the drawer, as a dialog does.",
        name: "modal",
        type: 'boolean | "trap-focus"',
      },
      {
        default: "false",
        description: "Closes the drawer on a press beside it.",
        name: "closeOnOutsidePress",
        type: "boolean",
      },
    ],
  },
  {
    description:
      "The register in 3D, with the controls laid over its parts. The triggers and the content go inside it. A still picture stands in until the scene loads. Without WebGL 2 the picture stays, and the sheet slides out over it. The drawer shows in the stage, not above the page, so it scrolls with it.",
    extends: { name: "div" },
    name: "DrawerStage",
    props: [
      {
        default: "true",
        description:
          "Closes in on the register while the stage is narrower than 480px, so its keys stay large enough to tap. Set it to `false` to show the whole machine at every width.",
        name: "crop",
        type: "boolean",
      },
    ],
  },
  {
    description:
      "A key. Its children are printed on it, and on the flag once it is pressed. The keys stand in their row in the order you write them. The register has five round places and three wide ones, and a trigger past them is not shown. While the drawer is out the other keys are locked, as on the real machine.",
    extends: { href: `${UI_SDK}/drawer`, name: "UI SDK DrawerTrigger" },
    name: "DrawerTrigger",
    props: [
      {
        default: '"wide"',
        description:
          "The key it takes: a round one holds a figure or two, a wide one holds a short word.",
        name: "shape",
        type: '"round" | "wide"',
      },
      {
        description:
          "What this key opens the drawer on, such as the order it belongs to. `DrawerContent` receives it.",
        name: "payload",
        type: "unknown",
      },
    ],
  },
  {
    description:
      "The sheet of paper in the drawer. Its text lies in the drawer's perspective and stays real text, and `className` and `style` go to the sheet. Content taller than the paper scrolls, and the keyboard reaches it. `container`, `keepMounted` and `render` are not taken.",
    extends: { href: `${UI_SDK}/drawer`, name: "UI SDK DrawerContent" },
    name: "DrawerContent",
    props: [
      {
        description:
          "What is on the sheet, or a function that receives the `payload` of the last key pressed.",
        name: "children",
        type: "ReactNode | ((payload: Payload | undefined) => ReactNode)",
      },
      {
        default: '"content"',
        description:
          "Where focus goes when the drawer opens. It starts on the drawer itself, so the arrow keys scroll a long sheet. Set it to `auto` to start on the first field or link.",
        name: "initialFocus",
        type: "string | HTMLElement | (() => HTMLElement | null | undefined)",
      },
    ],
  },
  {
    description: "Groups the title and the description.",
    extends: { name: "div" },
    name: "DrawerHeader",
    props: [],
  },
  {
    description:
      "Names the drawer for screen readers. The flag shows it when no key opened the drawer.",
    extends: { href: `${UI_SDK}/drawer`, name: "UI SDK DrawerTitle" },
    name: "DrawerTitle",
    props: [],
  },
  {
    description: "Describes the drawer, under its title.",
    extends: { href: `${UI_SDK}/drawer`, name: "UI SDK DrawerDescription" },
    name: "DrawerDescription",
    props: [],
  },
  {
    description:
      "Plays the register's recorded sounds. It renders nothing, and loads nothing until the first press on the page. Import it from `drawer-sound`.",
    name: "DrawerAudio",
    props: [
      {
        default: "false",
        description: "Silences this register alone.",
        name: "muted",
        type: "boolean",
      },
    ],
  },
  {
    description:
      "Mutes every `DrawerAudio` inside it, for a sound preference that covers the whole app or one part of it. It renders nothing of its own.",
    name: "DrawerAudioProvider",
    props: [
      {
        description:
          "Silences the registers below. Turned off during a press, their sounds unlock at once.",
        name: "muted",
        type: "boolean",
      },
    ],
  },
  {
    description:
      "Follows what the register does as it happens, as `DrawerAudio` does: each key, the bell, the flag, and the drawer as it rolls, stops and shuts.",
    name: "useDrawerEvents",
    nameLabel: "Returns",
    props: [
      {
        description:
          "Calls `listener` with each event. Returns the unsubscribe.",
        name: "subscribe",
        type: "(listener: (event: DrawerEvent) => void) => () => void",
      },
    ],
  },
];
