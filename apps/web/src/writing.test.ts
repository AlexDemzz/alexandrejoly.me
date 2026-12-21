import { existsSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { parseArticle } from "../plugins/writing";
import { ARTICLES, getArticleBody } from "./writing";

const slugs = ARTICLES.map((article) => article.slug);

describe("writing", () => {
  it.each(slugs)("loads %s with an Open Graph card", async (slug) => {
    const body = await getArticleBody(slug);
    expect(body?.sections.length).toBeGreaterThan(0);
    expect(
      existsSync(new URL(`../public/og/writing/${slug}.png`, import.meta.url))
    ).toBe(true);
  });

  it("splits an article at its level-2 headings", async () => {
    const body = await parseArticle(
      "Lede.\n\n## First part\n\nOne.\n\n## Second part\n\n- a\n- b\n",
      "test"
    );
    expect(body.intro).toHaveLength(1);
    expect(body.sections.map(({ id }) => id)).toEqual([
      "first-part",
      "second-part",
    ]);
    expect(body.sections[1]?.blocks[0]).toMatchObject({
      kind: "list",
      ordered: false,
    });
  });

  it("places a figure by its name, with its caption", async () => {
    const body = await parseArticle(
      '## Part\n\n<Figure name="claude-code-figma/lint" caption="The linter." />\n',
      "test"
    );
    expect(body.sections[0]?.blocks[0]).toEqual({
      caption: "The linter.",
      kind: "figure",
      name: "claude-code-figma/lint",
    });
  });

  it("reads a table's first row as its head", async () => {
    const body = await parseArticle(
      "| Rule | Checks |\n| --- | --- |\n| `GL-TOUCH` | Touch targets |\n",
      "test"
    );
    expect(body.intro[0]).toEqual({
      head: [
        [{ kind: "text", value: "Rule" }],
        [{ kind: "text", value: "Checks" }],
      ],
      kind: "table",
      rows: [
        [
          [{ kind: "code", value: "GL-TOUCH" }],
          [{ kind: "text", value: "Touch targets" }],
        ],
      ],
    });
  });

  it("nests a tree's entries under their folder", async () => {
    const body = await parseArticle(
      "```tree\nskill/\n├── SKILL.md    the router\n└── scripts/\n    └── lint.js\n```\n",
      "test"
    );
    expect(body.intro[0]).toEqual({
      kind: "tree",
      root: {
        children: [
          { children: [], name: "SKILL.md", note: "the router" },
          {
            children: [{ children: [], name: "lint.js" }],
            name: "scripts/",
          },
        ],
        name: "skill/",
      },
    });
  });

  it("refuses Markdown the page cannot render", async () => {
    await expect(
      parseArticle('<Figure name="nowhere" caption="Lost." />\n', "test")
    ).rejects.toThrow("no figure");
    await expect(parseArticle("### Too deep\n", "test")).rejects.toThrow(
      "level-3 heading"
    );
    await expect(parseArticle("![alt](image.png)\n", "test")).rejects.toThrow(
      "image"
    );
  });
});
