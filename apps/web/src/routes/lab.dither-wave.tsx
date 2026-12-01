import { createFileRoute } from "@tanstack/react-router";

import { DITHER_CARD } from "@/components/og-card";
import { SiteFooter } from "@/components/site-footer";
import { DITHER_PAGE } from "@/content";
import { DitherWave } from "@/lab/dither-wave/dither-wave";
import { DITHER_PATH } from "@/lab/experiments";
import { LabPageHeading } from "@/lab/lab-page-heading";
import { pageHead } from "@/lib/head";

const DitherWavePage = () => (
  <main
    className="max-w-lab mx-auto px-6 py-12 sm:py-32 md:py-16"
    data-lab="dither-wave"
  >
    <LabPageHeading
      className="max-w-xl"
      credit={DITHER_PAGE.credit}
      title={DITHER_PAGE.title}
    />

    <div className="mt-10 mb-6">
      <DitherWave />
    </div>

    <SiteFooter />
  </main>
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
