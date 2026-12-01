import { createFileRoute } from "@tanstack/react-router";

import { ASCII_CARD } from "@/components/og-card";
import { ASCII_PAGE } from "@/content";
import { ASCII_PATH, EXPERIMENTS } from "@/lab/experiments";
import { LabCard } from "@/lab/lab-card";
import { LabPageHeading } from "@/lab/lab-page-heading";
import { LabPageNav } from "@/lab/lab-sidebar";
import { pageHead } from "@/lib/head";

const AsciiPage = () => (
  <div className="@container" data-lab>
    <LabPageHeading
      credit={ASCII_PAGE.credit}
      nav={<LabPageNav />}
      title={ASCII_PAGE.title}
    />

    <div className="mt-10 mb-6 grid gap-6 @3xl:grid-cols-2">
      {EXPERIMENTS.map((experiment) => (
        <LabCard experiment={experiment} key={experiment.slug} />
      ))}
    </div>
  </div>
);

const asciiHead = pageHead({
  description: ASCII_PAGE.description,
  image: {
    alt: `${ASCII_CARD.title}: ${ASCII_CARD.description}`,
    path: "og/lab/ascii.png",
  },
  path: ASCII_PATH,
  title: ASCII_PAGE.documentTitle,
  type: "website",
});

export const Route = createFileRoute("/lab/ascii")({
  component: AsciiPage,
  head: () => asciiHead,
});
