import { createFileRoute, notFound } from "@tanstack/react-router";

import { ArticleOgCard } from "@/components/og-card";
import { getArticle } from "@/writing";

/** The page screenshotted into `public/og/writing/<slug>.png`. */
const OgCardPage = () => <ArticleOgCard article={Route.useLoaderData()} />;

export const Route = createFileRoute("/og/writing/$slug")({
  component: OgCardPage,
  loader: ({ params: { slug } }) => {
    const article = getArticle(slug);
    if (article === undefined) {
      throw notFound();
    }
    return article;
  },
  head: () => ({ meta: [{ content: "noindex", name: "robots" }] }),
});
