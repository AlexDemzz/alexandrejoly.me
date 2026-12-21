import { createFileRoute } from "@tanstack/react-router";

import { WritingRows } from "@/components/home-rows";
import { IndexPage } from "@/components/index-page";
import { WRITING_CARD } from "@/components/og-card";
import { pageHead } from "@/lib/head";
import { WRITING_PAGE, WRITING_PATH } from "@/writing";

const WritingPage = () => (
  <IndexPage
    intro={WRITING_PAGE.intro}
    listTitle={WRITING_PAGE.listTitle}
    title={WRITING_PAGE.title}
  >
    <WritingRows />
  </IndexPage>
);

const head = pageHead({
  description: WRITING_PAGE.description,
  image: {
    alt: `${WRITING_CARD.title}: ${WRITING_CARD.description}`,
    path: "og/writing.png",
  },
  path: WRITING_PATH,
  title: WRITING_PAGE.documentTitle,
  type: "website",
});

export const Route = createFileRoute("/writing/")({
  component: WritingPage,
  head: () => head,
});
