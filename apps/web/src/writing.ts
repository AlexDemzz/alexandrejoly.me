import { SITE } from "@/content";
import type { HighlightedCode } from "@/lib/component-code";
import type { FigureName } from "@/writing/figure-names";

import writing from "../writing.json";

/** One article, newest first in writing.json. Its body is `src/writing/<slug>.md`. */
export interface Article {
  /** Publication day, `YYYY-MM-DD`. */
  date: string;
  description: string;
  /** The shorter line under its title in a row list. */
  rowDescription: string;
  slug: string;
  title: string;
}

// In JSON so scripts/og-images.mjs and scripts/sitemap.mjs can read each article.
export const ARTICLES: Article[] = writing;

export const WRITING_PATH = "writing";

export const articlePath = (slug: string) => `${WRITING_PATH}/${slug}`;

export const getArticle = (slug: string) =>
  ARTICLES.find((article) => article.slug === slug);

/** The `/writing` index. */
export const WRITING_PAGE = {
  description: `Writing by ${SITE.name}: long-form notes on designing and building interfaces, newest first.`,
  documentTitle: `Writing – ${SITE.name}`,
  intro:
    "Long-form notes on how I design and build interfaces: what I tried, what broke and what I kept.",
  listTitle: "Articles",
  title: "Writing",
} as const;

/** A publication day as the page prints it, read in UTC so it never shifts a day. */
export const formatArticleDate = (date: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
    year: "numeric",
  }).format(new Date(date));

export type ArticleInline =
  | { kind: "code"; value: string }
  | { children: ArticleInline[]; kind: "emphasis" | "strong" }
  | { children: ArticleInline[]; href: string; kind: "link" }
  | { kind: "text"; value: string };

/** A file or folder in a ```tree fence, with what it holds. */
export interface TreeNode {
  children: TreeNode[];
  name: string;
  note?: string;
}

export type ArticleBlock =
  | { code: HighlightedCode; kind: "code" }
  | { caption: string; kind: "figure"; name: FigureName }
  | { items: ArticleInline[][]; kind: "list"; ordered: boolean }
  | { children: ArticleInline[]; kind: "paragraph" }
  | { children: ArticleInline[][]; kind: "quote" }
  | { head: ArticleInline[][]; kind: "table"; rows: ArticleInline[][][] }
  | { kind: "tree"; root: TreeNode };

export interface ArticleSection {
  blocks: ArticleBlock[];
  id: string;
  title: string;
}

/** An article's Markdown, parsed and highlighted at build time by plugins/writing.ts. */
export interface ArticleBody {
  /** The blocks before the first `##` heading. */
  intro: ArticleBlock[];
  /** The Markdown as written, for the page's Markdown twin. */
  markdown: string;
  sections: ArticleSection[];
}

// One chunk per article, built by plugins/writing.ts.
const ARTICLE_BODIES: Record<string, () => Promise<{ default: ArticleBody }>> =
  {
    "claude-code-figma": () => import("virtual:writing/claude-code-figma"),
  };

export const getArticleBody = async (
  slug: string
): Promise<ArticleBody | undefined> => {
  const load = ARTICLE_BODIES[slug];
  if (load === undefined) {
    return undefined;
  }
  const { default: body } = await load();
  return body;
};
