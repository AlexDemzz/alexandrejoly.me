import { describe, expect, it } from "vitest";

import { REGISTRY_DOCS } from "@/components/docs/registry-docs";
import { PROJECTS } from "@/content";
import { INFO_PAGE_SLUGS } from "@/info-pages";
import {
  CAROUSEL_API,
  CAROUSEL_DEMO,
  CAROUSEL_EXAMPLES,
} from "@/lab/carousel/docs";
import { DRAWER_API, DRAWER_DEMO, DRAWER_EXAMPLES } from "@/lab/drawer/docs";
import { RADIO_API, RADIO_DEMO, RADIO_EXAMPLES } from "@/lab/radio/docs";
import { TOAST_API, TOAST_DEMO, TOAST_EXAMPLES } from "@/lab/toast/docs";
import {
  TYPEWRITER_API,
  TYPEWRITER_DEMO,
  TYPEWRITER_EXAMPLES,
} from "@/lab/typewriter/docs";
import { getComponentCode, getLabItemCode } from "@/lib/component-code";
import { REGISTRY_ITEMS, REGISTRY_ITEM_NAMES } from "@/lib/registry";
import { SKILL_PAGE_NAMES } from "@/skill-pages";
import { SKILL_SNIPPETS } from "@/skill-snippets";

import {
  componentMarkdown,
  homeMarkdown,
  infoPageMarkdown,
  llmsTxt,
  markdownFor,
  skillPageMarkdown,
  carouselMarkdown,
  drawerMarkdown,
  typewriterMarkdown,
  radioMarkdown,
  toastMarkdown,
} from "./markdown";

const MARKDOWN_LINK = /\[[^\]]+\]\([^)]+\)/gu;
const TRUST_PAGE_MIN_CHARACTERS = 500;
const LIST_ITEM_INDENT = /^ {3}/gmu;

/** The words a reader sees: headings and link targets stripped. */
const prose = (markdown: string) =>
  markdown
    .replaceAll(/^#+ .*$/gmu, "")
    .replaceAll(/\[(?<text>[^\]]+)\]\([^)]+\)/gu, "$<text>")
    .replaceAll(/\s+/gu, " ")
    .trim();

describe("llmsTxt", () => {
  const lines = llmsTxt().split("\n");

  it("opens with the site name as H1, then a blockquote summary", () => {
    expect(lines[0]).toBe("# Alexandre Joly");
    expect(lines[2]).toMatch(/^> \S/u);
  });

  it("has no heading below H2 and keeps Optional last", () => {
    const headings = lines.filter((line) => line.startsWith("#"));

    expect(headings.slice(1).every((line) => line.startsWith("## "))).toBe(
      true
    );
    expect(headings.at(-1)).toBe("## Optional");
  });

  it("lists every page and component as a link with notes", () => {
    const fileLists = llmsTxt().split("## Pages")[1] ?? "";
    const items = fileLists.split("\n").filter((line) => line.startsWith("- "));

    expect(items.length).toBeGreaterThanOrEqual(
      1 + INFO_PAGE_SLUGS.length + REGISTRY_ITEMS.length
    );
    for (const item of items) {
      expect(item).toMatch(/^- \[[^\]]+\]\(https:\/\/[^)]+\)(?:: .+)?$/u);
    }
  });

  it("tells agents when to use the site and how", () => {
    const whenToUse =
      llmsTxt().split("## When to use this site")[1]?.split("\n## ")[0] ?? "";

    expect(whenToUse).toContain(
      "pnpm dlx shadcn@latest add @alexandrejoly/<name>"
    );
  });
});

describe("homeMarkdown", () => {
  it("links every project", () => {
    const markdown = homeMarkdown();

    for (const project of PROJECTS) {
      expect(markdown).toContain(`[${project.name}](${project.href})`);
    }
  });
});

describe("infoPageMarkdown", () => {
  it.each(INFO_PAGE_SLUGS)(
    "gives /%s enough prose to vouch for the site",
    (slug) => {
      expect(prose(infoPageMarkdown(slug)).length).toBeGreaterThanOrEqual(
        TRUST_PAGE_MIN_CHARACTERS
      );
    }
  );
});

describe("skillPageMarkdown", () => {
  it.each(SKILL_PAGE_NAMES)(
    "carries every snippet the /skills/%s page shows",
    (name) => {
      const markdown = skillPageMarkdown(name);

      for (const { code } of Object.values(SKILL_SNIPPETS[name])) {
        expect(markdown).toContain(code);
      }
    }
  );

  it("sends the home page's skill row to the skill's own page", () => {
    expect(homeMarkdown()).toContain(
      "[grokbot-notify](https://alexandrejoly.me/skills/grokbot-notify.md)"
    );
  });
});

describe("componentMarkdown", () => {
  it("carries the install command, a registry URL and the usage snippet", async () => {
    const markdown = componentMarkdown("hint", await getComponentCode("hint"));

    expect(markdown).toContain(
      "pnpm dlx shadcn@latest add @alexandrejoly/hint"
    );
    expect(markdown).not.toContain("https://alexandrejoly.me/r/hint.json");
    expect(markdown).toContain("```tsx\nimport { Hint, HintContent");
  });

  it.each(REGISTRY_ITEM_NAMES)(
    "carries everything the /components/%s page shows",
    async (name) => {
      const code = await getComponentCode(name);
      const markdown = componentMarkdown(name, code);
      const {
        accessibility = [],
        api,
        demo,
        examples,
        wcag = [],
      } = REGISTRY_DOCS[name];

      expect(markdown).toContain(code.demos[demo.file]?.code);
      // The source sits in a list item, indented under its step.
      expect(markdown.replaceAll(LIST_ITEM_INDENT, "")).toContain(
        code.source.code
      );
      for (const example of examples) {
        expect(markdown).toContain(`### ${example.title}`);
        expect(markdown).toContain(example.description);
        expect(markdown).toContain(code.demos[example.file]?.code);
      }
      if (accessibility.length > 0) {
        expect(markdown).toContain("## Accessibility");
      }
      for (const paragraph of accessibility) {
        expect(markdown).toContain(paragraph);
      }
      for (const { href, title } of wcag) {
        expect(markdown).toContain(`[${title}](${href})`);
      }
      for (const part of api) {
        expect(markdown).toContain(`### ${part.name}`);
        expect(markdown).toContain(part.description);
        for (const prop of part.props) {
          expect(markdown).toContain(`| \`${prop.name}\` |`);
        }
      }
    }
  );

  it("says what differs in a browser that lacks a feature", async () => {
    const markdown = componentMarkdown(
      "marquee",
      await getComponentCode("marquee")
    );

    expect(markdown).toContain(
      "> Telling that they fit needs CSS scroll-driven animations. Without that support, the items slide even though they fit."
    );
  });

  it("keeps a pipe in a prop type from splitting its table cell", async () => {
    const markdown = componentMarkdown(
      "marquee",
      await getComponentCode("marquee")
    );

    expect(markdown).toContain('| `"horizontal" \\| "vertical"` |');
  });
});

describe("toastMarkdown", () => {
  it("carries everything the /lab/literal-ui/toast page shows", async () => {
    const code = await getLabItemCode("toast");
    const markdown = await toastMarkdown(code);

    expect(markdown).toContain(
      "pnpm dlx shadcn@latest add @alexandrejoly/literal-ui/toast"
    );
    expect(markdown).toContain("[ui-sdk](https://ui-sdk.dev)");
    expect(markdown).toContain(code.demos[TOAST_DEMO.file]?.code);
    expect(markdown).toContain(code.usage.imports.code);
    expect(markdown).toContain(code.usage.markup.code);
    for (const example of TOAST_EXAMPLES) {
      expect(markdown).toContain(`### ${example.title}`);
      expect(markdown).toContain(example.description);
      expect(markdown).toContain(code.demos[example.file]?.code);
    }
    for (const part of TOAST_API) {
      expect(markdown).toContain(`### ${part.name}`);
      expect(markdown).toContain(part.description);
      for (const prop of part.props) {
        expect(markdown).toContain(`| \`${prop.name}\` |`);
      }
    }
  });
});

describe("carouselMarkdown", () => {
  it("carries everything the /lab/literal-ui/carousel page shows", async () => {
    const code = await getLabItemCode("carousel");
    const markdown = await carouselMarkdown(code);

    expect(markdown).toContain(
      "pnpm dlx shadcn@latest add @alexandrejoly/literal-ui/carousel"
    );
    expect(markdown).toContain("[ui-sdk](https://ui-sdk.dev)");
    expect(markdown).toContain(code.demos[CAROUSEL_DEMO.file]?.code);
    expect(markdown).toContain(code.usage.imports.code);
    expect(markdown).toContain(code.usage.markup.code);
    for (const example of CAROUSEL_EXAMPLES) {
      expect(markdown).toContain(`### ${example.title}`);
      expect(markdown).toContain(example.description);
      expect(markdown).toContain(code.demos[example.file]?.code);
    }
    for (const part of CAROUSEL_API) {
      expect(markdown).toContain(`### ${part.name}`);
      expect(markdown).toContain(part.description);
      for (const prop of part.props) {
        expect(markdown).toContain(`| \`${prop.name}\` |`);
      }
    }
  });
});

describe("radioMarkdown", () => {
  it("carries everything the /lab/literal-ui/radio page shows", async () => {
    const code = await getLabItemCode("radio");
    const markdown = await radioMarkdown(code);

    expect(markdown).toContain(
      "pnpm dlx shadcn@latest add @alexandrejoly/literal-ui/radio"
    );
    expect(markdown).toContain("[ui-sdk](https://ui-sdk.dev)");
    expect(markdown).toContain(code.demos[RADIO_DEMO.file]?.code);
    expect(markdown).toContain(code.usage.imports.code);
    expect(markdown).toContain(code.usage.markup.code);
    for (const example of RADIO_EXAMPLES) {
      expect(markdown).toContain(`### ${example.title}`);
      expect(markdown).toContain(example.description);
      expect(markdown).toContain(code.demos[example.file]?.code);
    }
    for (const part of RADIO_API) {
      expect(markdown).toContain(`### ${part.name}`);
      expect(markdown).toContain(part.description);
      for (const prop of part.props) {
        expect(markdown).toContain(`| \`${prop.name}\` |`);
      }
    }
  });
});

describe("typewriterMarkdown", () => {
  it("carries everything the /lab/literal-ui/typewriter page shows", async () => {
    const code = await getLabItemCode("typewriter");
    const markdown = await typewriterMarkdown(code);

    expect(markdown).toContain(
      "pnpm dlx shadcn@latest add @alexandrejoly/literal-ui/typewriter"
    );
    expect(markdown).toContain("[ui-sdk](https://ui-sdk.dev)");
    expect(markdown).toContain(code.demos[TYPEWRITER_DEMO.file]?.code);
    expect(markdown).toContain(code.usage.imports.code);
    expect(markdown).toContain(code.usage.markup.code);
    for (const example of TYPEWRITER_EXAMPLES) {
      expect(markdown).toContain(`### ${example.title}`);
      expect(markdown).toContain(example.description);
      expect(markdown).toContain(code.demos[example.file]?.code);
    }
    for (const part of TYPEWRITER_API) {
      expect(markdown).toContain(`### ${part.name}`);
      expect(markdown).toContain(part.description);
      for (const prop of part.props) {
        expect(markdown).toContain(`| \`${prop.name}\` |`);
      }
    }
  });
});

describe("drawerMarkdown", () => {
  it("carries everything the /lab/literal-ui/drawer page shows", async () => {
    const code = await getLabItemCode("drawer");
    const markdown = await drawerMarkdown(code);

    expect(markdown).toContain(
      "pnpm dlx shadcn@latest add @alexandrejoly/literal-ui/drawer"
    );
    expect(markdown).toContain("[ui-sdk](https://ui-sdk.dev)");
    expect(markdown).toContain(code.demos[DRAWER_DEMO.file]?.code);
    expect(markdown).toContain(code.usage.imports.code);
    expect(markdown).toContain(code.usage.markup.code);
    for (const example of DRAWER_EXAMPLES) {
      expect(markdown).toContain(`### ${example.title}`);
      expect(markdown).toContain(example.description);
      expect(markdown).toContain(code.demos[example.file]?.code);
    }
    for (const part of DRAWER_API) {
      expect(markdown).toContain(`### ${part.name}`);
      expect(markdown).toContain(part.description);
      for (const prop of part.props) {
        expect(markdown).toContain(`| \`${prop.name}\` |`);
      }
    }
  });
});

describe("markdownFor", () => {
  it.each([
    "/",
    "/index.md",
    "/about",
    "/privacy.md",
    "/contact/",
    "/projects",
    "/projects.md",
    "/components",
    "/components.md",
    "/components/marquee",
    "/skills",
    "/skills/grokbot-notify",
    "/skills/grokbot-notify.md",
    "/lab",
    "/lab/ascii.md",
    "/lab/dither-wave",
    "/lab/dither-wave.md",
    "/lab/formula-2030",
    "/lab/formula-1.md",
    "/lab/literal-ui",
    "/lab/literal-ui.md",
    "/lab/literal-ui/toast",
    "/lab/literal-ui/toast.md",
    "/lab/literal-ui/carousel",
    "/lab/literal-ui/carousel.md",
    "/lab/literal-ui/radio",
    "/lab/literal-ui/radio.md",
    "/lab/literal-ui/typewriter",
    "/lab/literal-ui/typewriter.md",
    "/lab/literal-ui/drawer",
    "/lab/literal-ui/drawer.md",
  ])("maps %s, with or without .md", async (path) => {
    await expect(markdownFor(path)).resolves.toMatchObject({ status: 200 });
  });

  it.each([
    "/index",
    "/components/nope",
    "/skills/nope",
    "/lab/nope",
    "/lab/literal-ui/nope",
    "/about/team",
    "/x.md",
  ])("reports %s as missing", async (path) => {
    await expect(markdownFor(path)).resolves.toMatchObject({ status: 404 });
  });

  it("only links absolute URLs, so agents can follow them anywhere", async () => {
    const pages = await Promise.all([
      markdownFor("/x"),
      markdownFor("/components/onboarding"),
      markdownFor("/lab/literal-ui"),
      markdownFor("/lab/literal-ui/toast"),
      markdownFor("/lab/literal-ui/carousel"),
      markdownFor("/lab/literal-ui/radio"),
      markdownFor("/lab/literal-ui/typewriter"),
      markdownFor("/lab/literal-ui/drawer"),
      ...SKILL_PAGE_NAMES.map((name) => markdownFor(`/skills/${name}`)),
    ]);
    const links = [homeMarkdown(), llmsTxt(), ...pages.map((page) => page.body)]
      .join("\n")
      .match(MARKDOWN_LINK);

    for (const link of links ?? []) {
      expect(link).toMatch(/\((?:https:|mailto:)/u);
    }
  });
});
