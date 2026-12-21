import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@portfolio/ui/components/breadcrumb";
import { Heading } from "@portfolio/ui/components/heading";
import { Text } from "@portfolio/ui/components/text";
import { Link, createFileRoute, notFound } from "@tanstack/react-router";

import { ArticleBlocks, ArticleSections } from "@/components/article-body";
import { SiteFooter } from "@/components/site-footer";
import { SITE } from "@/content";
import { absolute, pageHead } from "@/lib/head";
import { EXACT_ACTIVE } from "@/lib/link";
import { PERSON_ID } from "@/lib/person-json-ld";
import {
  WRITING_PAGE,
  articlePath,
  formatArticleDate,
  getArticle,
  getArticleBody,
} from "@/writing";
import type { Article, ArticleBody as ArticleBodyData } from "@/writing";

interface ArticlePageData {
  article: Article;
  body: ArticleBodyData;
}

const ArticlePage = () => {
  const { article, body } = Route.useLoaderData();

  return (
    <main className="max-w-column mx-auto px-6 py-12 sm:py-32 md:py-16">
      {/* Not <header>: content extractors drop it, and it holds the title and lede. */}
      <div className="flex flex-col items-start gap-5">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink
                render={<Link activeOptions={EXACT_ACTIVE} to="/" />}
              >
                {SITE.name}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator>/</BreadcrumbSeparator>
            <BreadcrumbItem>
              <BreadcrumbLink
                render={<Link activeOptions={EXACT_ACTIVE} to="/writing" />}
              >
                {WRITING_PAGE.title}
              </BreadcrumbLink>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <div>
          <Heading
            render={({ children, ...props }) => <h1 {...props}>{children}</h1>}
            variant="title"
          >
            {article.title}
          </Heading>
          <Text>
            <time dateTime={article.date}>
              {formatArticleDate(article.date)}
            </time>
          </Text>
        </div>
        <ArticleBlocks blocks={body.intro} />
      </div>

      <article>
        <ArticleSections sections={body.sections} />
      </article>

      <SiteFooter />
    </main>
  );
};

const articleJsonLd = (article: Article) => ({
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  author: { "@id": PERSON_ID, name: SITE.name, url: SITE.url },
  datePublished: article.date,
  description: article.description,
  headline: article.title,
  image: absolute(`og/${articlePath(article.slug)}.png`),
  mainEntityOfPage: absolute(articlePath(article.slug)),
  url: absolute(articlePath(article.slug)),
});

export const Route = createFileRoute("/writing/$slug")({
  component: ArticlePage,
  // TanStack infers `loaderData` in `head` only when `loader` comes first.
  loader: async ({ params: { slug } }): Promise<ArticlePageData> => {
    const article = getArticle(slug);
    const body = await getArticleBody(slug);
    if (article === undefined || body === undefined) {
      throw notFound();
    }
    return { article, body };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {};
    }
    const { article } = loaderData;
    const head = pageHead({
      description: article.description,
      image: {
        alt: `${article.title}: ${article.rowDescription}`,
        path: `og/${articlePath(article.slug)}.png`,
      },
      path: articlePath(article.slug),
      title: `${article.title} – ${SITE.name}`,
      type: "article",
    });
    return {
      links: head.links,
      meta: [
        ...head.meta,
        { content: article.date, property: "article:published_time" },
      ],
      scripts: [
        {
          children: JSON.stringify(articleJsonLd(article)),
          type: "application/ld+json",
        },
      ],
    };
  },
  staleTime: Number.POSITIVE_INFINITY,
});
