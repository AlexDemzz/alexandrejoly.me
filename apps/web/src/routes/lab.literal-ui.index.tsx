import { createFileRoute } from "@tanstack/react-router";

import { IndexPageContent } from "@/components/index-page";
import { LITERAL_CARD } from "@/components/og-card";
import { LITERAL_PAGE } from "@/content";
import { LITERAL_PATH } from "@/lab/experiments";
import { LabPageNav } from "@/lab/lab-sidebar";
import { PieceGrid } from "@/lab/literal-ui/piece-grid";
import { pageHead } from "@/lib/head";

const LiteralPage = () => (
  <IndexPageContent
    intro={LITERAL_PAGE.intro}
    listTitle={LITERAL_PAGE.listTitle}
    nav={<LabPageNav />}
    title={LITERAL_PAGE.title}
  >
    <PieceGrid />
  </IndexPageContent>
);

const head = pageHead({
  description: LITERAL_PAGE.description,
  image: {
    alt: `${LITERAL_CARD.title}: ${LITERAL_CARD.description}`,
    path: "og/lab/literal-ui.png",
  },
  path: LITERAL_PATH,
  title: LITERAL_PAGE.documentTitle,
  type: "website",
});

export const Route = createFileRoute("/lab/literal-ui/")({
  component: LiteralPage,
  head: () => head,
});
