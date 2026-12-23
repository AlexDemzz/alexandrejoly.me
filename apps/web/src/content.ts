import type { ComponentType } from "react";

import { AwwwardsIcon } from "@/components/awwwards-icon";
import { CarbonIcon } from "@/components/carbon-icon";
import { CssDesignAwardsIcon } from "@/components/css-design-awards-icon";
import { EnvelopeIcon } from "@/components/envelope-icon";
import { GithubIcon } from "@/components/github-icon";
import { GymupIcon } from "@/components/gymup-icon";
import { HumantasteIcon } from "@/components/humantaste-icon";
import { KwernIcon } from "@/components/kwern-icon";
import { LinkedinIcon } from "@/components/linkedin-icon";
import { ReactEasyModalsIcon } from "@/components/react-easy-modals-icon";
import { RebotsIcon } from "@/components/rebots-icon";
import { ResponsivecnIcon } from "@/components/responsivecn-icon";
import { SkipprIcon } from "@/components/skippr-icon";
import { SundownTrafficIcon } from "@/components/sundown-traffic-icon";
import { XIcon } from "@/components/x-icon";
import archive2018 from "@/media/archive-2018.webm";
import archive2018Poster from "@/media/archive-2018.webp?no-inline";
import archive2025 from "@/media/archive-2025.webm";
import archive2025Poster from "@/media/archive-2025.webp?no-inline";
import kwernLandscapes from "@/media/kwern-landscapes.webm";

import skills from "../skills.json";

export const SITE = {
  description:
    "I’m a design engineer at Yoojo. I design and build interfaces end to end, care about the details that make them feel right, and share free shadcn/ui components.",
  name: "Alexandre Joly",
  title: "Alexandre Joly – Design engineer at Yoojo",
  url: "https://alexandrejoly.me/",
} as const;

export const X_HANDLE = "alexandrejoly";

export const EMAIL = "alexandre.joly36@gmail.com";

export const LINKS = {
  email: `mailto:${EMAIL}`,
  github: "https://github.com/AlexDemzz",
  linkedin: "https://www.linkedin.com/in/alexandre-joly-a23154107/",
  repo: "https://github.com/AlexDemzz/alexandrejoly.me",
  skills: "https://www.skills.sh/alexdemzz/skills",
  x: `https://x.com/${X_HANDLE}`,
} as const;

export interface Audit {
  href: string;
  name: string;
  note?: string;
  scores: { label: string; value: number }[];
}

// Measured on the live site; re-run each audit and update after notable changes.
export const AUDITS: Audit[] = [
  {
    href: "https://is-agentic.com/scan/alexandrejoly.me",
    name: "Is Agentic",
    scores: [{ label: "Agent readiness", value: 100 }],
  },
  {
    href: "https://pagespeed.web.dev/analysis?url=https%3A%2F%2Falexandrejoly.me%2F&form_factor=mobile",
    name: "Lighthouse",
    note: "may vary",
    scores: [
      { label: "Performance", value: 100 },
      { label: "Accessibility", value: 100 },
      { label: "Best practices", value: 100 },
      { label: "SEO", value: 100 },
    ],
  },
];

export interface Social {
  href: string;
  icon: ComponentType<{ className?: string }>;
  name: string;
}

export const SOCIALS: Social[] = [
  { href: LINKS.x, icon: XIcon, name: "X" },
  { href: LINKS.github, icon: GithubIcon, name: "GitHub" },
  { href: LINKS.linkedin, icon: LinkedinIcon, name: "LinkedIn" },
  { href: LINKS.email, icon: EnvelopeIcon, name: "Email" },
];

export const EMPLOYER = {
  href: "https://yoojo.com",
  /** The Organization `@id` in the JSON-LD that yoojo.com publishes. */
  jsonLdId: "https://yoojo.ch/#organization",
  name: "Yoojo",
} as const;

export interface Project {
  /** A dithered scene revealed behind the logo on row hover. */
  backdrop?: string;
  description: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
  kind: string;
  name: string;
  year: number;
}

export const PROJECTS: Project[] = [
  {
    description: "One inbox for everything your AI agents ask you",
    href: "https://rebots.app",
    icon: RebotsIcon,
    kind: "Desktop & web app",
    name: "Re:bots",
    year: 2026,
  },
  {
    description: "An endless pixel-art highway game, played in the browser",
    href: "https://sundowntraffic.alexandrejoly.me",
    icon: SundownTrafficIcon,
    kind: "Browser game",
    name: "Sundown Traffic",
    year: 2026,
  },
  {
    backdrop: kwernLandscapes,
    description: "A team of AI agents that market your product",
    href: "https://kwern.app",
    icon: KwernIcon,
    kind: "Web app",
    name: "Kwern",
    year: 2026,
  },
  {
    description: "A score for how human your website looks",
    href: "https://humantaste.xyz",
    icon: HumantasteIcon,
    kind: "Web app",
    name: "humantaste",
    year: 2026,
  },
  {
    description: "Meeting transcripts that stay on your Mac",
    href: "https://carbon.alexandrejoly.me/",
    icon: CarbonIcon,
    kind: "macOS app",
    name: "Carbon",
    year: 2026,
  },
  {
    description: "AI strength coach, built on a professional coach's system",
    href: "https://gymup.ai",
    icon: GymupIcon,
    kind: "iOS & web app",
    name: "Gymup",
    year: 2026,
  },
  {
    description: "shadcn overlays that turn into drawers on mobile",
    href: "https://responsivecn.alexandrejoly.me/",
    icon: ResponsivecnIcon,
    kind: "shadcn registry",
    name: "responsivecn",
    year: 2026,
  },
  {
    description: "The SSH terminal built for agents, on iPad",
    href: "https://skippr.sh",
    icon: SkipprIcon,
    kind: "iPad app",
    name: "Skippr",
    year: 2026,
  },
  {
    description: "Headless, zero-dependency modal stack for React",
    href: "https://react-easy-modals.alexandrejoly.me/",
    icon: ReactEasyModalsIcon,
    kind: "React library",
    name: "react-easy-modals",
    year: 2025,
  },
];

/** The `/projects` index. */
export const PROJECTS_PAGE = {
  description: `Products and libraries by ${SITE.name}: web, desktop and iOS apps, a browser game, a shadcn registry and a React library, newest first.`,
  documentTitle: `Projects – ${SITE.name}`,
  intro:
    "Products and libraries I design and build end to end, from web and native apps to open-source code for React and shadcn/ui.",
  listTitle: "Shipped",
  title: "Projects",
} as const;

export const PROJECTS_PATH = "projects";

/** A run of prose: plain text, or a link. */
export type Inline = string | { href: string; text: string };

export type Paragraph = Inline[];

/** The `/components` index of the registry. */
export const COMPONENTS_PAGE = {
  description: `Free, open-source React components for shadcn/ui by ${SITE.name}. Install each one with the shadcn CLI, then read its live examples and API reference.`,
  documentTitle: `React components for shadcn/ui – ${SITE.name}`,
  intro:
    "Free, open-source React components for projects built on shadcn/ui, published as a shadcn registry. Each one installs with the shadcn CLI, renders on the server and has its own page with live examples and an API reference.",
  listTitle: "Registry",
  title: "Components",
} as const;

export const LAB_PAGE = {
  description: `Interaction experiments by ${SITE.name}: small studies of gesture and motion, each with its own page.`,
  documentTitle: `Lab – ${SITE.name}`,
  intro:
    "Small experiments in interaction: studies of gesture and motion that are too playful for a product and too good to throw away.",
  listTitle: "Experiments",
  title: "Lab",
} as const;

/** The lab's first experiment, at `/lab/ascii`. */
export const ASCII_PAGE = {
  credit: [
    "Scenes drawn in glyphs on a canvas. Each one answers a drag, a hold or a fling, and shows the formula that draws it.",
  ],
  description: `ASCII scenes by ${SITE.name}: pictures drawn in glyphs on a canvas that answer a drag, a hold or a fling.`,
  documentTitle: `ASCII – Lab – ${SITE.name}`,
  rowDescription:
    "Pictures drawn in glyphs that answer a drag, a hold or a fling",
  // oxlint-disable-next-line unicorn/text-encoding-identifier-case -- a title, not an encoding name
  title: "ASCII",
} as const;

/** The lab's second experiment, at `/lab/formula-2030`. */
export const FORMULA_PAGE = {
  credit: [
    "Drawn after the control panel of Polestar’s Formula 2030 concept, as an independent study. Its parts come from the ",
    {
      href: "https://formula2030.alexandrejoly.me",
      text: "Formula 2030 component registry",
    },
    ".",
  ],
  description: `Formula 2030 by ${SITE.name}: a concept car’s control panel rebuilt as a live page, where the display tilts under a drag and every knob, key and switch works.`,
  documentTitle: `Formula 2030 – Lab – ${SITE.name}`,
  rowDescription:
    "A concept car’s control panel, live: tilt the display, turn the knobs",
  title: "Formula 2030",
} as const;

/** The lab's third experiment, at `/lab/formula-1`. */
export const FORMULA1_PAGE = {
  credit: [
    "Drawn after the 2025 Ferrari wheel, as an independent study. Built with ",
    {
      href: "https://ui-sdk.dev",
      text: "ui-sdk",
    },
    ".",
  ],
  description: `Ferrari SF-25 Wheel by ${SITE.name}: a 2025 Formula 1 steering wheel rebuilt as a live page, where every button, rotary and thumbwheel works.`,
  documentTitle: `Ferrari SF-25 Wheel – Lab – ${SITE.name}`,
  rowDescription:
    "A 2025 F1 wheel, live: steer it, press the buttons, turn the rotaries",
  title: "Ferrari SF-25 Wheel",
} as const;

/** A lab experiment at `/lab/dither-wave`: an Open Graph card's wave, drawn by hand. */
export const DITHER_PAGE = {
  /** The text of the card the stage is drawn after. */
  card: {
    /** In the card's two lines. */
    description: [
      "Oxlint rules that keep your design",
      "system clean and agent-ready",
    ],
    title: "Outtrue",
  },
  credit: [
    "The Open Graph card of ",
    { href: "https://jakub.kr/outtrue", text: "Outtrue" },
    " by ",
    { href: "https://jakub.kr", text: "Jakub Krehel" },
    ", brought to life.",
  ],
  description: `Dither Wave by ${SITE.name}: the wave of an Open Graph card, drawn by hand. Each line grows into the wave, then fades through its dither patterns.`,
  documentTitle: `Dither Wave – Lab – ${SITE.name}`,
  hint: "Drag to draw a wave, press for a ripple",
  /** The rest of the hint, where a pointer can pass over the stage without pressing. */
  hoverHint: ", move through the ink to stir it",
  rowDescription: "An Open Graph card’s wave, drawn by hand: drag, tap, stir",
  title: "Dither Wave",
} as const;

/** The lab's fourth experiment, at `/lab/literal-ui`: a family of pieces, one per UI SDK component. */
export const LITERAL_PAGE = {
  description: `Literal UI by ${SITE.name}: UI components taken at their word. Each piece is the object its component is named after, modelled in 3D with real, accessible controls, and installed with the shadcn CLI.`,
  documentTitle: `Literal UI – Lab – ${SITE.name}`,
  intro:
    "UI components taken at their word. Each piece is the object a component is named after, modelled in 3D, where every part a hand moves is a real, accessible component. Each one installs with the shadcn CLI.",
  listTitle: "Pieces",
  rowDescription:
    "UI components taken at their word: the Toast pops out of a toaster",
  title: "Literal UI",
} as const;

/** Literal UI's first piece, at `/lab/literal-ui/toast`: the docs of the `toast` registry item. */
export const TOAST_PAGE = {
  credit: [
    "A 3D toaster whose slice of bread is a real Toast: the lever runs your work, and the slice pops with its result. Built with ",
    {
      href: "https://ui-sdk.dev",
      text: "ui-sdk",
    },
    ".",
  ],
  description: `Toast by ${SITE.name}: a 3D toaster whose slice of bread is a real Toast component, installed with the shadcn CLI. Push the lever to run your work, and the slice pops with its result.`,
  documentTitle: `Toast – Literal UI – ${SITE.name}`,
  rowDescription: "A 3D toaster, live: push the lever and a real toast pops",
  title: "Toast",
} as const;

/** Literal UI's second piece, at `/lab/literal-ui/carousel`: the docs of the `carousel` registry item. */
export const CAROUSEL_PAGE = {
  credit: [
    "A Carousel that is a 3D slide projector: Next turns the tray a slot, the next slide drops into the gate and your content lands on the wall. Built with ",
    {
      href: "https://ui-sdk.dev",
      text: "ui-sdk",
    },
    ".",
  ],
  description: `Carousel by ${SITE.name}: a 3D slide projector whose slides are a real Carousel component, installed with the shadcn CLI. Press Next and the tray turns a slot, the next slide drops into the gate and your content lands on the wall.`,
  documentTitle: `Carousel – Literal UI – ${SITE.name}`,
  rowDescription:
    "A 3D slide projector, live: press Next and a real slide drops in",
  title: "Carousel",
} as const;

/** Literal UI's third piece, at `/lab/literal-ui/radio`: the docs of the `radio` registry item. */
export const RADIO_PAGE = {
  credit: [
    "A Radio group that is a 3D push-button radio: press a key and it latches down, the one before springs back up and its line lights on the dial. Built with ",
    {
      href: "https://ui-sdk.dev",
      text: "ui-sdk",
    },
    ".",
  ],
  description: `Radio by ${SITE.name}: a 3D push-button radio whose keys are a real Radio group, installed with the shadcn CLI. Press a key and it latches down, the one before springs back up, and the station you gave it plays.`,
  documentTitle: `Radio – Literal UI – ${SITE.name}`,
  rowDescription:
    "A 3D push-button radio, live: press a key and a real radio is checked",
  title: "Radio",
} as const;

/** Literal UI's fourth piece, at `/lab/literal-ui/typewriter`: the docs of the `typewriter` registry item. */
export const TYPEWRITER_PAGE = {
  credit: [
    "A text input that is a 3D portable typewriter: each letter you type swings its typebar and lands on the paper, and the lever clears the line. Built with ",
    {
      href: "https://ui-sdk.dev",
      text: "ui-sdk",
    },
    ".",
  ],
  description: `Typewriter by ${SITE.name}: a 3D portable typewriter whose line is a real text input, installed with the shadcn CLI. Each letter you type swings its typebar and lands on the paper, and the lever clears the line.`,
  documentTitle: `Typewriter – Literal UI – ${SITE.name}`,
  rowDescription:
    "A 3D portable typewriter, live: type, and a real input fills in",
  title: "Typewriter",
} as const;

/** Literal UI's fifth piece, at `/lab/literal-ui/drawer`: the docs of the `drawer` registry item. */
export const DRAWER_PAGE = {
  credit: [
    "A Drawer that is a 3D cash register: press a key and the drawer springs open with your content on a sheet of paper, then push it home to close it. Built with ",
    {
      href: "https://ui-sdk.dev",
      text: "ui-sdk",
    },
    ".",
  ],
  description: `Drawer by ${SITE.name}: a 3D cash register whose till is a real Drawer, installed with the shadcn CLI. Press a key and it springs open with your content on a sheet of paper, then push it home to close it.`,
  documentTitle: `Drawer – Literal UI – ${SITE.name}`,
  rowDescription:
    "A 3D cash register, live: press a key, and a real drawer springs open",
  title: "Drawer",
} as const;

/** The `/skills` index of the agent skills. */
export const SKILLS_PAGE = {
  description: `Agent skills by ${SITE.name}: instructions a coding agent loads to build interfaces the way a design engineer would.`,
  documentTitle: `Agent skills – ${SITE.name}`,
  intro:
    "Agent skills I write and use every day. Each one is a set of instructions a coding agent loads when a task calls for it, installed with the skills CLI.",
  listTitle: "Published",
  title: "Skills",
} as const;

export const INTRO =
  "I design and build interfaces end to end, and I care about the details that make them feel right.";

export interface Skill {
  description: string;
  name: string;
}

// In JSON so scripts/og-images.mjs can read each skill's card copy.
export const SKILLS: Skill[] = skills;

/** The skill on skills.sh, for a skill without a page on this site. */
export const skillHref = (name: string) => `${LINKS.skills}/${name}`;

export interface Award {
  href: string;
  icon: ComponentType<{ className?: string }>;
  issuer: string;
  title: string;
  year: number;
}

export const AWARDS: Award[] = [
  {
    href: "https://www.cssdesignawards.com/sites/alexandre-joly-portfolio/46054",
    icon: CssDesignAwardsIcon,
    issuer: "CSS Design Awards",
    title: "Website of the Day, Best UI, UX & Innovation",
    year: 2024,
  },
  {
    href: "https://www.awwwards.com/sites/alexandre-joly-portfolio",
    icon: AwwwardsIcon,
    issuer: "Awwwards",
    title: "Honorable Mention",
    year: 2024,
  },
  {
    href: "https://www.cssdesignawards.com/sites/alexandre-joly-portfolio/33214/",
    icon: CssDesignAwardsIcon,
    issuer: "CSS Design Awards",
    title: "Website of the Day, Best UI, UX & Innovation",
    year: 2018,
  },
];

export interface Archive {
  description: string;
  href: string;
  media: string;
  poster: string;
  title: string;
  year: number;
}

export const ARCHIVES: Archive[] = [
  {
    description: "Next.js, Three.js and a lot of springs",
    href: "https://2025.alexandrejoly.me",
    media: archive2025,
    poster: archive2025Poster,
    title: "Portfolio 2025",
    year: 2025,
  },
  {
    description: "React, Sass and smooth scrolling",
    href: "https://2018.alexandrejoly.me",
    media: archive2018,
    poster: archive2018Poster,
    title: "Portfolio 2018",
    year: 2018,
  },
];
