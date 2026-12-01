import { createFileRoute } from "@tanstack/react-router";

import { DITHER_CARD } from "@/components/og-card";
import { DITHER_PAGE } from "@/content";
import { DitherWave } from "@/lab/dither-wave/dither-wave";
import { DITHER_PATH } from "@/lab/experiments";
import { LabPageHeading } from "@/lab/lab-page-heading";
import { LabPageNav } from "@/lab/lab-sidebar";
import { pageHead } from "@/lib/head";

const DitherWavePage = () => (
  <div data-lab="dither-wave">
    <LabPageHeading
      credit={DITHER_PAGE.credit}
      nav={<LabPageNav />}
      title={DITHER_PAGE.title}
    />

    <div className="mt-10 mb-6">
      <DitherWave />
    </div>
  </div>
);

const ditherHead = pageHead({
  description: DITHER_PAGE.description,
  image: {
    alt: `${DITHER_CARD.title}: ${DITHER_CARD.description}`,
    path: "og/lab/dither-wave.png",
  },
  path: DITHER_PATH,
  title: DITHER_PAGE.documentTitle,
  type: "website",
});

export const Route = createFileRoute("/lab/dither-wave")({
  component: DitherWavePage,
  head: () => ditherHead,
});
