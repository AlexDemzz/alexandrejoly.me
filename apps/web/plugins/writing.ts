import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import type { PhrasingContent, RootContent } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmTableFromMarkdown } from "mdast-util-gfm-table";
import { toString } from "mdast-util-to-string";
import { gfmTable } from "micromark-extension-gfm-table";
import type { Plugin } from "vite";

import type { HighlightedCode } from "../src/lib/component-code.ts";
import { slugify } from "../src/lib/heading-ids.ts";
import type {
  ArticleBlock,
  ArticleBody,
  ArticleInline,
  ArticleSection,
  TreeNode,
} from "../src/writing.ts";
import { isFigureName } from "../src/writing/figure-names.ts";
import { highlight } from "./highlight.ts";
import type { HighlightLang } from "./highlight.ts";

const VIRTUAL_PREFIX = "virtual:writing/";
const RESOLVED_PREFIX = `\0${VIRTUAL_PREFIX}`;
const HIGHLIGHTED = new Set<string>(["bash", "css", "json", "tsx"]);

const articleFile = (slug: string) =>
  fileURLToPath(new URL(`../src/writing/${slug}.md`, import.meta.url));

const unsupported = (type: string, slug: string) =>
  new Error(`${slug}.md uses a ${type} node, which articles don't render`);

/** `<Figure name="…" caption="…" />`, alone in its block. */
const FIGURE_TAG =
  /^<Figure name="(?<name>[^"]+)" caption="(?<caption>[^"]+)" \/>$/u;

const figure = (html: string, slug: string): ArticleBlock => {
  const match = FIGURE_TAG.exec(html.trim());
  const name = match?.groups?.name ?? "";
  const caption = match?.groups?.caption ?? "";
  if (!isFigureName(name)) {
    throw new Error(`${slug}.md has no figure for ${html.trim()}`);
  }
  return { caption, kind: "figure", name };
};

/** One line of a ```tree fence: its guides, its branch, the name, then a note two spaces on. */
const TREE_LINE =
  /^(?<guides>(?:│ {3}| {4})*)(?<branch>[├└]── )?(?<name>\S+)(?: {2,}(?<note>.+))?$/u;
const GUIDE_WIDTH = 4;

/** Reads a tree drawn as `tree` prints it, its first line the root. */
const parseTree = (source: string, slug: string): TreeNode => {
  const path: TreeNode[] = [];
  for (const line of source.trimEnd().split("\n")) {
    const match = TREE_LINE.exec(line);
    if (match?.groups === undefined) {
      throw new Error(`${slug}.md has a tree line it can't read: ${line}`);
    }
    const { branch, guides = "", name = "", note } = match.groups;
    const depth = guides.length / GUIDE_WIDTH + (branch === undefined ? 0 : 1);
    const node: TreeNode = { children: [], name, ...(note && { note }) };
    const parent = path[depth - 1];
    if (depth > 0 && parent === undefined) {
      throw new Error(`${slug}.md has a tree line with no parent: ${line}`);
    }
    parent?.children.push(node);
    path.length = depth;
    path.push(node);
  }
  const [root] = path;
  if (root === undefined) {
    throw new Error(`${slug}.md has an empty tree`);
  }
  return root;
};

/** A fence without a highlighted language shows as plain text, one token a line. */
const plainCode = (source: string): HighlightedCode => {
  const code = source.trimEnd();
  return { code, lines: code.split("\n").map((line) => [[line, "", ""]]) };
};

const codeBlock = async (value: string, lang: string | null | undefined) =>
  lang !== null && lang !== undefined && HIGHLIGHTED.has(lang)
    ? await highlight(value, lang as HighlightLang)
    : plainCode(value);

const inlines = (nodes: PhrasingContent[], slug: string): ArticleInline[] =>
  nodes.map((node): ArticleInline => {
    switch (node.type) {
      case "text": {
        return { kind: "text", value: node.value };
      }
      case "inlineCode": {
        return { kind: "code", value: node.value };
      }
      case "emphasis":
      case "strong": {
        return { children: inlines(node.children, slug), kind: node.type };
      }
      case "link": {
        return {
          children: inlines(node.children, slug),
          href: node.url,
          kind: "link",
        };
      }
      case "break": {
        return { kind: "text", value: "\n" };
      }
      default: {
        throw unsupported(node.type, slug);
      }
    }
  });

/** A container's paragraphs, each a run of inlines. */
const paragraphs = (nodes: RootContent[], slug: string) =>
  nodes.map((node) => {
    if (node.type !== "paragraph") {
      throw unsupported(`nested ${node.type}`, slug);
    }
    return inlines(node.children, slug);
  });

const block = async (
  node: RootContent,
  slug: string
): Promise<ArticleBlock> => {
  switch (node.type) {
    case "paragraph": {
      return { children: inlines(node.children, slug), kind: "paragraph" };
    }
    case "blockquote": {
      return { children: paragraphs(node.children, slug), kind: "quote" };
    }
    case "list": {
      return {
        items: node.children.map((item) => {
          const [first, ...rest] = paragraphs(item.children, slug);
          if (first === undefined || rest.length > 0) {
            throw unsupported("multi-paragraph list item", slug);
          }
          return first;
        }),
        kind: "list",
        ordered: node.ordered ?? false,
      };
    }
    case "code": {
      return node.lang === "tree"
        ? { kind: "tree", root: parseTree(node.value, slug) }
        : { code: await codeBlock(node.value, node.lang), kind: "code" };
    }
    case "html": {
      return figure(node.value, slug);
    }
    case "table": {
      const [head, ...rows] = node.children.map((row) =>
        row.children.map((cell) => inlines(cell.children, slug))
      );
      return { head: head ?? [], kind: "table", rows };
    }
    default: {
      throw unsupported(node.type, slug);
    }
  }
};

/** Splits an article at its `##` headings, the blocks before the first one forming its intro. */
export const parseArticle = async (
  markdown: string,
  slug: string
): Promise<ArticleBody> => {
  const intro: ArticleBlock[] = [];
  const sections: ArticleSection[] = [];
  const tree = fromMarkdown(markdown, {
    extensions: [gfmTable()],
    mdastExtensions: [gfmTableFromMarkdown()],
  });
  for (const node of tree.children) {
    if (node.type === "heading") {
      if (node.depth !== 2) {
        throw unsupported(`level-${node.depth} heading`, slug);
      }
      const title = toString(node);
      sections.push({ blocks: [], id: slugify(title), title });
    } else {
      // oxlint-disable-next-line no-await-in-loop -- blocks keep their order, and one article highlights in milliseconds
      const parsed = await block(node, slug);
      (sections.at(-1)?.blocks ?? intro).push(parsed);
    }
  }
  return { intro, markdown, sections };
};

/**
 * Parses and highlights an article at build time: `virtual:writing/<slug>`
 * exports the `ArticleBody` of `src/writing/<slug>.md`.
 */
export const writing = (): Plugin => ({
  async load(id) {
    if (!id.startsWith(RESOLVED_PREFIX)) {
      return null;
    }
    const slug = id.slice(RESOLVED_PREFIX.length);
    const file = articleFile(slug);
    this.addWatchFile(file);
    const body = await parseArticle(await readFile(file, "utf-8"), slug);
    return `export default ${JSON.stringify(body)};`;
  },
  name: "writing",
  resolveId(id) {
    return id.startsWith(VIRTUAL_PREFIX) ? `\0${id}` : null;
  },
});
